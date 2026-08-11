/* src/pages/NotAuthorized.tsx */
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BsShieldLock, BsArrowLeft, BsHouse, BsInfoCircle } from 'react-icons/bs';

const NotAuthorized: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4 dark:bg-[#0F172A]">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl dark:bg-[#1C2434] border border-stroke dark:border-strokedark">
                {/* Icon */}
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20">
                    <BsShieldLock className="text-5xl text-red-500 dark:text-red-400" />
                </div>

                {/* Title */}
                <h1 className="mt-6 text-center text-3xl font-bold text-black dark:text-white">
                    Access Denied
                </h1>

                {/* Description */}
                <p className="mt-3 text-center text-gray-500 dark:text-gray-400">
                    You don't have permission to access this page. Please contact your administrator if you believe this is a mistake.
                </p>

                {/* Divider */}
                <div className="my-6 border-t border-stroke dark:border-strokedark"></div>

                {/* User Info */}
                <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800/50">
                    <div className="flex items-start gap-3">
                        <BsInfoCircle className="mt-0.5 text-blue-500" size={18} />
                        <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                <span className="font-medium text-gray-700 dark:text-gray-300">Need help?</span>
                                <br />
                                Contact your system administrator for assistance.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="mt-6 flex flex-col gap-3">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex w-full items-center justify-center gap-2 rounded-lg border border-stroke bg-white py-3 font-medium text-black transition-colors hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-gray-800"
                    >
                        <BsArrowLeft size={18} />
                        Go Back
                    </button>

                    <Link
                        to="/"
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3 font-medium text-white transition-colors hover:bg-primary/90"
                    >
                        <BsHouse size={18} />
                        Go to Home
                    </Link>
                </div>

                {/* Footer */}
                <p className="mt-6 text-center text-xs text-gray-400 dark:text-gray-500">
                    If you believe you should have access, please contact your administrator.
                </p>
            </div>
        </div>
    );
};

export default NotAuthorized;