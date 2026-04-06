import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../../../utils/supabaseClient';
import { Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import Logo from '@/images/logo.png'; 

const SignIn: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const from = location.state?.from || '/admin/dashboard';

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
    } else {
      navigate(from, { replace: true });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0F172A] p-4 sm:p-8">
      <div className="w-full max-w-[1050px] overflow-hidden rounded-[32px] bg-[#1C2434] shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/5">
        <div className="grid grid-cols-1 items-center gap-12 p-8 md:p-20 md:grid-cols-2">
          
          <div className="flex flex-col items-center md:items-start">
            <h1 className="mb-10 text-center text-3xl font-bold leading-tight text-white md:text-left md:text-4xl">
              Child & Family Welfare <span className="text-[#3C50E0]">Portal</span>
            </h1>
            <div className="inline-block rounded-2xl bg-white p-6 shadow-lg">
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
                <Link to="/auth/forgot-password" className="text-sm font-medium text-[#3C50E0] hover:underline">
                  Forgot password?
                </Link>
              </div>

              {error && <div className="text-center text-sm text-red-400">{error}</div>}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3C50E0] py-4 text-lg font-bold text-white hover:bg-opacity-90 disabled:opacity-50"
              >
                {loading && <Loader2 className="animate-spin" size={22} />}
                {loading ? 'Processing...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignIn;