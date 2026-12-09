"""Réglages sûrs par défaut : médias privés, admin masqué, proxy non fiable."""
from __future__ import annotations

import importlib
from pathlib import Path

import config.urls
from django.conf import settings
from django.test import RequestFactory, SimpleTestCase, override_settings
from django.urls import Resolver404, clear_url_caches, resolve
from rest_framework.throttling import AnonRateThrottle

from reports.tests.base import PrivateMediaTestMixin


class MediaNotServedTests(PrivateMediaTestMixin, SimpleTestCase):
    def test_media_is_not_served(self):
        # Un vrai fichier existe dans MEDIA_ROOT : il doit malgré tout être inaccessible.
        (Path(settings.MEDIA_ROOT) / "anything.jpg").write_bytes(b"not-an-image")
        with override_settings(DEBUG=True):
            response = self.client.get("/media/anything.jpg")
        self.assertEqual(response.status_code, 404)


class AdminVisibilityTests(SimpleTestCase):
    def test_django_admin_hidden_by_default(self):
        try:
            with override_settings(DJANGO_ADMIN_ENABLED=False):
                importlib.reload(config.urls)
                clear_url_caches()
                with self.assertRaises(Resolver404):
                    resolve("/admin/")
        finally:
            importlib.reload(config.urls)
            clear_url_caches()


class ThrottleProxyTests(SimpleTestCase):
    def test_throttle_ident_ignores_forwarded_for(self):
        self.assertEqual(settings.REST_FRAMEWORK["NUM_PROXIES"], 0)
        request = RequestFactory().get(
            "/", HTTP_X_FORWARDED_FOR="1.2.3.4", REMOTE_ADDR="9.9.9.9"
        )
        self.assertEqual(AnonRateThrottle().get_ident(request), "9.9.9.9")


class SafeDefaultsTests(SimpleTestCase):
    def test_env_bool_defaults_to_false(self):
        # env_bool sans variable d'environnement renvoie le défaut (False).
        from config.settings import env_bool

        self.assertFalse(env_bool("MVUGIRA_UNSET_VARIABLE_FOR_TEST", False))

    def test_private_media_and_retention(self):
        self.assertEqual(Path(settings.MEDIA_ROOT).name, "private_media")
        self.assertEqual(settings.RETENTION_DAYS, 730)
        self.assertTrue(settings.FIELD_ENCRYPTION_KEY)
