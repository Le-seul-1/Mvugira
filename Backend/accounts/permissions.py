from rest_framework.permissions import BasePermission


class IsAdminMvugira(BasePermission):
    """Réservé à l'équipe Mvugira (ou aux superusers)."""

    message = "Action réservée à l'équipe Mvugira."

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(user and user.is_authenticated and user.is_admin_mvugira)


class IsPartner(BasePermission):
    """Réservé aux comptes partenaires actifs et rattachés à une organisation."""

    message = "Action réservée aux organisations partenaires."

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_partner
            and user.organization_id
            and user.organization
            and user.organization.is_active
        )


class IsAdminOrPartner(BasePermission):
    message = "Action réservée à l'équipe Mvugira ou aux partenaires."

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(user and user.is_authenticated and (user.is_admin_mvugira or user.is_partner))
