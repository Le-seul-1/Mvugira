"""Effacement des données identifiantes après la durée de conservation (cahier §2.5)."""
from __future__ import annotations

from datetime import timedelta

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db.models import Q
from django.utils import timezone

from reports.models import Report


class Command(BaseCommand):
    help = (
        "Efface les preuves et les données identifiantes des dossiers clôturés "
        "depuis plus de RETENTION_DAYS jours, en conservant les données anonymes."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run", action="store_true", help="Affiche le nombre sans rien modifier."
        )

    def handle(self, *args, **options):
        cutoff = timezone.now() - timedelta(days=settings.RETENTION_DAYS)
        queryset = Report.objects.filter(
            # closed_at peut manquer sur d'anciens dossiers : repli sur updated_at.
            Q(closed_at__lte=cutoff) | Q(closed_at__isnull=True, updated_at__lte=cutoff),
            status=Report.Status.CLOSED,
            purged_at__isnull=True,
        ).prefetch_related("evidences")
        dry_run = options["dry_run"]

        count = 0
        for report in queryset:
            count += 1
            if dry_run:
                continue
            for evidence in report.evidences.all():
                evidence.file.delete(save=False)
                evidence.delete()
            report.reporter_name = ""
            report.reporter_contact = ""
            report.description = ""
            report.commune = ""
            report.purged_at = timezone.now()
            report.save(
                update_fields=[
                    "reporter_name",
                    "reporter_contact",
                    "description",
                    "commune",
                    "purged_at",
                    "updated_at",
                ]
            )
            report.history.update(note="", public_message="")

        # On n'affiche qu'un nombre : jamais les codes de suivi.
        self.stdout.write(f"{count} dossier(s) purgé(s).")
