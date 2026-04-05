import { useEffect } from 'react';
import { Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './src/hooks/useAuth';

// Layouts & Pages
import DefaultLayout from './src/layout/DefaultLayout';
import AdminDashboardHome from './pages/admin/AdminDashboardHome';
import AdminAdvisorList from './pages/admin/AdminAdvisorList';
import AdminParentList from './pages/admin/AdminParentList';
import AdminChildRecords from './pages/admin/AdminChildRecords';
import MeasurementsPage from './pages/admin/MeasurementsPage';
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
      {/* 1. Public Routes */}
      <Route path="/auth/signin" element={<SignIn />} />
      <Route path="/auth/signup" element={<SignUp />} />

      {/* 2. Protected Admin Routes */}
      <Route
        path="/admin"
        element={
          role === 'admin' ? (
            <DefaultLayout />
          ) : (
            <Navigate to="/auth/signin" state={{ from: pathname }} replace />
          )
        }
      >
        {/* Redirect /admin to /admin/dashboard */}
        <Route index element={<Navigate to="dashboard" replace />} />
        
        <Route path="dashboard" element={<AdminDashboardHome />} />
        <Route path="advisors/list" element={<AdminAdvisorList />} />
        <Route path="parents/list" element={<AdminParentList />} />
        <Route path="children/records" element={<AdminChildRecords />} />
        <Route path="measurements" element={<MeasurementsPage />} />
        <Route path="audit-logs" element={<div>Audit Logs Component</div>} />
      </Route>

      {/* 3. Protected Advisor Routes */}
      <Route
        path="/advisor"
        element={
          role === 'advisor' ? (
            <DefaultLayout />
          ) : (
            <Navigate to="/auth/signin" replace />
          )
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<div>Advisor Dashboard Content</div>} />
      </Route>

      {/* 4. Global Redirects */}
      <Route path="/" element={<Navigate to="/auth/signin" replace />} />
      <Route path="*" element={<Navigate to="/auth/signin" replace />} />
    </Routes>
  );
}

export default App;