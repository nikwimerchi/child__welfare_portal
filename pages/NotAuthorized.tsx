import { Link } from 'react-router-dom';
import { useAuth } from '../src/hooks/useAuth';

const NotAuthorized = () => {
    const { role } = useAuth();

    return (
        <div className="flex h-screen flex-col items-center justify-center bg-white px-4 text-center dark:bg-boxdark">
            <h1 className="mb-4 text-4xl font-bold text-black dark:text-white md:text-6xl">
                403
            </h1>
            <h2 className="mb-6 text-xl font-semibold text-black dark:text-white md:text-2xl">
                Access Denied
            </h2>
            <p className="mb-8 max-w-md text-body">
                You don't have permission to access this section of the CFWPortal.
                Please return to your dashboard or contact an administrator.
            </p>

            <Link
                to={role ? `/${role}/dashboard` : '/auth/signin'}
                className="inline-flex items-center justify-center rounded-md bg-primary py-3 px-10 text-center font-medium text-white hover:bg-opacity-90 lg:px-8 xl:px-10"
            >
                Go to My Dashboard
            </Link>
        </div>
    );
};

export default NotAuthorized;