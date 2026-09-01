/* src/pages/NotAuthorized.tsx */
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BsShieldLock, BsArrowLeft, BsHouse, BsInfoCircle, BsExclamationTriangle } from 'react-icons/bs';

const NotAuthorized: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 via-white to-blue-50/40 p-4 dark:from-boxdark dark:via-boxdark dark:to-slate-900">
      {/* Decorative background blobs */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-red-200/30 blur-3xl dark:bg-red-900/10" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl dark:bg-primary/5" />

      {/* Centered card */}
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-stroke bg-white/90 p-8 shadow-2xl backdrop-blur-sm dark:border-strokedark dark:bg-boxdark/90 dark:shadow-black/20">
        {/* Icon with pulsing ring */}
        <div className="mx-auto flex h-24 w-24 items-center justify-center">
          <div className="absolute h-24 w-24 animate-ping rounded-full bg-red-100/50 dark:bg-red-900/20" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
            <BsShieldLock className="text-5xl text-red-500 dark:text-red-400" />
          </div>
        </div>

        {/* Title */}
        <h1 className="mt-6 text-center text-3xl font-bold text-black dark:text-white">
          Access Denied
        </h1>

        {/* Description */}
        <p className="mt-3 text-center text-sm text-gray-500 dark:text-gray-400">
          You don't have permission to access this page. Please contact your administrator if you believe this is a mistake.
        </p>

        {/* Divider */}
        <div className="my-6 border-t border-stroke dark:border-strokedark"></div>

        {/* Help Box */}
        <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-4 dark:border-blue-900/20 dark:bg-blue-900/10">
          <div className="flex items-start gap-3">
            <BsInfoCircle className="mt-0.5 shrink-0 text-blue-500" size={18} />
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <p className="font-medium text-gray-700 dark:text-gray-300">Need help?</p>
              <p>Contact your system administrator for assistance.</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-3">
          <button
            onClick={() => navigate(-1)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-stroke bg-white py-3 font-medium text-black transition-all hover:bg-gray-50 hover:shadow-sm dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-gray-800"
          >
            <BsArrowLeft size={18} />
            Go Back
          </button>

          <Link
            to="/"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3 font-medium text-white shadow-lg shadow-primary/25 transition-all hover:bg-primary/90 hover:shadow-primary/35"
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