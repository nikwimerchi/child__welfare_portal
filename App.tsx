// src/App.tsx
import { useEffect } from 'react';
import { Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { useAuth, AuthProvider } from './src/hooks/useAuth';
import DefaultLayout from './src/layout/DefaultLayout';
import { Toaster } from 'react-hot-toast';

// Admin Pages
import AdminDashboardHome from './pages/admin/AdminDashboardHome';
import AdminAdvisorList from './pages/admin/AdminAdvisorList';
import AdminParentList from './pages/admin/AdminParentList';
import AdminChildRecords from './pages/admin/AdminChildRecords';
import AdminMeasurementsPage from './pages/admin/MeasurementsPage';
import AdminAddMeasurementPage from './pages/admin/AddMeasurementPage';
import AdminAppointmentsList from './pages/admin/AdminAppointmentsList';
import AdminAddAppointmentPage from './pages/admin/AddAppointmentPage';

// Advisor Pages
import AdvisorDashboardHome from './pages/advisor/DashboardHome';
import AdvisorChildrenList from './pages/advisor/Children'; // 👈 import the new list

// Admin CRUD (reused temporarily for advisor child add/edit/view)
import AdminAddChildPage from './pages/admin/AddChildPage';
import EditChildPage from './pages/admin/EditChildPage';
import ViewChildPage from './pages/admin/ViewChildPage';

// Advisor Pages (add, edit, view) – if you later create them, import here
// For now, we reuse the admin ones.

// Parent Pages (admin management)
import AddAdvisorPage from './pages/admin/AddAdvisorPage';
import EditAdvisorPage from './pages/admin/EditAdvisorPage';
import ViewAdvisorPage from './pages/admin/ViewAdvisorPage';
import AddParentPage from './pages/admin/AddParentPage';
import EditParentPage from './pages/admin/EditParentPage';
import ViewParentPage from './pages/admin/ViewParentPage';

// Parent Portal Pages
import ParentDashboardHome from './pages/parent/ParentDashboardHome';
import ParentMeasurementsPage from './pages/parent/MeasurementsPage';
import ParentGrowthPage from './pages/parent/GrowthPage';
import WellnessAI from './pages/parent/AIPage';
import ChildrenPage from './pages/parent/ChildrenPage';
import ParentAddChildPage from './pages/parent/AddChildPage';
import ParentAddMeasurementPage from './pages/parent/AddMeasurementPage';
import ParentAppointmentsPage from './pages/parent/AppointmentsPage';
import RequestAppointmentPage from './pages/parent/RequestAppointmentPage';
import ParentProfilePage from './pages/parent/ProfilePage';
import ParentNotificationsPage from './pages/parent/NotificationsPage';
import Profile from './pages/Profile';

// Auth Pages
import SignIn from './pages/authentication/SignIn';
import SignUp from './pages/authentication/SignUp';

// Not Authorized Page
import NotAuthorized from './pages/NotAuthorized';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) => {
  const { role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white dark:bg-boxdark">
        <div className="text-center">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!role) {
    return <Navigate to="/auth/signin" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/not-authorized" replace />;
  }

  return <>{children}</>;
};

function AppContent() {
  const { role, loading } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white dark:bg-boxdark">
        <div className="text-center">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#fff',
            color: '#1C2434',
            borderRadius: '12px',
            padding: '16px',
            boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
          },
          success: {
            icon: '✅',
            style: {
              background: '#F0FDF4',
              color: '#166534',
              border: '1px solid #BBF7D0',
            },
          },
          error: {
            icon: '❌',
            style: {
              background: '#FEF2F2',
              color: '#991B1B',
              border: '1px solid #FECACA',
            },
          },
        }}
      />

      <Routes>
        {/* Public Routes */}
        <Route
          path="/auth/signin"
          element={role ? <Navigate to={`/${role}/dashboard`} replace /> : <SignIn />}
        />
        <Route
          path="/auth/signup"
          element={role ? <Navigate to={`/${role}/dashboard`} replace /> : <SignUp />}
        />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DefaultLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardHome />} />

          {/* Advisors */}
          <Route path="advisors" element={<AdminAdvisorList />} />
          <Route path="advisors/add" element={<AddAdvisorPage />} />
          <Route path="advisors/edit/:id" element={<EditAdvisorPage />} />
          <Route path="advisors/view/:id" element={<ViewAdvisorPage />} />

          {/* Parents */}
          <Route path="parents" element={<AdminParentList />} />
          <Route path="parents/add" element={<AddParentPage />} />
          <Route path="parents/edit/:id" element={<EditParentPage />} />
          <Route path="parents/view/:id" element={<ViewParentPage />} />

          {/* Children */}
          <Route path="children" element={<AdminChildRecords />} />
          <Route path="children/add" element={<AdminAddChildPage />} />
          <Route path="children/edit/:id" element={<EditChildPage />} />
          <Route path="children/view/:id" element={<ViewChildPage />} />

          {/* Measurements */}
          <Route path="measurements" element={<AdminMeasurementsPage />} />
          <Route path="measurements/add" element={<AdminAddMeasurementPage />} />

          {/* Appointments */}
          <Route path="appointments" element={<AdminAppointmentsList />} />
          <Route path="appointments/add" element={<AdminAddAppointmentPage />} />

          <Route path="profile" element={<Profile />} />
        </Route>

        {/* Advisor Routes */}
        <Route
          path="/advisor"
          element={
            <ProtectedRoute allowedRoles={['advisor']}>
              <DefaultLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdvisorDashboardHome />} />

          {/* 👇 Use the advisor-specific child list */}
          <Route path="children" element={<AdvisorChildrenList />} />

          {/* Temporary: reuse admin pages for add/edit/view (you can replace later) */}
          <Route path="children/add" element={<AdminAddChildPage />} />
          <Route path="children/edit/:id" element={<EditChildPage />} />
          <Route path="children/view/:id" element={<ViewChildPage />} />

          {/* Measurements – might need advisor-specific versions, reusing admin for now */}
          <Route path="measurements" element={<AdminMeasurementsPage />} />
          <Route path="measurements/add" element={<AdminAddMeasurementPage />} />

          <Route path="profile" element={<Profile />} />
        </Route>

        {/* Parent Routes */}
        <Route
          path="/parent"
          element={
            <ProtectedRoute allowedRoles={['parent']}>
              <DefaultLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<ParentDashboardHome />} />
          <Route path="children" element={<ChildrenPage />} />
          <Route path="add-child" element={<ParentAddChildPage />} />
          <Route path="measurements" element={<ParentMeasurementsPage />} />
          <Route path="add-measurement" element={<ParentAddMeasurementPage />} />
          <Route path="growth" element={<ParentGrowthPage />} />
          <Route path="wellness-ai" element={<WellnessAI />} />
          <Route path="appointments" element={<ParentAppointmentsPage />} />
          <Route path="request-appointment" element={<RequestAppointmentPage />} />
          <Route path="profile" element={<ParentProfilePage />} />
          <Route path="notifications" element={<ParentNotificationsPage />} />
        </Route>

        {/* Not Authorized */}
        <Route path="/not-authorized" element={<NotAuthorized />} />

        {/* Root Redirect */}
        <Route
          path="/"
          element={
            !role ? (
              <Navigate to="/auth/signin" replace />
            ) : (
              <Navigate to={`/${role}/dashboard`} replace />
            )
          }
        />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;