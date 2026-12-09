"""Modèles du domaine « signalement d'abus et de VBG ».

Aucune notion de corruption ici : seuls les abus et violences basées sur le
genre (harcèlement, violences physiques/sexuelles/psychologiques, abus de
pouvoir, discrimination…) sont couverts.
"""
from pathlib import Path
import uuid

from django.conf import settings
from django.db import IntegrityError, models, transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver
from django.utils import timezone

from accounts.models import PartnerOrganization

from .fields import EncryptedTextField
from .services import generate_tracking_code


def evidence_upload_to(instance: "Evidence", filename: str) -> str:
    """Chemin opaque : ni nom d'origine ni code de suivi sur le disque."""
    extension = Path(filename).suffix.lower().lstrip(".")
    now = timezone.now()
    return f"evidence/{now:%Y}/{now:%m}/{uuid.uuid4().hex}.{extension}"


class Report(models.Model):
    class Status(models.TextChoices):
        RECEIVED = "RECEIVED", "Reçu"
        IN_PROGRESS = "IN_PROGRESS", "En cours"
        REFERRED = "REFERRED", "Orienté"
        CLOSED = "CLOSED", "Clôturé"

    class Sector(models.TextChoices):
        SCHOOL = "SCHOOL", "Milieu scolaire"
        ACADEMIC = "ACADEMIC", "Milieu académique"
        PROFESSIONAL = "PROFESSIONAL", "Milieu professionnel"
        RELIGIOUS = "RELIGIOUS", "Milieu religieux"
        COMMUNITY = "COMMUNITY", "Communauté"
        OTHER = "OTHER", "Autre"

    class Category(models.TextChoices):
        """Types de VBG, liste fermée (cahier des charges §2.1)."""

        HARCELEMENT = "HARCELEMENT", "Harcèlement"
        VIOLENCE_PHYSIQUE = "VIOLENCE_PHYSIQUE", "Violence physique"
        VIOLENCE_SEXUELLE = "VIOLENCE_SEXUELLE", "Violence sexuelle"
        VIOLENCE_PSYCHOLOGIQUE = "VIOLENCE_PSYCHOLOGIQUE", "Violence psychologique"
        VIOLENCE_ECONOMIQUE = "VIOLENCE_ECONOMIQUE", "Violence économique"
        ABUS_DE_POUVOIR = "ABUS_DE_POUVOIR", "Abus de pouvoir"
        MARIAGE_FORCE_PRECOCE = "MARIAGE_FORCE_PRECOCE", "Mariage forcé / précoce"
        AUTRE = "AUTRE", "Autre"

    tracking_code = models.CharField(
        "code de suivi", max_length=20, unique=True, editable=False, db_index=True
    )

    # Identité (facultative) — un signalement peut être totalement anonyme.
    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="compte signalant",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reports",
    )
    is_anonymous = models.BooleanField("anonyme", default=True)
    reporter_name = EncryptedTextField("nom du signalant", blank=True)
    reporter_contact = EncryptedTextField("contact du signalant", blank=True)
    consent_to_contact = models.BooleanField("accepte d'être recontacté", default=False)

    sector = models.CharField(
        "milieu", max_length=20, choices=Sector.choices, default=Sector.OTHER
    )
    category = models.CharField(
        "catégorie", max_length=30, choices=Category.choices
    )
    description = models.TextField("description")
    province = models.CharField("province", max_length=80, blank=True)
    commune = models.CharField("commune", max_length=80, blank=True)

    status = models.CharField(
        "statut", max_length=20, choices=Status.choices, default=Status.RECEIVED
    )
    assigned_organization = models.ForeignKey(
        PartnerOrganization,
        verbose_name="organisation assignée",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="assigned_reports",
    )
    assigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="assigné par",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="assigned_reports",
    )
    assigned_at = models.DateTimeField("assigné le", null=True, blank=True)
    partner_seen_at = models.DateTimeField("vu par le partenaire le", null=True, blank=True)
    closed_at = models.DateTimeField("clôturé le", null=True, blank=True)
    purged_at = models.DateTimeField("purgé le", null=True, blank=True)

    created_at = models.DateTimeField("créé le", auto_now_add=True)
    updated_at = models.DateTimeField("modifié le", auto_now=True)

    class Meta:
        verbose_name = "signalement"
        verbose_name_plural = "signalements"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status"]),
            models.Index(fields=["assigned_organization"]),
            models.Index(fields=["created_at"]),
        ]

    def save(self, *args, **kwargs):
        if self.tracking_code:
            return super().save(*args, **kwargs)
        # Course concurrente possible : la contrainte unique est le garde-fou,
        # on régénère le code (jusqu'à 5 fois) si l'insertion entre en collision.
        for attempt in range(5):
            self.tracking_code = generate_tracking_code()
            try:
                with transaction.atomic():
                    return super().save(*args, **kwargs)
            except IntegrityError:
                # Ne retenter que si c'est bien le code de suivi qui entre en
                # collision ; toute autre contrainte doit remonter tout de suite.
                collision = Report.objects.filter(tracking_code=self.tracking_code).exists()
                if attempt == 4 or not collision:
                    raise
                self.pk = None
                self.tracking_code = ""
        raise RuntimeError("unreachable")

    def __str__(self) -> str:
        return f"{self.tracking_code} — {self.get_status_display()}"


