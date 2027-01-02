import React, { useState, useEffect } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';
import { RWANDA_LOCATIONS } from '../../src/data/rwandaLocations';
import { BsArrowLeft, BsSave, BsX } from 'react-icons/bs';
import { useAuth } from '../../src/hooks/useAuth';

interface Parent {
  id: string;
  full_name: string;
}

const EditChildPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { role, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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
  const provinces = Object.keys(RWANDA_LOCATIONS);

  useEffect(() => {
    const fetchParents = async () => {
      try {
        setLoadingParents(true);
        let query = supabase
          .from('profiles')
          .select('id, full_name')
          .eq('role', 'parent')
          .order('full_name', { ascending: true });

        // If the user is an Advisor, restrict the parent list to their village/sector
        if (role === 'advisor') {
          if (profile?.village) query = query.eq('village', profile.village);
          else if (profile?.sector) query = query.eq('sector', profile.sector);
        }

        const { data, error } = await query;
        if (error) throw error;
        setParents(data || []);
      } catch (error: any) {
        toast.error('Failed to load parents list');
      } finally {
        setLoadingParents(false);
      }
    };
    fetchParents();
  }, [role, profile?.village, profile?.sector]);

  useEffect(() => {
    if (id) fetchChild();
  }, [id]);

  const fetchChild = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('children')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      if (data) {
        setFormData({
          first_name: data.first_name || '',
          middle_name: data.middle_name || '',
          last_name: data.last_name || '',
          sex: data.sex || '',
          dob: data.dob || '',
          national_id: data.national_id || '',
          phone_number: data.phone_number || '',
          email: data.email || '',
          province: data.province || '',
          district: data.district || '',
          sector: data.sector || '',
          cell: data.cell || '',
          village: data.village || '',
          parent_id: data.parent_id || '',
        });
        if (data.province) {
          const districts = Object.keys(RWANDA_LOCATIONS[data.province] || {});
          setAvailableDistricts(districts);
          if (data.district) {
            const sectors = RWANDA_LOCATIONS[data.province]?.[data.district] || [];
            setAvailableSectors(sectors);
          }
        }
      }
    } catch (error: any) {
      toast.error('Failed to load child: ' + error.message);
      navigate(role === 'advisor' ? '/advisor/children' : '/admin/children');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (formData.province) {
      const districts = Object.keys(RWANDA_LOCATIONS[formData.province] || {});
      setAvailableDistricts(districts);
      if (!districts.includes(formData.district)) {
        setFormData(prev => ({ ...prev, district: '', sector: '', cell: '', village: '' }));
        setAvailableSectors([]);
      }
    } else {
      setAvailableDistricts([]);
      setAvailableSectors([]);
    }
  }, [formData.province]);

  useEffect(() => {
    if (formData.district && formData.province) {
      const sectors = RWANDA_LOCATIONS[formData.province]?.[formData.district] || [];
      setAvailableSectors(sectors);
      if (!sectors.includes(formData.sector)) {
        setFormData(prev => ({ ...prev, sector: '', cell: '', village: '' }));
      }
    } else {
      setAvailableSectors([]);
    }
  }, [formData.district, formData.province]);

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

    setSaving(true);
    const toastId = toast.loading('Updating child record...');

    try {
      const { error } = await supabase
        .from('children')
        .update({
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
          cell: formData.cell.trim() || null,
          village: formData.village.trim() || null,
          parent_id: formData.parent_id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;

      toast.success('Child record updated successfully!', { id: toastId });
      // Redirect back to the correct list based on role
      navigate(role === 'advisor' ? '/advisor/children' : '/admin/children');
    } catch (error: any) {
      toast.error('Failed to update child: ' + error.message, { id: toastId });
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
          onClick={() => navigate(-1)}
          className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
        >
          <BsArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-black dark:text-white">Edit Child</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Update child information</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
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
          </div>
        </div>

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
            onClick={() => navigate(-1)}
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

export default EditChildPage;