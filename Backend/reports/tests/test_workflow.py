"""Règles de statut : transitions, notes internes, message à la victime, réouverture."""
from django.core.cache import cache
from rest_framework.test import APITestCase

from ..models import Report, ReportStatusHistory
from .base import make_admin, make_partner


class WorkflowTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.partner, self.org = make_partner("Org A")
        self.admin = make_admin()
        self.report = Report.objects.create(
            category="HARCELEMENT", description="Dossier", assigned_organization=self.org
        )

    def _status(self, payload: dict):
        self.client.force_authenticate(self.partner)
        return self.client.post(
            f"/api/partner/reports/{self.report.pk}/status/", payload, format="json"
        )

    def _set_status(self, status: str):
        self.report.status = status
        self.report.save(update_fields=["status"])

    def test_partner_cannot_reopen_closed(self):
        self._set_status(Report.Status.CLOSED)
        response = self._status({"status": "IN_PROGRESS"})
        self.assertEqual(response.status_code, 400)

    def test_partner_cannot_go_back_from_referred(self):
        self._set_status(Report.Status.REFERRED)
        response = self._status({"status": "IN_PROGRESS"})
        self.assertEqual(response.status_code, 400)

    def test_note_without_status(self):
        response = self._status({"note": "Observation interne"})
        self.assertEqual(response.status_code, 200, response.data)
        self.report.refresh_from_db()
        self.assertEqual(self.report.status, Report.Status.RECEIVED)
        self.assertEqual(ReportStatusHistory.objects.count(), 1)

    def test_closure_requires_note(self):
        self._set_status(Report.Status.IN_PROGRESS)
        response = self._status({"status": "CLOSED"})
        self.assertEqual(response.status_code, 400)

    def test_closure_sets_closed_at(self):
        self._set_status(Report.Status.IN_PROGRESS)
        response = self._status({"status": "CLOSED", "note": "Dossier traité"})
        self.assertEqual(response.status_code, 200, response.data)
        self.report.refresh_from_db()
        self.assertEqual(self.report.status, Report.Status.CLOSED)
        self.assertIsNotNone(self.report.closed_at)

    def test_admin_reopen(self):
        self._set_status(Report.Status.CLOSED)
        self.report.closed_at = self.report.updated_at
        self.report.save(update_fields=["closed_at"])

        self.client.force_authenticate(self.admin)
        response = self.client.post(
            f"/api/admin/reports/{self.report.pk}/reopen/",
            {"note": "Nouvel élément"},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.report.refresh_from_db()
        self.assertEqual(self.report.status, Report.Status.IN_PROGRESS)
        self.assertIsNone(self.report.closed_at)

    def test_partner_cannot_reopen(self):
        self._set_status(Report.Status.CLOSED)
        self.client.force_authenticate(self.partner)
        response = self.client.post(
            f"/api/admin/reports/{self.report.pk}/reopen/", {"note": "x"}, format="json"
        )
        self.assertEqual(response.status_code, 403)

    def test_public_message_saved(self):
        response = self._status({"public_message": "Votre dossier avance."})
        self.assertEqual(response.status_code, 200, response.data)
        entry = ReportStatusHistory.objects.get()
        self.assertEqual(entry.public_message, "Votre dossier avance.")
