/* src/components/RoleGate.tsx */
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

interface RoleGateProps {
    allowedRole: 'admin' | 'advisor' | 'parent';
}

const RoleGate = ({ allowedRole }: RoleGateProps) => {
    const { user, profile, loading } = useAuth();

    if (loading) return <p>Loading Profile...</p>;

    // 1. Not logged in? Send to login
    if (!user) return <Navigate to="/login" replace />;

    // 2. Logged in but wrong role? Send to their actual home
    if (profile?.role !== allowedRole) {
        const homeMap = {
            admin: '/admin/dashboard',
            advisor: '/advisor/dashboard',
            parent: '/parent/dashboard'
        };
        return <Navigate to={homeMap[profile.role as keyof typeof homeMap]} replace />;
    }

    // 3. Role matches? Render the requested page
    return <Outlet />;
};