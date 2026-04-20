# MSETCL Task Portal - Project Documentation

## 1. Project Overview

This project is an internal task management portal for MSETCL employees. It is built as a full-stack web application with:

- A Django backend that exposes REST APIs for authentication, employee management, projects, and tasks.
- A React frontend that provides login, registration, dashboard, task views, project listing, and placeholder reports.
- Role-aware task visibility and status transitions based on the employee's designation and reporting hierarchy.

The system is designed around a utility-company workflow where managers assign tasks to subordinates, employees update work progress, and managers verify completion.

## 2. Main Functionalities

### Authentication and user access

- Employee registration with password confirmation.
- Employee login using username and password.
- DRF token-based authentication.
- Protected frontend routes for authenticated users only.
- Automatic logout on unauthorized API responses.

### Employee management

- Custom employee user model instead of Django's default User model.
- Employee profile storage with:
  - username
  - email
  - full name
  - phone number
  - employee ID
  - designation
  - department
  - reporting manager
- Employee list API for populating task-assignment dropdowns.
- Employee detail API lookup by employee ID.

### Project management

- Create, list, update, and delete projects through a DRF ModelViewSet.
- Projects contain title, description, dates, department, and creator.
- Project visibility is limited to users who created the project or are involved through tasks.
- Only the project creator can modify or delete a project.

### Task management

- Create, list, retrieve, update, and delete tasks.
- Task assignment to employees.
- Task metadata includes priority, due date, status, and optional attachment.
- File upload support for task attachments.
- Inline task status updates from the frontend.
- Role-aware task permissions for creators and assignees.
- Specialized task views:
  - My tasks
  - Tasks assigned by me
  - Department overview

### Dashboard and reporting behavior

- Dashboard content changes according to designation.
- Junior employees see personal task metrics.
- Senior roles see division or department-wide aggregates.
- Summary cards show:
  - total tasks
  - in-progress tasks
  - awaiting verification tasks
  - completed tasks
- Reports page exists as a placeholder for a future analytics phase.

### Seed and demo data

- `seed_data.py` creates sample officers, reporting hierarchy, projects, and tasks.
- `create_profiles.py` creates a larger, realistic five-level reporting chain with demo projects and tasks.
- Both scripts are designed to be idempotent.

## 3. Technology Stack

### Backend

- Python
- Django 6.0.3
- Django REST Framework
- DRF Token Authentication
- django-cors-headers
- SQLite database

### Frontend

- React 19
- React Router DOM 7
- Axios
- Vite 7
- Tailwind CSS 4 via Vite plugin
- Lucide React icons

### Development setup and tooling

- ESLint for frontend linting
- Vite dev server with proxying to Django
- Django media serving in development mode

## 4. High-Level Architecture

### Backend apps

- `accounts`: custom user model, authentication endpoints, employee APIs
- `tasks`: project and task models, permissions, serializers, and APIs
- `mseb_portal`: project settings, root URLs, ASGI/WSGI bootstrapping

### Frontend structure

- `src/api`: Axios client setup
- `src/context`: authentication state management
- `src/components`: shared layout and reusable UI components
- `src/pages`: route-level pages

### Request flow

1. User logs in from the React frontend.
2. Django authenticates credentials and returns a DRF token plus user profile.
3. Frontend stores the token in local storage.
4. Axios automatically sends the token on future API requests.
5. Django applies permission and visibility rules based on the authenticated user.
6. Frontend renders dashboard views according to designation and endpoint response shape.

## 5. Data Model

### 5.1 CustomUser model

The project uses a custom user model named `CustomUser`.

Fields:

- `username`: unique login identifier
- `email`: unique email address
- `full_name`: employee full name
- `phone_number`: optional phone number
- `employee_id`: unique employee identifier in `MSETCL-NNNNN` format
- `designation`: one of `SE`, `EE`, `AEE`, `AE`, `JE`
- `department`: one of `Civil`, `Electrical`, `Transmission`, `HR`, `IT`, `Finance`
- `reporting_manager`: self-referencing foreign key to another employee
- `is_active`, `is_staff`, `date_joined`

Business rules:

- Employee ID is validated with a regex pattern.
- `AUTH_USER_MODEL` is set to `accounts.CustomUser`.
- A custom manager enforces required fields for user and superuser creation.

### 5.2 Project model

Fields:

- `title`
- `description`
- `start_date`
- `end_date`
- `department`
- `created_by`
- `created_at`
- `updated_at`

Business rules:

- `end_date` cannot be earlier than `start_date`.
- Department choices are shared from the accounts app.
- Projects are ordered by most recently created.

### 5.3 Task model

Fields:

- `project`
- `title`
- `description`
- `assigned_to`
- `created_by`
- `priority`
- `status`
- `due_date`
- `attachment`
- `created_at`
- `updated_at`

Priority values:

- `Low`
- `Medium`
- `High`
- `Urgent`

Status values:

- `Todo`
- `In-Progress`
- `Awaiting-Verification`
- `Completed`

Business rules:

- Attachments are stored under `media/tasks/<task_pk>/...`.
- Tasks are ordered by most recently created.
- Read serializers expose human-readable labels and allowed transitions.

## 6. Role and Visibility Model

The project uses designation-aware visibility logic for tasks.

### SE

- Can view all tasks whose project belongs to the SE's department.
- Dashboard uses department overview endpoint.

### EE, AEE, AE

- Can view all tasks where `assigned_to` or `created_by` belongs to their reporting chain.
- Reporting chain is resolved recursively using a breadth-first traversal of subordinate relationships.
- Dashboard uses the assigned-by-me endpoint and division overview data.

### JE or blank designation

- Can only view their own tasks where they are assignee or creator.
- Dashboard uses the my-tasks endpoint.

