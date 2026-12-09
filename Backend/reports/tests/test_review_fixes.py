"""Tâche 13 bis : régressions issues de la relecture des tâches 0 à 13.

Chaque classe correspond à un problème numéroté dans docs/PROGRESSION.md.
"""
from __future__ import annotations

import importlib
import subprocess
import tempfile
from io import BytesIO
from pathlib import Path

import config.urls
from cryptography.fernet import Fernet
from django.conf import settings
from django.core import mail
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from django.test import SimpleTestCase, TestCase, override_settings
from django.urls import Resolver404, clear_url_caches, resolve
from PIL import Image, ImageCms
from rest_framework.test import APITestCase

from ..models import Report
from ..notifications import notify_assignment
from ..views import AdminReportViewSet
from .base import PrivateMediaTestMixin, make_admin, make_partner
from .test_evidence_av import probe


def _upload(client, name: str, content: bytes, content_type: str):
    return client.post(
        "/api/public/reports/",
        {
            "is_anonymous": True,
            "sector": "SCHOOL",
            "category": "HARCELEMENT",
            "description": "Preuve jointe.",
            "evidences": SimpleUploadedFile(name, content, content_type=content_type),
        },
        format="multipart",
    )


def _stored_bytes() -> bytes:
    evidence = Report.objects.get().evidences.get()
    with evidence.file.open("rb") as handle:
        return handle.read()


# --- Problème 1 : métadonnées d'image résiduelles --------------------------
class ImageResidualMetadataTests(PrivateMediaTestMixin, APITestCase):
    def setUp(self):
        cache.clear()

    def test_jpeg_comment_removed(self):
        buffer = BytesIO()
        Image.new("RGB", (16, 16), "red").save(
            buffer, format="JPEG", comment=b"Gitega, prise par Aline"
        )
        response = _upload(self.client, "a.jpg", buffer.getvalue(), "image/jpeg")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertNotIn(b"Aline", _stored_bytes())

    def test_png_icc_profile_removed(self):
        icc = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes()
        buffer = BytesIO()
        Image.new("RGB", (16, 16), "blue").save(buffer, format="PNG", icc_profile=icc)
        response = _upload(self.client, "a.png", buffer.getvalue(), "image/png")
        self.assertEqual(response.status_code, 201, response.data)
        stored = _stored_bytes()
        self.assertNotIn(b"iCCP", stored)
        self.assertIsNone(Image.open(BytesIO(stored)).info.get("icc_profile"))

    def test_decompression_bomb_rejected_with_400(self):
        buffer = BytesIO()
        Image.new("1", (15000, 15000)).save(buffer, format="PNG")
        response = _upload(self.client, "bomb.png", buffer.getvalue(), "image/png")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Report.objects.count(), 0)


# --- Problème 3 : pistes vidéo annexes (sous-titres, données) ---------------
def make_video_with_subtitle() -> bytes:
    with tempfile.TemporaryDirectory() as tmp:
        srt = Path(tmp) / "gps.srt"
        srt.write_text("1\n00:00:00,000 --> 00:00:01,000\nGPSSECRET +03.38+029.36\n")
        out = Path(tmp) / "video.mp4"
        subprocess.run(
            [
                "ffmpeg", "-v", "error",
                "-f", "lavfi", "-i", "testsrc=d=1:s=64x48:r=10",
                "-f", "lavfi", "-i", "sine=d=1",
                "-i", str(srt),
                "-map", "0", "-map", "1", "-map", "2",
                "-c:v", "mpeg4", "-c:a", "aac", "-c:s", "mov_text",
                "-y", str(out),
            ],
            check=True,
            timeout=60,
        )
        return out.read_bytes()


