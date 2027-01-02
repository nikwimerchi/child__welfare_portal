import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';
import { RWANDA_LOCATIONS } from '../../src/data/rwandaLocations';
import { BsArrowLeft, BsSave, BsX } from 'react-icons/bs';

interface AdvisorData {
  id: string;
  full_name: string;
  email: string;
  national_id: string;
  phone_number: string;
  province: string;
  district: string;
  sector: string;
  cell: string;
  village: string;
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
    phone_number: '',
    province: '',
    district: '',
    sector: '',
    cell: '',
    village: '',
    status: 'active',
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
            national_id: data.national_id || data.nid || '',
            phone_number: data.phone_number || data.phone || '',
            province: data.province || '',
            district: data.district || '',
            sector: data.sector || '',
            cell: data.cell || '',
            village: data.village || '',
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
    const toastId = toast.loading('Checking details and updating advisor...');

    try {
      const nid = formData.national_id.trim();
      const phone = formData.phone_number.trim();

      if (nid) {
        const { data: nidMatch } = await supabase
          .from('profiles')
          .select('id')
          .eq('national_id', nid)
          .neq('id', formData.id)
          .maybeSingle();
        if (nidMatch) throw new Error('An advisor with this National ID already exists.');
      }

      if (phone) {
        const { data: phoneMatch } = await supabase
          .from('profiles')
          .select('id')
          .eq('phone_number', phone)
          .neq('id', formData.id)
          .maybeSingle();
        if (phoneMatch) throw new Error('An advisor with this Phone number already exists.');
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name.trim(),
          national_id: nid,
          phone_number: phone || null,
          province: formData.province || null,
          district: formData.district || null,
          sector: formData.sector || null,
          cell: formData.cell.trim() || null,
          village: formData.village.trim() || null,
          status: formData.status,
          updated_at: new Date().toISOString(),
        })
        .eq('id', formData.id)
        .select('id, national_id, phone_number');

      if (error) {
        if (error.code === '23505') throw new Error('A user with this National ID or Email already exists.');
        throw error;
      }

      toast.success('Advisor updated successfully', { id: toastId });
      navigate('/admin/advisors');
    } catch (error: any) {
      toast.error(error.message || 'Update failed.', { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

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
          <h2 className="text-2xl font-bold text-black dark:text-white">Edit Advisor</h2>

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
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Email (read-only)</label>
              <input
                type="email"
                value={formData.email}
                readOnly
                className="w-full rounded-lg border border-stroke bg-gray-100 px-4 py-2.5 text-sm text-gray-500 outline-none dark:border-strokedark dark:bg-boxdark-2 dark:text-gray-400 cursor-not-allowed"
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
                pattern="[12][0-9]{15}"
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Phone</label>
              <input
                type="text"
                name="phone_number"
                value={formData.phone_number}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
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
          </div>
        </div>

        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Location </h3>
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
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
          >
            <BsSave size={18} /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditAdvisorPage;