from django.db.models import Count
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.generics import CreateAPIView, RetrieveAPIView
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from accounts.permissions import IsAdminMvugira, IsPartner

from .audit import log_access
from .models import AccessLog, Report, ReportStatusHistory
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


class PublicReportTrackView(RetrieveAPIView):
    """Suivi anonyme par code — ne divulgue aucune donnée personnelle."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = PublicTrackingSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "tracking"
    queryset = (
        Report.objects.select_related("assigned_organization")
        .prefetch_related("history")
    )

    def get_object(self):
        code = self.kwargs["tracking_code"].strip().upper()
        return get_object_or_404(self.get_queryset(), tracking_code=code)


class AdminReportViewSet(viewsets.ReadOnlyModelViewSet):
    """Vue globale des signalements pour l'équipe Mvugira."""

    permission_classes = [IsAdminMvugira]
    queryset = (
        Report.objects.select_related("assigned_organization", "assigned_by", "reporter")
        .prefetch_related("evidences", "history")
    )
    search_fields = ["tracking_code", "description", "category", "reporter_name"]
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
    def assign(self, request, pk=None):
        """Assigne / transfère un signalement à une organisation partenaire."""
        report = self.get_object()
        serializer = ReportAssignSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        organization = serializer.validated_data["organization"]
        previous_status = report.status
        report.assigned_organization = organization
        report.assigned_by = request.user
        report.assigned_at = timezone.now()
        if report.status == Report.Status.RECEIVED:
            report.status = Report.Status.IN_PROGRESS
        report.save(
            update_fields=[
                "assigned_organization",
                "assigned_by",
                "assigned_at",
                "status",
                "updated_at",
            ]
        )
        ReportStatusHistory.objects.create(
            report=report,
            from_status=previous_status,
            to_status=report.status,
            note=serializer.validated_data.get("note", ""),
            is_internal=False,
            changed_by=request.user,
        )
        # On recharge l'instance : le prefetch_related de la liste est obsolète.
        report = (
            Report.objects.select_related("assigned_organization", "assigned_by", "reporter")
            .prefetch_related("evidences", "history")
            .get(pk=report.pk)
        )
        return Response(
            AdminReportDetailSerializer(report, context={"request": request}).data
        )


class PartnerReportViewSet(viewsets.ReadOnlyModelViewSet):
    """Signalements assignés à l'organisation du partenaire connecté.

    Le filtrage par organisation dans ``get_queryset`` garantit l'étanchéité :
    un partenaire reçoit un 404 pour tout signalement d'une autre organisation.
    """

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
        log_access(request, AccessLog.Action.VIEW_REPORT, report)
        serializer = self.get_serializer(report)
        return Response(serializer.data)

    @action(detail=True, methods=["post"], url_path="status")
    def update_status(self, request, pk=None):
        """Met à jour le statut de prise en charge avec une note interne."""
        report = self.get_object()
        serializer = ReportStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        previous_status = report.status
        report.status = serializer.validated_data["status"]
        report.save(update_fields=["status", "updated_at"])
        ReportStatusHistory.objects.create(
            report=report,
            from_status=previous_status,
            to_status=report.status,
            note=serializer.validated_data.get("note", ""),
            is_internal=False,
            changed_by=request.user,
        )
        report = (
            Report.objects.select_related("assigned_organization")
            .prefetch_related("evidences", "history")
            .get(pk=report.pk)
        )
        return Response(
            PartnerReportSerializer(report, context={"request": request}).data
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
