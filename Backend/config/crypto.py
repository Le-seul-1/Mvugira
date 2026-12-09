"""Validation des clés de chiffrement au repos (sans dépendance à Django ORM)."""
from __future__ import annotations

from cryptography.fernet import Fernet
from django.core.exceptions import ImproperlyConfigured


def validate_field_keys(raw: str) -> list[str]:
    """Vérifie ``FIELD_ENCRYPTION_KEY`` (clés Fernet séparées par des virgules).

    Renvoie la liste des clés ; lève ``ImproperlyConfigured`` si elle est vide
    ou si une clé est mal formée, pour échouer dès le démarrage plutôt qu'à la
    première lecture d'un dossier.
    """
    keys = [key.strip() for key in raw.split(",") if key.strip()]
    if not keys:
        raise ImproperlyConfigured("FIELD_ENCRYPTION_KEY est vide.")
    for index, key in enumerate(keys, start=1):
        try:
            Fernet(key)
        except ValueError as exc:
            raise ImproperlyConfigured(
                f"FIELD_ENCRYPTION_KEY : la clé n°{index} n'est pas une clé Fernet valide."
            ) from exc
    return keys
