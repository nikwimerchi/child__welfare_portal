/* src/pages/parent/AddChildPage.tsx */
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BsArrowLeft,
  BsPersonPlus,
  BsCalendar3,
  BsGeoAlt,
  BsCheckCircle,
  BsExclamationTriangle,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { format, parseISO, isValid, differenceInMonths } from 'date-fns';

// ─── Types ───────────────────────────────────────────────
interface FormData {
  first_name: string;
  last_name: string;
  dob: string;
  sex: 'M' | 'F';
  sector: string;
  district: string;
  village: string;
}

// ─── Helpers ─────────────────────────────────────────────
const safeParseDate = (dateStr?: string | null): Date | null => {
  if (!dateStr) return null;
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? parsed : null;
};

const getTodayIsoDate = () => format(new Date(), 'yyyy-MM-dd');

const formatAgePreview = (dobStr?: string | null): string | null => {
  const dob = safeParseDate(dobStr);
  if (!dob) return null;
  const months = Math.max(0, differenceInMonths(new Date(), dob));
  if (months === 0) return 'Newborn (<1 month)';
  if (months < 24) return `${months} month${months !== 1 ? 's' : ''}`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return `${years} year${years !== 1 ? 's' : ''}${rem > 0 ? ` ${rem}mo` : ''}`;
};

