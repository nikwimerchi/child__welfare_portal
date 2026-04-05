import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../../utils/supabaseClient';
import { BsEnvelope, BsEye, BsEyeSlash } from 'react-icons/bs';

const SignIn = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      alert(`Login Error: ${error.message}`);
      setLoading(false);
      return;
    }

    if (data.user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();

      const dashboardMap: Record<string, string> = {
        admin: '/admin/dashboard',
        advisor: '/advisor/dashboard',
        parent: '/parent/dashboard'
      };
      navigate(dashboardMap[profile?.role || ''] || '/');
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-gray-2 font-satoshi dark:bg-boxdark lg:flex-row lg:px-20 transition-colors duration-300">

      {/* Left Branding Section */}
      <div className="flex w-full flex-col items-center justify-center p-8 lg:w-1/2">
        <h2 className="text-center text-2xl text-black dark:text-white">
          Child & Family Welfare
        </h2>
        <h2 className="mt-2 text-center text-5xl font-bold text-primary">
          Portal
        </h2>
        <div className="mt-10 flex justify-center">
          <img
            src="/src/images/logo.png"
            alt="Family Illustration"
            className="h-auto w-full max-w-[420px] object-contain"
          />
        </div>
      </div>

      {/* Right Form Section */}
      <div className="flex w-full flex-col items-center justify-center p-8 lg:w-1/2">
        <div className="w-full max-w-md rounded-sm border border-stroke bg-white p-8 shadow-default dark:border-strokedark dark:bg-boxdark-2">
          <h2 className="mb-10 text-center text-4xl  text-black dark:text-white">
            Sign In
          </h2>

          <form onSubmit={handleSignIn} className="space-y-6">
            <div>
              <label className="mb-2.5 block text-sm font-medium text-black dark:text-white">
                Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  placeholder="admin@gmail.com"
                  required
                  className="w-full rounded-lg border border-stroke bg-transparent py-4 pl-6 pr-10 text-black outline-none focus:border-primary dark:border-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
                  onChange={(e) => setEmail(e.target.value)}
                />
                <BsEnvelope className="absolute right-4 top-1/2 -translate-y-1/2 text-body dark:text-bodydark" size={22} />
              </div>
            </div>

            <div>
              <label className="mb-2.5 block text-sm font-medium text-black dark:text-white">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="•••••"
                  required
                  className="w-full rounded-lg border border-stroke bg-transparent py-4 pl-6 pr-10 text-black outline-none focus:border-primary dark:border-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-body hover:text-primary transition-colors dark:text-bodydark"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <BsEyeSlash size={22} /> : <BsEye size={22} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-4 w-full rounded-lg bg-primary py-4 text-xl font-bold text-white shadow-md transition hover:bg-opacity-90 active:scale-[0.98] disabled:bg-opacity-70"
            >
              {loading ? (
                <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-body font-medium dark:text-bodydark">
              Don't have an account?{' '}
              <Link to="/auth/signup" className="font-semibold text-primary hover:underline">
                Sign Up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignIn;