from django.contrib.auth import get_user_model
from rest_framework import status, viewsets
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from . import lockout
from .cookies import REFRESH_COOKIE, clear_refresh_cookie, set_refresh_cookie
from .models import PartnerOrganization
from .permissions import IsAdminMvugira
from .serializers import (
    MvugiraTokenObtainPairSerializer,
    PartnerOrganizationSerializer,
    UserCreateSerializer,
    UserSerializer,
)

User = get_user_model()


class MvugiraTokenObtainPairView(TokenObtainPairView):
    """Connexion : jeton d'accès dans le corps, renouvellement en cookie."""

    serializer_class = MvugiraTokenObtainPairSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request, *args, **kwargs):
        username = str(request.data.get("username", ""))
        if lockout.is_locked(username):
            return Response(
                {"detail": "Trop de tentatives. Réessayez dans 15 minutes."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        try:
            response = super().post(request, *args, **kwargs)
        except AuthenticationFailed:
            lockout.register_failure(username)
            raise
        lockout.reset(username)
        refresh = response.data.pop("refresh")
        set_refresh_cookie(response, refresh)
        return response


class MvugiraTokenRefreshView(TokenRefreshView):
    """Renouvelle l'accès à partir du cookie (rotation du jeton)."""

    def post(self, request, *args, **kwargs):
        token = request.COOKIES.get(REFRESH_COOKIE)
        if not token:
            return Response(
                {"detail": "Jeton de renouvellement absent."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        serializer = self.get_serializer(data={"refresh": token})
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError:
            return Response(
                {"detail": "Jeton invalide ou expiré."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        data = serializer.validated_data
        response = Response({"access": data["access"]})
        if data.get("refresh"):
            set_refresh_cookie(response, data["refresh"])
        return response


class LogoutView(APIView):
    """Déconnexion : met le jeton de renouvellement sur liste noire et efface le cookie."""

    permission_classes = [AllowAny]

    def post(self, request):
        token = request.COOKIES.get(REFRESH_COOKIE)
        if token:
            try:
                RefreshToken(token).blacklist()
            except TokenError:
                pass  # jeton déjà invalide : la déconnexion reste idempotente
        response = Response(status=status.HTTP_204_NO_CONTENT)
        clear_refresh_cookie(response)
        return response


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class PartnerOrganizationViewSet(viewsets.ModelViewSet):
    """CRUD des organisations partenaires — équipe Mvugira uniquement."""

    queryset = PartnerOrganization.objects.all()
    serializer_class = PartnerOrganizationSerializer
    permission_classes = [IsAdminMvugira]
    search_fields = ["name", "description", "province"]
    ordering_fields = ["name", "created_at"]


class UserViewSet(viewsets.ModelViewSet):
    """Gestion des comptes (équipe Mvugira, partenaires) — admin uniquement."""

    queryset = User.objects.select_related("organization").order_by("username")
    permission_classes = [IsAdminMvugira]
    search_fields = ["username", "email", "full_name"]
    ordering_fields = ["username", "date_joined", "role"]

    def get_serializer_class(self):
        if self.action == "create":
            return UserCreateSerializer
        return UserSerializer
