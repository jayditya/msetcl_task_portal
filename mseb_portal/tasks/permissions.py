from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsProjectCreator(BasePermission):
    """
    Safe methods (GET, HEAD, OPTIONS) are allowed for any authenticated user.
    Unsafe methods (PUT, PATCH, DELETE) are restricted to the project creator.
    """

    message = "Only the project creator may modify or delete this project."

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        return obj.created_by == request.user


class IsTaskCreator(BasePermission):
    """Only the user who created/assigned the task may delete it."""

    message = "Only the task creator may perform this action."

    def has_object_permission(self, request, view, obj):
        return obj.created_by == request.user


class IsTaskAssignee(BasePermission):
    """Only the user the task is assigned to."""

    message = "Only the assigned employee may perform this action."

    def has_object_permission(self, request, view, obj):
        return obj.assigned_to == request.user


class IsTaskCreatorOrAssignee(BasePermission):
    """
    Either the task creator (manager) or the assigned employee may update a task.
    The serializer enforces which *fields* each role may change.
    """

    message = "You must be the task creator or the assigned employee."

    def has_object_permission(self, request, view, obj):
        user = request.user
        return obj.created_by == user or obj.assigned_to == user
