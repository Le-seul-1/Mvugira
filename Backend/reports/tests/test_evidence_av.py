"""Preuves audio/vidéo : métadonnées retirées par ffmpeg, fichier décodable."""
from __future__ import annotations

import json
import subprocess
import tempfile
from pathlib import Path

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase

from ..models import Report
from .base import PrivateMediaTestMixin

# (nom de fichier, type annoncé)
AV_CASES = [
    ("video.mp4", "video/mp4"),
    ("audio.mp3", "audio/mpeg"),
    ("audio.m4a", "audio/mp4"),
    ("audio.ogg", "audio/ogg"),
]


def make_media(filename: str) -> bytes:
    """Génère 1 s de son avec un titre et un GPS factices via ffmpeg."""
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / filename
        subprocess.run(
            [
                "ffmpeg", "-v", "error", "-f", "lavfi", "-i", "sine=d=1",
                "-metadata", "title=SECRET",
                "-metadata", "location=+03.38+029.36/",
                "-y", str(out),
            ],
            check=True,
            timeout=60,
        )
        return out.read_bytes()


def probe(path: str) -> dict:
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", path],
        capture_output=True,
        text=True,
        check=True,
        timeout=60,
    )
    return json.loads(result.stdout)


class EvidenceAvTests(PrivateMediaTestMixin, APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.media = {filename: make_media(filename) for filename, _ in AV_CASES}

    def setUp(self):
        cache.clear()

    def _upload(self, filename: str, content_type: str, content: bytes):
        return self.client.post(
            "/api/public/reports/",
            {
                "is_anonymous": True,
                "sector": "SCHOOL",
                "category": "HARCELEMENT",
                "description": "Média joint.",
                "evidences": SimpleUploadedFile(filename, content, content_type=content_type),
            },
            format="multipart",
        )

    def _assert_clean_and_playable(self, path: str):
        data = probe(path)
        tags = dict(data.get("format", {}).get("tags") or {})
        for stream in data.get("streams", []):
            tags.update(stream.get("tags") or {})
        lowered = {key.lower(): value for key, value in tags.items()}
        self.assertNotIn("title", lowered)
        self.assertFalse(any("location" in key for key in lowered))
        self.assertNotIn("SECRET", json.dumps(lowered))
        self.assertGreater(float(data["format"]["duration"]), 0)

    def test_av_metadata_removed(self):
        for filename, content_type in AV_CASES:
            with self.subTest(filename=filename):
                response = self._upload(filename, content_type, self.media[filename])
                self.assertEqual(response.status_code, 201, response.data)
                evidence = Report.objects.get(
                    tracking_code=response.data["tracking_code"]
                ).evidences.get()
                self._assert_clean_and_playable(evidence.file.path)

    def test_corrupt_mp4_rejected(self):
        # En-tête ftyp valide, mais contenu tronqué.
        corrupt = b"\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom" + b"\x00" * 10
        response = self._upload("broken.mp4", "video/mp4", corrupt)
        self.assertEqual(response.status_code, 400, response.data)
        self.assertEqual(Report.objects.count(), 0)
