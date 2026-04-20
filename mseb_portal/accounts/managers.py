from django.contrib.auth.models import BaseUserManager


class CustomUserManager(BaseUserManager):
    """
    Manager for the CustomUser model.
    Both employee_id and email are required for all user types.
    """

    def _create_user(self, username, email, employee_id, password, **extra_fields):
        if not username:
            raise ValueError("The username field is required.")
        if not email:
            raise ValueError("The email field is required.")
        if not employee_id:
            raise ValueError("The employee_id field is required.")

        email = self.normalize_email(email)
        user = self.model(
            username=username,
            email=email,
            employee_id=employee_id,
            **extra_fields,
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, username, email, employee_id, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_user(username, email, employee_id, password, **extra_fields)

    def create_superuser(self, username, email, employee_id, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self._create_user(username, email, employee_id, password, **extra_fields)
