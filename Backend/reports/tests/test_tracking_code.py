"""Code de suivi : réessai en cas de collision concurrente."""
from unittest.mock import patch

from django.test import TestCase

from ..models import Report


class TrackingCodeCollisionTests(TestCase):
    def test_save_retries_on_integrity_error(self):
        # Un rapport possède déjà le code que le générateur va produire en premier.
        Report.objects.create(
            tracking_code="MVG-AAAA-AAAA", category="AUTRE", description="existant"
        )
        # Le générateur est patché : son contrôle exists() est court-circuité, la
        # collision est donc réellement levée par la contrainte unique en base.
        with patch(
            "reports.models.generate_tracking_code",
            side_effect=["MVG-AAAA-AAAA", "MVG-BBBB-BBBB"],
        ):
            nouveau = Report.objects.create(category="AUTRE", description="nouveau")

        self.assertEqual(nouveau.tracking_code, "MVG-BBBB-BBBB")
        self.assertTrue(Report.objects.filter(tracking_code="MVG-BBBB-BBBB").exists())
