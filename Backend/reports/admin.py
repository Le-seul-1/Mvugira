from django.contrib import admin

from .models import Evidence, Report, ReportStatusHistory


class EvidenceInline(admin.TabularInline):
    model = Evidence
    extra = 0
    readonly_fields = ("media_type", "original_name", "size", "metadata_stripped", "created_at")


class ReportStatusHistoryInline(admin.TabularInline):
    model = ReportStatusHistory
    extra = 0
    readonly_fields = ("from_status", "to_status", "changed_by", "created_at")


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = (
        "tracking_code",
        "status",
        "sector",
        "category",
        "is_anonymous",
        "assigned_organization",
        "created_at",
    )
    list_filter = ("status", "sector", "category", "is_anonymous", "assigned_organization")
    search_fields = ("tracking_code", "description", "category")
    # Identité en lecture seule : si une mauvaise clé est déployée, la valeur
    # lue est vide, et un enregistrement depuis l'admin l'écraserait.
    readonly_fields = (
        "tracking_code",
        "reporter_name",
        "reporter_contact",
        "created_at",
        "updated_at",
    )
    inlines = [EvidenceInline, ReportStatusHistoryInline]
