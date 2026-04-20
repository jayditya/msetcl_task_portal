import re

from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.core.exceptions import ValidationError
from django.db import models

from .managers import CustomUserManager


def validate_employee_id(value):
    """Enforce the MSETCL-NNNNN format for employee IDs."""
    pattern = r"^MSETCL-\d{5}$"
    if not re.match(pattern, value):
        raise ValidationError(
            "employee_id must follow the format 'MSETCL-NNNNN' (e.g. MSETCL-12345)."
        )


class Designation(models.TextChoices):
    SE  = "SE",  "Superintending Engineer"
    EE  = "EE",  "Executive Engineer"
    AEE = "AEE", "Assistant Executive Engineer"
    AE  = "AE",  "Assistant Engineer"
    JE  = "JE",  "Junior Engineer"


class Department(models.TextChoices):
    CIVIL        = "Civil",        "Civil"
    ELECTRICAL   = "Electrical",   "Electrical"
    TRANSMISSION = "Transmission", "Transmission"
    HR           = "HR",           "Human Resources"
    IT           = "IT",           "Information Technology"
    FINANCE      = "Finance",      "Finance"


class CustomUser(AbstractBaseUser, PermissionsMixin):
    # ── core identity ──────────────────────────────────────────────────────
    username     = models.CharField(max_length=150, unique=True)
    email        = models.EmailField(unique=True)
    full_name    = models.CharField(max_length=255)
    phone_number = models.CharField(max_length=15, blank=True)

    # ── organisational identity ────────────────────────────────────────────
    employee_id = models.CharField(
        max_length=20,
        unique=True,
        validators=[validate_employee_id],
        help_text="Format: MSETCL-NNNNN  (e.g. MSETCL-12345)",
    )
    designation = models.CharField(
        max_length=10,
        choices=Designation.choices,
        blank=True,
    )
    department = models.CharField(
        max_length=50,
        choices=Department.choices,
        blank=True,
    )

    # Self-referencing FK — an AE reports to an EE, an EE reports to an SE …
    reporting_manager = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="subordinates",
        help_text="Direct reporting manager of this employee.",
    )

    # ── Django internals ───────────────────────────────────────────────────
    is_active   = models.BooleanField(default=True)
    is_staff    = models.BooleanField(default=False)
    date_joined = models.DateTimeField(auto_now_add=True)

    objects = CustomUserManager()

    # Django uses USERNAME_FIELD as the login identifier.
    USERNAME_FIELD  = "username"
    # createsuperuser will additionally prompt for these.
    REQUIRED_FIELDS = ["email", "employee_id", "full_name"]

    class Meta:
        verbose_name        = "Employee"
        verbose_name_plural = "Employees"
        ordering            = ["employee_id"]

    def __str__(self):
        return f"{self.employee_id} — {self.full_name} ({self.get_designation_display()})"
