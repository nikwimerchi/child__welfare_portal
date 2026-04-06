import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../../utils/supabaseClient';
import { RWANDA_LOCATIONS } from '../../../src/data/rwandaLocations';
import { Eye, EyeOff, User, Mail, MapPin, Loader2, CheckCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import Logo from '@/images/logo.png'; 

const SignUp: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    province: '',
    district: '',
    sector: '',
    cell: '',
    village: '',
    role: 'parent',
    password: '',
    confirmPassword: '',
  });

  const passwordStrength = useMemo(() => {
    let score = 0;
    if (!formData.password) return 0;
    if (formData.password.length >= 8) score++;
    if (/[A-Z]/.test(formData.password)) score++;
    if (/\d/.test(formData.password)) score++;
    if (/[^A-Za-z0-9]/.test(formData.password)) score++;
    return score;
  }, [formData.password]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const newState = { ...prev, [name]: value };
      if (name === 'province') {
        newState.district = ''; newState.sector = ''; newState.cell = ''; newState.village = '';
      } else if (name === 'district') {
        newState.sector = ''; newState.cell = ''; newState.village = '';
      } else if (name === 'sector') {
        newState.cell = ''; newState.village = '';
      }
      return newState;
    });
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match!");
      return;
    }

    setLoading(true);
    const loadingToast = toast.loading('Creating your account...');

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: formData.email,
      password: formData.password,
      options: {
        data: {
          full_name: formData.fullName,
          role: formData.role,
          province: formData.province,
          district: formData.district,
          sector: formData.sector,
        }
      }
    });

    if (authError) {
      toast.error(authError.message, { id: loadingToast });
      setLoading(false);
    } else if (authData.user) {
      toast.success("Success! Please verify your email.", { id: loadingToast });
      setIsSuccess(true);
      setLoading(false);
      setTimeout(() => navigate('/auth/signin'), 2500);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0F172A] p-4 py-12 sm:p-8">
      <div className="w-full max-w-[1100px] overflow-hidden rounded-[32px] bg-[#1C2434] shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/5">
        <div className="grid grid-cols-1 items-start gap-12 p-8 md:grid-cols-2 md:p-16">
          <div className="sticky top-0 flex flex-col items-center md:items-start">
            <h1 className="mb-10 text-center text-3xl font-bold leading-tight text-white md:text-left md:text-4xl">
              Child Welfare <span className="text-[#3C50E0]">Portal</span>
            </h1>
            <div className="hidden md:inline-block rounded-2xl bg-white p-6 shadow-lg mb-8">
              <img src={Logo} alt="Logo" className="w-full max-w-[240px] object-contain" />
            </div>
            <p className="hidden text-gray-400 md:block max-w-sm leading-relaxed">
              Create an account to access family support services, connect with advisors, and manage welfare applications securely.
            </p>
          </div>

          {/* Right Side: Form */}
          <div className="w-full">
            <h2 className="mb-10 text-2xl font-bold text-white">Create Account</h2>

            <form onSubmit={handleSignUp} className="space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-gray-500">Full Name</label>
                  <div className="relative">
                    <input type="text" name="fullName" required placeholder="John Doe" onChange={handleChange} className="w-full rounded-xl border border-gray-700 bg-transparent py-3.5 pl-5 pr-10 text-white outline-none focus:border-[#3C50E0] transition" />
                    <User size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-gray-500">Email Address</label>
                  <div className="relative">
                    <input type="email" name="email" required placeholder="email@example.com" onChange={handleChange} className="w-full rounded-xl border border-gray-700 bg-transparent py-3.5 pl-5 pr-10 text-white outline-none focus:border-[#3C50E0] transition" />
                    <Mail size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  </div>
                </div>
              </div>

              {/* Location Details */}
              <div className="rounded-2xl border border-gray-800 bg-black/20 p-5">
                <div className="mb-4 flex items-center gap-2 text-[#3C50E0]">
                  <MapPin size={16} />
                  <span className="text-xs font-bold uppercase tracking-widest">Location</span>
                </div>
                <div className="space-y-4">
                  <select name="province" value={formData.province} onChange={handleChange} required className="w-full rounded-xl border border-gray-700 bg-[#1C2434] py-3 px-4 text-white outline-none focus:border-[#3C50E0]">
                    <option value="">Select Province</option>
                    {Object.keys(RWANDA_LOCATIONS).map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <div className="grid grid-cols-2 gap-4">
                    <select name="district" value={formData.district} onChange={handleChange} required disabled={!formData.province} className="w-full rounded-xl border border-gray-700 bg-[#1C2434] py-3 px-4 text-white outline-none focus:border-[#3C50E0] disabled:opacity-30">
                      <option value="">District</option>
                      {formData.province && Object.keys(RWANDA_LOCATIONS[formData.province]).map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <select name="sector" value={formData.sector} onChange={handleChange} required disabled={!formData.district} className="w-full rounded-xl border border-gray-700 bg-[#1C2434] py-3 px-4 text-white outline-none focus:border-[#3C50E0] disabled:opacity-30">
                      <option value="">Sector</option>
                      {formData.province && formData.district && RWANDA_LOCATIONS[formData.province][formData.district].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* Role Toggle */}
              <div className="grid grid-cols-2 gap-4">
                {['parent', 'advisor'].map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setFormData(p => ({ ...p, role }))}
                    className={`rounded-xl border py-3 text-sm font-bold capitalize transition-all ${
                      formData.role === role 
                      ? 'border-[#3C50E0] bg-[#3C50E0]/10 text-[#3C50E0]' 
                      : 'border-gray-700 text-gray-400 hover:border-gray-500'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>

              {/* Passwords */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="relative">
                  <input type={showPassword ? "text" : "password"} name="password" required placeholder="Password" onChange={handleChange} className="w-full rounded-xl bg-[#FFFBEB] py-3.5 px-5 text-[#1C2434] outline-none focus:ring-2 focus:ring-[#3C50E0] font-medium" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-4 text-gray-500">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                  <div className="mt-2 h-1 w-full bg-gray-800 rounded-full overflow-hidden">
                    <div className={`h-full transition-all ${passwordStrength > 2 ? 'bg-green-500' : passwordStrength > 1 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${(passwordStrength / 4) * 100}%` }} />
                  </div>
                </div>
                <div className="relative">
                  <input type={showConfirmPassword ? "text" : "password"} name="confirmPassword" required placeholder="Confirm" onChange={handleChange} className="w-full rounded-xl border border-gray-700 bg-transparent py-3.5 px-5 text-white outline-none focus:border-[#3C50E0] transition" />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-4 text-gray-500">
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || isSuccess}
                className={`flex w-full items-center justify-center gap-3 rounded-xl py-4 font-bold text-white shadow-lg transition-all ${
                  isSuccess ? 'bg-green-500' : 'bg-[#3C50E0] hover:bg-opacity-90'
                } disabled:opacity-50`}
              >
                {isSuccess ? <CheckCircle className="animate-bounce" /> : loading ? <Loader2 className="animate-spin" /> : null}
                {isSuccess ? "Registration Successful!" : loading ? "Creating Account..." : "Create Free Account"}
              </button>

              <p className="text-center text-sm text-gray-500">
                Already have an account? <Link to="/auth/signin" className="font-bold text-[#3C50E0] hover:underline">Sign In</Link>
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUp;