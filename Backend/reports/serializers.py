from pathlib import Path

from django.conf import settings
from django.core.files.storage import default_storage
from django.db import transaction
from django.urls import reverse
from rest_framework import serializers

from accounts.models import PartnerOrganization

from .evidence import RejectedEvidence, sanitize
from .models import AccessLog, Evidence, Report, ReportStatusHistory

MAX_EVIDENCES = 10


class EvidenceSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = Evidence
        fields = [
            "id",
            "media_type",
            "original_name",
            "size",
            "metadata_stripped",
            "url",
            "created_at",
        ]

    def get_url(self, obj: Evidence) -> str | None:
        prefix = self.context.get("evidence_url_prefix")
        if not obj.file or not prefix:
            return None
        return reverse(
            f"{prefix}-report-download-evidence",
            kwargs={"pk": obj.report_id, "public_id": obj.public_id},
        )


class ReportStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ReportStatusHistory
        fields = [
            "id",
            "from_status",
            "to_status",
            "note",
            "public_message",
            "changed_by_name",
            "created_at",
        ]

    def get_changed_by_name(self, obj: ReportStatusHistory) -> str | None:
        if not obj.changed_by:
            return None
        return obj.changed_by.full_name or obj.changed_by.username


class PublicReportCreateSerializer(serializers.ModelSerializer):
    """Création d'un signalement par un bénéficiaire, avec ou sans compte."""

    evidences = serializers.ListField(
        child=serializers.FileField(allow_empty_file=False),
        write_only=True,
        required=False,
    )

    class Meta:
        model = Report
        fields = [
            "is_anonymous",
            "reporter_name",
            "reporter_contact",
            "consent_to_contact",
            "sector",
            "category",
            "description",
            "province",
            "commune",
            "evidences",
        ]
        extra_kwargs = {
            "description": {"max_length": 5000},
            "reporter_name": {"required": False, "allow_blank": True},
            "reporter_contact": {"required": False, "allow_blank": True},
        }

    def validate_evidences(self, files):
        if len(files) > MAX_EVIDENCES:
            raise serializers.ValidationError(
                f"Vous pouvez joindre au maximum {MAX_EVIDENCES} fichiers."
            )
        for uploaded in files:
            if uploaded.size > settings.EVIDENCE_MAX_SIZE:
                limit_mb = settings.EVIDENCE_MAX_SIZE // (1024 * 1024)
                raise serializers.ValidationError(
                    f"Le fichier « {uploaded.name} » dépasse la taille maximale de {limit_mb} Mo."
                )
        return files

    def validate(self, attrs):
        if attrs.get("is_anonymous", True):
            # Anonymat strict : ni nom ni contact ne peuvent être transmis.
            for field in ("reporter_name", "reporter_contact"):
                if (attrs.get(field) or "").strip():
                    raise serializers.ValidationError(
                        {field: "Le mode anonyme n'autorise ni nom ni contact."}
                    )
        elif not (attrs.get("reporter_name") or "").strip():
            raise serializers.ValidationError(
                {"reporter_name": "Indiquez votre nom ou choisissez le mode anonyme."}
            )
        return attrs

    def create(self, validated_data):
        files = validated_data.pop("evidences", [])
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user is not None and not user.is_authenticated:
            user = None

        is_anonymous = validated_data.pop("is_anonymous", True)
        reporter_name = (validated_data.pop("reporter_name", "") or "").strip()
        reporter_contact = (validated_data.pop("reporter_contact", "") or "").strip()
        consent = bool(validated_data.pop("consent_to_contact", False)) and bool(reporter_contact)

        saved_files: list[str] = []
        try:
            # Tout ou rien : si une preuve est refusée, aucun rapport n'est créé.
            with transaction.atomic():
                report = Report.objects.create(
                    reporter=user,
                    is_anonymous=is_anonymous,
                    reporter_name="" if is_anonymous else reporter_name,
                    reporter_contact=reporter_contact if consent else "",
                    consent_to_contact=consent,
                    **validated_data,
                )

                for uploaded in files:
                    try:
                        cleaned, media_type, mime = sanitize(uploaded)
                    except RejectedEvidence as exc:
                        raise serializers.ValidationError({"evidences": str(exc)}) from exc
                    evidence = Evidence(
                        report=report,
                        original_name=Path(uploaded.name).name,
                        media_type=media_type,
                        mime=mime,
                        metadata_stripped=True,
                    )
                    evidence.file.save(cleaned.name, cleaned, save=False)
                    saved_files.append(evidence.file.name)
                    evidence.size = evidence.file.size
                    evidence.save()

                ReportStatusHistory.objects.create(
                    report=report,
                    from_status="",
                    to_status=Report.Status.RECEIVED,
                )
        except Exception:
            # Les fichiers écrits sur le disque ne sont pas annulés par la
            # transaction base : on les supprime nous-mêmes.
            for name in saved_files:
                default_storage.delete(name)
            raise
        return report


