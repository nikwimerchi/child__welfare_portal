/* src/pages/parent/AddChildPage.tsx */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BsArrowLeft,
  BsPersonPlus,
  BsPersonCircle,
  BsCalendar3,
  BsGeoAlt,
  BsCheckCircle,
  BsExclamationTriangle,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';

// --- Types ---
interface FormData {
  first_name: string;
  last_name: string;
  dob: string;
  sex: 'M' | 'F';
  sector: string;
  district: string;
  village: string;
}

const AddChildPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormData>({
    first_name: '',
    last_name: '',
    dob: '',
    sex: 'M',
    sector: '',
    district: '',
    village: '',
  });
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  // Fetch parent's location from profile and prefill
  useEffect(() => {
    let isMounted = true;
    const fetchParentProfile = async () => {
      setLoadingProfile(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        if (isMounted) {
          toast.error('You must be logged in.');
          navigate('/auth/signin');
        }
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('sector, district, village')
        .eq('id', user.id)
        .single();

      if (isMounted) {
        if (error) {
          console.error('Error fetching profile:', error);
          // Do not block the form; user can fill manually
        } else if (data) {
          setFormData(prev => ({
            ...prev,
            sector: data.sector || '',
            district: data.district || '',
            village: data.village || '',
          }));
        }
        setLoadingProfile(false);
      }
    };

    fetchParentProfile();
    return () => {
      isMounted = false;
    };
  }, [navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: undefined }));
  };

  const validate = () => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};
    if (!formData.first_name.trim()) newErrors.first_name = 'First name is required.';
    if (!formData.last_name.trim()) newErrors.last_name = 'Last name is required.';
    if (!formData.dob) newErrors.dob = 'Date of birth is required.';
    if (!formData.district.trim()) newErrors.district = 'District is required.';
    if (!formData.sector.trim()) newErrors.sector = 'Sector is required.';
    if (!formData.village.trim()) newErrors.village = 'Village is required.';
    // Sex is already 'M' or 'F' from the select, no need to validate
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('You must be logged in to register a child.');
        return;
      }

      // sex is already guaranteed to be 'M' or 'F' by the select and the type
      const { data, error } = await supabase
        .from('children')
        .insert([
          {
            first_name: formData.first_name.trim(),
            last_name: formData.last_name.trim(),
            dob: formData.dob,
            sex: formData.sex, // ✅ directly use the value
            district: formData.district.trim(),
            sector: formData.sector.trim(),
            village: formData.village.trim(),
            parent_id: user.id,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      toast.success('Child registered successfully!');
      navigate('/parent/children');
    } catch (error: any) {
      console.error('Error adding child:', error);
      toast.error('Failed to register child: ' + (error.message || 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 p-4 md:p-6 2xl:p-10">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/parent/children')}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stroke bg-white text-bodydark2 transition-colors hover:bg-gray-100 hover:text-primary dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:bg-meta-4"
          aria-label="Back to children"
        >
          <BsArrowLeft size={18} />
        </button>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BsPersonPlus size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl">New Child</h2>
            <p className="text-sm text-body dark:text-gray-400">
              {loadingProfile ? 'Loading your location…' : 'Enter your child’s details below'}
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Personal Information */}
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Personal Information</h3>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-black dark:text-white" htmlFor="first_name">
                  First Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="first_name"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  placeholder="First name"
                  className={`w-full rounded-lg border ${errors.first_name ? 'border-red-500' : 'border-stroke'} bg-transparent px-4 py-2.5 text-sm text-black outline-none placeholder:text-bodydark2 dark:border-strokedark dark:text-white dark:placeholder:text-gray-400 focus:border-primary`}
                />
                {errors.first_name && <p className="mt-1 text-xs text-red-500">{errors.first_name}</p>}
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-black dark:text-white" htmlFor="last_name">
                  Last Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="last_name"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  placeholder="Last name"
                  className={`w-full rounded-lg border ${errors.last_name ? 'border-red-500' : 'border-stroke'} bg-transparent px-4 py-2.5 text-sm text-black outline-none placeholder:text-bodydark2 dark:border-strokedark dark:text-white dark:placeholder:text-gray-400 focus:border-primary`}
                />
                {errors.last_name && <p className="mt-1 text-xs text-red-500">{errors.last_name}</p>}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white" htmlFor="dob">
                Date of Birth <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                id="dob"
                name="dob"
                value={formData.dob}
                onChange={handleChange}
                className={`w-full rounded-lg border ${errors.dob ? 'border-red-500' : 'border-stroke'} bg-transparent px-4 py-2.5 text-sm text-black outline-none dark:border-strokedark dark:text-white focus:border-primary`}
              />
              {errors.dob && <p className="mt-1 text-xs text-red-500">{errors.dob}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white" htmlFor="sex">
                Sex <span className="text-red-500">*</span>
              </label>
              <select
                id="sex"
                name="sex"
                value={formData.sex}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-transparent px-4 py-2.5 text-sm text-black outline-none dark:border-strokedark dark:text-white focus:border-primary"
              >
                <option value="M">Male</option>
                <option value="F">Female</option>
              </select>
            </div>
          </div>
        </div>

        {/* Location Information */}
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Location</h3>
          <div className="flex flex-col gap-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white" htmlFor="district">
                District <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="district"
                name="district"
                value={formData.district}
                onChange={handleChange}
                placeholder="District"
                className={`w-full rounded-lg border ${errors.district ? 'border-red-500' : 'border-stroke'} bg-transparent px-4 py-2.5 text-sm text-black outline-none placeholder:text-bodydark2 dark:border-strokedark dark:text-white dark:placeholder:text-gray-400 focus:border-primary`}
              />
              {errors.district && <p className="mt-1 text-xs text-red-500">{errors.district}</p>}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white" htmlFor="sector">
                Sector <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="sector"
                name="sector"
                value={formData.sector}
                onChange={handleChange}
                placeholder="Sector"
                className={`w-full rounded-lg border ${errors.sector ? 'border-red-500' : 'border-stroke'} bg-transparent px-4 py-2.5 text-sm text-black outline-none placeholder:text-bodydark2 dark:border-strokedark dark:text-white dark:placeholder:text-gray-400 focus:border-primary`}
              />
              {errors.sector && <p className="mt-1 text-xs text-red-500">{errors.sector}</p>}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white" htmlFor="village">
                Village <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="village"
                name="village"
                value={formData.village}
                onChange={handleChange}
                placeholder="Village"
                className={`w-full rounded-lg border ${errors.village ? 'border-red-500' : 'border-stroke'} bg-transparent px-4 py-2.5 text-sm text-black outline-none placeholder:text-bodydark2 dark:border-strokedark dark:text-white dark:placeholder:text-gray-400 focus:border-primary`}
              />
              {errors.village && <p className="mt-1 text-xs text-red-500">{errors.village}</p>}
            </div>
          </div>
        </div>

        {/* Submit Buttons */}
        <div className="lg:col-span-2 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => navigate('/parent/children')}
            className="flex items-center justify-center gap-2 rounded-lg border border-stroke bg-white px-6 py-2.5 text-sm font-medium text-black transition-colors hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition-all hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-white border-t-transparent" />
                Registering...
              </>
            ) : (
              <>
                <BsPersonPlus size={18} />
                Add Child
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddChildPage;