import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import MainLayout from './components/MainLayout';
import LoginPage from './pages/LoginPage';
import LoadingState from './components/ui/LoadingState';
import { ToastProvider } from './components/ui/Toast';

// Pages are split per route so the first screen stays small.
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const UsersPage = lazy(() => import('./pages/UsersPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const StudentsPage = lazy(() => import('./pages/StudentsPage'));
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

// Protected Route Guard
function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <LoadingState rows={2} className="w-64" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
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
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <MainLayout>
                        <DashboardPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/users"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <MainLayout>
                        <UsersPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <MainLayout>
                        <SettingsPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/students"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'reception', 'teacher']}>
                      <MainLayout>
                        <StudentsPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/guardians"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'reception']}>
                      <MainLayout>
                        <GuardiansPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/classes"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'reception']}>
                      <MainLayout>
                        <ClassesPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/teachers"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'reception']}>
                      <MainLayout>
                        <TeachersPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/fees"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'cashier', 'parent', 'reception']}>
                      <MainLayout>
                        <FeesPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/migration"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <MainLayout>
                        <MigrationPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/audit-logs"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <MainLayout>
                        <AuditLogPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/backup"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <MainLayout>
                        <BackupPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/attendance"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'teacher', 'parent', 'student']}>
                      <MainLayout>
                        <AttendancePage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/quran-progress"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'teacher', 'parent', 'student']}>
                      <MainLayout>
                        <QuranProgressPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/grades"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'teacher', 'parent', 'student']}>
                      <MainLayout>
                        <GradesPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/promotions"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <MainLayout>
                        <PromotionsPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/supporters"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'supporter']}>
                      <MainLayout>
                        <SupportersPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/portal"
                  element={
                    <ProtectedRoute allowedRoles={['parent', 'student']}>
                      <MainLayout>
                        <PortalPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/reports"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <MainLayout>
                        <ReportsPage />
                      </MainLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Default redirect to dashboard */}
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}
