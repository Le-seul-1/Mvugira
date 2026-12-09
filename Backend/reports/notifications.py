"""Notifications e-mail neutres (aucun détail du dossier)."""
from __future__ import annotations

import logging

from django.core.mail import EmailMessage, get_connection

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
    # Un e-mail par destinataire (personne ne voit l'adresse des autres),
    # envoyés sur une seule connexion SMTP : un serveur bloqué ne coûte
    # qu'un seul délai d'attente (EMAIL_TIMEOUT).
    try:
        connection = get_connection(fail_silently=False)
        messages = [
            EmailMessage(ASSIGNMENT_SUBJECT, ASSIGNMENT_BODY, None, [recipient])
            for recipient in sorted(recipients)
        ]
        connection.send_messages(messages)
    except Exception as exc:  # SMTP en panne : l'assignation ne doit pas échouer
        logger.warning(
            "Échec de l'envoi de la notification d'assignation (%s).", type(exc).__name__
        )
