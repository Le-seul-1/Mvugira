"""Champs de modèle personnalisés."""
from __future__ import annotations

import logging

from cryptography.fernet import Fernet, InvalidToken, MultiFernet
from django.conf import settings
from django.db import models

logger = logging.getLogger(__name__)


def field_cipher() -> MultiFernet:
    """Chiffreur construit depuis ``FIELD_ENCRYPTION_KEY``.

    La variable peut contenir plusieurs clés séparées par des virgules : la
    première chiffre, toutes déchiffrent. Cela permet une rotation de clé sans
    rendre illisibles les données déjà enregistrées.
    """
    keys = [key.strip() for key in settings.FIELD_ENCRYPTION_KEY.split(",") if key.strip()]
    return MultiFernet([Fernet(key) for key in keys])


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
        return field_cipher().encrypt(value.encode()).decode()

    def from_db_value(self, value, expression, connection):
        if not value:
            return value
        try:
            return field_cipher().decrypt(value.encode()).decode()
        except InvalidToken:
            # Clé perdue ou donnée abîmée : on ne fait pas planter toute la
            # liste des dossiers. Le journal ne contient jamais la valeur.
            logger.warning("Champ chiffré illisible (%s) : valeur ignorée.", self.attname)
            return ""
