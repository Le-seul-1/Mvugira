"""Services métier : génération des codes de suivi."""
from __future__ import annotations

import secrets

# Alphabet sans caractères ambigus (0/O, 1/I/L) pour faciliter la saisie.
TRACKING_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def _block(length: int = 4) -> str:
    return "".join(secrets.choice(TRACKING_ALPHABET) for _ in range(length))


def generate_tracking_code() -> str:
    """Génère un code unique du type ``MVG-XXXX-XXXX``.

    On vérifie l'unicité en base ; la contrainte ``unique`` reste le garde-fou
    final en cas de course concurrente (voir ``Report.save``).
    """
    from .models import Report

    while True:
        code = f"MVG-{_block()}-{_block()}"
        if not Report.objects.filter(tracking_code=code).exists():
            return code
