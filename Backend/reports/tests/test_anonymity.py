"""Anonymat strict et chiffrement au repos de l'identité."""
from django.core.cache import cache
from django.db import connection
from rest_framework.test import APITestCase

from ..models import Report


class AnonymityTests(APITestCase):
    def setUp(self):
        cache.clear()

    def _post(self, **extra):
        data = {
            "sector": "SCHOOL",
            "category": "HARCELEMENT",
            "description": "Un cas signalé.",
        }
        data.update(extra)
        return self.client.post("/api/public/reports/", data, format="multipart")

    def test_anonymous_rejects_identity(self):
        response = self._post(is_anonymous=True, reporter_name="Aline")
        self.assertEqual(response.status_code, 400)
        self.assertIn("reporter_name", response.data)

    def test_anonymous_rejects_contact(self):
        response = self._post(is_anonymous=True, reporter_contact="+257 79 000 000")
        self.assertEqual(response.status_code, 400)
        self.assertIn("reporter_contact", response.data)

    def test_contact_dropped_without_consent(self):
        response = self._post(
            is_anonymous=False,
            reporter_name="Aline",
            reporter_contact="+257 79 000 000",
            consent_to_contact=False,
        )
        self.assertEqual(response.status_code, 201, response.data)
        report = Report.objects.get(tracking_code=response.data["tracking_code"])
        self.assertEqual(report.reporter_contact, "")

    def test_identity_encrypted_at_rest(self):
        response = self._post(
            is_anonymous=False,
            reporter_name="Aline",
            reporter_contact="+257 79 000 000",
            consent_to_contact=True,
        )
        self.assertEqual(response.status_code, 201, response.data)

        with connection.cursor() as cursor:
            cursor.execute("SELECT reporter_name, reporter_contact FROM reports_report")
            raw_name, raw_contact = cursor.fetchone()
        self.assertNotIn("Aline", raw_name)
        self.assertNotIn("+257", raw_contact)

        report = Report.objects.get(tracking_code=response.data["tracking_code"])
        self.assertEqual(report.reporter_name, "Aline")
        self.assertEqual(report.reporter_contact, "+257 79 000 000")
