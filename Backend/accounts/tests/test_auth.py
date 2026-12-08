"""Authentification du personnel : cookie de renouvellement, déconnexion, verrouillage."""
from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken

from accounts.models import PartnerOrganization

User = get_user_model()

COOKIE = "mvugira_refresh"


class AuthCookieTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.org = PartnerOrganization.objects.create(name="Org A")
        self.user = User.objects.create_user(
            username="agent",
            password="StrongPass123!",
            role="PARTNER",
            organization=self.org,
        )

    def _login(self, password: str = "StrongPass123!"):
        return self.client.post(
            "/api/auth/token/", {"username": "agent", "password": password}, format="json"
        )

    def test_login_sets_cookie_without_refresh_in_body(self):
        response = self._login()
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertNotIn("refresh", response.data)
        cookie = response.cookies[COOKIE]
        self.assertTrue(cookie["httponly"])
        self.assertEqual(cookie["samesite"], "Strict")
        self.assertEqual(cookie["path"], "/api/auth/")

    def test_refresh_via_cookie_rotates_and_old_is_rejected(self):
        old = self._login().cookies[COOKIE].value
        self.client.cookies[COOKIE] = old
        response = self.client.post("/api/auth/token/refresh/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        new = response.cookies[COOKIE].value
        self.assertNotEqual(new, old)

        # L'ancien jeton rejoué après rotation doit être refusé.
        self.client.cookies[COOKIE] = old
        replay = self.client.post("/api/auth/token/refresh/")
        self.assertEqual(replay.status_code, 401)

    def test_logout_blacklists_refresh(self):
        token = self._login().cookies[COOKIE].value
        self.client.cookies[COOKIE] = token
        response = self.client.post("/api/auth/logout/")
        self.assertEqual(response.status_code, 204)

        self.client.cookies[COOKIE] = token
        refresh = self.client.post("/api/auth/token/refresh/")
        self.assertEqual(refresh.status_code, 401)

    def test_logout_without_cookie(self):
        response = self.client.post("/api/auth/logout/")
        self.assertEqual(response.status_code, 204)

    def test_token_has_no_full_name(self):
        payload = AccessToken(self._login().data["access"]).payload
        self.assertNotIn("full_name", payload)
        self.assertEqual(payload["role"], "PARTNER")

    def test_lockout_after_five_failures(self):
        for _ in range(5):
            self.assertEqual(self._login("WrongPass!123").status_code, 401)
        # Même avec le bon mot de passe, le compte reste bloqué.
        self.assertEqual(self._login().status_code, 429)
        # Après expiration du blocage, la connexion refonctionne.
        cache.delete("lockout:agent")
        self.assertEqual(self._login().status_code, 200)
