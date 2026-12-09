"""Fichiers de preuve : supprimés avec leur ligne en base."""
from pathlib import Path

from django.core.files.base import ContentFile
from django.test import TestCase

from ..models import Evidence, Report
from .base import PrivateMediaTestMixin


class EvidenceFileCleanupTests(PrivateMediaTestMixin, TestCase):
    def test_evidence_file_deleted_with_row(self):
        report = Report.objects.create(category="AUTRE", description="Dossier")
        evidence = Evidence(report=report, media_type="IMAGE", mime="image/jpeg")
        evidence.file.save("preuve.jpg", ContentFile(b"contenu"), save=False)
        evidence.save()
        path = Path(evidence.file.path)
        self.assertTrue(path.exists())

        evidence.delete()
        self.assertFalse(path.exists())
