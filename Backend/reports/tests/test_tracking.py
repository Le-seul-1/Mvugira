"""Suivi public par code : POST, sans nom d'organisation ni détail du dossier."""
from django.core.cache import cache
from rest_framework.test import APITestCase

from ..models import Report, ReportStatusHistory
from .base import make_partner


class PublicTrackingTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.partner, self.org = make_partner("Organisation Secrète")
        self.report = Report.objects.create(
            category="HARCELEMENT",
            description="Description secrète",
            province="Bujumbura",
            assigned_organization=self.org,
        )
        ReportStatusHistory.objects.create(
            report=self.report, from_status="", to_status=Report.Status.RECEIVED
        )

    def _track(self, code: str | None):
        payload = {} if code is None else {"tracking_code": code}
        return self.client.post("/api/public/reports/track/", payload, format="json")

    def test_code_normalized(self):
        response = self._track(f" {self.report.tracking_code.lower()} ")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["tracking_code"], self.report.tracking_code)
        self.assertTrue(response.data["handled_by_partner"])

    def test_no_sensitive_fields(self):
        response = self._track(self.report.tracking_code)
        self.assertEqual(response.status_code, 200)
        text = str(response.data)
        for forbidden in ("Organisation Secrète", "category", "province", "description", "note"):
            self.assertNotIn(forbidden, text)

    def test_public_message_exposed_but_not_note(self):
        ReportStatusHistory.objects.create(
            report=self.report,
            from_status=Report.Status.RECEIVED,
            to_status=Report.Status.RECEIVED,
            note="note cachée",
            public_message="Votre dossier avance.",
            author_organization=self.org,
        )
        response = self._track(self.report.tracking_code)
        self.assertEqual(response.data["history"][-1]["message"], "Votre dossier avance.")
        self.assertNotIn("note cachée", str(response.data))

    def test_missing_code_404(self):
        response = self._track(None)
        self.assertEqual(response.status_code, 404)

    def test_get_route_removed(self):
        response = self.client.get(
            f"/api/public/reports/track/{self.report.tracking_code}/"
        )
        self.assertIn(response.status_code, (404, 405))

    def test_throttled_after_20(self):
        for _ in range(20):
            self._track("MVG-XXXX-XXXX")
        response = self._track("MVG-XXXX-XXXX")
        self.assertEqual(response.status_code, 429)
