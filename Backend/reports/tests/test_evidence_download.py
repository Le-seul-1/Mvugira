"""Téléchargement des preuves via l'API, réservé à l'admin et au partenaire assigné."""
from __future__ import annotations

from io import BytesIO

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image
from rest_framework.test import APITestCase

from ..models import AccessLog, Report
from .base import PrivateMediaTestMixin, make_partner


def jpeg_bytes() -> bytes:
    buffer = BytesIO()
    Image.new("RGB", (8, 8), "green").save(buffer, format="JPEG")
    return buffer.getvalue()


class EvidenceDownloadTests(PrivateMediaTestMixin, APITestCase):
    def setUp(self):
        cache.clear()
        self.partner, self.org = make_partner("Org A")
        self.other, _org_b = make_partner("Org B")

        response = self.client.post(
            "/api/public/reports/",
            {
                "is_anonymous": True,
                "sector": "SCHOOL",
                "category": "HARCELEMENT",
                "description": "Preuve jointe.",
                "evidences": SimpleUploadedFile("photo.jpg", jpeg_bytes(), "image/jpeg"),
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.report = Report.objects.get(tracking_code=response.data["tracking_code"])
        self.report.assigned_organization = self.org
        self.report.save(update_fields=["assigned_organization"])
        self.evidence = self.report.evidences.get()

    def _download_url(self, prefix: str = "partner") -> str:
        return (
            f"/api/{prefix}/reports/{self.report.pk}/evidence/{self.evidence.public_id}/"
        )

    def test_assigned_partner_downloads(self):
        self.client.force_authenticate(self.partner)
        response = self.client.get(self._download_url())
        self.assertEqual(response.status_code, 200)
        with open(self.evidence.file.path, "rb") as handle:
            self.assertEqual(b"".join(response.streaming_content), handle.read())
        self.assertEqual(response["X-Content-Type-Options"], "nosniff")
        self.assertEqual(response["Cache-Control"], "no-store")

        log = AccessLog.objects.get()
        self.assertEqual(log.action, AccessLog.Action.DOWNLOAD_EVIDENCE)
        self.assertEqual(log.evidence, self.evidence)

    def test_other_partner_gets_404_without_log(self):
        self.client.force_authenticate(self.partner)
        self.client.get(self._download_url())
        self.assertEqual(AccessLog.objects.count(), 1)

        self.client.force_authenticate(self.other)
        response = self.client.get(self._download_url())
        self.assertEqual(response.status_code, 404)
        self.assertEqual(AccessLog.objects.count(), 1)

    def test_anonymous_gets_401(self):
        response = self.client.get(self._download_url())
        self.assertEqual(response.status_code, 401)
        self.assertEqual(AccessLog.objects.count(), 0)

    def test_malformed_public_id_returns_404(self):
        self.client.force_authenticate(self.partner)
        response = self.client.get(
            f"/api/partner/reports/{self.report.pk}/evidence/{'-' * 36}/"
        )
        self.assertEqual(response.status_code, 404)

    def test_url_field_is_not_media(self):
        self.client.force_authenticate(self.partner)
        response = self.client.get(f"/api/partner/reports/{self.report.pk}/")
        self.assertEqual(response.status_code, 200)
        url = response.data["evidences"][0]["url"]
        self.assertFalse(url.startswith("/media/"))
        self.assertIn(str(self.evidence.public_id), url)
