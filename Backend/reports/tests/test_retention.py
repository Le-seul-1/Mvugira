"""Conservation : effacement des données identifiantes après RETENTION_DAYS."""
from __future__ import annotations

from datetime import timedelta
from io import StringIO
from pathlib import Path

from django.core.files.base import ContentFile
from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone

from ..models import Evidence, Report, ReportStatusHistory
from .base import PrivateMediaTestMixin


class RetentionTests(PrivateMediaTestMixin, TestCase):
    def _report(self, days_ago: int, status: str = Report.Status.CLOSED) -> Report:
        report = Report.objects.create(
            category="HARCELEMENT",
            description="Description identifiante",
            commune="Rohero",
            reporter_name="Aline",
            reporter_contact="+257 79 000 000",
            status=status,
        )
        evidence = Evidence(report=report, media_type="IMAGE", mime="image/jpeg")
        evidence.file.save("preuve.jpg", ContentFile(b"contenu"), save=False)
        evidence.save()
        report.closed_at = timezone.now() - timedelta(days=days_ago)
        report.save(update_fields=["closed_at"])
        ReportStatusHistory.objects.create(
            report=report,
            to_status=Report.Status.CLOSED,
            note="note interne",
            public_message="message victime",
        )
        return report

    def _run(self, *args) -> str:
        output = StringIO()
        call_command("purge_closed_reports", *args, stdout=output)
        return output.getvalue()

    def test_old_closed_report_is_purged(self):
        report = self._report(731)
        file_path = Path(report.evidences.get().file.path)
        self.assertTrue(file_path.exists())

        output = self._run()
        self.assertIn("1 dossier", output)
        self.assertNotIn(report.tracking_code, output)

        report.refresh_from_db()
        self.assertEqual(report.description, "")
        self.assertEqual(report.commune, "")
        self.assertEqual(report.reporter_name, "")
        self.assertEqual(report.reporter_contact, "")
        self.assertEqual(report.category, "HARCELEMENT")  # conservé pour les stats
        self.assertIsNotNone(report.purged_at)
        self.assertEqual(report.evidences.count(), 0)
        self.assertFalse(file_path.exists())
        entry = report.history.get()
        self.assertEqual(entry.note, "")
        self.assertEqual(entry.public_message, "")

    def test_recent_closed_report_untouched(self):
        report = self._report(729)
        self._run()
        report.refresh_from_db()
        self.assertEqual(report.description, "Description identifiante")
        self.assertIsNone(report.purged_at)
        self.assertEqual(report.evidences.count(), 1)

    def test_open_report_untouched(self):
        report = self._report(731, status=Report.Status.IN_PROGRESS)
        self._run()
        report.refresh_from_db()
        self.assertEqual(report.description, "Description identifiante")
        self.assertIsNone(report.purged_at)

    def test_dry_run_changes_nothing(self):
        report = self._report(731)
        output = self._run("--dry-run")
        self.assertIn("1 dossier", output)
        report.refresh_from_db()
        self.assertEqual(report.description, "Description identifiante")
        self.assertIsNone(report.purged_at)
        self.assertEqual(report.evidences.count(), 1)

    def test_second_run_does_nothing(self):
        self._report(731)
        self._run()
        output = self._run()
        self.assertIn("0 dossier", output)

    def test_closed_without_closed_at_uses_updated_at(self):
        # Dossier clos avant l'ajout de closed_at : jamais purgé sinon.
        report = self._report(0)
        Report.objects.filter(pk=report.pk).update(
            closed_at=None, updated_at=timezone.now() - timedelta(days=800)
        )
        self._run()
        report.refresh_from_db()
        self.assertEqual(report.description, "")
        self.assertIsNotNone(report.purged_at)
