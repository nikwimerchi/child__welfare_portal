import React, { useState, useMemo } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { RWANDA_LOCATIONS } from '../../src/data/rwandaLocations';
import { BsArrowLeft, BsSave, BsX } from 'react-icons/bs';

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
    phone_number: '',
    province: '',
    district: '',
    sector: '',
    cell: '',
    village: '',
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
        newState.cell = '';
        newState.village = '';
      } else if (name === 'district') {
        newState.sector = '';
        newState.cell = '';
        newState.village = '';
      }
      return newState;
    });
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

  const handleNationalIdBlur = async () => {
    const id = formData.national_id.trim();
    if (!/^[12]\d{15}$/.test(id)) return;
    try {
      const unique = await checkNationalIdUnique(id);
      setIdError(unique ? '' : 'This National ID is already registered.');
    } catch { }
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

      if (formData.phone_number.trim()) {
        const { data: phoneMatch } = await supabase
          .from('profiles')
          .select('id')
          .eq('phone_number', formData.phone_number.trim())
          .maybeSingle();
        if (phoneMatch) throw new Error('A user with this Phone number already exists.');
      }

      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          data: {
            full_name: formData.full_name.trim(),
            national_id: formData.national_id.trim(),
            role: 'advisor',
            phone_number: formData.phone_number.trim() || null,
            province: formData.province || null,
            district: formData.district || null,
            sector: formData.sector || null,
            cell: formData.cell.trim() || null,
            village: formData.village.trim() || null,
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
          phone_number: formData.phone_number.trim() || null,
          province: formData.province || null,
          district: formData.district || null,
          sector: formData.sector || null,
          cell: formData.cell.trim() || null,
          village: formData.village.trim() || null,
          status: 'active',
        },
      ]);

      if (profileError) {
        try { await supabase.auth.admin.deleteUser(authData.user.id); } catch { }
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
    <div className="mx-auto max-w-4xl p-4 md:p-6 2xl:p-10">
      <div className="mb-6 flex items-center gap-4">
        <button
          onClick={() => navigate('/admin/advisors')}
          className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
        >
          <BsArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-black dark:text-white">Add New Advisor</h2>

        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Personal Information</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="full_name"
                required
                value={formData.full_name}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                placeholder="e.g. Jean Paul"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                placeholder="advisor@example.com"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                National ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="national_id"
                required
                value={formData.national_id}
                onChange={handleChange}
                onBlur={handleNationalIdBlur}
                pattern="[12][0-9]{15}"
                title="Must be 16 digits and start with 1 or 2"
                className={`w-full rounded-lg border bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:bg-boxdark-2 dark:text-white ${idError ? 'border-red-500' : 'border-stroke dark:border-strokedark'}`}
                placeholder="16-digit National ID"
              />
              {idError && <p className="mt-1 text-xs text-red-500">{idError}</p>}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Phone</label>
              <input
                type="text"
                name="phone_number"
                value={formData.phone_number}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                placeholder="e.g. 0788888888"
              />
            </div>

            <div className="sm:col-span-2">

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  minLength={8}
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white pr-16"
                  placeholder="Minimum 8 characters"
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

            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Confirm Password <span className="text-red-500">*</span></label>
              <input
                type={showPassword ? 'text' : 'password'}
                name="confirm_password"
                required
                value={formData.confirm_password}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                placeholder="Re-enter password"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Location</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Province</label>
              <select
                name="province"
                value={formData.province}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              >
                <option value="">Select Province</option>
                {provinces.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">District</label>
              <select
                name="district"
                value={formData.district}
                onChange={handleChange}
                disabled={!formData.province}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              >
                <option value="">Select District</option>
                {availableDistricts.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Sector <span className="text-red-500">*</span>
              </label>
              <select
                name="sector"
                required
                value={formData.sector}
                onChange={handleChange}
                disabled={!formData.district}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              >
                <option value="">Select Sector</option>
                {availableSectors.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Cell</label>
              <input
                type="text"
                name="cell"
                value={formData.cell}
                onChange={handleChange}
                disabled={!formData.sector}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                placeholder="Enter cell name"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Village</label>
              <input
                type="text"
                name="village"
                value={formData.village}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                placeholder="Enter village name"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => navigate('/admin/advisors')}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-stroke bg-white px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <BsX size={18} /> Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
          >
            <BsSave size={18} /> {loading ? 'Creating...' : 'Create New'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddAdvisorPage;