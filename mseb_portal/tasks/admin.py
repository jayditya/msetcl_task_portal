from django.contrib import admin

from .models import Project, Task


class TaskInline(admin.TabularInline):
    """Show tasks directly inside a project's admin change page."""

    model          = Task
    extra          = 0
    show_change_link = True
    fields         = ("title", "assigned_to", "priority", "status", "due_date")
    readonly_fields = ("status",)


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display  = ("title", "department", "created_by", "start_date", "end_date", "created_at")
    list_filter   = ("department",)
    search_fields = ("title", "created_by__full_name", "created_by__employee_id")
    ordering      = ("-created_at",)
    inlines       = [TaskInline]
    readonly_fields = ("created_at", "updated_at")

    fieldsets = (
        (
            "Project Details",
            {
                "fields": ("title", "description", "department"),
            },
        ),
        (
            "Timeline",
            {
                "fields": ("start_date", "end_date"),
            },
        ),
        (
            "Ownership",
            {
                "fields": ("created_by", "created_at", "updated_at"),
            },
        ),
    )


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display  = (
        "title",
        "project",
        "assigned_to",
        "created_by",
        "priority",
        "status",
        "due_date",
    )
    list_filter   = ("status", "priority", "project__department")
    search_fields = (
        "title",
        "assigned_to__full_name",
        "assigned_to__employee_id",
        "created_by__full_name",
        "project__title",
    )
    ordering      = ("-created_at",)
    readonly_fields = ("created_at", "updated_at")

    fieldsets = (
        (
            "Task Info",
            {
                "fields": ("project", "title", "description"),
            },
        ),
        (
            "Assignment",
            {
                "fields": ("assigned_to", "created_by", "due_date"),
            },
        ),
        (
            "Status & Priority",
            {
                "fields": ("priority", "status"),
            },
        ),
        (
            "Attachment",
            {
                "fields": ("attachment",),
            },
        ),
        (
            "Timestamps",
            {
                "fields": ("created_at", "updated_at"),
                "classes": ("collapse",),
            },
        ),
    )
