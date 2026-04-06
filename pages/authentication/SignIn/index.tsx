/* src/pages/authentication/SignIn.tsx */
import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../../../utils/supabaseClient';
import { Mail, Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import Logo from '@/images/logo.png';

const SignIn: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Fallback destination if no 'from' state exists
  const from = location.state?.from || '/';

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const loadingToast = toast.loading('Authenticating...');

    localStorage.setItem('sb-remember', rememberMe.toString());

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    // 1. Authenticate with Supabase
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !authData.user) {
      toast.error(authError?.message || 'Invalid login credentials', { id: loadingToast });
      setLoading(false);
      return;
    }

    // 2. Fetch User Role from Profiles table
    const { data: profile, error: roleError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', authData.user.id)
      .single();

    if (roleError || !profile) {
      toast.error('Session established, but failed to fetch user role.', { id: loadingToast });
      setLoading(false);
      return;
    }

    // 3. Success UI updates
    toast.success('Welcome back!', { id: loadingToast });
    setLoading(false);
    setIsSuccess(true);

    // 4. Dynamic Redirect Logic
    setTimeout(() => {
      let targetPath = from;

      // If landing on root or a generic path, route based on role
      if (from === '/' || from === '/admin/dashboard') {
        switch (profile.role) {
          case 'admin':
            targetPath = '/admin/dashboard';
            break;
          case 'advisor':
            targetPath = '/advisor/dashboard';
            break;
          case 'parent':
            targetPath = '/parent/dashboard';
            break;
          default:
            targetPath = '/auth/signin';
        }
      }

      navigate(targetPath, { replace: true });
    }, 1500);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0F172A] p-4 sm:p-8">
      <div className="w-full max-w-[1050px] overflow-hidden rounded-[32px] bg-[#1C2434] shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/5">
        <div className="grid grid-cols-1 items-center gap-12 p-8 md:p-20 md:grid-cols-2">

          <div className="flex flex-col items-center md:items-start">
            <h1 className="mb-6 text-center text-3xl font-bold leading-tight text-white md:mb-10 md:text-left md:text-4xl">
              Child Welfare <span className="text-[#3C50E0]">Portal</span>
            </h1>
            <div className="hidden rounded-2xl bg-white p-6 shadow-lg md:inline-block">
              <img src={Logo} alt="Logo" className="w-full max-w-[280px] object-contain" />
            </div>
          </div>

          <div className="mx-auto w-full max-w-[420px]">
            <h2 className="mb-12 text-center text-4xl font-bold text-white">Sign In</h2>

            <form onSubmit={handleSignIn} className="space-y-6">
              <div>
                <label className="mb-2.5 block text-sm font-medium text-gray-400">Email</label>
                <div className="relative">
                  <input
                    type="email"
                    name="email"
                    placeholder="name@gmail.com"
                    className="w-full rounded-xl border border-gray-700 bg-transparent py-4 pl-6 pr-12 text-white outline-none focus:border-[#3C50E0] focus:ring-1 focus:ring-[#3C50E0] transition placeholder:text-gray-600"
                    required
                  />
                  <Mail className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                </div>
              </div>

              <div>
                <label className="mb-2.5 block text-sm font-medium text-gray-400">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="••••••••••••"
                    className="w-full rounded-xl border-none bg-[#FFFBEB] py-4 pl-6 pr-14 font-medium text-[#1C2434] outline-none focus:ring-2 focus:ring-[#3C50E0] transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#3C50E0]"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex cursor-pointer items-center text-sm font-medium text-gray-400">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={() => setRememberMe(!rememberMe)}
                    className="h-5 w-5 cursor-pointer appearance-none rounded border border-gray-700 bg-transparent checked:border-[#3C50E0] checked:bg-[#3C50E0]"
                  />
                  <span className="ml-3">Remember me</span>
                </label>
                <Link to="/auth/forgot-password" rounded-md className="text-sm font-medium text-[#3C50E0] hover:underline">
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading || isSuccess}
                className={`flex w-full items-center justify-center gap-3 rounded-xl py-4 text-lg font-bold text-white transition-all duration-300 shadow-lg ${isSuccess ? 'bg-green-500' : 'bg-[#3C50E0] hover:bg-opacity-90'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isSuccess ? (
                  <>
                    <CheckCircle className="animate-bounce" size={24} />
                    <span>Welcome Back!</span>
                  </>
                ) : loading ? (
                  <>
                    <Loader2 className="animate-spin" size={22} />
                    <span>Processing...</span>
                  </>
                ) : (
                  'Sign In'
                )}
              </button>

              <div className="mt-6 text-center text-sm text-gray-500">
                Don't have any account?{' '}
                <Link
                  to="/auth/signup"
                  className="font-bold text-[#3C50E0] hover:underline"
                >
                  Sign Up
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignIn;