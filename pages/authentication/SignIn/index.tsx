/* src/pages/authentication/SignIn/index.tsx */
import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../../../utils/supabaseClient';
import {
  Mail,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle,
  AlertCircle,
  Shield
} from 'lucide-react';
import { toast } from 'react-hot-toast';

// Role-based route mapping
const ROLE_ROUTES: Record<string, string> = {
  admin: '/admin/dashboard',
  advisor: '/advisor/dashboard',
  parent: '/parent/dashboard',
};

const SignIn: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // State management
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockTimer, setLockTimer] = useState(0);
  const [lastUsedRole, setLastUsedRole] = useState<string | null>(null);

  // Check if user is already logged in
  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', session.user.id)
            .single();

          if (profile?.role && ROLE_ROUTES[profile.role]) {
            navigate(ROLE_ROUTES[profile.role], { replace: true });
          }
        }
      } catch (error) {
        console.error('Session check error:', error);
      }
    };
    checkSession();
  }, [navigate]);

  // Lock timer countdown
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>; // ✅ FIX: Use ReturnType<typeof setTimeout>

    if (isLocked && lockTimer > 0) {
      timer = setTimeout(() => setLockTimer(prev => prev - 1), 1000);
    } else if (lockTimer === 0 && isLocked) {
      setIsLocked(false);
      setLoginAttempts(0);
      toast.success('Account unlocked. You can try again.');
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [isLocked, lockTimer]);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmail(value);
    setEmailError(value && !validateEmail(value) ? 'Please enter a valid email address' : '');
  };

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    toast.dismiss();

    if (isLocked) {
      toast.error(`Account temporarily locked. Please wait ${lockTimer} seconds.`);
      return;
    }

    if (!validateEmail(email)) {
      setEmailError('Please enter a valid email address');
      toast.error('Invalid email format');
      return;
    }

    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    const loadingToast = toast.loading('Authenticating...');

    try {
      // Store remember me preference
      if (rememberMe) {
        localStorage.setItem('sb-remember', 'true');
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        localStorage.setItem('sb-session-expiry', expiresAt.toISOString());
      } else {
        localStorage.removeItem('sb-remember');
        localStorage.removeItem('sb-session-expiry');
      }

      // 1. Authenticate with Supabase
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        const newAttempts = loginAttempts + 1;
        setLoginAttempts(newAttempts);

        if (newAttempts >= 5) {
          setIsLocked(true);
          setLockTimer(60);
          toast.error('Too many failed attempts. Account locked for 60 seconds.', { id: loadingToast });
          setLoading(false);
          return;
        }

        toast.error(authError.message || 'Invalid login credentials', { id: loadingToast });
        setLoading(false);
        return;
      }

      if (!authData.user) {
        toast.error('Authentication failed. Please try again.', { id: loadingToast });
        setLoading(false);
        return;
      }

      // 2. Fetch User Role from Profiles table
      const { data: profile, error: roleError } = await supabase
        .from('profiles')
        .select('role, full_name')
        .eq('id', authData.user.id)
        .single();

      if (roleError || !profile) {
        await supabase.auth.signOut();
        toast.error('Unable to fetch user role. Please contact support.', { id: loadingToast });
        setLoading(false);
        return;
      }

      // Store last used role for display
      setLastUsedRole(profile.role);

      // Reset login attempts on success
      setLoginAttempts(0);
      setIsLocked(false);

      // 3. Success
      toast.success(`Welcome back, ${profile.full_name || 'User'}!`, { id: loadingToast });
      setLoading(false);
      setIsSuccess(true);

      // 4. Redirect
      setTimeout(() => {
        const from = location.state?.from?.pathname || '/';
        let targetPath = from;

        const isRootOrDashboard = ['/', '/admin/dashboard', '/advisor/dashboard', '/parent/dashboard'].includes(from);

        if (isRootOrDashboard) {
          targetPath = ROLE_ROUTES[profile.role] || '/auth/signin';
        }

        navigate(targetPath, { replace: true });
      }, 1500);

    } catch (error) {
      console.error('Sign in error:', error);
      toast.error('An unexpected error occurred. Please try again.', { id: loadingToast });
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0F172A] p-4 sm:p-8">
      <div className="w-full max-w-[1050px] overflow-hidden rounded-[32px] bg-[#1C2434] shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/5">
        <div className="grid grid-cols-1 items-center gap-12 p-8 md:p-20 md:grid-cols-2">

          {/* Left Side - Branding */}
          <div className="flex flex-col items-center md:items-start">
            <h1 className="mb-6 text-center text-3xl font-bold leading-tight text-white md:mb-10 md:text-left md:text-4xl">
              Child Welfare <span className="text-[#3C50E0]">Portal</span>
            </h1>
            <div className="hidden rounded-2xl bg-white p-6 shadow-lg md:inline-block">
              <div className="w-full max-w-[280px] text-center text-2xl font-bold text-[#3C50E0]">
                CW Portal
              </div>
            </div>
            <div className="mt-6 flex items-center gap-2 text-sm text-gray-400">
              <Shield size={16} className="text-[#3C50E0]" />
              <span>Secure & Encrypted Access</span>
            </div>
            {lastUsedRole && (
              <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                <span>Last login as:</span>
                <span className="capitalize text-[#3C50E0]">{lastUsedRole}</span>
              </div>
            )}
          </div>

          {/* Right Side - Sign In Form */}
          <div className="mx-auto w-full max-w-[420px]">
            <h2 className="mb-8 text-center text-4xl font-bold text-white">Sign In</h2>

            {/* Lock warning */}
            {isLocked && (
              <div className="mb-6 flex items-center gap-3 rounded-lg bg-red-500/10 p-4 text-red-400 border border-red-500/20">
                <AlertCircle size={20} className="shrink-0" />
                <span className="text-sm">
                  Account locked for {lockTimer}s. Too many failed attempts.
                </span>
              </div>
            )}

            <form onSubmit={handleSignIn} className="space-y-6">
              {/* Email Field */}
              <div>
                <label className="mb-2.5 block text-sm font-medium text-gray-400">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={handleEmailChange}
                    placeholder="name@example.com"
                    className={`w-full rounded-xl border ${emailError ? 'border-red-500' : 'border-gray-700'} 
                      bg-transparent py-4 pl-6 pr-12 text-white outline-none 
                      focus:border-[#3C50E0] focus:ring-1 focus:ring-[#3C50E0] transition 
                      placeholder:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed`}
                    required
                    disabled={loading || isSuccess || isLocked}
                    aria-label="Email address"
                    aria-invalid={!!emailError}
                  />
                  <Mail className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                </div>
                {emailError && (
                  <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle size={14} />
                    {emailError}
                  </p>
                )}
              </div>

              {/* Password Field */}
              <div>
                <label className="mb-2.5 block text-sm font-medium text-gray-400">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-gray-700 bg-transparent py-4 pl-6 pr-14 text-white outline-none focus:border-[#3C50E0] focus:ring-1 focus:ring-[#3C50E0] transition placeholder:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    required
                    disabled={loading || isSuccess || isLocked}
                    aria-label="Password"
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#3C50E0] transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    disabled={loading || isSuccess || isLocked}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between">
                <label className="flex cursor-pointer items-center text-sm font-medium text-gray-400">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={() => setRememberMe(!rememberMe)}
                    className="h-5 w-5 cursor-pointer appearance-none rounded border border-gray-700 bg-transparent checked:border-[#3C50E0] checked:bg-[#3C50E0] focus:ring-2 focus:ring-[#3C50E0] focus:ring-offset-2 focus:ring-offset-[#1C2434]"
                    disabled={loading || isSuccess || isLocked}
                  />
                  <span className="ml-3">Remember me (7 days)</span>
                </label>
                <Link
                  to="/auth/forgot-password"
                  className="text-sm font-medium text-[#3C50E0] hover:underline hover:text-[#2A3FB8] transition-colors"
                >
                  Forgot password?
                </Link>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || isSuccess || isLocked}
                className={`flex w-full items-center justify-center gap-3 rounded-xl py-4 text-lg font-bold text-white transition-all duration-300 shadow-lg ${isSuccess
                  ? 'bg-green-500 hover:bg-green-600'
                  : 'bg-[#3C50E0] hover:bg-[#2A3FB8] active:scale-[0.98]'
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
                    <span>Authenticating...</span>
                  </>
                ) : (
                  'Sign In'
                )}
              </button>

              {/* Sign Up Link */}
              <div className="mt-6 text-center text-sm text-gray-500">
                Don't have an account?{' '}
                <Link
                  to="/auth/signup"
                  className="font-bold text-[#3C50E0] hover:underline hover:text-[#2A3FB8] transition-colors"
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