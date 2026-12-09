"""Preuves images : formats autorisés par contenu, métadonnées retirées."""
from __future__ import annotations

from io import BytesIO

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image, ImageChops, PngImagePlugin
from rest_framework.test import APITestCase

from ..models import Report
from .base import PrivateMediaTestMixin


def jpeg_with_gps() -> bytes:
    image = Image.new("RGB", (24, 24), "red")
    exif = Image.Exif()
    exif[0x010F] = "SecretMaker"
    exif[0x8825] = {1: "N", 2: (3.0, 22.0, 5.0), 3: "E", 4: (29.0, 21.0, 0.0)}
    buffer = BytesIO()
    image.save(buffer, format="JPEG", exif=exif)
    return buffer.getvalue()


def png_with_text() -> bytes:
    info = PngImagePlugin.PngInfo()
    info.add_text("Author", "Secret")
    buffer = BytesIO()
    Image.new("RGB", (8, 8), "blue").save(buffer, format="PNG", pnginfo=info)
    return buffer.getvalue()


def palette_png() -> bytes:
    image = Image.new("P", (16, 16), color=3)
    image.putpalette([0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255] + [0] * (256 * 3 - 12))
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


def jpeg_with_comment() -> bytes:
    buffer = BytesIO()
    Image.new("RGB", (8, 8), "red").save(buffer, format="JPEG", comment=b"SecretComment")
    return buffer.getvalue()


class EvidenceImageTests(PrivateMediaTestMixin, APITestCase):
    def setUp(self):
        cache.clear()

    def _upload(self, name: str, content: bytes, content_type: str):
        return self.client.post(
            "/api/public/reports/",
            {
                "is_anonymous": True,
                "sector": "SCHOOL",
                "category": "HARCELEMENT",
                "description": "Photo jointe.",
                "evidences": SimpleUploadedFile(name, content, content_type=content_type),
            },
            format="multipart",
        )

    def _stored_evidence(self):
        report = Report.objects.get()
        evidence = report.evidences.get()
        return report, evidence

    def test_jpeg_exif_gps_removed(self):
        response = self._upload("photo.jpg", jpeg_with_gps(), "image/jpeg")
        self.assertEqual(response.status_code, 201, response.data)

        _report, evidence = self._stored_evidence()
        with open(evidence.file.path, "rb") as handle:
            raw = handle.read()
        self.assertNotIn(b"Exif", raw)
        self.assertEqual(dict(Image.open(evidence.file.path).getexif()), {})

    def test_jpeg_comment_removed(self):
        response = self._upload("comment.jpg", jpeg_with_comment(), "image/jpeg")
        self.assertEqual(response.status_code, 201, response.data)

        _report, evidence = self._stored_evidence()
        with open(evidence.file.path, "rb") as handle:
            self.assertNotIn(b"SecretComment", handle.read())

    def test_png_text_chunks_removed(self):
        response = self._upload("image.png", png_with_text(), "image/png")
        self.assertEqual(response.status_code, 201, response.data)

        _report, evidence = self._stored_evidence()
        with open(evidence.file.path, "rb") as handle:
            self.assertNotIn(b"Secret", handle.read())

    def test_palette_png_preserved(self):
        raw = palette_png()
        response = self._upload("palette.png", raw, "image/png")
        self.assertEqual(response.status_code, 201, response.data)

        _report, evidence = self._stored_evidence()
        original = Image.open(BytesIO(raw)).convert("RGBA")
        cleaned = Image.open(evidence.file.path).convert("RGBA")
        self.assertIsNone(ImageChops.difference(original, cleaned).getbbox())

    def test_html_disguised_as_jpg_rejected(self):
        response = self._upload(
            "x.jpg", b"<html><script>alert(1)</script></html>", "image/jpeg"
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("evidences", response.data)
        self.assertEqual(Report.objects.count(), 0)
        self.assertEqual(list(self._media_files()), [])

    def test_svg_rejected(self):
        response = self._upload(
            "x.svg", b'<svg xmlns="http://www.w3.org/2000/svg"></svg>', "image/svg+xml"
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Report.objects.count(), 0)

    def test_pdf_rejected(self):
        response = self._upload(
            "doc.pdf", b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\n", "application/pdf"
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Report.objects.count(), 0)

    def test_stored_path_has_no_tracking_code(self):
        response = self._upload("photo.jpg", jpeg_with_gps(), "image/jpeg")
        self.assertEqual(response.status_code, 201, response.data)

        report, evidence = self._stored_evidence()
        self.assertNotIn(report.tracking_code, evidence.file.name)
        self.assertRegex(
            evidence.file.name, r"^evidence/\d{4}/\d{2}/[0-9a-f]{32}\.(jpg|png|webp)$"
        )

    def test_original_extension_ignored(self):
        response = self._upload("a.html", palette_png(), "text/html")
        self.assertEqual(response.status_code, 201, response.data)

        _report, evidence = self._stored_evidence()
        self.assertTrue(evidence.file.name.endswith(".png"))

    def _media_files(self):
        from pathlib import Path

        from django.conf import settings

        root = Path(settings.MEDIA_ROOT)
        return [path for path in root.rglob("*") if path.is_file()] if root.exists() else []
