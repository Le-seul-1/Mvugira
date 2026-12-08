from rest_framework.permissions import BasePermission


class IsAssignedPartner(BasePermission):
    """Autorise un partenaire uniquement sur les signalements de son organisation."""

    message = "Ce signalement n'est pas assigné à votre organisation."

    def has_object_permission(self, request, view, obj) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_partner
            and user.organization_id
            and obj.assigned_organization_id == user.organization_id
        )
