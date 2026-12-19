import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import MainLayout from './components/MainLayout';
import LoginPage from './pages/LoginPage';
import NoAccess from './components/NoAccess';
import LoadingState from './components/ui/LoadingState';
import { ToastProvider } from './components/ui/Toast';
import { canAccessRoute, getLandingRoute } from './config/roleNavigation';

// Pages are split per route so the first screen stays small.
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const UsersPage = lazy(() => import('./pages/UsersPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const StudentsPage = lazy(() => import('./pages/students/StudentsPage'));
const GuardiansPage = lazy(() => import('./pages/GuardiansPage'));
const ClassesPage = lazy(() => import('./pages/ClassesPage'));
const TeachersPage = lazy(() => import('./pages/TeachersPage'));
const FeesPage = lazy(() => import('./pages/FeesPage'));
const MigrationPage = lazy(() => import('./pages/MigrationPage'));
const AuditLogPage = lazy(() => import('./pages/AuditLogPage'));
const BackupPage = lazy(() => import('./pages/BackupPage'));
const AttendancePage = lazy(() => import('./pages/AttendancePage'));
const QuranProgressPage = lazy(() => import('./pages/QuranProgressPage'));
const GradesPage = lazy(() => import('./pages/GradesPage'));
const PromotionsPage = lazy(() => import('./pages/PromotionsPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const SupportersPage = lazy(() => import('./pages/SupportersPage'));
const PortalPage = lazy(() => import('./pages/PortalPage'));
const ComponentsDemoPage = lazy(() => import('./pages/dev/ComponentsDemoPage'));

function RouteFallback() {
  return (
    <div className="mx-auto w-full max-w-3xl p-6">
      <LoadingState rows={3} />
    </div>
  );
}

function AuthLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50">
      <LoadingState rows={2} className="w-64" />
    </div>
  );
}

/**
 * Authenticated shell + route guard.
 * A route outside the role's allowed list renders NoAccess inside the shell
 * instead of redirecting, so there is no redirect loop and no blank page.
 */
function ProtectedShell() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <AuthLoading />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!canAccessRoute(user.role, location.pathname)) {
    return (
      <MainLayout>
        <NoAccess />
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <Outlet />
    </MainLayout>
  );
}

function DefaultRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <AuthLoading />;
  return <Navigate to={user ? getLandingRoute(user.role) : '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <ToastProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                {/* Public Login Route */}
                <Route path="/login" element={<LoginPage />} />

                {/* Developer component gallery: development builds only */}
                {import.meta.env.DEV && (
                  <Route path="/dev/components" element={<ComponentsDemoPage />} />
                )}

                {/* Authenticated Application Routes */}
                <Route element={<ProtectedShell />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/users" element={<UsersPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/students" element={<StudentsPage />} />
                  <Route path="/guardians" element={<GuardiansPage />} />
                  <Route path="/classes" element={<ClassesPage />} />
                  <Route path="/teachers" element={<TeachersPage />} />
                  <Route path="/fees" element={<FeesPage />} />
                  <Route path="/migration" element={<MigrationPage />} />
                  <Route path="/audit-logs" element={<AuditLogPage />} />
                  <Route path="/backup" element={<BackupPage />} />
                  <Route path="/attendance" element={<AttendancePage />} />
                  <Route path="/quran-progress" element={<QuranProgressPage />} />
                  <Route path="/grades" element={<GradesPage />} />
                  <Route path="/promotions" element={<PromotionsPage />} />
                  <Route path="/supporters" element={<SupportersPage />} />
                  <Route path="/portal" element={<PortalPage />} />
                  <Route path="/reports" element={<ReportsPage />} />
                </Route>

                {/* Unknown path: send the role to its own landing page */}
                <Route path="*" element={<DefaultRedirect />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}
