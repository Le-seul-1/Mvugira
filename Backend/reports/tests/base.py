"""Socle commun des tests du backend Mvugira.

- ``PrivateMediaTestMixin`` : chaque classe de test qui écrit des fichiers
  utilise un ``MEDIA_ROOT`` temporaire, supprimé à la fin. Rien ne doit
  atterrir dans le vrai ``private_media/`` du projet.
- ``make_partner`` / ``make_admin`` : créent des comptes prêts à l'emploi.
"""
from __future__ import annotations

import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.test import override_settings

from accounts.models import PartnerOrganization

User = get_user_model()


class PrivateMediaTestMixin:
    """Isole ``MEDIA_ROOT`` dans un dossier temporaire pour la classe de test."""

    @classmethod
    def setUpClass(cls):
        cls._media_dir = tempfile.mkdtemp(prefix="mvugira-media-")
        cls._media_override = override_settings(MEDIA_ROOT=cls._media_dir)
        cls._media_override.enable()
        super().setUpClass()

    @classmethod
    def tearDownClass(cls):
        try:
            super().tearDownClass()
        finally:
            cls._media_override.disable()
            shutil.rmtree(cls._media_dir, ignore_errors=True)


def make_partner(
    org_name: str, *, username: str | None = None, password: str = "StrongPass123!"
) -> tuple[User, PartnerOrganization]:
    """Crée une organisation et un compte partenaire rattaché. Renvoie ``(user, org)``."""
    organization = PartnerOrganization.objects.create(name=org_name)
    user = User.objects.create_user(
        username=username or f"partner-{org_name.lower().replace(' ', '-')}",
        password=password,
        role=User.Role.PARTNER,
        organization=organization,
    )
    return user, organization


def make_admin(*, username: str = "admin-mvugira", password: str = "StrongPass123!") -> User:
    """Crée un compte de l'équipe Mvugira (rôle admin)."""
    return User.objects.create_user(
        username=username, password=password, role=User.Role.ADMIN_MVUGIRA
    )
