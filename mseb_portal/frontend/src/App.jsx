import { Navigate, Route, BrowserRouter as Router, Routes } from 'react-router-dom'
import DashboardLayout from './components/DashboardLayout'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import MyTasksPage from './pages/MyTasksPage'
import ProjectsPage from './pages/ProjectsPage'
import RegisterPage from './pages/RegisterPage'
import ReportsPage from './pages/ReportsPage'

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public — entry point */}
          <Route path="/" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/*
            Protected shell:
              ProtectedRoute   – redirects to / if no token
              DashboardLayout  – renders persistent Sidebar + <Outlet>
          */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard"          element={<DashboardPage />} />
              <Route path="/dashboard/tasks"    element={<MyTasksPage />}   />
              <Route path="/dashboard/projects" element={<ProjectsPage />}  />
              <Route path="/dashboard/reports"  element={<ReportsPage />}   />
            </Route>
          </Route>

          {/* Catch-all — authenticated users land on dashboard; others are
              bounced to / by ProtectedRoute */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  )
}