// ─── Component ───────────────────────────────────────────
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

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Fetch parent's location from profile and prefill
  useEffect(() => {
    const requestId = ++requestIdRef.current;

    const fetchParentProfile = async () => {
      setLoadingProfile(true);
      try {
        const {
          data: { user },
          error: authError,
        } = await (supabase.auth as any).getUser();

        if (authError) throw authError;

        if (!user) {
          if (mountedRef.current && requestId === requestIdRef.current) {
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

        if (!mountedRef.current || requestId !== requestIdRef.current) return;

        if (error) {
          console.error('Error fetching profile:', error);
          // Do not block the form; user can fill manually
        } else if (data) {
          setFormData((prev) => ({
            ...prev,
            sector: prev.sector || data.sector || '',
            district: prev.district || data.district || '',
            village: prev.village || data.village || '',
          }));
        }
      } catch (error) {
        console.error('Error loading parent profile:', error);
      } finally {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setLoadingProfile(false);
        }
      }
    };

    fetchParentProfile();
  }, [navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validate = () => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};
    const todayStr = getTodayIsoDate();

    if (!formData.first_name.trim()) newErrors.first_name = 'First name is required.';
    if (!formData.last_name.trim()) newErrors.last_name = 'Last name is required.';

    const parsedDob = safeParseDate(formData.dob);
    if (!formData.dob || !parsedDob) {
      newErrors.dob = 'A valid date of birth is required.';
    } else if (formData.dob > todayStr) {
      newErrors.dob = 'Date of birth cannot be in the future.';
    }

    if (!formData.district.trim()) newErrors.district = 'District is required.';
    if (!formData.sector.trim()) newErrors.sector = 'Sector is required.';
    if (!formData.village.trim()) newErrors.village = 'Village is required.';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || saving) return;

    setSaving(true);
    try {
      const {
        data: { user },
        error: authError,
      } = await (supabase.auth as any).getUser();

      if (authError) throw authError;

      if (!user) {
        if (mountedRef.current) {
          toast.error('You must be logged in to register a child.');
          navigate('/auth/signin');
        }
        return;
      }

      const { data: createdChild, error } = await supabase
        .from('children')
        .insert([
          {
            first_name: formData.first_name.trim(),
            last_name: formData.last_name.trim(),
            dob: formData.dob,
            sex: formData.sex,
            district: formData.district.trim(),
            sector: formData.sector.trim(),
            village: formData.village.trim(),
            parent_id: user.id,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      if (mountedRef.current) {
        toast.success(
          createdChild?.first_name
            ? `${createdChild.first_name} registered successfully!`
            : 'Child registered successfully!'
        );
        navigate('/parent/children');
      }
    } catch (error: any) {
      if (mountedRef.current) {
        console.error('Error adding child:', error);
        toast.error('Failed to register child: ' + (error.message || 'Unknown error'));
      }
    } finally {
      if (mountedRef.current) setSaving(false);
    }
  };

  const agePreview = formatAgePreview(formData.dob);
  const parsedDobPreview = safeParseDate(formData.dob);
  const showOlderChildNotice =
    !!parsedDobPreview && differenceInMonths(new Date(), parsedDobPreview) >= 60;

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          type="button"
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
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">
            Personal Information
          </h3>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="mb-2 block text-sm font-medium text-black dark:text-white"
                  htmlFor="first_name"
                >
                  First Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="first_name"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  placeholder="First name"
                  className={`w-full rounded-lg border ${errors.first_name ? 'border-red-500' : 'border-stroke'
                    } bg-transparent px-4 py-2.5 text-sm text-black outline-none placeholder:text-bodydark2 focus:border-primary dark:border-strokedark dark:text-white dark:placeholder:text-gray-400`}
                />
                {errors.first_name && (
                  <p className="mt-1 text-xs text-red-500">{errors.first_name}</p>
                )}
              </div>

              <div>
                <label
                  className="mb-2 block text-sm font-medium text-black dark:text-white"
                  htmlFor="last_name"
                >
                  Last Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="last_name"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  placeholder="Last name"
                  className={`w-full rounded-lg border ${errors.last_name ? 'border-red-500' : 'border-stroke'
                    } bg-transparent px-4 py-2.5 text-sm text-black outline-none placeholder:text-bodydark2 focus:border-primary dark:border-strokedark dark:text-white dark:placeholder:text-gray-400`}
                />
                {errors.last_name && (
                  <p className="mt-1 text-xs text-red-500">{errors.last_name}</p>
                )}
              </div>
            </div>

            <div>
              <label
                className="mb-2 block text-sm font-medium text-black dark:text-white"
                htmlFor="dob"
              >
                Date of Birth <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="date"
                  id="dob"
                  name="dob"
                  max={getTodayIsoDate()}
                  value={formData.dob}
                  onChange={handleChange}
                  className={`w-full rounded-lg border ${errors.dob ? 'border-red-500' : 'border-stroke'
                    } bg-transparent px-4 py-2.5 text-sm text-black outline-none focus:border-primary dark:border-strokedark dark:text-white`}
                />
              </div>
              {agePreview && !errors.dob && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                  <BsCalendar3 size={12} />
                  Calculated age: {agePreview}
                </p>
              )}
              {errors.dob && <p className="mt-1 text-xs text-red-500">{errors.dob}</p>}

              {showOlderChildNotice && !errors.dob && (
                <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800 dark:border-blue-800/40 dark:bg-blue-900/20 dark:text-blue-300">
                  <BsExclamationTriangle
                    className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
                    size={14}
                  />
                  <span>
                    Child is 5 years or older (60+ months). Growth and nutrition tracking will use
                    age-appropriate school-age/adolescent Z-score standards.
                  </span>
                </div>
              )}
            </div>

            <div>
              <label
                className="mb-2 block text-sm font-medium text-black dark:text-white"
                htmlFor="sex"
              >
                Sex <span className="text-red-500">*</span>
              </label>
              <select
                id="sex"
                name="sex"
                value={formData.sex}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-transparent px-4 py-2.5 text-sm text-black outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark dark:text-white"
              >
                <option value="M">Male</option>
                <option value="F">Female</option>
              </select>
            </div>
          </div>
        </div>

        {/* Location Information */}
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-black dark:text-white">Location</h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold text-primary">
              <BsGeoAlt size={11} />
              Administrative Area
            </span>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <label
                className="mb-2 block text-sm font-medium text-black dark:text-white"
                htmlFor="district"
              >
                District <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="district"
                name="district"
                value={formData.district}
                onChange={handleChange}
                placeholder="District"
                className={`w-full rounded-lg border ${errors.district ? 'border-red-500' : 'border-stroke'
                  } bg-transparent px-4 py-2.5 text-sm text-black outline-none placeholder:text-bodydark2 focus:border-primary dark:border-strokedark dark:text-white dark:placeholder:text-gray-400`}
              />
              {errors.district && (
                <p className="mt-1 text-xs text-red-500">{errors.district}</p>
              )}
            </div>

            <div>
              <label
                className="mb-2 block text-sm font-medium text-black dark:text-white"
                htmlFor="sector"
              >
                Sector <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="sector"
                name="sector"
                value={formData.sector}
                onChange={handleChange}
                placeholder="Sector"
                className={`w-full rounded-lg border ${errors.sector ? 'border-red-500' : 'border-stroke'
                  } bg-transparent px-4 py-2.5 text-sm text-black outline-none placeholder:text-bodydark2 focus:border-primary dark:border-strokedark dark:text-white dark:placeholder:text-gray-400`}
              />
              {errors.sector && <p className="mt-1 text-xs text-red-500">{errors.sector}</p>}
            </div>

            <div>
              <label
                className="mb-2 block text-sm font-medium text-black dark:text-white"
                htmlFor="village"
              >
                Village <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="village"
                name="village"
                value={formData.village}
                onChange={handleChange}
                placeholder="Village"
                className={`w-full rounded-lg border ${errors.village ? 'border-red-500' : 'border-stroke'
                  } bg-transparent px-4 py-2.5 text-sm text-black outline-none placeholder:text-bodydark2 focus:border-primary dark:border-strokedark dark:text-white dark:placeholder:text-gray-400`}
              />
              {errors.village && <p className="mt-1 text-xs text-red-500">{errors.village}</p>}
            </div>
          </div>
        </div>

        {/* Submit Buttons */}
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end lg:col-span-2">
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
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition-all hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-white border-t-transparent" />
                Registering...
              </>
            ) : (
              <>
                <BsCheckCircle size={18} />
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