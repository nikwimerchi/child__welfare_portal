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
  Shield,
  Sparkles,
  Lock,
  User,
  ArrowRight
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
    let timer: ReturnType<typeof setTimeout>;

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
      if (rememberMe) {
        localStorage.setItem('sb-remember', 'true');
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        localStorage.setItem('sb-session-expiry', expiresAt.toISOString());
      } else {
        localStorage.removeItem('sb-remember');
        localStorage.removeItem('sb-session-expiry');
      }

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

      setLastUsedRole(profile.role);
      setLoginAttempts(0);
      setIsLocked(false);

      toast.success(`Welcome back, ${profile.full_name || 'User'}!`, { id: loadingToast });
      setLoading(false);
      setIsSuccess(true);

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
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#1C2434] to-[#0F172A] p-4 sm:p-8 overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-[#3C50E0]/10 blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-[#3C50E0]/5 blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-64 w-64 rounded-full bg-[#3C50E0]/5 blur-2xl"></div>
      </div>

      <div className="relative w-full max-w-[1100px] animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="overflow-hidden rounded-3xl bg-white/5 backdrop-blur-xl shadow-2xl ring-1 ring-white/10 dark:bg-[#1C2434]/90">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            {/* Left Side - Branding */}
            <div className="relative flex flex-col items-center justify-center p-8 lg:p-12 bg-gradient-to-br from-[#3C50E0]/20 via-transparent to-transparent">
              <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiMzQzUwRTAiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-50"></div>

              <div className="relative z-10 text-center lg:text-left">
                <div className="mb-6 inline-flex items-center gap-3 rounded-full bg-[#3C50E0]/20 px-4 py-2 text-sm font-medium text-[#3C50E0] ring-1 ring-[#3C50E0]/30 backdrop-blur-sm">
                  <Sparkles className="h-4 w-4" />
                  <span>Child Welfare System</span>
                </div>

                <h1 className="mb-4 text-4xl font-bold leading-tight text-white lg:text-5xl">
                  Child Welfare <br />
                  <span className="bg-gradient-to-r from-[#3C50E0] to-[#6366F1] bg-clip-text text-transparent">Portal</span>
                </h1>

                <p className="mb-8 text-sm text-gray-400 lg:text-base">
                  Secure access for authorized personnel protecting children's futures.
                </p>

                <div className="hidden lg:block space-y-4">
                  <div className="flex items-center gap-3 rounded-xl bg-white/5 p-4 ring-1 ring-white/10 backdrop-blur-sm">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#3C50E0]/20 text-[#3C50E0]">
                      <Shield className="h-5 w-5" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium text-white">Enterprise-Grade Security</p>
                      <p className="text-xs text-gray-400">End-to-end encrypted access</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-xl bg-white/5 p-4 ring-1 ring-white/10 backdrop-blur-sm">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#3C50E0]/20 text-[#3C50E0]">
                      <User className="h-5 w-5" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium text-white">Role-Based Access</p>
                      <p className="text-xs text-gray-400">Admin, Advisor, Parent roles</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Side - Sign In Form */}
            <div className="flex items-center justify-center p-8 lg:p-12">
              <div className="w-full max-w-[380px]">
                <div className="mb-8 text-center lg:text-left">
                  <h2 className="text-2xl font-bold text-white">Welcome Back</h2>
                  <p className="mt-1 text-sm text-gray-400">Sign in to continue to your dashboard</p>
                </div>

                {isLocked && (
                  <div className="mb-6 flex items-center gap-3 rounded-xl bg-red-500/10 p-4 text-red-400 border border-red-500/20 animate-shake">
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <span className="text-sm">
                      Account locked for {lockTimer}s. Too many failed attempts.
                    </span>
                  </div>
                )}

                <form onSubmit={handleSignIn} className="space-y-5">
                  {/* Email Field */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-300">
                      Email Address
                    </label>
                    <div className="relative group">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 transition-colors group-focus-within:text-[#3C50E0]">
                        <Mail className="h-5 w-5" />
                      </div>
                      <input
                        type="email"
                        value={email}
                        onChange={handleEmailChange}
                        placeholder="name@example.com"
                        className={`w-full rounded-xl border ${emailError ? 'border-red-500/50 focus:border-red-500' : 'border-gray-700/50 focus:border-[#3C50E0]'
                          } bg-white/5 py-3.5 pl-11 pr-4 text-white placeholder:text-gray-600 outline-none transition-all duration-200 focus:ring-2 focus:ring-[#3C50E0]/30 focus:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed`}
                        required
                        disabled={loading || isSuccess || isLocked}
                      />
                      {emailError && (
                        <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {emailError}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Password Field */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-300">
                      Password
                    </label>
                    <div className="relative group">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 transition-colors group-focus-within:text-[#3C50E0]">
                        <Lock className="h-5 w-5" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full rounded-xl border border-gray-700/50 bg-white/5 py-3.5 pl-11 pr-12 text-white placeholder:text-gray-600 outline-none transition-all duration-200 focus:border-[#3C50E0] focus:ring-2 focus:ring-[#3C50E0]/30 focus:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
                        required
                        disabled={loading || isSuccess || isLocked}
                        minLength={6}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 transition-colors hover:text-[#3C50E0] disabled:opacity-50"
                        disabled={loading || isSuccess || isLocked}
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me & Forgot Password */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-400 transition-colors hover:text-gray-300">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={() => setRememberMe(!rememberMe)}
                        className="h-4 w-4 cursor-pointer rounded border-gray-700 bg-white/5 text-[#3C50E0] focus:ring-2 focus:ring-[#3C50E0]/30 focus:ring-offset-0"
                        disabled={loading || isSuccess || isLocked}
                      />
                      <span>Remember me (7 days)</span>
                    </label>
                    <Link
                      to="/auth/forgot-password"
                      className="text-sm font-medium text-[#3C50E0] transition-colors hover:text-[#6366F1] hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading || isSuccess || isLocked}
                    className={`group relative w-full overflow-hidden rounded-xl py-3.5 font-semibold text-white transition-all duration-300 ${isSuccess
                      ? 'bg-gradient-to-r from-green-500 to-emerald-600'
                      : 'bg-gradient-to-r from-[#3C50E0] to-[#6366F1] hover:shadow-lg hover:shadow-[#3C50E0]/30 active:scale-[0.98]'
                      } disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100`}
                  >
                    <span className="relative flex items-center justify-center gap-2">
                      {isSuccess ? (
                        <>
                          <CheckCircle className="h-5 w-5 animate-bounce" />
                          Welcome Back!
                        </>
                      ) : loading ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" />
                          Authenticating...
                        </>
                      ) : (
                        <>
                          Sign In
                          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </>
                      )}
                    </span>
                  </button>

                  {/* Sign Up Link */}
                  <div className="mt-6 text-center text-sm text-gray-500">
                    Don't have an account?{' '}
                    <Link
                      to="/auth/signup"
                      className="font-semibold text-[#3C50E0] transition-colors hover:text-[#6366F1] hover:underline"
                    >
                      Sign Up
                    </Link>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-gray-600">
          © {new Date().getFullYear()} Child Welfare Portal. All rights reserved.
        </div>
      </div>
    </div>
  );
};

export default SignIn;