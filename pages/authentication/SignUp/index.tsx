/* src/pages/authentication/SignUp/index.tsx */
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../../utils/supabaseClient';
import {
  Mail, Eye, EyeOff, Loader2, CheckCircle, AlertCircle,
  User, Users, Shield, MapPin, Phone, ArrowRight
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import Logo from '@/images/logo.png';

// Role options with icons
const ROLES = [
  { value: 'parent', label: 'Parent/Guardian', icon: Users, description: 'For parents and guardians' },
  { value: 'advisor', label: 'Advisor', icon: User, description: 'For advisors and counselors' },
  { value: 'admin', label: 'Administrator', icon: Shield, description: 'For system administrators' },
];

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
    phone: '',
  });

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

    try {
      // 1. Sign up with Supabase
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName.trim(),
            role: formData.role,
            village: formData.village.trim() || null,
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
            role: formData.role,
            village: formData.village.trim() || null,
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
    <div className="flex min-h-screen items-center justify-center bg-[#0F172A] p-4 sm:p-8">
      <div className="w-full max-w-[1050px] overflow-hidden rounded-[32px] bg-[#1C2434] shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/5">
        <div className="grid grid-cols-1 items-center gap-12 p-8 md:p-20 md:grid-cols-2">

          {/* Left Side - Branding */}
          <div className="flex flex-col items-center md:items-start">
            <h1 className="mb-6 text-center text-3xl font-bold leading-tight text-white md:mb-10 md:text-left md:text-4xl">
              Child Welfare <span className="text-[#3C50E0]">Portal</span>
            </h1>
            <div className="hidden rounded-2xl bg-white p-6 shadow-lg md:inline-block">
              <img src={Logo} alt="Logo" className="w-full max-w-[280px] object-contain" />
            </div>
            <div className="mt-6 flex items-center gap-2 text-sm text-gray-400">
              <Users size={16} className="text-[#3C50E0]" />
              <span>Join our community of caregivers</span>
            </div>
          </div>

          {/* Right Side - Sign Up Form */}
          <div className="mx-auto w-full max-w-[420px]">
            <h2 className="mb-8 text-center text-4xl font-bold text-white">Create Account</h2>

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
                      focus:border-[#3C50E0] focus:ring-1 focus:ring-[#3C50E0] transition 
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
                      focus:border-[#3C50E0] focus:ring-1 focus:ring-[#3C50E0] transition 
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
                      focus:border-[#3C50E0] focus:ring-1 focus:ring-[#3C50E0] transition 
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
                          className={`h-full transition-all duration-300 bg-${passwordStrength.color}-500`}
                          style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                        />
                      </div>
                      <span className={`text-xs font-medium text-${passwordStrength.color}-400`}>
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
                      focus:border-[#3C50E0] focus:ring-1 focus:ring-[#3C50E0] transition 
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

              {/* Village */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-400">
                  Village/Community
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="village"
                    value={formData.village}
                    onChange={handleInputChange}
                    placeholder="Your village or community"
                    className="w-full rounded-xl border border-gray-700 bg-transparent py-3 pl-6 pr-12 text-white outline-none focus:border-[#3C50E0] focus:ring-1 focus:ring-[#3C50E0] transition placeholder:text-gray-600 disabled:opacity-50"
                    disabled={loading || isSuccess}
                  />
                  <MapPin className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                </div>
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
                    <ArrowRight size={20} />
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
                  onClick={() => handleSocialSignUp('Google')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-gray-700 py-3 text-sm font-medium text-gray-300 hover:bg-gray-800/50 hover:border-[#3C50E0] transition-all"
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