class VideoSideTracksTests(PrivateMediaTestMixin, APITestCase):
    def setUp(self):
        cache.clear()

    def test_subtitle_track_dropped_and_video_kept(self):
        response = _upload(self.client, "v.mp4", make_video_with_subtitle(), "video/mp4")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertNotIn(b"GPSSECRET", _stored_bytes())
        evidence = Report.objects.get().evidences.get()
        kinds = {s["codec_type"] for s in probe(evidence.file.path)["streams"]}
        self.assertEqual(kinds, {"video", "audio"})

    def test_ffconcat_disguised_as_mp3_rejected(self):
        # Chemin relatif : le mode « safe » de concat l'accepterait ; seul le
        # démultiplexeur imposé (-f mp3) empêche ffmpeg de lire ce script.
        payload = b"ID3\x03\x00\x00\x00\x00\x00\x00ffconcat version 1.0\nfile 'source.mp3'\n"
        response = _upload(self.client, "a.mp3", payload, "audio/mpeg")
        self.assertEqual(response.status_code, 400)


# --- Problème 4 : donnée chiffrée illisible ---------------------------------
class EncryptedFieldResilienceTests(TestCase):
    def setUp(self):
        self.report = Report.objects.create(
            category="HARCELEMENT",
            description="x",
            is_anonymous=False,
            reporter_name="Aline",
            consent_to_contact=True,
            reporter_contact="+25779000000",
        )

    def test_undecryptable_value_does_not_crash(self):
        with connection.cursor() as cursor:
            cursor.execute(
                "UPDATE reports_report SET reporter_name = %s WHERE id = %s",
                ["pas-un-jeton-fernet", self.report.pk],
            )
        self.assertEqual(Report.objects.get(pk=self.report.pk).reporter_name, "")

    def test_old_key_still_readable_after_rotation(self):
        new_key = Fernet.generate_key().decode()
        rotated = f"{new_key},{settings.FIELD_ENCRYPTION_KEY}"
        with override_settings(FIELD_ENCRYPTION_KEY=rotated):
            self.assertEqual(Report.objects.get(pk=self.report.pk).reporter_name, "Aline")


# --- Problèmes 5 et 6 : fuites d'identité vers les partenaires --------------
class PartnerIdentityLeakTests(PrivateMediaTestMixin, APITestCase):
    def setUp(self):
        cache.clear()

    def test_original_filename_never_stored(self):
        buffer = BytesIO()
        Image.new("RGB", (8, 8), "red").save(buffer, format="JPEG")
        response = _upload(self.client, "IMG_Aline_Gitega.jpg", buffer.getvalue(), "image/jpeg")
        self.assertEqual(response.status_code, 201, response.data)
        report = Report.objects.get()
        self.assertEqual(report.evidences.get().original_name, "")
        partner, org = make_partner("Org A")
        report.assigned_organization = org
        report.save()
        self.client.force_authenticate(partner)
        detail = self.client.get(f"/api/partner/reports/{report.pk}/")
        self.assertNotIn("Aline", str(detail.data))

    def test_previous_org_agent_name_hidden_after_transfer(self):
        partner_a, org_a = make_partner("Org A")
        partner_a.full_name = "Agent Ndayishimiye"
        partner_a.save()
        partner_b, org_b = make_partner("Org B")
        admin = make_admin()
        report = Report.objects.create(
            category="HARCELEMENT", description="d", assigned_organization=org_a
        )
        self.client.force_authenticate(partner_a)
        self.client.post(f"/api/partner/reports/{report.pk}/status/", {"note": "n"}, format="json")
        self.client.force_authenticate(admin)
        self.client.post(
            f"/api/admin/reports/{report.pk}/assign/", {"organization": org_b.pk}, format="json"
        )
        self.client.force_authenticate(partner_b)
        detail = self.client.get(f"/api/partner/reports/{report.pk}/")
        self.assertNotIn("Ndayishimiye", str(detail.data))


