"""Règles métier des statuts de signalement (cahier §2.2)."""
from __future__ import annotations

from django.utils import timezone

from .models import Report, ReportStatusHistory


class TransitionError(ValueError):
    """Transition de statut refusée ; le message est prêt à afficher."""


# Transitions autorisées pour un partenaire (l'admin n'est pas bridé).
PARTNER_TRANSITIONS: dict[str, set[str]] = {
    Report.Status.RECEIVED: {Report.Status.IN_PROGRESS},
    Report.Status.IN_PROGRESS: {Report.Status.REFERRED, Report.Status.CLOSED},
    Report.Status.REFERRED: {Report.Status.CLOSED},
    Report.Status.CLOSED: set(),
}


def _author_organization(user):
    return user.organization if getattr(user, "is_partner", False) else None


def record_event(
    report: Report,
    user,
    *,
    to_status: str | None = None,
    note: str = "",
    public_message: str = "",
) -> ReportStatusHistory:
    """Historise un changement de statut ou une note/message.

    - ``to_status`` absent ou égal au statut courant : simple note, il faut au
      moins ``note`` ou ``public_message``.
    - Un partenaire est bridé par ``PARTNER_TRANSITIONS``.
    - Un passage à ``CLOSED`` exige une note et renseigne ``closed_at``.
    """
    note = (note or "").strip()
    public_message = (public_message or "").strip()

    if to_status is None or to_status == report.status:
        if not note and not public_message:
            raise TransitionError("Ajoutez une note ou un message.")
        status_changed = False
    else:
        status_changed = True
        if getattr(user, "is_partner", False):
            if to_status not in PARTNER_TRANSITIONS.get(report.status, set()):
                raise TransitionError("Ce changement de statut n'est pas autorisé.")
        if to_status == Report.Status.CLOSED and not note:
            raise TransitionError("Une note est requise pour clôturer un dossier.")

    previous_status = report.status
    update_fields = ["updated_at"]
    if status_changed:
        report.status = to_status
        update_fields.append("status")
        if to_status == Report.Status.CLOSED:
            report.closed_at = timezone.now()
            update_fields.append("closed_at")
    report.save(update_fields=update_fields)

    return ReportStatusHistory.objects.create(
        report=report,
        from_status=previous_status,
        to_status=report.status,
        note=note,
        public_message=public_message,
        author_organization=_author_organization(user),
        changed_by=user,
    )


def reopen(report: Report, admin_user, note: str) -> ReportStatusHistory:
    """Rouvre un dossier clôturé (admin uniquement) : CLOSED → IN_PROGRESS."""
    note = (note or "").strip()
    if report.status != Report.Status.CLOSED:
        raise TransitionError("Seul un dossier clôturé peut être rouvert.")
    if not note:
        raise TransitionError("Une note est requise pour rouvrir un dossier.")

    previous_status = report.status
    report.status = Report.Status.IN_PROGRESS
    report.closed_at = None
    report.save(update_fields=["status", "closed_at", "updated_at"])
    return ReportStatusHistory.objects.create(
        report=report,
        from_status=previous_status,
        to_status=report.status,
        note=note,
        author_organization=None,
        changed_by=admin_user,
    )
