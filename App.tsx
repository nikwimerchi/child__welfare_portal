import { useEffect } from 'react';
import { Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './src/hooks/useAuth';

// Import Layouts
import DefaultLayout from './src/layout/DefaultLayout';

// Import Admin Pages
import AdminDashboardHome from './pages/admin/AdminDashboardHome';
import AdminAdvisorList from './pages/admin/AdminAdvisorList';
import AdminParentList from './pages/admin/AdminParentList';
import AdminChildRecords from './pages/admin/AdminChildRecords';
import MeasurementsPage from './pages/admin/MeasurementsPage';

// Import Auth Pages
import SignIn from './pages/authentication/SignIn';
import SignUp from './pages/authentication/SignUp';

function App() {
  const { role, loading } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white dark:bg-boxdark">
        <div className="h-16 w-16 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route path="/auth/signin" element={<SignIn />} />
      <Route path="/auth/signup" element={<SignUp />} />

      {/* 2. Protected Admin Routes */}
      <Route
        element={
          role === 'admin' ? (
            <DefaultLayout />
          ) : (
            <Navigate to="/auth/signin" state={{ from: pathname }} replace />
          )
        }
      >
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<AdminDashboardHome />} />
        <Route path="/admin/advisors/list" element={<AdminAdvisorList />} />
        <Route path="/admin/parents/list" element={<AdminParentList />} />
        <Route path="/admin/children/records" element={<AdminChildRecords />} />

        {/* NEW: Measurements Route */}
        <Route path="/admin/measurements" element={<MeasurementsPage />} />

        <Route path="/admin/audit-logs" element={<div>Audit Logs Component</div>} />
      </Route>

      {/* Default Redirects */}
      <Route path="/" element={<Navigate to="/auth/signin" replace />} />
      <Route path="*" element={<Navigate to="/auth/signin" replace />} />
    </Routes>
  );
}

export default App;