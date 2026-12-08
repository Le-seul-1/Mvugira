from django.contrib.auth.models import AbstractUser
from django.core.exceptions import ValidationError
from django.db import models


class PartnerOrganization(models.Model):
    """Organisation partenaire habilitée à traiter des signalements.

    L'étanchéité entre partenaires repose sur cette entité : un utilisateur
    ``PARTNER`` est rattaché à une seule organisation et ne voit que les
    signalements assignés à celle-ci.
    """

    class Kind(models.TextChoices):
        NGO = "NGO", "ONG / association"
        POLICE = "POLICE", "Police / justice"
        HEALTH = "HEALTH", "Santé / psychosocial"
        LEGAL = "LEGAL", "Juridique"
        OTHER = "OTHER", "Autre"

    name = models.CharField("nom", max_length=180, unique=True)
    kind = models.CharField(
        "type", max_length=20, choices=Kind.choices, default=Kind.NGO
    )
    description = models.TextField("description", blank=True)
    contact_email = models.EmailField("email de contact", blank=True)
    contact_phone = models.CharField("téléphone de contact", max_length=40, blank=True)
    province = models.CharField("province", max_length=80, blank=True)
    is_active = models.BooleanField("active", default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "organisation partenaire"
        verbose_name_plural = "organisations partenaires"
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class User(AbstractUser):
    """Utilisateur Mvugira avec contrôle d'accès basé sur les rôles (RBAC)."""

    class Role(models.TextChoices):
        ADMIN_MVUGIRA = "ADMIN_MVUGIRA", "Équipe Mvugira"
        PARTNER = "PARTNER", "Partenaire"
        BENEFICIARY = "BENEFICIARY", "Bénéficiaire"

    role = models.CharField(
        "rôle", max_length=20, choices=Role.choices, default=Role.BENEFICIARY
    )
    full_name = models.CharField("nom complet", max_length=180, blank=True)
    phone = models.CharField("téléphone", max_length=40, blank=True)
    organization = models.ForeignKey(
        PartnerOrganization,
        verbose_name="organisation",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="members",
    )

    class Meta:
        verbose_name = "utilisateur"
        verbose_name_plural = "utilisateurs"

    def clean(self) -> None:
        super().clean()
        if self.role == self.Role.PARTNER and not self.organization_id:
            raise ValidationError(
                {"organization": "Un compte partenaire doit être rattaché à une organisation."}
            )

    @property
    def is_admin_mvugira(self) -> bool:
        return self.is_superuser or self.role == self.Role.ADMIN_MVUGIRA

    @property
    def is_partner(self) -> bool:
        return self.role == self.Role.PARTNER

    def __str__(self) -> str:
        return self.full_name or self.username
