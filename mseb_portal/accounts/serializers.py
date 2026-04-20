from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import CustomUser


class UserSerializer(serializers.ModelSerializer):
    """
    Read-only profile serializer.
    Returned after a successful registration or when fetching a profile.
    """

    designation_display = serializers.CharField(
        source="get_designation_display", read_only=True
    )
    department_display = serializers.CharField(
        source="get_department_display", read_only=True
    )
    reporting_manager_name = serializers.SerializerMethodField()

    class Meta:
        model  = CustomUser
        fields = [
            "id",
            "username",
            "email",
            "full_name",
            "phone_number",
            "employee_id",
            "designation",
            "designation_display",
            "department",
            "department_display",
            "reporting_manager",
            "reporting_manager_name",
            "date_joined",
            "is_active",
        ]
        read_only_fields = fields  # profile endpoint is read-only via this serializer

    def get_reporting_manager_name(self, obj):
        if obj.reporting_manager:
            return obj.reporting_manager.full_name
        return None


class RegisterSerializer(serializers.ModelSerializer):
    """
    Write serializer used during employee onboarding.
    Accepts password + password_confirm for safe creation.
    """

    password         = serializers.CharField(
        write_only=True, required=True, validators=[validate_password]
    )
    password_confirm = serializers.CharField(write_only=True, required=True)

    class Meta:
        model  = CustomUser
        fields = [
            "username",
            "email",
            "full_name",
            "phone_number",
            "employee_id",
            "designation",
            "department",
            "reporting_manager",
            "password",
            "password_confirm",
        ]
        extra_kwargs = {
            "phone_number":      {"required": False},
            "designation":       {"required": False},
            "department":        {"required": False},
            "reporting_manager": {"required": False},
        }

    # ── validation ────────────────────────────────────────────────────────

    def validate(self, attrs):
        if attrs["password"] != attrs.pop("password_confirm"):
            raise serializers.ValidationError(
                {"password_confirm": "Passwords do not match."}
            )
        return attrs

    # ── creation ──────────────────────────────────────────────────────────

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = CustomUser(**validated_data)
        user.set_password(password)
        user.save()
        return user
