/* src/pages/authentication/SignUp/index.tsx */
import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../../utils/supabaseClient';
import {
  Mail, Eye, EyeOff, Loader2, CheckCircle, AlertCircle,
  User, Users, Shield, MapPin, Phone, ArrowRight
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import Logo from '@/images/logo.png';
import { RWANDA_LOCATIONS } from '../../../src/data/rwandaLocations';

const ROLES = [
  { value: 'parent', label: 'Parent', icon: Users, description: 'For parents and guardians' },
  { value: 'advisor', label: 'Advisor', icon: User, description: 'For advisors and counselors' },
];

interface LocationSelectProps {
  label: string;
  value: string;
  options: string[];
  placeholder: string;
  onChange: (value: string) => void;
  disabled: boolean;
}

const LocationSelect = ({ label, value, options, placeholder, onChange, disabled }: LocationSelectProps) => (
  <label className="block">
    <span className="mb-1.5 block text-xs font-medium text-gray-400">{label}</span>
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      className="w-full appearance-none rounded-xl border border-gray-700 bg-[#172131] px-4 py-3 text-sm text-white outline-none transition focus:border-[#3C50E0] focus:ring-2 focus:ring-[#3C50E0]/30 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <option value="">{placeholder}</option>
      {options.map(option => <option key={option} value={option}>{option}</option>)}
    </select>
  </label>
);

const LocationField = ({ label, name, value, placeholder, onChange, disabled }: { label: string; name: string; value: string; placeholder: string; onChange: (value: string) => void; disabled: boolean }) => (
  <label className="block">
    <span className="mb-1.5 block text-xs font-medium text-gray-400">{label}</span>
    <div className="relative">
      <input
        type="text"
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-gray-700 bg-transparent py-3 pl-4 pr-11 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#3C50E0] focus:ring-2 focus:ring-[#3C50E0]/30 disabled:opacity-50"
        disabled={disabled}
      />
      <MapPin className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
    </div>
  </label>
);

const SignUp: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Form fields
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    role: 'parent' as string,
    village: '',
    province: '',
    district: '',
    sector: '',
    cell: '',
    phone: '',
  });

  const [selectedProvince, setSelectedProvince] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');

  const provinces = useMemo(() => Object.keys(RWANDA_LOCATIONS), []);
  const districts = useMemo(
    () => selectedProvince ? Object.keys(RWANDA_LOCATIONS[selectedProvince] || {}) : [],
    [selectedProvince]
  );
  const sectors = useMemo(
    () => selectedProvince && selectedDistrict
      ? RWANDA_LOCATIONS[selectedProvince]?.[selectedDistrict] || []
      : [],
    [selectedProvince, selectedDistrict]
  );

  // Validation errors
  const [errors, setErrors] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    terms: '',
  });

  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    label: 'Weak',
    color: 'red',
    requirements: {
      length: false,
      uppercase: false,
      lowercase: false,
      number: false,
      special: false,
    }
  });

  const strengthClasses: Record<string, { bar: string; text: string }> = {
    red: { bar: 'bg-red-500', text: 'text-red-400' },
    orange: { bar: 'bg-orange-500', text: 'text-orange-400' },
    yellow: { bar: 'bg-yellow-500', text: 'text-yellow-400' },
    green: { bar: 'bg-green-500', text: 'text-green-400' },
  };

  const validateEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validatePassword = (password: string) => {
    const requirements = {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[^a-zA-Z0-9]/.test(password),
    };

    const score = Object.values(requirements).filter(Boolean).length;

    const strengthMap = [
      { score: 0, label: 'Very Weak', color: 'red' },
      { score: 1, label: 'Weak', color: 'red' },
      { score: 2, label: 'Fair', color: 'orange' },
      { score: 3, label: 'Good', color: 'yellow' },
      { score: 4, label: 'Strong', color: 'green' },
      { score: 5, label: 'Very Strong', color: 'green' },
    ];

    return {
      score,
      label: strengthMap[score]?.label || 'Weak',
      color: strengthMap[score]?.color || 'red',
      requirements,
    };
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Real-time validation
    if (name === 'email') {
      setErrors(prev => ({
        ...prev,
        email: value && !validateEmail(value) ? 'Please enter a valid email address' : '',
      }));
    }

    if (name === 'password') {
      const strength = validatePassword(value);
      setPasswordStrength(strength);
      setErrors(prev => ({
        ...prev,
        password: value && value.length < 8 ? 'Password must be at least 8 characters' : '',
      }));
    }

    if (name === 'confirmPassword') {
      setErrors(prev => ({
        ...prev,
        confirmPassword: value && value !== formData.password ? 'Passwords do not match' : '',
      }));
    }
  };

  const handleLocationChange = (field: 'province' | 'district' | 'sector' | 'cell' | 'village', value: string) => {
    if (field === 'province') {
      setSelectedProvince(value);
      setSelectedDistrict('');
      setFormData(prev => ({ ...prev, province: value, district: '', sector: '', cell: '', village: '' }));
      return;
    }
    if (field === 'district') {
      setSelectedDistrict(value);
      setFormData(prev => ({ ...prev, district: value, sector: '', cell: '', village: '' }));
      return;
    }
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleGoogleSignUp = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/signin`,
      },
    });

    if (error) {
      console.error('Google sign-up error:', error);
      toast.error(error.message || 'Unable to continue with Google');
      setLoading(false);
    }
  };

  const handleSocialSignUp = (provider: string) => {
    toast(`🔜 Sign up with ${provider} coming soon!`, {
      icon: '🚀',
      style: {
        background: '#1C2434',
        color: '#fff',
        border: '1px solid #3C50E0',
        borderRadius: '12px',
        padding: '12px 20px',
      },
      duration: 3000,
    });
  };

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    toast.dismiss();
    setErrors({ email: '', password: '', confirmPassword: '', fullName: '', terms: '' });

    // Validate all fields
    let hasError = false;

    if (!validateEmail(formData.email)) {
      setErrors(prev => ({ ...prev, email: 'Please enter a valid email address' }));
      hasError = true;
    }

    if (formData.password.length < 8) {
      setErrors(prev => ({ ...prev, password: 'Password must be at least 8 characters' }));
      hasError = true;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }));
      hasError = true;
    }

    if (!formData.fullName.trim()) {
      setErrors(prev => ({ ...prev, fullName: 'Full name is required' }));
      hasError = true;
    }

    if (!agreeTerms) {
      setErrors(prev => ({ ...prev, terms: 'You must agree to the terms' }));
      hasError = true;
    }

    if (hasError) {
      toast.error('Please fix all errors before submitting');
      return;
    }

    setLoading(true);
    const loadingToast = toast.loading('Creating your account...');
    const signupRole = formData.role === 'advisor' ? 'advisor' : 'parent';

    try {
      // 1. Sign up with Supabase
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName.trim(),
            role: signupRole,
            village: formData.village.trim() || null,
            province: formData.province || null,
            district: formData.district || null,
            sector: formData.sector || null,
            cell: formData.cell.trim() || null,
            phone: formData.phone.trim() || null,
          },
        },
      });

      if (signUpError) {
        toast.error(signUpError.message || 'Sign up failed. Please try again.', { id: loadingToast });
        setLoading(false);
        return;
      }

      if (!authData.user) {
        toast.error('Account creation failed. Please try again.', { id: loadingToast });
        setLoading(false);
        return;
      }

      // 2. Create profile in profiles table
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([
          {
            id: authData.user.id,
            email: formData.email.trim(),
            full_name: formData.fullName.trim(),
            role: signupRole,
            village: formData.village.trim() || null,
            province: formData.province || null,
            district: formData.district || null,
            sector: formData.sector || null,
            cell: formData.cell.trim() || null,
            phone: formData.phone.trim() || null,
            created_at: new Date().toISOString(),
          },
        ]);

      if (profileError) {
        // Rollback: Delete auth user if profile creation fails
        await supabase.auth.admin.deleteUser(authData.user.id);
        toast.error('Failed to create profile. Please try again.', { id: loadingToast });
        setLoading(false);
        return;
      }

      // 3. Success
      toast.success('Account created successfully! 🎉', { id: loadingToast });
      setLoading(false);
      setIsSuccess(true);

      // 4. Redirect to sign in after 2 seconds
      setTimeout(() => {
        navigate('/auth/signin', {
          state: { message: 'Account created! Please sign in.' }
        });
      }, 2000);

    } catch (error) {
      console.error('Sign up error:', error);
      toast.error('An unexpected error occurred. Please try again.', { id: loadingToast });
      setLoading(false);
    }
  };

    return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B1220] p-3 sm:p-6 lg:p-8">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(60,80,224,0.22),transparent_34%),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.12),transparent_28%)]" />
      <div className="relative w-full max-w-[1120px] overflow-hidden rounded-3xl border border-white/10 bg-[#172131]/95 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-[0.85fr_1.15fr]">

          {/* Left Side - Branding */}
          <div className="flex flex-col items-center justify-center border-b border-white/10 bg-white/[0.03] p-6 text-center sm:p-10 lg:items-start lg:border-b-0 lg:border-r lg:p-12 lg:text-left">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-300">
              <Shield size={13} /> Trusted care platform
            </div>
            <h1 className="mb-4 text-3xl font-bold leading-tight text-white sm:text-4xl lg:mb-8 lg:text-5xl">
              Child Welfare <span className="text-[#3C50E0]">Portal</span>
            </h1>
            <p className="max-w-sm text-sm leading-6 text-slate-300 lg:text-base">
              Keep children’s growth, health records, and family support connected in one secure place.
            </p>
            <div className="mt-8 hidden rounded-2xl bg-white p-5 shadow-lg shadow-blue-950/20 lg:inline-block">
              <img src={Logo} alt="Child Welfare Portal logo" className="w-full max-w-[220px] object-contain" />
            </div>
            <div className="mt-6 flex items-center gap-2 text-sm text-slate-400">
              <Users size={16} className="text-[#3C50E0]" />
              <span>Join our community of caregivers</span>
            </div>
          </div>

          {/* Right Side - Sign Up Form */}
          <div className="mx-auto w-full max-w-[500px] p-6 sm:p-10 lg:p-12">
            <div className="mb-7">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">Get started</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">Create Account</h2>
              <p className="mt-2 text-sm text-slate-400">Set up your secure access to the portal.</p>
            </div>

            <form onSubmit={handleSignUp} className="space-y-4">
              {/* Full Name */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-400">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    placeholder="John Doe"
                      className={`w-full rounded-xl border ${errors.fullName ? 'border-red-500' : 'border-gray-700'} 
                      bg-transparent py-3 pl-6 pr-12 text-white outline-none 
                      transition focus:border-[#3C50E0] focus:ring-2 focus:ring-[#3C50E0]/30 
                      placeholder:text-gray-600 disabled:opacity-50`}
                    required
                    disabled={loading || isSuccess}
                  />
                  <User className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                </div>
                {errors.fullName && (
                  <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle size={14} />
                    {errors.fullName}
                  </p>
                )}
              </div>

              {/* Email */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-400">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="name@example.com"
                      className={`w-full rounded-xl border ${errors.email ? 'border-red-500' : 'border-gray-700'} 
                      bg-transparent py-3 pl-6 pr-12 text-white outline-none 
                      transition focus:border-[#3C50E0] focus:ring-2 focus:ring-[#3C50E0]/30 
                      placeholder:text-gray-600 disabled:opacity-50`}
                    required
                    disabled={loading || isSuccess}
                  />
                  <Mail className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle size={14} />
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-400">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="Create a strong password"
                      className={`w-full rounded-xl border ${errors.password ? 'border-red-500' : 'border-gray-700'} 
                      bg-transparent py-3 pl-6 pr-14 text-white outline-none 
                      transition focus:border-[#3C50E0] focus:ring-2 focus:ring-[#3C50E0]/30 
                      placeholder:text-gray-600 disabled:opacity-50`}
                    required
                    minLength={8}
                    disabled={loading || isSuccess}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#3C50E0] transition-colors"
                    disabled={loading || isSuccess}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>

                {/* Password Strength Indicator */}
                {formData.password && (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-1.5 rounded-full bg-gray-700 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${strengthClasses[passwordStrength.color].bar}`}
                          style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                        />
                      </div>
                      <span className={`text-xs font-medium ${strengthClasses[passwordStrength.color].text}`}>
                        {passwordStrength.label}
                      </span>
                    </div>
                    {/* Password requirements checklist */}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      {Object.entries(passwordStrength.requirements).map(([key, met]) => (
                        <div key={key} className={`flex items-center gap-1 ${met ? 'text-green-400' : 'text-gray-500'}`}>
                          <span>{met ? '✓' : '○'}</span>
                          <span className="capitalize">{key}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {errors.password && (
                  <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle size={14} />
                    {errors.password}
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-400">
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    placeholder="Confirm your password"
                      className={`w-full rounded-xl border ${errors.confirmPassword ? 'border-red-500' : 'border-gray-700'} 
                      bg-transparent py-3 pl-6 pr-14 text-white outline-none 
                      transition focus:border-[#3C50E0] focus:ring-2 focus:ring-[#3C50E0]/30 
                      placeholder:text-gray-600 disabled:opacity-50`}
                    required
                    disabled={loading || isSuccess}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#3C50E0] transition-colors"
                    disabled={loading || isSuccess}
                  >
                    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle size={14} />
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              {/* Role Selection */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-400">
                  I am a <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    name="role"
                    value={formData.role}
                    onChange={handleInputChange}
                    className="w-full rounded-xl border border-gray-700 bg-transparent py-3 pl-6 pr-12 text-white outline-none focus:border-[#3C50E0] focus:ring-1 focus:ring-[#3C50E0] transition appearance-none disabled:opacity-50"
                    disabled={loading || isSuccess}
                  >
                    {ROLES.map(role => (
                      <option key={role.value} value={role.value} className="bg-[#1C2434]">
                        {role.label}
                      </option>
                    ))}
                  </select>
                  <Users className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" size={20} />
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  {ROLES.find(r => r.value === formData.role)?.description}
                </p>
              </div>

              {/* Rwanda Administrative Location */}
              <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div>
                  <p className="text-sm font-semibold text-white">Administrative location</p>
                  <p className="mt-1 text-xs text-gray-500">Select your location from Province to Sector.</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <LocationSelect
                    label="Province"
                    value={formData.province}
                    options={provinces}
                    placeholder="Select province"
                    onChange={(value) => handleLocationChange('province', value)}
                    disabled={loading || isSuccess}
                  />
                  <LocationSelect
                    label="District"
                    value={formData.district}
                    options={districts}
                    placeholder="Select district"
                    onChange={(value) => handleLocationChange('district', value)}
                    disabled={!formData.province || loading || isSuccess}
                  />
                  <LocationSelect
                    label="Sector"
                    value={formData.sector}
                    options={sectors}
                    placeholder="Select sector"
                    onChange={(value) => handleLocationChange('sector', value)}
                    disabled={!formData.district || loading || isSuccess}
                  />
                  <LocationField
                    label="Cell"
                    name="cell"
                    value={formData.cell}
                    placeholder="Enter cell"
                    onChange={(value) => handleLocationChange('cell', value)}
                    disabled={loading || isSuccess}
                  />
                </div>
                <LocationField
                  label="Village"
                  name="village"
                  value={formData.village}
                  placeholder="Enter village"
                  onChange={(value) => handleLocationChange('village', value)}
                  disabled={loading || isSuccess}
                />
                <p className="flex items-center gap-2 text-[11px] text-amber-300/80">
                  <MapPin size={14} /> Cell and Village dropdown options require a lower-level Rwanda dataset.
                </p>
              </div>

              {/* Phone */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-400">
                  Phone Number
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="+1234567890"
                    className="w-full rounded-xl border border-gray-700 bg-transparent py-3 pl-6 pr-12 text-white outline-none focus:border-[#3C50E0] focus:ring-1 focus:ring-[#3C50E0] transition placeholder:text-gray-600 disabled:opacity-50"
                    disabled={loading || isSuccess}
                  />
                  <Phone className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                </div>
              </div>

              {/* Terms */}
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={() => setAgreeTerms(!agreeTerms)}
                  className={`mt-1 h-5 w-5 cursor-pointer appearance-none rounded border ${errors.terms ? 'border-red-500' : 'border-gray-700'} bg-transparent checked:border-[#3C50E0] checked:bg-[#3C50E0] focus:ring-2 focus:ring-[#3C50E0] focus:ring-offset-2 focus:ring-offset-[#1C2434] disabled:opacity-50`}
                  disabled={loading || isSuccess}
                />
                <label className="text-sm text-gray-400">
                  I agree to the{' '}
                  <Link to="/terms" className="text-[#3C50E0] hover:underline">
                    Terms of Service
                  </Link>
                  {' '}and{' '}
                  <Link to="/privacy" className="text-[#3C50E0] hover:underline">
                    Privacy Policy
                  </Link>
                </label>
              </div>
              {errors.terms && (
                <p className="text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle size={14} />
                  {errors.terms}
                </p>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || isSuccess}
                className={`flex w-full items-center justify-center gap-3 rounded-xl py-4 text-lg font-bold text-white transition-all duration-300 shadow-lg ${isSuccess
                  ? 'bg-green-500 hover:bg-green-600'
                  : 'bg-[#3C50E0] hover:bg-[#2A3FB8] active:scale-[0.98]'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isSuccess ? (
                  <>
                    <CheckCircle className="animate-bounce" size={24} />
                    <span>Account Created!</span>
                  </>
                ) : loading ? (
                  <>
                    <Loader2 className="animate-spin" size={22} />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <span>Create Account</span>
                  </>
                )}
              </button>

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-700"></div>
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-[#1C2434] px-2 text-gray-500">Or continue with</span>
                </div>
              </div>

              {/* Social Sign Up Buttons - Simple & Clean */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleGoogleSignUp}
                  disabled={loading || isSuccess}
                  className="flex items-center justify-center gap-2 rounded-xl border border-gray-700 py-3 text-sm font-medium text-gray-300 transition-all hover:border-[#3C50E0] hover:bg-gray-800/50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="text-lg">🌐</span>
                  Google
                </button>
                <button
                  type="button"
                  onClick={() => handleSocialSignUp('Microsoft')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-gray-700 py-3 text-sm font-medium text-gray-300 hover:bg-gray-800/50 hover:border-[#3C50E0] transition-all"
                >
                  <span className="text-lg">🪟</span>
                  Microsoft
                </button>
              </div>

              {/* Sign In Link */}
              <div className="mt-4 text-center text-sm text-gray-500">
                Already have an account?{' '}
                <Link
                  to="/auth/signin"
                  className="font-bold text-[#3C50E0] hover:underline hover:text-[#2A3FB8] transition-colors"
                >
                  Sign In
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUp;