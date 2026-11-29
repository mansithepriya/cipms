import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppShell from './components/AppShell';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import StudentDashboard from './pages/StudentDashboard';
import LeaderDashboard from './pages/LeaderDashboard';
import FacultyDashboard from './pages/FacultyDashboard';
import AdminDashboard from './pages/AdminDashboard';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailsPage from './pages/ProjectDetailsPage';
import CreateProjectPage from './pages/CreateProjectPage';
import EditProjectPage from './pages/EditProjectPage';
import TeamManagementPage from './pages/TeamManagementPage';
import TaskManagementPage from './pages/TaskManagementPage';
import TaskDetailsPage from './pages/TaskDetailsPage';
import MilestonesPage from './pages/MilestonesPage';
import FacultyReviewsPage from './pages/FacultyReviewsPage';
import NotificationsPage from './pages/NotificationsPage';
import ReportsPage from './pages/ReportsPage';
import UserManagementPage from './pages/UserManagementPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import NotFoundPage from './pages/NotFoundPage';

// Route Guard for Administrators
function AdminRoute({ children }) {
  const { user, isAdmin, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/unauthorized" replace />;
  return children;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Authenticated Application Shell */}
          <Route element={<AppShell />}>
            {/* Dashboards */}
            <Route path="/dashboard/student" element={<StudentDashboard />} />
            <Route path="/dashboard/leader" element={<LeaderDashboard />} />
            <Route path="/dashboard/faculty" element={<FacultyDashboard />} />
            <Route
              path="/dashboard/admin"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />

            {/* Project Management */}
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/new" element={<CreateProjectPage />} />
            <Route path="/projects/:id" element={<ProjectDetailsPage />} />
            <Route path="/projects/:id/edit" element={<EditProjectPage />} />

            {/* Team Management */}
            <Route path="/teams" element={<TeamManagementPage />} />

            {/* Tasks & Milestones */}
            <Route path="/tasks" element={<TaskManagementPage />} />
            <Route path="/tasks/:id" element={<TaskDetailsPage />} />
            <Route path="/milestones" element={<MilestonesPage />} />

            {/* Faculty Reviews */}
            <Route path="/reviews" element={<FacultyReviewsPage />} />

            {/* Reports & Analytics */}
            <Route path="/reports" element={<ReportsPage />} />

            {/* User Governance (Admin Only) */}
            <Route
              path="/admin/users"
              element={
                <AdminRoute>
                  <UserManagementPage />
                </AdminRoute>
              }
            />

            {/* User Profile & Account Settings */}
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          {/* 404 Route */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
