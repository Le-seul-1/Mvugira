from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import PartnerOrganization, User


@admin.register(PartnerOrganization)
class PartnerOrganizationAdmin(admin.ModelAdmin):
    list_display = ("name", "kind", "province", "is_active", "created_at")
    list_filter = ("kind", "is_active", "province")
    search_fields = ("name", "description", "contact_email")


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "full_name", "role", "organization", "is_active")
    list_filter = ("role", "is_active", "organization")
    search_fields = ("username", "email", "full_name", "phone")
    fieldsets = BaseUserAdmin.fieldsets + (
        (
            "Mvugira",
            {"fields": ("role", "full_name", "phone", "organization")},
        ),
    )
