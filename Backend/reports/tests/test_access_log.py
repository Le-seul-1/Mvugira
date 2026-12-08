"""Journal des consultations : qui a vu quel dossier, et quand."""
from django.core.cache import cache
from rest_framework.test import APITestCase

from ..models import AccessLog, Report
from .base import make_admin, make_partner


class AccessLogTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.partner, self.org = make_partner("Org A")
        self.admin = make_admin()
        self.report = Report.objects.create(
            category="HARCELEMENT", description="Dossier A", assigned_organization=self.org
        )

    def test_retrieve_logs_view_report(self):
        self.client.force_authenticate(self.partner)
        response = self.client.get(f"/api/partner/reports/{self.report.pk}/")
        self.assertEqual(response.status_code, 200)

        log = AccessLog.objects.get()
        self.assertEqual(log.action, AccessLog.Action.VIEW_REPORT)
        self.assertEqual(log.user, self.partner)
        self.assertEqual(log.report, self.report)

        self.client.force_authenticate(self.admin)
        response = self.client.get(f"/api/admin/reports/{self.report.pk}/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(AccessLog.objects.count(), 2)

    def test_list_creates_no_entry(self):
        self.client.force_authenticate(self.partner)
        self.client.get("/api/partner/reports/")
        self.client.force_authenticate(self.admin)
        self.client.get("/api/admin/reports/")
        self.assertEqual(AccessLog.objects.count(), 0)

    def test_partner_cannot_read_access_logs(self):
        self.client.force_authenticate(self.partner)
        response = self.client.get("/api/admin/access-logs/")
        self.assertEqual(response.status_code, 403)

    def test_admin_filters_by_report(self):
        other = Report.objects.create(
            category="AUTRE", description="Dossier B", assigned_organization=self.org
        )
        self.client.force_authenticate(self.admin)
        self.client.get(f"/api/admin/reports/{self.report.pk}/")
        self.client.get(f"/api/admin/reports/{other.pk}/")

        response = self.client.get(f"/api/admin/access-logs/?report={self.report.pk}")
        self.assertEqual(response.status_code, 200)
        rows = response.data["results"]
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["report"], self.report.pk)
        self.assertEqual(rows[0]["tracking_code"], self.report.tracking_code)
