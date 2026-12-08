"""Journal des consultations : qui a consulté quel dossier ou preuve."""
from __future__ import annotations

from .models import AccessLog, Evidence, Report


def log_access(
    request,
    action: str,
    report: Report | None,
    evidence: Evidence | None = None,
) -> AccessLog | None:
    """Enregistre une consultation. Ne fait jamais échouer la requête."""
    user = getattr(request, "user", None)
    if user is None or not user.is_authenticated:
        return None
    ip = request.META.get("REMOTE_ADDR") or None
    return AccessLog.objects.create(
        user=user,
        report=report,
        evidence=evidence,
        action=action,
        ip=ip,
    )
