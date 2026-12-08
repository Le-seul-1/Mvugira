from django.contrib.auth import get_user_model
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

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
    serializer_class = MvugiraTokenObtainPairSerializer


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