## 7. Task Status Workflow

Task status changes are not free-form. They are controlled by `TRANSITION_MAP`.

### Assignee transitions

- `Todo -> In-Progress`
- `In-Progress -> Awaiting-Verification`

### Creator transitions

- `In-Progress -> Todo`
- `Awaiting-Verification -> In-Progress`
- `Awaiting-Verification -> Completed`

### Terminal state

- `Completed` is terminal and cannot be moved further.

Additional update rule:

- If the current user is only the assignee and not the creator, they may only update `status` and `attachment`.
- They cannot edit protected metadata such as project, title, description, assignee, priority, or due date.

## 8. API Overview

Base route groups:

- `/api/accounts/`
- `/api/tasks/`

### Accounts APIs

- `POST /api/accounts/login/`
  - Authenticates user
  - Returns token and full user profile

- `POST /api/accounts/register/`
  - Registers a new employee
  - Validates password confirmation

- `GET /api/accounts/profile/`
  - Returns current authenticated employee profile

- `GET /api/accounts/employees/`
  - Returns active employees
  - Optional `?department=` filter

- `GET /api/accounts/employees/<employee_id>/`
  - Returns details for a single employee

### Projects APIs

Handled through DRF router under `/api/tasks/projects/`:

- `GET /api/tasks/projects/`
- `POST /api/tasks/projects/`
- `GET /api/tasks/projects/<id>/`
- `PUT/PATCH /api/tasks/projects/<id>/`
- `DELETE /api/tasks/projects/<id>/`

### Tasks APIs

Handled through DRF router under `/api/tasks/tasks/`:

- `GET /api/tasks/tasks/`
- `POST /api/tasks/tasks/`
- `GET /api/tasks/tasks/<id>/`
- `PUT/PATCH /api/tasks/tasks/<id>/`
- `DELETE /api/tasks/tasks/<id>/`

Custom task actions:

- `GET /api/tasks/tasks/my-tasks/`
- `GET /api/tasks/tasks/assigned-by-me/`
- `GET /api/tasks/tasks/department-overview/`

Common task query params:

- `status`
- `priority`
- `project`

## 9. Frontend Pages and Components

### Public pages

- `LoginPage`
  - Username/password login
  - Error display
  - Password visibility toggle

- `RegisterPage`
  - New employee registration form
  - Frontend validation for password confirmation
  - Auto-login after successful registration

### Protected pages

- `DashboardPage`
  - Role-aware endpoint selection
  - Summary cards
  - Task table
  - Create task modal

- `MyTasksPage`
  - Task list filtered by status tabs
  - Inline status updates

- `ProjectsPage`
  - Project card listing
  - Shows department, creator, date range, and task count

- `ReportsPage`
  - Placeholder page for future analytics and audit features

### Reusable components

- `ProtectedRoute`: redirects unauthenticated users to login
- `DashboardLayout`: shared shell with sidebar and page outlet
- `Sidebar`: navigation, user profile summary, logout
- `TaskTable`: tabular task display with status action dropdown
- `CreateTaskModal`: form for creating tasks with file attachment support
- `StatsCard`: metric card used on the dashboard

## 10. Authentication Flow in the Frontend

- Auth state is handled by `AuthContext`.
- Token and user data are persisted in local storage.
- Axios request interceptor attaches `Authorization: Token <token>`.
- Axios response interceptor clears auth state on HTTP 401 and redirects to `/`.

## 11. File Upload and Media Handling

- Task create and update operations use multipart form requests when needed.
- Backend accepts multipart and form data for tasks.
- Uploaded files are stored in `MEDIA_ROOT`.
- Development server exposes uploaded files through Django when `DEBUG=True`.
- Vite proxies both `/api` and `/media` to the Django server during development.

## 12. Validation and Permission Rules

### Validation

- Employee ID format validation
- Password validation through Django validators
- Password confirmation validation during registration
- Project date validation
- Task transition validation

### Permissions

- Default API permission is authenticated access.
- Login and registration are open to unauthenticated users.
- Only project creators can update or delete projects.
- Only task creators can delete tasks.
- Only task creators or assignees can update tasks.
- Field-level update restrictions are enforced in the serializer.

## 13. Database and Persistence

- Database engine: SQLite
- Database file: `db.sqlite3`
- ORM: Django ORM
- Uploaded task files stored under `media/`

## 14. Current Project Limitations and Gaps

- Backend tests are placeholders only; there is no meaningful automated test coverage yet.
- Reports page is not implemented beyond a placeholder UI.
- Registration endpoint is open and relies on infrastructure-level protection in production.
- Secret key is hardcoded in settings and debug is enabled, which is suitable only for development.
- `ALLOWED_HOSTS` is empty and current settings are development-oriented.
- The frontend README is still the default Vite template and does not describe this application.
- There is no dedicated production deployment configuration in the current repo.

## 15. How to Run the Project

### Backend

From the Django project root:

```bash
python manage.py migrate
python manage.py runserver
```

Optional demo data:

```bash
python manage.py shell < seed_data.py
```

or

```bash
python manage.py shell < create_profiles.py
```

### Frontend

From the `frontend` directory:

```bash
npm install
npm run dev
```

Expected development URLs:

- Frontend: `http://localhost:5173`
- Backend: `http://127.0.0.1:8000`

## 16. Summary

This is a role-based employee task management system built with Django REST Framework and React. Its core strengths are:

- custom employee model with organizational hierarchy
- role-aware task visibility
- controlled status transitions
- token-authenticated API access
- frontend dashboards tailored to designation
- support for projects, task assignment, and attachments

The codebase is functionally solid for a development-stage internal portal, but it still needs production hardening, test coverage, and a fully implemented reporting module.