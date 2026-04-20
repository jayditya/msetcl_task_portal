from rest_framework import serializers

from .models import Project, Status, Task, get_allowed_transitions


# ── Project serializers ───────────────────────────────────────────────────────

class ProjectSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(
        source="created_by.full_name", read_only=True
    )
    created_by_employee_id = serializers.CharField(
        source="created_by.employee_id", read_only=True
    )
    task_count = serializers.IntegerField(
        source="tasks.count", read_only=True
    )

    class Meta:
        model  = Project
        fields = [
            "id",
            "title",
            "description",
            "start_date",
            "end_date",
            "department",
            "created_by",
            "created_by_name",
            "created_by_employee_id",
            "task_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_by", "created_at", "updated_at"]

    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end   = attrs.get("end_date",   getattr(self.instance, "end_date",   None))
        if start and end and end < start:
            raise serializers.ValidationError(
                {"end_date": "end_date must be on or after start_date."}
            )
        return attrs


# ── Task serializers ──────────────────────────────────────────────────────────

class TaskSerializer(serializers.ModelSerializer):
    """
    Read-heavy output serializer.
    Includes human-readable labels and the list of transitions the
    current user is allowed to make on this task.
    """

    project_title            = serializers.CharField(source="project.title",            read_only=True)
    assigned_to_name         = serializers.CharField(source="assigned_to.full_name",    read_only=True)
    assigned_to_employee_id  = serializers.CharField(source="assigned_to.employee_id",  read_only=True)
    created_by_name          = serializers.CharField(source="created_by.full_name",     read_only=True)
    created_by_employee_id   = serializers.CharField(source="created_by.employee_id",   read_only=True)
    priority_display         = serializers.CharField(source="get_priority_display",      read_only=True)
    status_display           = serializers.CharField(source="get_status_display",        read_only=True)
    # Tells the front-end exactly which status values this user may submit next.
    allowed_transitions      = serializers.SerializerMethodField()

    class Meta:
        model  = Task
        fields = [
            "id",
            "project",
            "project_title",
            "title",
            "description",
            "assigned_to",
            "assigned_to_name",
            "assigned_to_employee_id",
            "created_by",
            "created_by_name",
            "created_by_employee_id",
            "priority",
            "priority_display",
            "status",
            "status_display",
            "allowed_transitions",
            "due_date",
            "attachment",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields

    def get_allowed_transitions(self, obj):
        request = self.context.get("request")
        if request:
            return get_allowed_transitions(obj.status, request.user, obj)
        return []


class TaskWriteSerializer(serializers.ModelSerializer):
    """
    Write serializer used for both creating and updating tasks.

    Status-transition rules
    ───────────────────────
    Assignee  : Todo → In-Progress → Awaiting-Verification
    Creator   : Awaiting-Verification → Completed (approve)
                Awaiting-Verification → In-Progress (reject / reopen)
                In-Progress → Todo (revert)
    Terminal  : Completed — no further transitions allowed.
    """

    class Meta:
        model  = Task
        fields = [
            "id",
            "project",
            "title",
            "description",
            "assigned_to",
            "priority",
            "status",
            "due_date",
            "attachment",
        ]
        read_only_fields = ["id"]

    # ── field-level permission guards on update ───────────────────────────

    def _is_creator(self):
        return (
            self.instance is not None
            and self.context["request"].user == self.instance.created_by
        )

    def _is_assignee(self):
        return (
            self.instance is not None
            and self.context["request"].user == self.instance.assigned_to
        )

    # ── object-level validation ───────────────────────────────────────────

    def validate(self, attrs):
        request = self.context.get("request")

        # ── status-transition gate ────────────────────────────────────────
        if self.instance and "status" in attrs:
            new_status = attrs["status"]
            old_status = self.instance.status

            if new_status != old_status:
                allowed = get_allowed_transitions(old_status, request.user, self.instance)

                if new_status not in allowed:
                    readable_allowed = allowed if allowed else ["none — task is in a terminal state or you lack permission"]
                    raise serializers.ValidationError(
                        {
                            "status": (
                                f"Invalid transition: '{old_status}' → '{new_status}'. "
                                f"Permitted next status(es) for you: {readable_allowed}."
                            )
                        }
                    )

        # ── assignee-only guard: block metadata edits by non-creators ─────
        # Assignees may only change 'status' and 'attachment'.
        if self.instance and self._is_assignee() and not self._is_creator():
            protected = {"project", "title", "description", "assigned_to", "priority", "due_date"}
            changed   = set(attrs.keys()) & protected
            if changed:
                raise serializers.ValidationError(
                    {field: "Assigned employees may not modify this field." for field in changed}
                )

        return attrs

    def to_representation(self, instance):
        """Return the full read representation after a write operation."""
        return TaskSerializer(instance, context=self.context).data
