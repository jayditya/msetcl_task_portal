from django.urls import path

from .views import EmployeeDetailView, EmployeeListView, LoginView, ProfileView, RegisterView

app_name = "accounts"

urlpatterns = [
    path("login/",                            LoginView.as_view(),          name="login"),
    path("register/",                         RegisterView.as_view(),       name="register"),
    path("profile/",                          ProfileView.as_view(),        name="profile"),
    path("employees/",                        EmployeeListView.as_view(),   name="employee-list"),
    path("employees/<str:employee_id>/",      EmployeeDetailView.as_view(), name="employee-detail"),
]
