"""Cloisonnement des notes internes après transfert A → B."""
from django.core.cache import cache
from rest_framework.test import APITestCase

from ..models import Report
from .base import make_admin, make_partner


class PartnerNotesIsolationTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.partner_a, self.org_a = make_partner("Org A")
        self.partner_b, self.org_b = make_partner("Org B")
        self.admin = make_admin()
        self.report = Report.objects.create(
            category="HARCELEMENT", description="Dossier", assigned_organization=self.org_a
        )

    def _post_note(self, user, note: str):
        self.client.force_authenticate(user)
        return self.client.post(
            f"/api/partner/reports/{self.report.pk}/status/", {"note": note}, format="json"
        )

    def test_notes_are_compartmented_after_transfer(self):
        response = self._post_note(self.partner_a, "chef de colline")
        self.assertEqual(response.status_code, 200, response.data)

        self.client.force_authenticate(self.admin)
        response = self.client.post(
            f"/api/admin/reports/{self.report.pk}/assign/",
            {"organization": self.org_b.pk, "note": "Transfert à B"},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)

        self.client.force_authenticate(self.partner_b)
        detail = self.client.get(f"/api/partner/reports/{self.report.pk}/")
        self.assertEqual(detail.status_code, 200)
        text = str(detail.data)
        self.assertNotIn("chef de colline", text)
        self.assertIn("Transfert à B", text)

        self.client.force_authenticate(self.admin)
        admin_detail = self.client.get(f"/api/admin/reports/{self.report.pk}/")
        self.assertIn("chef de colline", str(admin_detail.data))
        self.assertIn("Transfert à B", str(admin_detail.data))

    def test_partner_cannot_access_other_org_report(self):
        self.client.force_authenticate(self.partner_b)
        response = self.client.get(f"/api/partner/reports/{self.report.pk}/")
        self.assertEqual(response.status_code, 404)

    def test_other_org_agent_name_hidden(self):
        self._post_note(self.partner_a, "note de A")
        self.client.force_authenticate(self.partner_b)
        detail = self.client.get(f"/api/partner/reports/{self.report.pk}/")
        # L'organisation n'étant plus la sienne après transfert, rien de A ne fuite.
        self.assertNotIn(self.partner_a.username, str(detail.data))