class PublicTrackingSerializer(serializers.ModelSerializer):
    """Vue publique d'un signalement à partir du code de suivi.

    Ne renvoie ni identité, ni description, ni notes internes.
    """

    history = serializers.SerializerMethodField()
    assigned_organization_name = serializers.SerializerMethodField()

    class Meta:
        model = Report
        fields = [
            "tracking_code",
            "status",
            "sector",
            "category",
            "province",
            "commune",
            "assigned_organization_name",
            "created_at",
            "updated_at",
            "history",
        ]

    def get_history(self, obj: Report) -> list[dict]:
        # On ne montre au public que les changements de statut et les messages
        # destinés à la victime : jamais les notes internes.
        return [
            {"status": item.to_status, "at": item.created_at}
            for item in obj.history.order_by("created_at")
            if item.public_message or item.from_status != item.to_status
        ]

    def get_assigned_organization_name(self, obj: Report) -> str | None:
        return obj.assigned_organization.name if obj.assigned_organization else None


class AdminReportListSerializer(serializers.ModelSerializer):
    assigned_organization_name = serializers.CharField(
        source="assigned_organization.name", read_only=True, default=None
    )

    class Meta:
        model = Report
        fields = [
            "id",
            "tracking_code",
            "status",
            "sector",
            "category",
            "province",
            "commune",
            "is_anonymous",
            "assigned_organization",
            "assigned_organization_name",
            "created_at",
            "updated_at",
        ]


class AdminReportDetailSerializer(AdminReportListSerializer):
    evidences = EvidenceSerializer(many=True, read_only=True)
    history = ReportStatusHistorySerializer(many=True, read_only=True)
    assigned_by_name = serializers.SerializerMethodField()

    class Meta(AdminReportListSerializer.Meta):
        fields = AdminReportListSerializer.Meta.fields + [
            "description",
            "reporter_name",
            "reporter_contact",
            "consent_to_contact",
            "assigned_by_name",
            "assigned_at",
            "evidences",
            "history",
        ]

    def get_assigned_by_name(self, obj: Report) -> str | None:
        if not obj.assigned_by:
            return None
        return obj.assigned_by.full_name or obj.assigned_by.username


class PartnerReportSerializer(serializers.ModelSerializer):
    evidences = EvidenceSerializer(many=True, read_only=True)
    history = serializers.SerializerMethodField()
    reporter_name = serializers.SerializerMethodField()
    reporter_contact = serializers.SerializerMethodField()

    class Meta:
        model = Report
        fields = [
            "id",
            "tracking_code",
            "status",
            "sector",
            "category",
            "description",
            "province",
            "commune",
            "is_anonymous",
            "reporter_name",
            "reporter_contact",
            "evidences",
            "history",
            "assigned_at",
            "created_at",
            "updated_at",
        ]

    def get_reporter_name(self, obj: Report) -> str | None:
        if obj.is_anonymous:
            return None
        return obj.reporter_name or None

    def get_history(self, obj: Report) -> list[dict]:
        """Historique visible d'un partenaire.

        Tout est visible (statuts, dates), sauf la ``note`` d'une autre
        organisation : elle est renvoyée à ``null``. Les notes de l'admin
        (sans organisation d'auteur) restent lisibles.
        """
        request = self.context.get("request")
        reader_org_id = getattr(getattr(request, "user", None), "organization_id", None)
        entries = []
        for item in obj.history.all():
            entry = ReportStatusHistorySerializer(item, context=self.context).data
            if item.author_organization_id and item.author_organization_id != reader_org_id:
                entry["note"] = None
            entries.append(entry)
        return entries

    def get_reporter_contact(self, obj: Report) -> str | None:
        # Le contact n'est partagé que si la personne a explicitement consenti.
        if not obj.consent_to_contact:
            return None
        return obj.reporter_contact or None


class AccessLogSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    tracking_code = serializers.CharField(
        source="report.tracking_code", read_only=True, default=None
    )

    class Meta:
        model = AccessLog
        fields = [
            "id",
            "user",
            "user_name",
            "report",
            "tracking_code",
            "evidence",
            "action",
            "ip",
            "created_at",
        ]

    def get_user_name(self, obj: AccessLog) -> str:
        return obj.user.full_name or obj.user.username


class ReportAssignSerializer(serializers.Serializer):
    organization = serializers.PrimaryKeyRelatedField(
        queryset=PartnerOrganization.objects.filter(is_active=True)
    )
    note = serializers.CharField(required=False, allow_blank=True, max_length=2000)


class ReportStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Report.Status.choices, required=False)
    note = serializers.CharField(required=False, allow_blank=True, max_length=2000)
    public_message = serializers.CharField(required=False, allow_blank=True, max_length=2000)
