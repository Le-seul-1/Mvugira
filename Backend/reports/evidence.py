"""Preuves multimédias : format vérifié par le contenu, métadonnées retirées.

Aucun fichier n'est stocké tel quel : si le nettoyage échoue, la preuve est
refusée (``RejectedEvidence``) plutôt que conservée brute.
"""
from __future__ import annotations

import subprocess
import tempfile
from io import BytesIO
from pathlib import Path

import filetype
from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError

from .models import Evidence


class RejectedEvidence(Exception):
    """Preuve refusée ; le message (français) est prêt à afficher."""


# Type réel (mime détecté par octets magiques) → (type Mvugira, extension).
ALLOWED_MIME: dict[str, tuple[str, str]] = {
    "image/jpeg": (Evidence.MediaType.IMAGE, "jpg"),
    "image/png": (Evidence.MediaType.IMAGE, "png"),
    "image/webp": (Evidence.MediaType.IMAGE, "webp"),
    "audio/mpeg": (Evidence.MediaType.AUDIO, "mp3"),
    "audio/mp4": (Evidence.MediaType.AUDIO, "m4a"),
    "audio/ogg": (Evidence.MediaType.AUDIO, "ogg"),
    "video/mp4": (Evidence.MediaType.VIDEO, "mp4"),
}

# filetype n'a besoin que des premiers octets pour identifier le format.
SNIFF_BYTES = 261


def sniff(uploaded) -> tuple[str, str, str]:
    """Renvoie ``(mime, media_type, extension)`` d'après le contenu réel."""
    uploaded.seek(0)
    head = uploaded.read(SNIFF_BYTES)
    uploaded.seek(0)
    kind = filetype.guess(head)
    if kind is None or kind.mime not in ALLOWED_MIME:
        raise RejectedEvidence(
            "Format de fichier non pris en charge. Formats acceptés : "
            "images JPG/PNG/WEBP, audio MP3/M4A/OGG, vidéo MP4."
        )
    media_type, extension = ALLOWED_MIME[kind.mime]
    return kind.mime, media_type, extension


def _sanitize_image(uploaded, extension: str) -> ContentFile:
    """Ré-encode l'image sans EXIF/GPS/ICC/texte, en conservant les pixels."""
    try:
        uploaded.seek(0)
        with Image.open(uploaded) as img:
            img.load()
            fmt = (img.format or "").upper()
            if fmt not in {"JPEG", "PNG", "WEBP"}:
                raise RejectedEvidence("Format d'image non pris en charge.")
            clean = ImageOps.exif_transpose(img)
            buffer = BytesIO()
            save_kwargs: dict = {}
            if fmt == "JPEG":
                if clean.mode not in {"RGB", "L"}:
                    clean = clean.convert("RGB")
                save_kwargs = {"quality": 90, "optimize": True}
            elif fmt == "PNG":
                save_kwargs = {"optimize": True}
            else:  # WEBP
                save_kwargs = {"quality": 90}
            # Aucun exif=, icc_profile= ni pnginfo= : les métadonnées disparaissent.
            clean.save(buffer, format=fmt, **save_kwargs)
    except RejectedEvidence:
        raise
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise RejectedEvidence("L'image est illisible ou endommagée.") from exc

    return ContentFile(buffer.getvalue(), name=f"preuve.{extension}")


def _sanitize_av(uploaded, extension: str) -> ContentFile:
    """Nettoyage audio/vidéo : ffmpeg recopie les flux sans aucune métadonnée."""
    with tempfile.TemporaryDirectory() as tmp:
        source = Path(tmp) / f"source.{extension}"
        uploaded.seek(0)
        source.write_bytes(uploaded.read())
        cleaned = strip_av_metadata(str(source), extension)
    return ContentFile(cleaned, name=f"preuve.{extension}")


# Conteneur de sortie ffmpeg selon l'extension.
_AV_FORMATS = {"mp3": "mp3", "m4a": "mp4", "ogg": "ogg", "mp4": "mp4"}


def strip_av_metadata(src_path: str, ext: str) -> bytes:
    """Recopie les flux sans métadonnées ; lève ``RejectedEvidence`` si impossible."""
    output_format = _AV_FORMATS.get(ext)
    if output_format is None:
        raise RejectedEvidence("Format audio/vidéo non pris en charge.")

    with tempfile.TemporaryDirectory() as tmp:
        destination = Path(tmp) / f"propre.{ext}"
        command = [
            "ffmpeg", "-v", "error", "-i", src_path,
            "-map", "0", "-map_metadata", "-1", "-map_chapters", "-1",
            "-c", "copy", "-fflags", "+bitexact",
            "-flags:v", "+bitexact", "-flags:a", "+bitexact",
            "-f", output_format, str(destination),
        ]
        try:
            subprocess.run(command, timeout=120, check=True, capture_output=True)
        except (subprocess.SubprocessError, OSError) as exc:
            raise RejectedEvidence(
                "Le fichier audio/vidéo est illisible ou n'a pas pu être nettoyé."
            ) from exc
        if not destination.exists() or destination.stat().st_size == 0:
            raise RejectedEvidence(
                "Le fichier audio/vidéo est illisible ou n'a pas pu être nettoyé."
            )
        return destination.read_bytes()


def sanitize(uploaded) -> tuple[ContentFile, str, str]:
    """Nettoie un fichier et renvoie ``(fichier propre, media_type, mime)``."""
    mime, media_type, extension = sniff(uploaded)
    if media_type == Evidence.MediaType.IMAGE:
        cleaned = _sanitize_image(uploaded, extension)
    else:
        cleaned = _sanitize_av(uploaded, extension)
    return cleaned, media_type, mime
