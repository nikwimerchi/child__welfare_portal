import React, { useState, useEffect } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { RWANDA_LOCATIONS } from '../../src/data/rwandaLocations';
import { BsArrowLeft, BsSave, BsX } from 'react-icons/bs';

interface Parent {
  id: string;
  full_name: string;
}

const AddChildPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [parents, setParents] = useState<Parent[]>([]);
  const [loadingParents, setLoadingParents] = useState(true);

  const [formData, setFormData] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    sex: '',
    dob: '',
    national_id: '',
    phone_number: '',
    email: '',
    province: '',
    district: '',
    sector: '',
    cell: '',
    village: '',
    parent_id: '',
  });

  const [availableDistricts, setAvailableDistricts] = useState<string[]>([]);
  const [availableSectors, setAvailableSectors] = useState<string[]>([]);
  const [availableCells, setAvailableCells] = useState<string[]>([]);
  const provinces = Object.keys(RWANDA_LOCATIONS);

  // Fetch parents
  useEffect(() => {
    const fetchParents = async () => {
      try {
        setLoadingParents(true);
        const { data, error } = await supabase
          .from('profiles')
          .select('id, full_name')
          .eq('role', 'parent')
          .order('full_name', { ascending: true });

        if (error) throw error;
        setParents(data || []);
      } catch (error: any) {
        console.error('Error fetching parents:', error);
        toast.error('Failed to load parents list');
      } finally {
        setLoadingParents(false);
      }
    };
    fetchParents();
  }, []);

  // Cascading location dropdowns
  useEffect(() => {
    if (formData.province) {
      const districts = Object.keys(RWANDA_LOCATIONS[formData.province] || {});
      setAvailableDistricts(districts);
      setFormData(prev => ({ ...prev, district: '', sector: '', cell: '', village: '' }));
      setAvailableSectors([]);
      setAvailableCells([]);
    } else {
      setAvailableDistricts([]);
      setAvailableSectors([]);
      setAvailableCells([]);
    }
  }, [formData.province]);

  useEffect(() => {
    if (formData.district && formData.province) {
      const sectors = RWANDA_LOCATIONS[formData.province]?.[formData.district] || [];
      setAvailableSectors(sectors);
      setFormData(prev => ({ ...prev, sector: '', cell: '', village: '' }));
      setAvailableCells([]);
    } else {
      setAvailableSectors([]);
    }
  }, [formData.district, formData.province]);

  useEffect(() => {
    if (formData.sector && formData.district) {
      // Since RWANDA_LOCATIONS doesn't have cell-level, we'll just allow free text for cell/village
      // Or we could extend, but we'll keep as text inputs for now.
      setAvailableCells([]);
    }
  }, [formData.sector]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.first_name.trim() || !formData.last_name.trim() || !formData.parent_id) {
      toast.error('Please fill in all required fields (First Name, Last Name, Parent).');
      return;
    }

    setLoading(true);
    const toastId = toast.loading('Creating child record...');

    try {
      const { error } = await supabase
        .from('children')
        .insert([
          {
            first_name: formData.first_name.trim(),
            middle_name: formData.middle_name.trim() || null,
            last_name: formData.last_name.trim(),
            sex: formData.sex || null,
            dob: formData.dob || null,
            national_id: formData.national_id.trim() || null,
            phone_number: formData.phone_number.trim() || null,
            email: formData.email.trim() || null,
            province: formData.province || null,
            district: formData.district || null,
            sector: formData.sector || null,
            cell: formData.cell || null,
            village: formData.village || null,
            parent_id: formData.parent_id,
          },
        ]);

      if (error) throw error;

      toast.success('Child record created successfully!', { id: toastId });
      navigate('/admin/children');
    } catch (error: any) {
      toast.error('Failed to create child: ' + error.message, { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl p-4 md:p-6 2xl:p-10">
      <div className="mb-6 flex items-center gap-4">
        <button
          onClick={() => navigate('/admin/children')}
          className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
        >
          <BsArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-black dark:text-white">Add New Child</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Register a child and link to a parent</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Parent Selection */}
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Parent/Guardian</h3>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Parent <span className="text-red-500">*</span>
            </label>
            <select
              name="parent_id"
              required
              value={formData.parent_id}
              onChange={handleChange}
              disabled={loadingParents}
              className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
            >
              <option value="">Select Parent</option>
              {parents.map(p => (
                <option key={p.id} value={p.id}>{p.full_name}</option>
              ))}
            </select>
            {loadingParents && <span className="text-xs text-gray-400">Loading parents...</span>}
          </div>
        </div>

        {/* Personal Information */}
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Personal Information</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                First Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="first_name"
                required
                value={formData.first_name}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Middle Name</label>
              <input
                type="text"
                name="middle_name"
                value={formData.middle_name}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Last Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="last_name"
                required
                value={formData.last_name}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Gender</label>
              <select
                name="sex"
                value={formData.sex}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              >
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Date of Birth</label>
              <input
                type="date"
                name="dob"
                value={formData.dob}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">National ID</label>
              <input
                type="text"
                name="national_id"
                value={formData.national_id}
                onChange={handleChange}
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
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Location Information */}
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Location Information</h3>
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
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Sector</label>
              <select
                name="sector"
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
                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                placeholder="Enter cell"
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
                placeholder="Enter village"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => navigate('/admin/children')}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-stroke bg-white px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <BsX size={18} /> Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
          >
            <BsSave size={18} /> {loading ? 'Creating...' : 'Create Child'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddChildPage;