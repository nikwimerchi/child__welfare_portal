import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../../utils/supabaseClient';
import { RWANDA_LOCATIONS } from '../../../src/data/rwandaLocations';
import { Eye, EyeOff, User, Mail } from 'lucide-react';

const SignUp: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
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

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    setLoading(true);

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
          cell: formData.cell,
          village: formData.village,
        }
      }
    });

    if (authError) {
      alert(authError.message);
      setLoading(false);
      return;
    }

    if (authData.user) {
      alert("Success! Check your email for verification.");
      navigate('/auth/signin');
    }
    setLoading(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    setFormData(prev => {
      const newState = { ...prev, [name]: value };

      if (name === 'province') {
        newState.district = '';
        newState.sector = '';
        newState.cell = '';
        newState.village = '';
      } else if (name === 'district') {
        newState.sector = '';
        newState.cell = '';
        newState.village = '';
      } else if (name === 'sector') {
        newState.cell = '';
        newState.village = '';
      }

      return newState;
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F1F5F9] p-4 py-12 dark:bg-boxdark-2">
      <div className="w-full max-w-[550px] rounded-sm border border-stroke bg-white p-8 shadow-default dark:border-strokedark dark:bg-boxdark sm:p-12.5">
        <h2 className="mb-9 text-center text-2xl font-bold text-black dark:text-white sm:text-title-xl2">
          CFWP REGISTRATION
        </h2>

        <form onSubmit={handleSignUp} className="flex flex-col gap-5.5">
          {/* Basic Info */}
          <div className="grid grid-cols-1 gap-5.5 sm:grid-cols-2">
            <div>
              <label className="mb-2.5 block text-sm font-medium text-black dark:text-white">Full Name</label>
              <div className="relative">
                <input type="text" name="fullName" required placeholder="Name" onChange={handleChange} className="w-full rounded-lg border border-stroke bg-transparent py-4 pl-6 pr-10 outline-none focus:border-primary dark:border-form-strokedark dark:bg-form-input text-black dark:text-white" />
                <User size={20} className="absolute right-4 top-4 opacity-50" />
              </div>
            </div>
            <div>
              <label className="mb-2.5 block text-sm font-medium text-black dark:text-white">Email</label>
              <div className="relative">
                <input type="email" name="email" required placeholder="Email" onChange={handleChange} className="w-full rounded-lg border border-stroke bg-transparent py-4 pl-6 pr-10 outline-none focus:border-primary dark:border-form-strokedark dark:bg-form-input text-black dark:text-white" />
                <Mail size={20} className="absolute right-4 top-4 opacity-50" />
              </div>
            </div>
          </div>

          {/* Location Grid */}
          <div>
            <label className="mb-2.5 block text-sm font-medium text-black dark:text-white">Location Details</label>
            <div className="flex flex-col gap-4">
              <select name="province" value={formData.province} onChange={handleChange} required className="w-full rounded-lg border border-stroke bg-transparent py-3 px-5 outline-none focus:border-primary dark:border-form-strokedark dark:bg-form-input text-black dark:text-white">
                <option value="">Choose Province</option>
                {Object.keys(RWANDA_LOCATIONS).map(p => <option key={p} value={p}>{p}</option>)}
              </select>

              <div className="grid grid-cols-2 gap-4">
                <select name="district" value={formData.district} onChange={handleChange} required disabled={!formData.province} className="w-full rounded-lg border border-stroke bg-transparent py-3 px-5 outline-none focus:border-primary disabled:bg-gray-100 dark:bg-form-input dark:disabled:bg-black">
                  <option value="">District</option>
                  {formData.province && Object.keys(RWANDA_LOCATIONS[formData.province]).map(d => <option key={d} value={d}>{d}</option>)}
                </select>

                <select name="sector" value={formData.sector} onChange={handleChange} required disabled={!formData.district} className="w-full rounded-lg border border-stroke bg-transparent py-3 px-5 outline-none focus:border-primary disabled:bg-gray-100 dark:bg-form-input dark:disabled:bg-black">
                  <option value="">Sector</option>
                  {formData.province && formData.district && RWANDA_LOCATIONS[formData.province][formData.district].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              {/* Cell and Village Row */}
              <div className="grid grid-cols-2 gap-4">
                <input type="text" name="cell" value={formData.cell} placeholder="Cell" onChange={handleChange} className="w-full rounded-lg border border-stroke bg-transparent py-3 px-5 outline-none focus:border-primary dark:border-form-strokedark dark:bg-form-input text-black dark:text-white" />
                <input type="text" name="village" value={formData.village} placeholder="Village" onChange={handleChange} className="w-full rounded-lg border border-stroke bg-transparent py-3 px-5 outline-none focus:border-primary dark:border-form-strokedark dark:bg-form-input text-black dark:text-white" />
              </div>
            </div>
          </div>

          {/* Role & Passwords */}
          <div>
            <label className="mb-2.5 block text-sm font-medium text-black dark:text-white">Register as</label>
            <select name="role" value={formData.role} onChange={handleChange} className="w-full rounded-lg border border-stroke bg-transparent py-3 px-5 outline-none focus:border-primary dark:border-form-strokedark dark:bg-form-input text-black dark:text-white">
              <option value="parent">Parent</option>
              <option value="advisor">Advisor</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-5.5 sm:grid-cols-2">
            <div className="relative">
              <input type={showPassword ? "text" : "password"} name="password" required placeholder="Password" onChange={handleChange} className="w-full rounded-lg border border-stroke bg-transparent py-4 pl-6 pr-12 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-4 text-body hover:text-primary">
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
              <div className="mt-2 h-1 w-full bg-gray-200 rounded-full overflow-hidden">
                <div className={`h-full transition-all ${passwordStrength > 2 ? 'bg-green-500' : passwordStrength > 1 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${(passwordStrength / 4) * 100}%` }} />
              </div>
            </div>

            <div className="relative">
              <input type={showConfirmPassword ? "text" : "password"} name="confirmPassword" required placeholder="Confirm" onChange={handleChange} className="w-full rounded-lg border border-stroke bg-transparent py-4 pl-6 pr-12 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white" />
              <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-4 text-body hover:text-primary">
                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="w-full cursor-pointer rounded-lg bg-primary p-4 text-white transition hover:bg-opacity-90 disabled:bg-opacity-50">
            {loading ? "Creating Account..." : "Create Account"}
          </button>

          <div className="mt-6 text-center text-sm text-black dark:text-white">
            Already have an account? <Link to="/auth/signin" className="text-primary hover:underline">Sign in</Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SignUp;