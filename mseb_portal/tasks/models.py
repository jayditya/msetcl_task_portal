from django.conf import settings
from django.db import models

from accounts.models import Department


# ── choice enums ──────────────────────────────────────────────────────────────

class Priority(models.TextChoices):
    LOW    = "Low",    "Low"
    MEDIUM = "Medium", "Medium"
    HIGH   = "High",   "High"
    URGENT = "Urgent", "Urgent"


class Status(models.TextChoices):
    TODO                  = "Todo",                  "Todo"
    IN_PROGRESS           = "In-Progress",           "In Progress"
    AWAITING_VERIFICATION = "Awaiting-Verification", "Awaiting Verification"
    COMPLETED             = "Completed",             "Completed"


# ── status-transition rules ───────────────────────────────────────────────────
#
# Key  : current status
# Value: dict mapping actor role → list of allowed next statuses
#
# assignee  = the user the task is assigned to
# creator   = the user who created / assigned the task (the manager)

TRANSITION_MAP = {
    Status.TODO: {
        "assignee": [Status.IN_PROGRESS],
    },
    Status.IN_PROGRESS: {
        "assignee": [Status.AWAITING_VERIFICATION],
        "creator":  [Status.TODO],              # manager can revert to Todo
    },
    Status.AWAITING_VERIFICATION: {
        "creator": [Status.COMPLETED, Status.IN_PROGRESS],  # approve or reject
    },
    Status.COMPLETED: {},  # terminal — no further transitions
}


def get_allowed_transitions(current_status, user, task):
    """Return the list of statuses *user* may move *task* into from *current_status*."""
    role_map = TRANSITION_MAP.get(current_status, {})
    allowed = []
    if user == task.assigned_to:
        allowed += role_map.get("assignee", [])
    if user == task.created_by:
        allowed += role_map.get("creator", [])
    return list(set(allowed))  # deduplicate if user is both creator and assignee


# ── helpers ───────────────────────────────────────────────────────────────────

def task_attachment_path(instance, filename):
    """Organise uploads under  media/tasks/<task_pk>/<filename>."""
    return f"tasks/{instance.pk or 'new'}/{filename}"


# ── models ────────────────────────────────────────────────────────────────────

class Project(models.Model):
    title       = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    start_date  = models.DateField()
    end_date    = models.DateField()
    department  = models.CharField(
        max_length=50,
        choices=Department.choices,
        help_text="Department responsible for this project.",
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_projects",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} ({self.department})"


class Task(models.Model):
    project     = models.ForeignKey(
        Project, on_delete=models.CASCADE, related_name="tasks"
    )
    title       = models.CharField(max_length=200)
    description = models.TextField(blank=True)

    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="assigned_tasks",
    )
    created_by  = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_tasks",
    )

    priority = models.CharField(
        max_length=10,
        choices=Priority.choices,
        default=Priority.MEDIUM,
    )
    status = models.CharField(
        max_length=30,
        choices=Status.choices,
        default=Status.TODO,
    )
    due_date   = models.DateField(null=True, blank=True)
    attachment = models.FileField(
        upload_to=task_attachment_path,
        null=True,
        blank=True,
        help_text="Upload site photos or PDF reports (any file type accepted).",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return (
            f"[{self.priority}] {self.title} "
            f"→ {self.assigned_to.full_name} ({self.status})"
        )
