"""Services métier : codes de suivi et nettoyage des métadonnées."""
from __future__ import annotations

import secrets
from io import BytesIO
from pathlib import Path

from django.core.files.base import ContentFile
from PIL import Image, UnidentifiedImageError

# Alphabet sans caractères ambigus (0/O, 1/I/L) pour faciliter la saisie.
TRACKING_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def _block(length: int = 4) -> str:
    return "".join(secrets.choice(TRACKING_ALPHABET) for _ in range(length))


def generate_tracking_code() -> str:
    """Génère un code unique du type ``MVG-XXXX-XXXX``.

    On vérifie l'unicité en base ; la contrainte ``unique`` reste le garde-fou
    final en cas de course concurrente.
    """
    from .models import Report

    while True:
        code = f"MVG-{_block()}-{_block()}"
        if not Report.objects.filter(tracking_code=code).exists():
            return code


def detect_media_type(content_type: str | None, filename: str = "") -> str:
    content_type = (content_type or "").lower()
    if content_type.startswith("image/"):
        return "IMAGE"
    if content_type.startswith("video/"):
        return "VIDEO"
    if content_type.startswith("audio/"):
        return "AUDIO"
    suffix = Path(filename).suffix.lower()
    if suffix in {".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic"}:
        return "IMAGE"
    if suffix in {".mp4", ".mov", ".webm", ".mkv"}:
        return "VIDEO"
    if suffix in {".mp3", ".m4a", ".wav", ".ogg", ".aac"}:
        return "AUDIO"
    return "DOCUMENT"


def strip_image_metadata(uploaded_file) -> tuple[ContentFile | None, bool]:
    """Ré-encode une image pour supprimer EXIF/GPS et autres métadonnées.

    Retourne ``(nouveau_fichier, nettoyé)``. Les formats non images ou illisibles
    renvoient ``(None, False)`` et le fichier d'origine est conservé.
    """
    content_type = getattr(uploaded_file, "content_type", "") or ""
    if not content_type.startswith("image/"):
        return None, False

    try:
        uploaded_file.seek(0)
        with Image.open(uploaded_file) as img:
            img.load()
            fmt = (img.format or "JPEG").upper()
            # On recopie les pixels dans une image neuve : aucune métadonnée
            # (EXIF, XMP, ICC, commentaires) n'est transportée.
            clean = Image.new(img.mode, img.size)
            clean.putdata(list(img.getdata()))

            buffer = BytesIO()
            save_kwargs: dict = {}
            if fmt == "JPEG":
                save_kwargs = {"quality": 90, "optimize": True, "progressive": True}
            elif fmt == "PNG":
                save_kwargs = {"optimize": True}
            clean.save(buffer, format=fmt, **save_kwargs)
            buffer.seek(0)

        extension = "jpg" if fmt == "JPEG" else fmt.lower()
        name = f"{Path(uploaded_file.name).stem}.{extension}"
        return ContentFile(buffer.read(), name=name), True
    except (UnidentifiedImageError, OSError, ValueError):
        return None, False
