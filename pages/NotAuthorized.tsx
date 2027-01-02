/* src/pages/NotAuthorized.tsx */
import React, { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BsShieldLock,
  BsArrowLeft,
  BsHouse,
  BsInfoCircle,
} from 'react-icons/bs';

const NotAuthorized: React.FC = () => {
  const navigate = useNavigate();

  const handleGoBack = useCallback(() => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/', { replace: true });
    }
  }, [navigate]);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 via-white to-blue-50/40 p-4 dark:from-boxdark dark:via-boxdark dark:to-slate-900">
      {/* Decorative background blobs */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-red-200/30 blur-3xl dark:bg-red-900/10" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl dark:bg-primary/5" />

      {/* Centered card */}
      <div
        role="region"
        aria-labelledby="not-authorized-title"
        className="relative z-10 w-full max-w-md rounded-2xl border border-stroke bg-white/95 p-6 shadow-2xl backdrop-blur-sm dark:border-strokedark dark:bg-boxdark/95 dark:shadow-black/20 sm:p-8"
      >
        {/* Icon with pulsing ring */}
        <div className="mx-auto flex h-24 w-24 items-center justify-center" aria-hidden="true">
          <div className="absolute h-24 w-24 animate-ping rounded-full bg-red-100/50 dark:bg-red-900/20" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
            <BsShieldLock className="text-5xl text-red-500 dark:text-red-400" />
          </div>
        </div>

        {/* Title */}
        <h1
          id="not-authorized-title"
          className="mt-6 text-center text-2xl font-bold text-black dark:text-white sm:text-3xl"
        >
          Access Denied
        </h1>

        {/* Description */}
        <p className="mt-3 text-center text-sm text-gray-500 dark:text-gray-400">
          You don't have permission to access this page. Please contact your administrator if you believe this is a mistake.
        </p>

        {/* Divider */}
        <div className="my-6 border-t border-stroke dark:border-strokedark" />

        {/* Help Box */}
        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 dark:border-blue-900/20 dark:bg-blue-900/10">
          <div className="flex items-start gap-3">
            <BsInfoCircle className="mt-0.5 shrink-0 text-blue-500 dark:text-blue-400" size={18} />
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <p className="font-semibold text-gray-700 dark:text-gray-300">Need help?</p>
              <p className="mt-0.5 text-xs">
                Check that you are signed in with the right account or contact your system administrator for assistance.
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleGoBack}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-stroke bg-white py-3 text-sm font-medium text-black transition-all hover:bg-gray-50 hover:shadow-sm dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-gray-800"
          >
            <BsArrowLeft size={18} />
            Go Back
          </button>

          <Link
            to="/"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-all hover:bg-primary/90 hover:shadow-primary/35"
          >
            <BsHouse size={18} />
            Go to Home
          </Link>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-[10px] text-gray-400 dark:text-gray-500">
          If you believe you should have access, please contact your administrator.
        </p>
      </div>
    </div>
  );
};

export default NotAuthorized;