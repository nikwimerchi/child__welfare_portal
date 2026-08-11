/* src/pages/authentication/SignUp/index.tsx */
import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../../utils/supabaseClient';
import {
  Mail,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle,
  AlertCircle,
  User,
  Users,
  Sparkles,
  Lock,
  Phone,
  MapPin,
  ArrowRight,
  ChevronDown,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import {
  getProvinces,
  getDistricts,
  getSectors,
  getCells,
  getVillages,
} from '../../../src/data/rwandaLocations';

const ROLES = [
  { value: 'parent', label: 'Parent', description: 'For parents and guardians' },
  { value: 'advisor', label: 'Advisor', description: 'For advisors and counselors' },
];

const SignUp: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Location state
  const [selectedProvince, setSelectedProvince] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedSector, setSelectedSector] = useState('');
  const [selectedCell, setSelectedCell] = useState('');
  const [selectedVillage, setSelectedVillage] = useState('');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    role: 'parent' as string,
    province: '',
    district: '',
    sector: '',
    cell: '',
    village: '',
    phone: '',
  });

  const [errors, setErrors] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    terms: '',
    province: '',
    district: '',
    sector: '',
    cell: '',
    village: '',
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

  // ✅ FIXED: Using the helper functions correctly
  const provinces = useMemo(() => getProvinces(), []);
  const districts = useMemo(() =>
    selectedProvince ? getDistricts(selectedProvince) : [],
    [selectedProvince]
  );
  const sectors = useMemo(() =>
    (selectedProvince && selectedDistrict) ? getSectors(selectedProvince, selectedDistrict) : [],
    [selectedProvince, selectedDistrict]
  );
  const cells = useMemo(() =>
    (selectedProvince && selectedDistrict && selectedSector) ?
      getCells(selectedProvince, selectedDistrict, selectedSector) : [],
    [selectedProvince, selectedDistrict, selectedSector]
  );
  const villages = useMemo(() =>
    (selectedProvince && selectedDistrict && selectedSector && selectedCell) ?
      getVillages(selectedProvince, selectedDistrict, selectedSector, selectedCell) : [],
    [selectedProvince, selectedDistrict, selectedSector, selectedCell]
  );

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

  const handleLocationChange = (level: string, value: string) => {
    switch (level) {
      case 'province':
        setSelectedProvince(value);
        setSelectedDistrict('');
        setSelectedSector('');
        setSelectedCell('');
        setSelectedVillage('');
        setFormData(prev => ({
          ...prev,
          province: value,
          district: '',
          sector: '',
          cell: '',
          village: ''
        }));
        setErrors(prev => ({ ...prev, province: '', district: '', sector: '', cell: '', village: '' }));
        break;
      case 'district':
        setSelectedDistrict(value);
        setSelectedSector('');
        setSelectedCell('');
        setSelectedVillage('');
        setFormData(prev => ({
          ...prev,
          district: value,
          sector: '',
          cell: '',
          village: ''
        }));
        setErrors(prev => ({ ...prev, district: '', sector: '', cell: '', village: '' }));
        break;
      case 'sector':
        setSelectedSector(value);
        setSelectedCell('');
        setSelectedVillage('');
        setFormData(prev => ({
          ...prev,
          sector: value,
          cell: '',
          village: ''
        }));
        setErrors(prev => ({ ...prev, sector: '', cell: '', village: '' }));
        break;
      case 'cell':
        setSelectedCell(value);
        setSelectedVillage('');
        setFormData(prev => ({
          ...prev,
          cell: value,
          village: ''
        }));
        setErrors(prev => ({ ...prev, cell: '', village: '' }));
        break;
      case 'village':
        setSelectedVillage(value);
        setFormData(prev => ({
          ...prev,
          village: value
        }));
        setErrors(prev => ({ ...prev, village: '' }));
        break;
    }
  };

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    toast.dismiss();
    setErrors({
      email: '', password: '', confirmPassword: '', fullName: '', terms: '',
      province: '', district: '', sector: '', cell: '', village: ''
    });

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

    if (!formData.province) {
      setErrors(prev => ({ ...prev, province: 'Please select a province' }));
      hasError = true;
    }

    if (!formData.district) {
      setErrors(prev => ({ ...prev, district: 'Please select a district' }));
      hasError = true;
    }

    if (!formData.sector) {
      setErrors(prev => ({ ...prev, sector: 'Please select a sector' }));
      hasError = true;
    }

    if (!formData.cell) {
      setErrors(prev => ({ ...prev, cell: 'Please select a cell' }));
      hasError = true;
    }

    if (!formData.village.trim()) {
      setErrors(prev => ({ ...prev, village: 'Please select your village' }));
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
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName.trim(),
            role: formData.role,
            province: formData.province,
            district: formData.district,
            sector: formData.sector,
            cell: formData.cell,
            village: formData.village.trim(),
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

      toast.success('Account created successfully! 🎉', { id: loadingToast });
      setLoading(false);
      setIsSuccess(true);

      setTimeout(() => {
        navigate('/auth/signin', {
          state: { message: 'Account created! Please sign in.' }
        });
      }, 2000);

    } catch (error: any) {
      console.error('Sign up error:', error);
      toast.error(error.message || 'An unexpected error occurred. Please try again.', { id: loadingToast });
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#1C2434] to-[#0F172A] p-4 sm:p-8 overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-[#3C50E0]/10 blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-[#3C50E0]/5 blur-3xl animate-pulse delay-1000"></div>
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
                  <span>Join Our Community</span>
                </div>

                <h1 className="mb-4 text-4xl font-bold leading-tight text-white lg:text-5xl">
                  Create Your <br />
                  <span className="bg-gradient-to-r from-[#3C50E0] to-[#6366F1] bg-clip-text text-transparent">Account</span>
                </h1>

                <p className="mb-8 text-sm text-gray-400 lg:text-base">
                  Join us in protecting and nurturing children's futures across Rwanda.
                </p>
              </div>
            </div>

            {/* Right Side - Sign Up Form */}
            <div className="flex items-center justify-center p-6 sm:p-8 lg:p-12">
              <div className="w-full max-w-[420px]">
                <div className="mb-6 text-center lg:text-left">
                  <h2 className="text-2xl font-bold text-white">Get Started</h2>
                  <p className="mt-1 text-sm text-gray-400">Create your account to begin</p>
                </div>

                <form onSubmit={handleSignUp} className="space-y-4">
                  {/* Full Name */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-300">
                      Full Name <span className="text-red-400">*</span>
                    </label>
                    <div className="relative group">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 transition-colors group-focus-within:text-[#3C50E0]">
                        <User className="h-5 w-5" />
                      </div>
                      <input
                        type="text"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleInputChange}
                        placeholder="John Doe"
                        className={`w-full rounded-xl border ${errors.fullName ? 'border-red-500/50 focus:border-red-500' : 'border-gray-700/50 focus:border-[#3C50E0]'
                          } bg-white/5 py-3 pl-11 pr-4 text-white placeholder:text-gray-600 outline-none transition-all duration-200 focus:ring-2 focus:ring-[#3C50E0]/30 focus:bg-white/10 disabled:opacity-50`}
                        required
                        disabled={loading || isSuccess}
                      />
                      {errors.fullName && (
                        <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.fullName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-300">
                      Email Address <span className="text-red-400">*</span>
                    </label>
                    <div className="relative group">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 transition-colors group-focus-within:text-[#3C50E0]">
                        <Mail className="h-5 w-5" />
                      </div>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="name@example.com"
                        className={`w-full rounded-xl border ${errors.email ? 'border-red-500/50 focus:border-red-500' : 'border-gray-700/50 focus:border-[#3C50E0]'
                          } bg-white/5 py-3 pl-11 pr-4 text-white placeholder:text-gray-600 outline-none transition-all duration-200 focus:ring-2 focus:ring-[#3C50E0]/30 focus:bg-white/10 disabled:opacity-50`}
                        required
                        disabled={loading || isSuccess}
                      />
                      {errors.email && (
                        <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-300">
                      Password <span className="text-red-400">*</span>
                    </label>
                    <div className="relative group">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 transition-colors group-focus-within:text-[#3C50E0]">
                        <Lock className="h-5 w-5" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        placeholder="Create a strong password"
                        className={`w-full rounded-xl border ${errors.password ? 'border-red-500/50 focus:border-red-500' : 'border-gray-700/50 focus:border-[#3C50E0]'
                          } bg-white/5 py-3 pl-11 pr-12 text-white placeholder:text-gray-600 outline-none transition-all duration-200 focus:ring-2 focus:ring-[#3C50E0]/30 focus:bg-white/10 disabled:opacity-50`}
                        required
                        minLength={8}
                        disabled={loading || isSuccess}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 transition-colors hover:text-[#3C50E0] disabled:opacity-50"
                        disabled={loading || isSuccess}
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>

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
                        <div className="grid grid-cols-2 gap-1 text-xs">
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
                      <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.password}
                      </p>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-300">
                      Confirm Password <span className="text-red-400">*</span>
                    </label>
                    <div className="relative group">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 transition-colors group-focus-within:text-[#3C50E0]">
                        <Lock className="h-5 w-5" />
                      </div>
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        placeholder="Confirm your password"
                        className={`w-full rounded-xl border ${errors.confirmPassword ? 'border-red-500/50 focus:border-red-500' : 'border-gray-700/50 focus:border-[#3C50E0]'
                          } bg-white/5 py-3 pl-11 pr-12 text-white placeholder:text-gray-600 outline-none transition-all duration-200 focus:ring-2 focus:ring-[#3C50E0]/30 focus:bg-white/10 disabled:opacity-50`}
                        required
                        disabled={loading || isSuccess}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 transition-colors hover:text-[#3C50E0] disabled:opacity-50"
                        disabled={loading || isSuccess}
                      >
                        {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.confirmPassword}
                      </p>
                    )}
                  </div>

                  {/* Role Selection */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-300">
                      I am a <span className="text-red-400">*</span>
                    </label>
                    <div className="relative group">
                      <select
                        name="role"
                        value={formData.role}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-gray-700/50 bg-white/5 py-3 pl-4 pr-10 text-white outline-none transition-all duration-200 focus:border-[#3C50E0] focus:ring-2 focus:ring-[#3C50E0]/30 focus:bg-white/10 appearance-none disabled:opacity-50"
                        disabled={loading || isSuccess}
                      >
                        {ROLES.map(role => (
                          <option key={role.value} value={role.value} className="bg-[#1C2434] text-white">
                            {role.label}
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                        <ChevronDown className="h-5 w-5" />
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      {ROLES.find(r => r.value === formData.role)?.description}
                    </p>
                  </div>

                  {/* Rwanda Location Dropdowns - Full Hierarchy */}
                  <div className="border-t border-gray-700/30 pt-4 mt-2">
                    <div className="flex items-center gap-2 mb-3">
                      <MapPin className="h-4 w-4 text-[#3C50E0]" />
                      <span className="text-sm font-medium text-gray-300">Location in Rwanda</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Province */}
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-400">
                          Province <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <select
                            value={selectedProvince}
                            onChange={(e) => handleLocationChange('province', e.target.value)}
                            className={`w-full rounded-lg border ${errors.province ? 'border-red-500/50 focus:border-red-500' : 'border-gray-700/50 focus:border-[#3C50E0]'
                              } bg-white/5 py-2.5 pl-3 pr-8 text-sm text-white outline-none transition-all duration-200 focus:ring-2 focus:ring-[#3C50E0]/30 appearance-none disabled:opacity-50`}
                            disabled={loading || isSuccess}
                          >
                            <option value="" className="bg-[#1C2434]">Select Province</option>
                            {provinces.map(province => (
                              <option key={province} value={province} className="bg-[#1C2434]">
                                {province}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                        </div>
                        {errors.province && (
                          <p className="mt-1 text-xs text-red-400">{errors.province}</p>
                        )}
                      </div>

                      {/* District */}
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-400">
                          District <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <select
                            value={selectedDistrict}
                            onChange={(e) => handleLocationChange('district', e.target.value)}
                            disabled={!selectedProvince || loading || isSuccess}
                            className={`w-full rounded-lg border ${errors.district ? 'border-red-500/50 focus:border-red-500' : 'border-gray-700/50 focus:border-[#3C50E0]'
                              } bg-white/5 py-2.5 pl-3 pr-8 text-sm text-white outline-none transition-all duration-200 focus:ring-2 focus:ring-[#3C50E0]/30 appearance-none disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            <option value="" className="bg-[#1C2434]">Select District</option>
                            {districts.map(district => (
                              <option key={district} value={district} className="bg-[#1C2434]">
                                {district}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                        </div>
                        {errors.district && (
                          <p className="mt-1 text-xs text-red-400">{errors.district}</p>
                        )}
                      </div>

                      {/* Sector */}
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-400">
                          Sector <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <select
                            value={selectedSector}
                            onChange={(e) => handleLocationChange('sector', e.target.value)}
                            disabled={!selectedDistrict || loading || isSuccess}
                            className={`w-full rounded-lg border ${errors.sector ? 'border-red-500/50 focus:border-red-500' : 'border-gray-700/50 focus:border-[#3C50E0]'
                              } bg-white/5 py-2.5 pl-3 pr-8 text-sm text-white outline-none transition-all duration-200 focus:ring-2 focus:ring-[#3C50E0]/30 appearance-none disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            <option value="" className="bg-[#1C2434]">Select Sector</option>
                            {sectors.map(sector => (
                              <option key={sector} value={sector} className="bg-[#1C2434]">
                                {sector}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                        </div>
                        {errors.sector && (
                          <p className="mt-1 text-xs text-red-400">{errors.sector}</p>
                        )}
                      </div>

                      {/* Cell */}
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-400">
                          Cell <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <select
                            value={selectedCell}
                            onChange={(e) => handleLocationChange('cell', e.target.value)}
                            disabled={!selectedSector || loading || isSuccess}
                            className={`w-full rounded-lg border ${errors.cell ? 'border-red-500/50 focus:border-red-500' : 'border-gray-700/50 focus:border-[#3C50E0]'
                              } bg-white/5 py-2.5 pl-3 pr-8 text-sm text-white outline-none transition-all duration-200 focus:ring-2 focus:ring-[#3C50E0]/30 appearance-none disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            <option value="" className="bg-[#1C2434]">Select Cell</option>
                            {cells.map(cell => (
                              <option key={cell} value={cell} className="bg-[#1C2434]">
                                {cell}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                        </div>
                        {errors.cell && (
                          <p className="mt-1 text-xs text-red-400">{errors.cell}</p>
                        )}
                      </div>

                      {/* Village */}
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-medium text-gray-400">
                          Village / Umudugudu <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <select
                            value={selectedVillage}
                            onChange={(e) => handleLocationChange('village', e.target.value)}
                            disabled={!selectedCell || loading || isSuccess}
                            className={`w-full rounded-lg border ${errors.village ? 'border-red-500/50 focus:border-red-500' : 'border-gray-700/50 focus:border-[#3C50E0]'
                              } bg-white/5 py-2.5 pl-3 pr-8 text-sm text-white outline-none transition-all duration-200 focus:ring-2 focus:ring-[#3C50E0]/30 appearance-none disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            <option value="" className="bg-[#1C2434]">Select Village</option>
                            {villages.map(village => (
                              <option key={village} value={village} className="bg-[#1C2434]">
                                {village}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                        </div>
                        {errors.village && (
                          <p className="mt-1 text-xs text-red-400">{errors.village}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-300">
                      Phone Number <span className="text-gray-400 text-xs">(Optional)</span>
                    </label>
                    <div className="relative group">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 transition-colors group-focus-within:text-[#3C50E0]">
                        <Phone className="h-5 w-5" />
                      </div>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="+250 788 123 456"
                        className="w-full rounded-xl border border-gray-700/50 bg-white/5 py-3 pl-11 pr-4 text-white placeholder:text-gray-600 outline-none transition-all duration-200 focus:border-[#3C50E0] focus:ring-2 focus:ring-[#3C50E0]/30 focus:bg-white/10 disabled:opacity-50"
                        disabled={loading || isSuccess}
                      />
                    </div>
                  </div>

                  {/* Terms */}
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={() => setAgreeTerms(!agreeTerms)}
                      className={`mt-1 h-4 w-4 cursor-pointer rounded border-gray-700 bg-white/5 text-[#3C50E0] focus:ring-2 focus:ring-[#3C50E0]/30 focus:ring-offset-0 ${errors.terms ? 'border-red-500/50' : ''
                        } disabled:opacity-50`}
                      disabled={loading || isSuccess}
                    />
                    <label className="text-sm text-gray-400">
                      I agree to the{' '}
                      <Link to="/terms" className="text-[#3C50E0] transition-colors hover:text-[#6366F1] hover:underline">
                        Terms of Service
                      </Link>
                      {' '}and{' '}
                      <Link to="/privacy" className="text-[#3C50E0] transition-colors hover:text-[#6366F1] hover:underline">
                        Privacy Policy
                      </Link>
                    </label>
                  </div>
                  {errors.terms && (
                    <p className="text-xs text-red-400 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.terms}
                    </p>
                  )}

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading || isSuccess}
                    className={`group relative w-full overflow-hidden rounded-xl py-3.5 font-semibold text-white transition-all duration-300 ${isSuccess
                      ? 'bg-gradient-to-r from-green-500 to-emerald-600'
                      : 'bg-gradient-to-r from-[#3C50E0] to-[#6366F1] hover:shadow-lg hover:shadow-[#3C50E0]/30 active:scale-[0.98]'
                      } disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100`}
                  >
                    <span className="relative flex items-center justify-center gap-2">
                      {isSuccess ? (
                        <>
                          <CheckCircle className="h-5 w-5 animate-bounce" />
                          Account Created!
                        </>
                      ) : loading ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" />
                          Creating Account...
                        </>
                      ) : (
                        <>
                          Create Account
                          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </>
                      )}
                    </span>
                  </button>

                  {/* Sign In Link */}
                  <div className="mt-4 text-center text-sm text-gray-500">
                    Already have an account?{' '}
                    <Link
                      to="/auth/signin"
                      className="font-semibold text-[#3C50E0] transition-colors hover:text-[#6366F1] hover:underline"
                    >
                      Sign In
                    </Link>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-gray-600">
          © {new Date().getFullYear()} Child Welfare Portal. All rights reserved.
        </div>
      </div>
    </div>
  );
};

export default SignUp;