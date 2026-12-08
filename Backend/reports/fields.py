"""Champs de modèle personnalisés."""
from __future__ import annotations

from cryptography.fernet import Fernet
from django.conf import settings
from django.db import models


class EncryptedTextField(models.TextField):
    """Texte chiffré au repos avec Fernet (clé : ``FIELD_ENCRYPTION_KEY``).

    Une chaîne vide reste vide. Limite connue : le chiffrement est non
    déterministe, donc une recherche exacte (``filter(reporter_name=...)``)
    ne trouve rien ; cet usage est volontairement absent du code.
    """

    def get_prep_value(self, value):
        value = super().get_prep_value(value)
        if not value:
            return value
        return Fernet(settings.FIELD_ENCRYPTION_KEY).encrypt(value.encode()).decode()

    def from_db_value(self, value, expression, connection):
        if not value:
            return value
        return Fernet(settings.FIELD_ENCRYPTION_KEY).decrypt(value.encode()).decode()
