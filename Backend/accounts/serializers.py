from django.contrib.auth import get_user_model
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import PartnerOrganization

User = get_user_model()


class PartnerOrganizationSerializer(serializers.ModelSerializer):
    members_count = serializers.SerializerMethodField()

    class Meta:
        model = PartnerOrganization
        fields = [
            "id",
            "name",
            "kind",
            "description",
            "contact_email",
            "contact_phone",
            "province",
            "is_active",
            "members_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "members_count"]

    def get_members_count(self, obj: PartnerOrganization) -> int:
        return obj.members.count()


class UserSerializer(serializers.ModelSerializer):
    organization_name = serializers.CharField(
        source="organization.name", read_only=True, default=None
    )
    is_admin_mvugira = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "full_name",
            "phone",
            "role",
            "organization",
            "organization_name",
            "is_active",
            "is_staff",
            "is_admin_mvugira",
            "date_joined",
        ]
        read_only_fields = ["id", "is_staff", "date_joined"]

    def validate(self, attrs):
        # Règle valable aussi en modification partielle (PATCH).
        role = attrs.get("role", getattr(self.instance, "role", None))
        organization = attrs.get(
            "organization", getattr(self.instance, "organization", None)
        )
        if role == User.Role.PARTNER and not organization:
            raise serializers.ValidationError(
                {"organization": "Un compte partenaire doit être rattaché à une organisation."}
            )
        return attrs


class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=10)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "full_name",
            "phone",
            "role",
            "organization",
            "password",
        ]
        read_only_fields = ["id"]

    def validate(self, attrs):
        role = attrs.get("role")
        if role == User.Role.PARTNER and not attrs.get("organization"):
            raise serializers.ValidationError(
                {"organization": "Un compte partenaire doit être rattaché à une organisation."}
            )
        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class MvugiraTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Ajoute le rôle et le profil utilisateur à la réponse JWT."""

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data
