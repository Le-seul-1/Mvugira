"""Preuves multimédias : format vérifié par le contenu, métadonnées retirées.

Aucun fichier n'est stocké tel quel : si le nettoyage échoue, la preuve est
refusée (``RejectedEvidence``) plutôt que conservée brute.
"""
from __future__ import annotations

from io import BytesIO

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
    """Nettoyage audio/vidéo (implémenté à la tâche suivante du plan)."""
    raise RejectedEvidence(
        "Le nettoyage des fichiers audio et vidéo n'est pas encore disponible."
    )


def sanitize(uploaded) -> tuple[ContentFile, str, str]:
    """Nettoie un fichier et renvoie ``(fichier propre, media_type, mime)``."""
    mime, media_type, extension = sniff(uploaded)
    if media_type == Evidence.MediaType.IMAGE:
        cleaned = _sanitize_image(uploaded, extension)
    else:
        cleaned = _sanitize_av(uploaded, extension)
    return cleaned, media_type, mime
