/* src/pages/admin/AddAdvisorPage.tsx */
import React, { useState, useMemo } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { RWANDA_LOCATIONS } from '../../src/data/rwandaLocations';

const inputClass =
  'w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white';
const selectClass = `${inputClass} disabled:cursor-not-allowed disabled:opacity-60`;
const labelClass = 'mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300';

const AddAdvisorPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [idError, setIdError] = useState('');
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    national_id: '',
    password: '',
    confirm_password: '',
    province: '',
    district: '',
    sector: '',
  });

  const provinces = useMemo(() => Object.keys(RWANDA_LOCATIONS), []);

  const availableDistricts = useMemo(() => {
    if (!formData.province) return [];
    return Object.keys(RWANDA_LOCATIONS[formData.province] || {});
  }, [formData.province]);

  const availableSectors = useMemo(() => {
    if (!formData.province || !formData.district) return [];
    return RWANDA_LOCATIONS[formData.province]?.[formData.district] || [];
  }, [formData.province, formData.district]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'national_id') setIdError('');
    setFormData(prev => {
      const newState = { ...prev, [name]: value };
      if (name === 'province') {
        newState.district = '';
        newState.sector = '';
      } else if (name === 'district') {
        newState.sector = '';
      }
      return newState;
    });
  };

  // Secure random password generator (optional helper for the admin)
  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
    const bytes = crypto.getRandomValues(new Uint32Array(12));
    return Array.from(bytes, b => chars[b % chars.length]).join('');
  };

  const handleGeneratePassword = () => {
    const pwd = generatePassword();
    setFormData(prev => ({ ...prev, password: pwd, confirm_password: pwd }));
    setShowPassword(true);
  };

  const checkNationalIdUnique = async (nationalId: string): Promise<boolean> => {
    if (!nationalId) return true;
    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .eq('national_id', nationalId)
      .maybeSingle();
    if (error) throw error;
    return !data;
  };

  // Check uniqueness as soon as the admin leaves the National ID field
  const handleNationalIdBlur = async () => {
    const id = formData.national_id.trim();
    if (!/^[12]\d{15}$/.test(id)) return;
    try {
      const unique = await checkNationalIdUnique(id);
      setIdError(unique ? '' : 'This National ID is already registered.');
    } catch {
      /* it is checked again on submit */
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.full_name.trim() ||
      !formData.email.trim() ||
      !formData.national_id.trim() ||
      !formData.password ||
      !formData.sector
    ) {
      toast.error('Please fill in all required fields.');
      return;
    }

    const nationalIdRegex = /^[12]\d{15}$/;
    if (!nationalIdRegex.test(formData.national_id.trim())) {
      toast.error('Invalid National ID. It must be 16 digits and start with 1 or 2.');
      return;
    }

    if (formData.password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }

    if (formData.password !== formData.confirm_password) {
      toast.error('Passwords do not match.');
      return;
    }

    setLoading(true);
    const toastId = toast.loading('Creating advisor account...');

    try {
      const isUnique = await checkNationalIdUnique(formData.national_id.trim());
      if (!isUnique) {
        setIdError('This National ID is already registered.');
        throw new Error('National ID already exists.');
      }

      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          data: {
            full_name: formData.full_name.trim(),
            national_id: formData.national_id.trim(),
            role: 'advisor',
            province: formData.province || null,
            district: formData.district || null,
            sector: formData.sector || null,
          },
        },
      });

      if (signUpError) throw signUpError;
      if (!authData.user) throw new Error('User creation failed.');

      const { error: profileError } = await supabase.from('profiles').insert([
        {
          id: authData.user.id,
          full_name: formData.full_name.trim(),
          email: formData.email.trim(),
          national_id: formData.national_id.trim(),
          role: 'advisor',
          province: formData.province || null,
          district: formData.district || null,
          sector: formData.sector || null,
          status: 'active',
        },
      ]);

      if (profileError) {
        // NOTE: auth.admin requires the service role key and does not work in the browser.
        // Move account creation to a Supabase edge function to clean up orphaned users reliably.
        try {
          await supabase.auth.admin.deleteUser(authData.user.id);
        } catch {
          /* ignore cleanup failure */
        }
        if (profileError.code === '23505') {
          setIdError('This National ID is already registered.');
          throw new Error('National ID already exists.');
        }
        throw new Error('Failed to create advisor profile.');
      }

      toast.success('Advisor registered successfully!', { id: toastId });
      navigate('/admin/advisors');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create advisor.', { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">
      <button
        onClick={() => navigate('/admin/advisors')}
        className="mb-4 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-primary"
      >
        ← Back to Advisors
      </button>

      <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-8">
        <h2 className="mb-6 text-xl font-bold text-black dark:text-white sm:text-2xl">Add New Advisor</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>Full Name *</label>
            <input
              type="text"
              name="full_name"
              placeholder="e.g. Jean Paul"
              required
              value={formData.full_name}
              onChange={handleChange}
              autoComplete="name"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Email *</label>
            <input
              type="email"
              name="email"
              placeholder="advisor@example.com"
              required
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>National ID *</label>
            <input
              type="text"
              name="national_id"
              placeholder="16-digit National ID"
              required
              value={formData.national_id}
              onChange={handleChange}
              onBlur={handleNationalIdBlur}
              pattern="[12][0-9]{15}"
              title="Must be 16 digits and start with 1 or 2"
              aria-invalid={!!idError}
              className={`${inputClass} ${idError ? 'border-red-500 focus:border-red-500' : ''}`}
            />
            {idError && <p className="mt-1 text-xs text-red-500">{idError}</p>}
          </div>

          {/* Password */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Password *</label>
              <button
                type="button"
                onClick={handleGeneratePassword}
                className="text-xs text-primary hover:underline"
              >
                Generate
              </button>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Minimum 8 characters"
                required
                minLength={8}
                value={formData.password}
                onChange={handleChange}
                autoComplete="new-password"
                className={`${inputClass} pr-16`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-primary"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div>
            <label className={labelClass}>Confirm Password *</label>
            <input
              type={showPassword ? 'text' : 'password'}
              name="confirm_password"
              placeholder="Re-enter password"
              required
              value={formData.confirm_password}
              onChange={handleChange}
              autoComplete="new-password"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Province</label>
              <select name="province" value={formData.province} onChange={handleChange} className={selectClass}>
                <option value="">Select</option>
                {provinces.map(p => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>District</label>
              <select
                name="district"
                value={formData.district}
                onChange={handleChange}
                disabled={!formData.province}
                className={selectClass}
              >
                <option value="">Select</option>
                {availableDistricts.map(d => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Sector *</label>
            <select
              name="sector"
              value={formData.sector}
              onChange={handleChange}
              disabled={!formData.district}
              required
              className={selectClass}
            >
              <option value="">Select Sector</option>
              {availableSectors.map(s => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-primary py-3 font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Register Advisor'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddAdvisorPage;