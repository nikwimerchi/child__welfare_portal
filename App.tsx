/* src/App.tsx */
import { useEffect } from 'react';
import { Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './src/hooks/useAuth';
import DefaultLayout from './src/layout/DefaultLayout';

// Admin Pages
import AdminDashboardHome from './pages/admin/AdminDashboardHome';
import AdminAdvisorList from './pages/admin/AdminAdvisorList';
import AdminParentList from './pages/admin/AdminParentList';
import AdminChildRecords from './pages/admin/AdminChildRecords';
import MeasurementsPage from './pages/admin/MeasurementsPage';

// Advisor Pages
import AdvisorDashboardHome from './pages/advisor/AdvisorDashboardHome';

// Parent Pages
import ParentDashboardHome from './pages/parent/ParentDashboardHome';
import WellnessAI from './pages/parent/WellnessAI';
import Profile from './pages/Profile';

// Auth Pages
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
      {/* 1. Public Routes - Prevent logged-in users from seeing signin/signup */}
      <Route 
        path="/auth/signin" 
        element={role ? <Navigate to={`/${role}`} replace /> : <SignIn />} 
      />
      <Route 
        path="/auth/signup" 
        element={role ? <Navigate to={`/${role}`} replace /> : <SignUp />} 
      />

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
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardHome />} />
        <Route path="advisors/list" element={<AdminAdvisorList />} />
        <Route path="parents/list" element={<AdminParentList />} />
        <Route path="children/records" element={<AdminChildRecords />} />
        <Route path="measurements" element={<MeasurementsPage />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* 3. Protected Advisor Routes */}
      <Route
        path="/advisor"
        element={
          role === 'advisor' ? (
            <DefaultLayout />
          ) : (
            <Navigate to="/auth/signin" state={{ from: pathname }} replace />
          )
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdvisorDashboardHome />} />
        <Route path="register-child" element={<div>Register Child Component</div>} />
        <Route path="measurements" element={<MeasurementsPage />} />
        <Route path="records" element={<div>My Sector Records Component</div>} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* 4. Protected Parent Routes */}
      <Route
        path="/parent"
        element={
          role === 'parent' ? (
            <DefaultLayout />
          ) : (
            <Navigate to="/auth/signin" state={{ from: pathname }} replace />
          )
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<ParentDashboardHome />} />
        <Route path="growth" element={<ParentDashboardHome />} />
        <Route path="wellness-ai" element={<WellnessAI />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* 5. Global Entry Redirect */}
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
  );
}

export default App;