from django.contrib.auth import authenticate
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import CustomUser
from .serializers import RegisterSerializer, UserSerializer


class LoginView(APIView):
    """
    POST /api/accounts/login/

    Accepts username + password, returns a DRF auth token and the full
    user profile. Store the token in localStorage on the client.
    """

    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get("username", "").strip()
        password = request.data.get("password", "").strip()

        if not username or not password:
            return Response(
                {"error": "Username and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = authenticate(request, username=username, password=password)

        if user is None:
            return Response(
                {"error": "Invalid credentials. Please check your username and password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.is_active:
            return Response(
                {"error": "Your account has been disabled. Please contact HR."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {
                "token": token.key,
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class RegisterView(APIView):
    """
    POST /api/accounts/register/

    Onboards a new employee. Open to unauthenticated requests so that an
    admin / HR operator can register employees without being logged in via
    the API (protect this endpoint at the infrastructure layer in production).
    """

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            return Response(
                {
                    "message": "Employee registered successfully.",
                    "employee": UserSerializer(user).data,
                },
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ProfileView(APIView):
    """
    GET /api/accounts/profile/

    Returns the currently authenticated employee's profile.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)


class EmployeeListView(APIView):
    """
    GET /api/accounts/employees/

    Returns a list of all active employees.
    Optional filter: ?department=Electrical
    Used by the frontend to populate assignee drop-downs when creating tasks.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = CustomUser.objects.filter(is_active=True).order_by("full_name")
        dept = request.query_params.get("department")
        if dept:
            qs = qs.filter(department=dept)
        serializer = UserSerializer(qs, many=True)
        return Response(serializer.data)


class EmployeeDetailView(APIView):
    """
    GET /api/accounts/employees/<employee_id>/

    Returns the profile of a specific employee by their employee_id.
    Accessible only to authenticated users.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request, employee_id):
        try:
            user = CustomUser.objects.get(employee_id=employee_id)
        except CustomUser.DoesNotExist:
            return Response(
                {"detail": "Employee not found."}, status=status.HTTP_404_NOT_FOUND
            )
        serializer = UserSerializer(user)
        return Response(serializer.data)
