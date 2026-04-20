from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import CustomUser


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    """
    Admin configuration for the CustomUser model.

    Key additions over Django's default UserAdmin:
      • employee_id and designation shown in the change-list
      • employee_id, designation, department, and reporting_manager in the
        "Organisational Info" fieldset
      • employee_id added to search_fields and list_filter
    """

    # ── change-list columns ────────────────────────────────────────────────
    list_display = (
        "employee_id",
        "full_name",
        "designation",
        "department",
        "email",
        "is_active",
        "is_staff",
    )
    list_filter  = ("designation", "department", "is_active", "is_staff")
    search_fields = ("employee_id", "username", "full_name", "email")
    ordering      = ("employee_id",)

    # ── detail/edit fieldsets ──────────────────────────────────────────────
    fieldsets = (
        (
            "Login Credentials",
            {
                "fields": ("username", "password"),
            },
        ),
        (
            "Personal Info",
            {
                "fields": ("full_name", "email", "phone_number"),
            },
        ),
        (
            "Organisational Info",
            {
                "fields": (
                    "employee_id",
                    "designation",
                    "department",
                    "reporting_manager",
                ),
            },
        ),
        (
            "Permissions",
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                ),
            },
        ),
        (
            "Important Dates",
            {
                "fields": ("last_login", "date_joined"),
            },
        ),
    )

    # ── add-user fieldsets (used on the "Add employee" form) ──────────────
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": (
                    "username",
                    "email",
                    "full_name",
                    "phone_number",
                    "employee_id",
                    "designation",
                    "department",
                    "reporting_manager",
                    "password1",
                    "password2",
                ),
            },
        ),
    )

    # date_joined is auto-set; make it read-only to avoid form errors.
    readonly_fields = ("date_joined",)
