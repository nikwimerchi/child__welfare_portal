import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { RWANDA_LOCATIONS } from '../../data/rwandaLocations';

interface AddAdvisorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const AddAdvisorModal: React.FC<AddAdvisorModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    national_id: '',
    province: '',
    district: '',
    sector: '',
  });

  const [temporaryPassword, setTemporaryPassword] = useState('');

  const availableDistricts = useMemo(() => {
    if (!formData.province) return [];
    return Object.keys(RWANDA_LOCATIONS[formData.province] || {});
  }, [formData.province]);

  const availableSectors = useMemo(() => {
    if (!formData.province || !formData.district) return [];
    return RWANDA_LOCATIONS[formData.province]?.[formData.district] || [];
  }, [formData.province, formData.district]);

  const provinces = useMemo(() => Object.keys(RWANDA_LOCATIONS), []);

  useEffect(() => {
    if (!isOpen) {
      setFormData({
        full_name: '',
        email: '',
        national_id: '',
        province: '',
        district: '',
        sector: '',
      });
      setTemporaryPassword('');
    }
  }, [isOpen]);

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
    if (!nationalId) return true; // let required handle empty
    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .eq('national_id', nationalId)
      .maybeSingle();

    if (error) throw error;
    return !data; // true if no row found
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formData.full_name.trim() ||
      !formData.email.trim() ||
      !formData.national_id.trim() ||
      !formData.sector
    ) {
      toast.error('Please fill in all required fields.');
      return;
    }

    // Validate Rwandan National ID format (16 digits, starting with 1 or 2)
    const nationalIdRegex = /^[12]\d{15}$/;
    if (!nationalIdRegex.test(formData.national_id.trim())) {
      toast.error('Invalid National ID. It must be 16 digits and start with 1 or 2.');
      return;
    }

    setLoading(true);
    const toastId = toast.loading('Creating advisor account...');
    const password = generateTemporaryPassword();

    try {
      // 1. Check uniqueness of national_id
      const isUnique = await checkNationalIdUnique(formData.national_id.trim());
      if (!isUnique) {
        throw new Error('National ID already exists. Please use a different one.');
      }

      // 2. Create the user with a temporary password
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

      // 3. Insert profile record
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
        // Rollback: delete the auth user if profile insertion fails
        await supabase.auth.admin.deleteUser(authData.user.id);
        throw new Error('Failed to create advisor profile. The account was removed.');
      }

      setTemporaryPassword(password);
      toast.success(
        `Advisor registered successfully! Temporary password: ${password}`,
        { id: toastId, duration: 10000 }
      );
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create advisor.', { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-999 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-stroke bg-white p-6 shadow-lg dark:border-strokedark dark:bg-boxdark sm:p-8">
        <div className="mb-6 flex items-center justify-between border-b border-stroke pb-4 dark:border-strokedark">
          <h3 id="modal-title" className="text-xl font-bold text-black dark:text-white">
            Add New Advisor
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
            aria-label="Close modal"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Full Name *
            </label>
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
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Email *
            </label>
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
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              National ID *
            </label>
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
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Province
              </label>
              <select
                name="province"
                value={formData.province}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              >
                <option value="">Select</option>
                {provinces.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                District
              </label>
              <select
                name="district"
                value={formData.district}
                onChange={handleChange}
                disabled={!formData.province}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              >
                <option value="">Select</option>
                {availableDistricts.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Sector *
            </label>
            <select
              name="sector"
              value={formData.sector}
              onChange={handleChange}
              disabled={!formData.district}
              required
              className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
            >
              <option value="">Select Sector</option>
              {availableSectors.map(s => (
                <option key={s} value={s}>{s}</option>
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

          <button
            type="button"
            onClick={onClose}
            className="w-full text-center text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
          >
            Cancel
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddAdvisorModal;