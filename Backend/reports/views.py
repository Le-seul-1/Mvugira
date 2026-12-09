from django.db import transaction
from django.db.models import Count
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404
from django.utils import timezone
from pathlib import Path
import uuid
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.generics import CreateAPIView
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from accounts.permissions import IsAdminMvugira, IsPartner

from . import workflow
from .audit import log_access
from .notifications import notify_assignment
from .models import AccessLog, Report
from .permissions import IsAssignedPartner
from .serializers import (
    AccessLogSerializer,
    AdminReportDetailSerializer,
    AdminReportListSerializer,
    PartnerReportSerializer,
    PublicReportCreateSerializer,
    PublicTrackingSerializer,
    ReportAssignSerializer,
    ReportStatusUpdateSerializer,
)


class PublicReportCreateView(CreateAPIView):
    """Création d'un signalement — accessible sans compte."""

    permission_classes = [AllowAny]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    serializer_class = PublicReportCreateSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "reports"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        report = serializer.save()
        return Response(
            PublicTrackingSerializer(report).data,
            status=201,
        )


class PublicReportTrackView(APIView):
    """Suivi anonyme par code (POST) — ne divulgue aucune donnée personnelle."""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "tracking"

    def post(self, request):
        code = str(request.data.get("tracking_code", "")).strip().upper()
        if not code:
            raise Http404
        report = get_object_or_404(
            Report.objects.select_related("assigned_organization").prefetch_related("history"),
            tracking_code=code,
        )
        return Response(PublicTrackingSerializer(report).data)


class EvidenceDownloadMixin:
    """Action commune de téléchargement d'une preuve (admin et partenaire).

    ``get_object()`` applique déjà le cloisonnement : un partenaire d'une autre
    organisation reçoit 404 avant tout enregistrement dans le journal.
    """

    evidence_url_prefix: str = ""

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["evidence_url_prefix"] = self.evidence_url_prefix
        return context

    @action(detail=True, url_path=r"evidence/(?P<public_id>[0-9a-f-]{36})")
    def download_evidence(self, request, pk=None, public_id=None):
        report = self.get_object()
        try:
            public_id = str(uuid.UUID(public_id))
        except ValueError as exc:
            raise Http404 from exc
        evidence = get_object_or_404(report.evidences.all(), public_id=public_id)
        log_access(request, AccessLog.Action.DOWNLOAD_EVIDENCE, report, evidence)

        position = (
            report.evidences.filter(created_at__lt=evidence.created_at).count() + 1
        )
        extension = Path(evidence.file.name).suffix.lstrip(".") or "bin"
        response = FileResponse(
            evidence.file.open("rb"),
            as_attachment=True,
            filename=f"preuve-{position}.{extension}",
            content_type=evidence.mime or "application/octet-stream",
        )
        response["X-Content-Type-Options"] = "nosniff"
        response["Cache-Control"] = "no-store"
        return response


class AdminReportViewSet(EvidenceDownloadMixin, viewsets.ReadOnlyModelViewSet):
    """Vue globale des signalements pour l'équipe Mvugira."""

    evidence_url_prefix = "admin"
    permission_classes = [IsAdminMvugira]
    queryset = (
        Report.objects.select_related("assigned_organization", "assigned_by", "reporter")
        .prefetch_related("evidences", "history")
    )
    search_fields = ["tracking_code", "description", "category"]
    ordering_fields = ["created_at", "updated_at", "status"]
    ordering = ["-created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        status_param = self.request.query_params.get("status")
        if status_param:
            queryset = queryset.filter(status=status_param)
        organization = self.request.query_params.get("organization")
        if organization:
            queryset = queryset.filter(assigned_organization_id=organization)
        if self.request.query_params.get("unassigned") == "1":
            queryset = queryset.filter(assigned_organization__isnull=True)
        return queryset

    def get_serializer_class(self):
        if self.action == "retrieve":
            return AdminReportDetailSerializer
        return AdminReportListSerializer

    def retrieve(self, request, *args, **kwargs):
        report = self.get_object()
        log_access(request, AccessLog.Action.VIEW_REPORT, report)
        serializer = self.get_serializer(report)
        return Response(serializer.data)

    @action(detail=True, methods=["post"])
    def reopen(self, request, pk=None):
        """Rouvre un dossier clôturé (réservé à l'équipe Mvugira)."""
        report = self.get_object()
        try:
            workflow.reopen(report, request.user, request.data.get("note", ""))
        except workflow.TransitionError as exc:
            raise ValidationError({"note": [str(exc)]}) from exc
        report.refresh_from_db()
        return Response(
            AdminReportDetailSerializer(
                report, context={"request": request, "evidence_url_prefix": "admin"}
            ).data
        )

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def assign(self, request, pk=None):
        """Assigne / transfère un signalement à une organisation partenaire."""
        report = self.get_object()
        serializer = ReportAssignSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        organization = serializer.validated_data["organization"]
        note = serializer.validated_data.get("note", "")
        report.assigned_organization = organization
        report.assigned_by = request.user
        report.assigned_at = timezone.now()
        report.partner_seen_at = None
        report.save(
            update_fields=[
                "assigned_organization",
                "assigned_by",
                "assigned_at",
                "partner_seen_at",
                "updated_at",
            ]
        )
        target_status = (
            Report.Status.IN_PROGRESS if report.status == Report.Status.RECEIVED else None
        )
        if target_status is None and not note.strip():
            # Un transfert sans changement de statut reste historisé.
            note = f"Dossier transféré à {organization.name}."
        workflow.record_event(report, request.user, to_status=target_status, note=note)
        # L'e-mail ne doit partir que si l'assignation est bien enregistrée.
        transaction.on_commit(lambda: notify_assignment(organization))
        # On recharge l'instance : le prefetch_related de la liste est obsolète.
        report = (
            Report.objects.select_related("assigned_organization", "assigned_by", "reporter")
            .prefetch_related("evidences", "history")
            .get(pk=report.pk)
        )
        return Response(
            AdminReportDetailSerializer(
                report, context={"request": request, "evidence_url_prefix": "admin"}
            ).data
        )


class PartnerReportViewSet(EvidenceDownloadMixin, viewsets.ReadOnlyModelViewSet):
    """Signalements assignés à l'organisation du partenaire connecté.

    Le filtrage par organisation dans ``get_queryset`` garantit l'étanchéité :
    un partenaire reçoit un 404 pour tout signalement d'une autre organisation.
    """

    evidence_url_prefix = "partner"
    permission_classes = [IsPartner, IsAssignedPartner]
    serializer_class = PartnerReportSerializer
    search_fields = ["tracking_code", "description", "category"]
    ordering_fields = ["created_at", "updated_at", "status"]
    ordering = ["-created_at"]

    def get_queryset(self):
        organization = self.request.user.organization
        queryset = (
            Report.objects.filter(assigned_organization=organization)
            .select_related("assigned_organization")
            .prefetch_related("evidences", "history")
        )
        status_param = self.request.query_params.get("status")
        if status_param:
            queryset = queryset.filter(status=status_param)
        return queryset

    def retrieve(self, request, *args, **kwargs):
        report = self.get_object()
        if report.partner_seen_at is None:
            report.partner_seen_at = timezone.now()
            report.save(update_fields=["partner_seen_at"])
        log_access(request, AccessLog.Action.VIEW_REPORT, report)
        serializer = self.get_serializer(report)
        return Response(serializer.data)

    @action(detail=True, methods=["post"], url_path="status")
    def update_status(self, request, pk=None):
        """Met à jour le statut de prise en charge avec une note interne."""
        report = self.get_object()
        serializer = ReportStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            workflow.record_event(
                report,
                request.user,
                to_status=data.get("status"),
                note=data.get("note", ""),
                public_message=data.get("public_message", ""),
            )
        except workflow.TransitionError as exc:
            raise ValidationError({"status": [str(exc)]}) from exc
        report = (
            Report.objects.select_related("assigned_organization")
            .prefetch_related("evidences", "history")
            .get(pk=report.pk)
        )
        return Response(
            PartnerReportSerializer(
                report, context={"request": request, "evidence_url_prefix": "partner"}
            ).data
        )


class AccessLogViewSet(viewsets.ReadOnlyModelViewSet):
    """Journal des consultations, réservé à l'équipe Mvugira."""

    permission_classes = [IsAdminMvugira]
    serializer_class = AccessLogSerializer
    queryset = AccessLog.objects.select_related("user", "report", "evidence")

    def get_queryset(self):
        queryset = super().get_queryset()
        report = self.request.query_params.get("report")
        if report:
            queryset = queryset.filter(report_id=report)
        user = self.request.query_params.get("user")
        if user:
            queryset = queryset.filter(user_id=user)
        return queryset


class PartnerStatsView(APIView):
    """Compteur de dossiers non vus et répartition par statut (son organisation)."""

    permission_classes = [IsPartner]

    def get(self, request):
        organization = request.user.organization
        queryset = Report.objects.filter(assigned_organization=organization)
        by_status = {
            row["status"]: row["total"]
            for row in queryset.values("status").annotate(total=Count("id"))
        }
        return Response(
            {
                "unseen": queryset.filter(partner_seen_at__isnull=True).count(),
                "by_status": by_status,
            }
        )


class AdminStatsView(APIView):
    """Compteurs pour le tableau de bord Mvugira."""

    permission_classes = [IsAdminMvugira]

    def get(self, request):
        by_status = {
            row["status"]: row["total"]
            for row in Report.objects.values("status").annotate(total=Count("id"))
        }
        return Response(
            {
                "total": Report.objects.count(),
                "unassigned": Report.objects.filter(
                    assigned_organization__isnull=True
                ).count(),
                "by_status": by_status,
            }
        )
