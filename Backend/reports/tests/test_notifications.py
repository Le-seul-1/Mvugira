"""Notification d'assignation (e-mail neutre) et compteur partenaire."""
from smtplib import SMTPException
from unittest.mock import patch

from django.core import mail
from django.core.cache import cache
from rest_framework.test import APITestCase

from ..models import Report
from .base import make_admin, make_partner


class AssignmentNotificationTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.partner, self.org = make_partner("Org A")
        self.org.contact_email = "contact@org-a.test"
        self.org.save(update_fields=["contact_email"])
        self.partner.email = "agent@org-a.test"
        self.partner.save(update_fields=["email"])
        self.admin = make_admin()
        self.report = Report.objects.create(
            category="HARCELEMENT", description="Description très identifiable"
        )

    def _assign(self, organization=None):
        self.client.force_authenticate(self.admin)
        with self.captureOnCommitCallbacks(execute=True):
            return self.client.post(
                f"/api/admin/reports/{self.report.pk}/assign/",
                {"organization": (organization or self.org).pk},
                format="json",
            )

    def test_mail_sent_without_details(self):
        response = self._assign()
        self.assertEqual(response.status_code, 200, response.data)
        # Un e-mail par destinataire (adresses non visibles entre elles).
        self.assertEqual(len(mail.outbox), 2)
        message = mail.outbox[0]
        self.assertEqual(message.subject, "Mvugira — nouveau dossier assigné")
        self.assertIn("nouveau dossier a été assigné", message.body)
        text = message.subject + message.body
        self.assertNotIn(self.report.tracking_code, text)
        self.assertNotIn("Description très identifiable", text)
        self.assertNotIn("HARCELEMENT", text)
        self.assertEqual(
            sorted(addr for m in mail.outbox for addr in m.to),
            ["agent@org-a.test", "contact@org-a.test"],
        )

    def test_smtp_failure_does_not_block_assignment(self):
        with patch("reports.notifications.get_connection", side_effect=SMTPException):
            response = self._assign()
        self.assertEqual(response.status_code, 200, response.data)
        self.report.refresh_from_db()
        self.assertEqual(self.report.assigned_organization, self.org)

    def test_unseen_counter(self):
        self.report.assigned_organization = self.org
        self.report.save(update_fields=["assigned_organization"])

        self.client.force_authenticate(self.partner)
        stats = self.client.get("/api/partner/stats/")
        self.assertEqual(stats.status_code, 200)
        self.assertEqual(stats.data["unseen"], 1)
        self.assertIn("by_status", stats.data)

        self.client.get(f"/api/partner/reports/{self.report.pk}/")
        stats = self.client.get("/api/partner/stats/")
        self.assertEqual(stats.data["unseen"], 0)

        # Un transfert vers l'organisation remet le compteur à 1.
        self._assign()
        self.client.force_authenticate(self.partner)
        stats = self.client.get("/api/partner/stats/")
        self.assertEqual(stats.data["unseen"], 1)