class Evidence(models.Model):
    class MediaType(models.TextChoices):
        IMAGE = "IMAGE", "Image"
        VIDEO = "VIDEO", "Vidéo"
        AUDIO = "AUDIO", "Audio"

    public_id = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    report = models.ForeignKey(
        Report, verbose_name="signalement", on_delete=models.CASCADE, related_name="evidences"
    )
    file = models.FileField("fichier", upload_to=evidence_upload_to)
    media_type = models.CharField(
        "type de média", max_length=20, choices=MediaType.choices, default=MediaType.IMAGE
    )
    mime = models.CharField("type MIME", max_length=50, blank=True)
    original_name = models.CharField("nom d'origine", max_length=255, blank=True)
    size = models.PositiveBigIntegerField("taille (octets)", default=0)
    metadata_stripped = models.BooleanField("métadonnées nettoyées", default=False)
    created_at = models.DateTimeField("ajouté le", auto_now_add=True)

    class Meta:
        verbose_name = "preuve"
        verbose_name_plural = "preuves"
        ordering = ["created_at"]

    def __str__(self) -> str:
        return f"{self.original_name or self.file.name} ({self.get_media_type_display()})"


@receiver(post_delete, sender=Evidence)
def delete_evidence_file(sender, instance: Evidence, **kwargs) -> None:
    """Supprime le fichier sur le disque quand la ligne de preuve disparaît."""
    if instance.file:
        instance.file.delete(save=False)


class ReportStatusHistory(models.Model):
    """Journal d'évolution d'un signalement.

    ``note`` est une note interne (jamais publique) ; ``public_message`` est le
    message destiné à la victime, affiché via son code de suivi.
    """

    report = models.ForeignKey(
        Report, verbose_name="signalement", on_delete=models.CASCADE, related_name="history"
    )
    from_status = models.CharField("ancien statut", max_length=20, blank=True)
    to_status = models.CharField("nouveau statut", max_length=20, choices=Report.Status.choices)
    note = models.TextField("note interne", blank=True)
    public_message = models.TextField("message à la victime", blank=True)
    author_organization = models.ForeignKey(
        PartnerOrganization,
        verbose_name="organisation de l'auteur",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="status_changes",
    )
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="modifié par",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="status_changes",
    )
    created_at = models.DateTimeField("créé le", auto_now_add=True)

    class Meta:
        verbose_name = "historique de statut"
        verbose_name_plural = "historiques de statut"
        ordering = ["created_at"]

    def __str__(self) -> str:
        return f"{self.report.tracking_code}: {self.from_status or '—'} → {self.to_status}"


class AccessLog(models.Model):
    """Trace de consultation d'un dossier ou d'une preuve (cahier §4)."""

    class Action(models.TextChoices):
        VIEW_REPORT = "VIEW_REPORT", "Consultation d'un dossier"
        DOWNLOAD_EVIDENCE = "DOWNLOAD_EVIDENCE", "Téléchargement d'une preuve"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="utilisateur",
        on_delete=models.PROTECT,
        related_name="access_logs",
    )
    report = models.ForeignKey(
        Report,
        verbose_name="signalement",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="access_logs",
    )
    evidence = models.ForeignKey(
        Evidence,
        verbose_name="preuve",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="access_logs",
    )
    action = models.CharField("action", max_length=30, choices=Action.choices)
    ip = models.GenericIPAddressField("adresse IP", null=True, blank=True)
    created_at = models.DateTimeField("créé le", auto_now_add=True)

    class Meta:
        verbose_name = "consultation"
        verbose_name_plural = "consultations"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["report"]),
            models.Index(fields=["user"]),
            models.Index(fields=["created_at"]),
        ]

    def __str__(self) -> str:
        return f"{self.user} a consulté {self.report_id or self.evidence_id} ({self.action})"
