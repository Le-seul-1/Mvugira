from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from PIL import Image
from rest_framework.test import APITestCase

from accounts.models import PartnerOrganization

from ..models import Report
from .base import PrivateMediaTestMixin

User = get_user_model()


class ReportModelTests(PrivateMediaTestMixin, TestCase):
    def test_tracking_code_is_generated_and_unique(self):
        first = Report.objects.create(category="HARCELEMENT", description="Test")
        second = Report.objects.create(category="VIOLENCE_PHYSIQUE", description="Test")
        self.assertRegex(first.tracking_code, r"^MVG-[A-Z0-9]{4}-[A-Z0-9]{4}$")
        self.assertNotEqual(first.tracking_code, second.tracking_code)


class PublicReportApiTests(PrivateMediaTestMixin, APITestCase):
    def test_anonymous_report_can_be_created_and_tracked(self):
        response = self.client.post(
            "/api/public/reports/",
            {
                "is_anonymous": True,
                "sector": "SCHOOL",
                "category": "HARCELEMENT",
                "description": "Un cas de harcèlement au lycée.",
                "province": "Bujumbura Mairie",
                "commune": "Rohero",
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 201, response.data)
        code = response.data["tracking_code"]

        follow_up = self.client.post(
            "/api/public/reports/track/", {"tracking_code": code}, format="json"
        )
        self.assertEqual(follow_up.status_code, 200)
        self.assertEqual(follow_up.data["status"], "RECEIVED")
        # Aucune donnée personnelle ne doit fuiter dans le suivi public.
        self.assertNotIn("reporter_name", follow_up.data)
        self.assertNotIn("description", follow_up.data)
        self.assertNotIn("note", str(follow_up.data))


class EvidenceMetadataTests(PrivateMediaTestMixin, APITestCase):
    def _jpeg_with_exif(self) -> bytes:
        image = Image.new("RGB", (24, 24), "red")
        exif = Image.Exif()
        exif[0x010F] = "SecretMaker"
        exif[0x0112] = 6
        buffer = BytesIO()
        image.save(buffer, format="JPEG", exif=exif)
        return buffer.getvalue()

    def test_uploaded_image_metadata_is_stripped(self):
        raw = self._jpeg_with_exif()
        self.assertTrue(dict(Image.open(BytesIO(raw)).getexif()))

        response = self.client.post(
            "/api/public/reports/",
            {
                "is_anonymous": True,
                "sector": "SCHOOL",
                "category": "HARCELEMENT",
                "description": "Photo jointe avec métadonnées.",
                "evidences": SimpleUploadedFile("photo.jpg", raw, content_type="image/jpeg"),
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 201, response.data)

        report = Report.objects.get(tracking_code=response.data["tracking_code"])
        evidence = report.evidences.get()
        self.assertTrue(evidence.metadata_stripped)
        self.assertEqual(dict(Image.open(evidence.file.path).getexif()), {})

    def test_invalid_image_is_rejected(self):
        response = self.client.post(
            "/api/public/reports/",
            {
                "is_anonymous": True,
                "sector": "SCHOOL",
                "category": "HARCELEMENT",
                "description": "Faux fichier image.",
                "evidences": SimpleUploadedFile(
                    "fake.png", b"not-an-image", content_type="image/png"
                ),
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("evidences", response.data)


class PartnerIsolationTests(PrivateMediaTestMixin, APITestCase):
    def setUp(self):
        self.org_a = PartnerOrganization.objects.create(name="Org A")
        self.org_b = PartnerOrganization.objects.create(name="Org B")
        self.partner_a = User.objects.create_user(
            username="partner-a", password="StrongPass123!", role="PARTNER", organization=self.org_a
        )
        self.report_a = Report.objects.create(
            category="HARCELEMENT",
            description="Dossier A",
            assigned_organization=self.org_a,
        )
        self.report_b = Report.objects.create(
            category="HARCELEMENT",
            description="Dossier B",
            assigned_organization=self.org_b,
        )

    def test_partner_only_sees_assigned_reports(self):
        self.client.force_authenticate(self.partner_a)
        response = self.client.get("/api/partner/reports/")
        self.assertEqual(response.status_code, 200)
        codes = [item["tracking_code"] for item in response.data["results"]]
        self.assertIn(self.report_a.tracking_code, codes)
        self.assertNotIn(self.report_b.tracking_code, codes)

        forbidden = self.client.get(f"/api/partner/reports/{self.report_b.pk}/")
        self.assertEqual(forbidden.status_code, 404)

    def test_partner_cannot_access_admin_endpoints(self):
        self.client.force_authenticate(self.partner_a)
        response = self.client.get("/api/admin/reports/")
        self.assertEqual(response.status_code, 403)