# --- Problème 7 : e-mails de notification -----------------------------------
class NotificationPrivacyTests(TestCase):
    def test_recipients_do_not_see_each_other(self):
        _, org = make_partner("Org A")
        org.contact_email = "contact@org-a.test"
        org.save()
        org.members.update(email="agent@org-a.test")
        notify_assignment(org)
        self.assertEqual(
            sorted(addr for m in mail.outbox for addr in m.to),
            ["agent@org-a.test", "contact@org-a.test"],
        )
        for message in mail.outbox:
            self.assertEqual(len(message.to), 1)
            self.assertEqual(message.cc, [])

    def test_smtp_timeout_configured(self):
        self.assertIsInstance(settings.EMAIL_TIMEOUT, int)
        self.assertTrue(0 < settings.EMAIL_TIMEOUT <= 30)

    def test_single_smtp_connection_for_all_recipients(self):
        from unittest.mock import patch

        _, org = make_partner("Org B")
        org.contact_email = "contact@org-b.test"
        org.save()
        org.members.update(email="agent@org-b.test")
        with patch("reports.notifications.get_connection", wraps=mail.get_connection) as spy:
            notify_assignment(org)
        self.assertEqual(spy.call_count, 1)
        self.assertEqual(len(mail.outbox), 2)


# --- Problème 8 : divers -----------------------------------------------------
class MiscHardeningTests(SimpleTestCase):
    def test_encrypted_field_not_searchable(self):
        self.assertNotIn("reporter_name", AdminReportViewSet.search_fields)

    def test_media_url_not_routed_even_in_debug(self):
        try:
            with override_settings(DEBUG=True):
                importlib.reload(config.urls)
                clear_url_caches()
                with self.assertRaises(Resolver404):
                    resolve("/media/anything.jpg")
        finally:
            importlib.reload(config.urls)
            clear_url_caches()


# --- Suite de la relecture du correctif --------------------------------------
class ImageFormatAndSizeTests(PrivateMediaTestMixin, APITestCase):
    def setUp(self):
        cache.clear()

    def test_phone_mpo_photo_accepted_as_single_jpeg(self):
        buffer = BytesIO()
        first = Image.new("RGB", (32, 32), "red")
        first.save(buffer, format="MPO", save_all=True,
                   append_images=[Image.new("RGB", (32, 32), "blue")])
        response = _upload(self.client, "photo.jpg", buffer.getvalue(), "image/jpeg")
        self.assertEqual(response.status_code, 201, response.data)
        stored = Image.open(BytesIO(_stored_bytes()))
        self.assertEqual(stored.format, "JPEG")
        self.assertEqual(getattr(stored, "n_frames", 1), 1)

    def test_very_large_image_rejected(self):
        buffer = BytesIO()
        Image.new("1", (7000, 7000)).save(buffer, format="PNG")  # 49 M pixels
        response = _upload(self.client, "big.png", buffer.getvalue(), "image/png")
        self.assertEqual(response.status_code, 400)


class EncryptionKeyValidationTests(SimpleTestCase):
    def test_empty_key_list_rejected(self):
        from django.core.exceptions import ImproperlyConfigured

        from config.crypto import validate_field_keys

        for raw in ["", "  ", " , "]:
            with self.subTest(raw=raw), self.assertRaises(ImproperlyConfigured):
                validate_field_keys(raw)

    def test_malformed_key_rejected(self):
        from django.core.exceptions import ImproperlyConfigured

        from config.crypto import validate_field_keys

        with self.assertRaises(ImproperlyConfigured):
            validate_field_keys("pas-une-cle")

    def test_valid_keys_accepted(self):
        from config.crypto import validate_field_keys

        keys = f"{Fernet.generate_key().decode()}, {Fernet.generate_key().decode()}"
        self.assertEqual(len(validate_field_keys(keys)), 2)


class AdminIdentityReadOnlyTests(SimpleTestCase):
    def test_identity_fields_read_only_in_django_admin(self):
        from django.contrib import admin as django_admin

        model_admin = django_admin.site._registry[Report]
        for field in ("reporter_name", "reporter_contact"):
            self.assertIn(field, model_admin.readonly_fields)
