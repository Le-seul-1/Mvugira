"""Gestion des comptes par l'équipe Mvugira."""
from django.core.cache import cache
from rest_framework.test import APITestCase

from reports.tests.base import make_admin, make_partner


class StaffUserApiTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.admin = make_admin()
        self.partner, self.org = make_partner("Org A")

    def test_partner_must_keep_organization(self):
        self.client.force_authenticate(self.admin)
        response = self.client.patch(
            f"/api/admin/users/{self.partner.pk}/", {"organization": None}, format="json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("organization", response.data)

    def test_me_exposes_admin_flag(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get("/api/auth/me/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["is_admin_mvugira"])

        self.client.force_authenticate(self.partner)
        response = self.client.get("/api/auth/me/")
        self.assertFalse(response.data["is_admin_mvugira"])
