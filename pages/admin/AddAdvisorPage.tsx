/* src/pages/admin/AddAdvisorPage.tsx */
import React, { useState, useMemo } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { RWANDA_LOCATIONS } from '../../src/data/rwandaLocations';

const AddAdvisorPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    national_id: '',
    province: '',
    district: '',
    sector: '',
  });

  const availableDistricts = useMemo(() => {
    if (!formData.province) return [];
    return Object.keys(RWANDA_LOCATIONS[formData.province] || {});
  }, [formData.province]);

  const availableSectors = useMemo(() => {
    if (!formData.province || !formData.district) return [];
    return RWANDA_LOCATIONS[formData.province]?.[formData.district] || [];
  }, [formData.province, formData.district]);

  const provinces = useMemo(() => Object.keys(RWANDA_LOCATIONS), []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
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

  const generateTemporaryPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.full_name.trim() || !formData.email.trim() || !formData.national_id.trim() || !formData.sector) {
      toast.error('Please fill in all required fields.');
      return;
    }

    const nationalIdRegex = /^[12]\d{15}$/;
    if (!nationalIdRegex.test(formData.national_id.trim())) {
      toast.error('Invalid National ID. It must be 16 digits and start with 1 or 2.');
      return;
    }

    setLoading(true);
    const toastId = toast.loading('Creating advisor account...');
    const password = generateTemporaryPassword();

    try {
      const isUnique = await checkNationalIdUnique(formData.national_id.trim());
      if (!isUnique) {
        throw new Error('National ID already exists.');
      }

      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password,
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

      const { error: profileError } = await supabase
        .from('profiles')
        .insert([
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
        await supabase.auth.admin.deleteUser(authData.user.id);
        throw new Error('Failed to create advisor profile.');
      }

      toast.success(`Advisor registered successfully! Temporary password: ${password}`, { id: toastId, duration: 10000 });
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
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Full Name *</label>
            <input
              type="text"
              name="full_name"
              placeholder="e.g. Jean Paul"
              required
              value={formData.full_name}
              onChange={handleChange}
              autoComplete="name"
              className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Email *</label>
            <input
              type="email"
              name="email"
              placeholder="advisor@example.com"
              required
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">National ID *</label>
            <input
              type="text"
              name="national_id"
              placeholder="16-digit National ID"
              required
              value={formData.national_id}
              onChange={handleChange}
              pattern="[12][0-9]{15}"
              title="Must be 16 digits and start with 1 or 2"
              className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Province</label>
              <select
                name="province"
                value={formData.province}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              >
                <option value="">Select</option>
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
                <option value="">Select</option>
                {availableDistricts.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Sector *</label>
            <select
              name="sector"
              value={formData.sector}
              onChange={handleChange}
              disabled={!formData.district}
              required
              className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
            >
              <option value="">Select Sector</option>
              {availableSectors.map(s => <option key={s} value={s}>{s}</option>)}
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