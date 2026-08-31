/* src/pages/admin/EditAdvisorPage.tsx */
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';
import { RWANDA_LOCATIONS } from '../../src/data/rwandaLocations';

interface AdvisorData {
  id: string;
  full_name: string;
  email: string;
  national_id: string;
  province: string;
  district: string;
  sector: string;
  status: string;
}

const EditAdvisorPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<AdvisorData>({
    id: '',
    full_name: '',
    email: '',
    national_id: '',
    province: '',
    district: '',
    sector: '',
    status: 'active',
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

  useEffect(() => {
    const fetchAdvisor = async () => {
      if (!id) return;
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', id)
          .single();

        if (error) throw error;
        if (data) {
          setFormData({
            id: data.id,
            full_name: data.full_name || '',
            email: data.email || '',
            national_id: data.national_id || '',
            province: data.province || '',
            district: data.district || '',
            sector: data.sector || '',
            status: data.status || 'active',
          });
        }
      } catch (error: any) {
        toast.error('Failed to load advisor: ' + error.message);
        navigate('/admin/advisors');
      } finally {
        setLoading(false);
      }
    };
    fetchAdvisor();
  }, [id, navigate]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.full_name.trim() || !formData.national_id.trim() || !formData.sector) {
      toast.error('Please fill in all required fields.');
      return;
    }

    const nationalIdRegex = /^[12]\d{15}$/;
    if (!nationalIdRegex.test(formData.national_id.trim())) {
      toast.error('Invalid National ID. It must be 16 digits and start with 1 or 2.');
      return;
    }

    setSaving(true);
    const toastId = toast.loading('Saving changes...');
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name.trim(),
          national_id: formData.national_id.trim(),
          province: formData.province || null,
          district: formData.district || null,
          sector: formData.sector || null,
          status: formData.status,
        })
        .eq('id', formData.id);

      if (error) throw error;
      toast.success('Advisor updated successfully', { id: toastId });
      navigate('/admin/advisors');
    } catch (error: any) {
      toast.error('Update failed: ' + error.message, { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">
      <button
        onClick={() => navigate('/admin/advisors')}
        className="mb-4 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-primary"
      >
        ← Back to Advisors
      </button>
      <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-8">
        <h2 className="mb-6 text-xl font-bold text-black dark:text-white sm:text-2xl">Edit Advisor</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Full Name *</label>
            <input
              type="text"
              name="full_name"
              required
              value={formData.full_name}
              onChange={handleChange}
              className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Email (read-only)</label>
            <input
              type="email"
              value={formData.email}
              readOnly
              className="w-full rounded-lg border border-stroke bg-gray-100 px-4 py-2.5 text-sm text-gray-500 dark:border-strokedark dark:bg-boxdark-2 dark:text-gray-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">National ID *</label>
            <input
              type="text"
              name="national_id"
              required
              value={formData.national_id}
              onChange={handleChange}
              pattern="[12][0-9]{15}"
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
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-primary py-3 font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditAdvisorPage;