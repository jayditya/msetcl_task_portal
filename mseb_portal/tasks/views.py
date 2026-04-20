from django.contrib.auth import get_user_model
from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Priority, Project, Status, Task
from .permissions import IsProjectCreator, IsTaskCreator, IsTaskCreatorOrAssignee
from .serializers import ProjectSerializer, TaskSerializer, TaskWriteSerializer


# ── module-level helper ───────────────────────────────────────────────────────

def get_subordinate_ids(user):
    """
    Breadth-first traversal of the reporting_manager tree.

    Returns a set of PKs for ALL direct and indirect subordinates of `user`.
    The caller's own PK is NOT included — add it explicitly when needed.

    Complexity: O(N) where N is the number of employees under this user.
    Safe for small-to-medium organisations; uses only value queries to
    minimise memory overhead.
    """
    User  = get_user_model()
    found = set()
    queue = list(
        User.objects.filter(reporting_manager=user).values_list("pk", flat=True)
    )
    while queue:
        pk = queue.pop()
        if pk in found:
            continue          # guard against accidental cycles
        found.add(pk)
        queue.extend(
            User.objects.filter(reporting_manager_id=pk).values_list("pk", flat=True)
        )
    return found


# ── helpers shared across actions ────────────────────────────────────────────

def _apply_list_filters(qs, query_params):
    """Apply the standard ?status= / ?priority= / ?project= query params."""
    if s := query_params.get("status"):
        qs = qs.filter(status=s)
    if p := query_params.get("priority"):
        qs = qs.filter(priority=p)
    if proj := query_params.get("project"):
        qs = qs.filter(project_id=proj)
    return qs


def _division_queryset(user):
    """
    Return the full (unfiltered) Task queryset visible to `user` based on
    their role, used to compute the Division Overview aggregates.

    SE         → all tasks whose project belongs to the user's department.
    EE/AEE/AE  → all tasks where assigned_to or created_by is within the
                 user's reporting chain (inclusive of the user themselves).
    JE / other → only the user's own tasks (assigned or created).
    """
    designation = user.designation

    if designation == "SE":
        return Task.objects.filter(project__department=user.department)

    if designation in ("EE", "AEE", "AE"):
        sub_ids = get_subordinate_ids(user)
        sub_ids.add(user.pk)
        return Task.objects.filter(
            Q(assigned_to__in=sub_ids) | Q(created_by__in=sub_ids)
        ).distinct()

    # JE / blank designation — personal scope only
    return Task.objects.filter(Q(assigned_to=user) | Q(created_by=user))


# ─────────────────────────────────────────────────────────────────────────────


class ProjectViewSet(viewsets.ModelViewSet):
    """
    CRUD for Projects.

    List   : shows projects the user created or has tasks on.
    Create : any authenticated user; created_by is set automatically.
    Update / Delete : restricted to the project creator.

    Query parameters
    ─────────────────
    ?department=Electrical   filter by department
    """

    serializer_class   = ProjectSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        # All users see projects in their own department PLUS any project they
        # personally created or have a task on (covers cross-department assignments).
        qs = Project.objects.filter(
            Q(department=user.department) |
            Q(created_by=user) |
            Q(tasks__assigned_to=user) |
            Q(tasks__created_by=user)
        ).distinct().select_related("created_by")

        dept = self.request.query_params.get("department")
        if dept:
            qs = qs.filter(department=dept)
        return qs

    def get_permissions(self):
        if self.action in ("update", "partial_update", "destroy"):
            return [IsAuthenticated(), IsProjectCreator()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class TaskViewSet(viewsets.ModelViewSet):
    """
    CRUD for Tasks  +  two manager/employee-specific list actions.

    Visibility rules (get_queryset)
    ────────────────────────────────────────────────────────────────────────
    SE         All tasks whose project belongs to the SE's department.
    EE/AEE/AE  All tasks where assigned_to OR created_by falls anywhere
               within their reporting chain (inclusive of themselves).
               The chain is resolved with a BFS traversal of the
               reporting_manager tree — no raw SQL needed.
    JE / other Only tasks the user is assigned to OR created themselves.

    Custom actions
    ────────────────────────────────────────────────────────────────────────
    GET /api/tasks/tasks/my-tasks/        Tasks assigned to me.
    GET /api/tasks/tasks/assigned-by-me/  Tasks I created + division overview.

    Query params (all list-type endpoints)
    ────────────────────────────────────────────────────────────────────────
    ?status=In-Progress
    ?priority=High
    ?project=<id>

    Status-transition rules (enforced in TaskWriteSerializer)
    ────────────────────────────────────────────────────────────────────────
    Assignee  :  Todo → In-Progress → Awaiting-Verification
    Creator   :  Awaiting-Verification → Completed  (approve)
                 Awaiting-Verification → In-Progress (reject)
                 In-Progress → Todo                  (revert)
    """

    permission_classes = [IsAuthenticated]
    parser_classes     = [JSONParser, MultiPartParser, FormParser]

    # ── queryset & serializer ─────────────────────────────────────────────

    def get_queryset(self):
        user        = self.request.user
        designation = user.designation   # 'SE' | 'EE' | 'AEE' | 'AE' | 'JE' | ''

        # ── SE: department-wide view ──────────────────────────────────────
        if designation == "SE":
            # All tasks whose parent project belongs to this SE's department.
            # This gives the broadest possible read-only overview.
            qs = Task.objects.filter(project__department=user.department)

        # ── EE / AEE / AE: recursive reporting-chain view ─────────────────
        elif designation in ("EE", "AEE", "AE"):
            # Collect all subordinates (direct + indirect) via BFS, then add
            # the manager themselves so their own tasks are also visible.
            sub_ids = get_subordinate_ids(user)
            sub_ids.add(user.pk)
            qs = Task.objects.filter(
                Q(assigned_to__in=sub_ids) | Q(created_by__in=sub_ids)
            )

        # ── JE / no designation: personal view (original behaviour) ───────
        else:
            qs = Task.objects.filter(
                Q(assigned_to=user) | Q(created_by=user)
            )

        qs = qs.select_related("project", "assigned_to", "created_by").distinct()
        return _apply_list_filters(qs, self.request.query_params)

    def get_serializer_class(self):
        """Use the read serializer for safe methods; the write serializer otherwise."""
        if self.action in ("list", "retrieve", "my_tasks", "assigned_by_me", "department_overview"):
            return TaskSerializer
        return TaskWriteSerializer

    def get_permissions(self):
        # update / partial_update — creator or assignee only
        if self.action in ("update", "partial_update"):
            return [IsAuthenticated(), IsTaskCreatorOrAssignee()]
        # destroy — task creator only
        if self.action == "destroy":
            return [IsAuthenticated(), IsTaskCreator()]
        # list, retrieve, create — any authenticated user
        return [IsAuthenticated()]

    # ── standard write helpers ────────────────────────────────────────────

    def perform_create(self, serializer):
        # Any authenticated user may create a task; created_by is set to the
        # current user automatically so it cannot be forged from the request body.
        serializer.save(created_by=self.request.user)

    # ── custom list actions ───────────────────────────────────────────────

    @action(detail=False, methods=["get"], url_path="my-tasks")
    def my_tasks(self, request):
        """
        GET /api/tasks/tasks/my-tasks/

        Returns every task assigned to the currently authenticated user,
        optionally filtered by ?status= or ?priority= or ?project=.
        This endpoint is designation-agnostic — always personal scope.
        """
        qs = Task.objects.filter(assigned_to=request.user).select_related(
            "project", "assigned_to", "created_by"
        )
        qs = _apply_list_filters(qs, request.query_params)
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=["get"], url_path="department-overview")
    def department_overview(self, request):
        """
        GET /api/tasks/tasks/department-overview/

        Returns the full set of tasks visible to this user based on their
        designation (department-wide for SE; reporting-chain for EE/AEE/AE;
        personal for JE), together with unfiltered aggregate stats.

        Intended as the primary data source for senior-officer dashboards.

        Response shape
        ──────────────
        {
          "division_overview": {
              "total_tasks"       : <int>,
              "by_status"         : { "Todo": n, … },
              "by_priority"       : { "Low": n, … },
              "subordinate_count" : <int>
          },
          "tasks": [ … ]    ← filtered by ?status / ?priority / ?project
        }
        """
        user = request.user

        # Unfiltered division scope — used for aggregate counts only
        div_qs = _division_queryset(user)

        if user.designation == "SE":
            subordinate_count = (
                get_user_model()
                .objects.filter(department=user.department)
                .exclude(pk=user.pk)
                .count()
            )
        elif user.designation in ("EE", "AEE", "AE"):
            subordinate_count = len(get_subordinate_ids(user))
        else:
            subordinate_count = 0

        division_overview = {
            "total_tasks":      div_qs.count(),
            "by_status":        {s.value: div_qs.filter(status=s.value).count()   for s in Status},
            "by_priority":      {p.value: div_qs.filter(priority=p.value).count() for p in Priority},
            "subordinate_count": subordinate_count,
        }

        # Filtered task list for the table
        task_qs = _apply_list_filters(
            div_qs.select_related("project", "assigned_to", "created_by").distinct(),
            request.query_params,
        )
        serializer = self.get_serializer(task_qs, many=True)
        return Response({
            "division_overview": division_overview,
            "tasks":             serializer.data,
        })

    @action(detail=False, methods=["get"], url_path="assigned-by-me")
    def assigned_by_me(self, request):
        """
        GET /api/tasks/tasks/assigned-by-me/

        Returns:
          summary          — status counts for tasks the current user personally
                             created (respects ?status/?priority/?project filters).
          division_overview — unfiltered aggregate counts across the user's full
                             reporting scope (department for SE; subordinate chain
                             for EE/AEE/AE; personal scope for JE).
          tasks            — serialised task list (filtered).

        Division overview shape
        ───────────────────────
        {
          "total_tasks"       : <int>,
          "by_status"         : { "Todo": n, "In-Progress": n, … },
          "by_priority"       : { "Low": n, "Medium": n, "High": n, "Urgent": n },
          "subordinate_count" : <int>   # 0 for SE (dept-based) and JE
        }
        """
        user = request.user

        # ── tasks I directly created (filterable by query params) ─────────
        my_qs = Task.objects.filter(created_by=user).select_related(
            "project", "assigned_to", "created_by"
        )
        my_qs = _apply_list_filters(my_qs, request.query_params)

        # Personal status counts — reflects active filters.
        summary = {s.value: my_qs.filter(status=s.value).count() for s in Status}

        # ── division / reporting-chain overview (unfiltered) ──────────────
        div_qs = _division_queryset(user)

        if user.designation == "SE":
            subordinate_count = (
                get_user_model()
                .objects.filter(department=user.department)
                .exclude(pk=user.pk)
                .count()
            )
        elif user.designation in ("EE", "AEE", "AE"):
            subordinate_count = len(get_subordinate_ids(user))
        else:
            subordinate_count = 0

        division_overview = {
            "total_tasks": div_qs.count(),
            "by_status": {
                s.value: div_qs.filter(status=s.value).count() for s in Status
            },
            "by_priority": {
                p.value: div_qs.filter(priority=p.value).count() for p in Priority
            },
            "subordinate_count": subordinate_count,
        }

        serializer = self.get_serializer(my_qs, many=True)
        return Response({
            "summary":           summary,
            "division_overview": division_overview,
            "tasks":             serializer.data,
        })
