"""Notifications e-mail neutres (aucun détail du dossier)."""
from __future__ import annotations

import logging

from django.core.mail import send_mail

logger = logging.getLogger(__name__)

ASSIGNMENT_SUBJECT = "Mvugira — nouveau dossier assigné"
ASSIGNMENT_BODY = (
    "Un nouveau dossier a été assigné à votre organisation. "
    "Connectez-vous à votre espace Mvugira pour le consulter."
)


def notify_assignment(organization) -> None:
    """Prévient les membres d'une organisation, sans jamais citer le dossier."""
    recipients = set()
    if organization.contact_email:
        recipients.add(organization.contact_email)
    for user in organization.members.filter(is_active=True):
        if user.email:
            recipients.add(user.email)
    if not recipients:
        return
    try:
        send_mail(
            ASSIGNMENT_SUBJECT,
            ASSIGNMENT_BODY,
            None,
            sorted(recipients),
            fail_silently=False,
        )
    except Exception as exc:  # SMTP en panne : l'assignation ne doit pas échouer
        logger.warning(
            "Échec de l'envoi de la notification d'assignation (%s).", type(exc).__name__
        )
