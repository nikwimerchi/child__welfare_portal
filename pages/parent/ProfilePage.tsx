import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BsArrowLeft,
  BsPersonCircle,
  BsPencil,
  BsCheckCircle,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';

/* ------------------------------ Types ------------------------------ */

interface ProfileData {
  full_name: string;
  province: string;
  district: string;
  sector: string;
}

const EMPTY_PROFILE: ProfileData = {
  full_name: '',
  province: '',
  district: '',
  sector: '',
};

const EDITABLE_FIELDS: Array<{ name: keyof ProfileData; label: string }> = [
  { name: 'full_name', label: 'Full Name' },
  { name: 'province', label: 'Province' },
  { name: 'district', label: 'District' },
  { name: 'sector', label: 'Sector' },
];

const DISPLAY_FIELDS: Array<keyof Omit<ProfileData, 'full_name'>> = [
  'province',
  'district',
  'sector',
];

/* --------------------------- Component ----------------------------- */

const ProfilePage = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [formData, setFormData] = useState<ProfileData>(EMPTY_PROFILE);
  const [snapshot, setSnapshot] = useState<ProfileData>(EMPTY_PROFILE);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /* ----------------------- Load profile ----------------------- */
  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        if (mountedRef.current) {
          toast.error('Not authenticated.');
          navigate('/login');
        }
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, province, district, sector')
        .eq('id', user.id)
        .single();

      if (!mountedRef.current) return;

      if (data && !error) {
        const loaded: ProfileData = {
          full_name: data.full_name ?? '',
          province: data.province ?? '',
          district: data.district ?? '',
          sector: data.sector ?? '',
        };
        setProfile(loaded);
        setFormData(loaded);
        setSnapshot(loaded);
      } else {
        console.error('Error fetching profile:', error);
        toast.error('Failed to load profile.');
      }

      if (mountedRef.current) setLoading(false);
    };

    fetchProfile();
  }, [navigate]);

  /* ------------------------ Handlers ------------------------ */

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleEdit = () => {
    setSnapshot(formData); // remember for cancel
    setEditMode(true);
  };

  const handleCancel = () => {
    setFormData(snapshot); // roll back unsaved changes
    setEditMode(false);
  };

  const handleSave = async () => {
    const fullName = formData.full_name.trim();
    if (!fullName) {
      toast.error('Full name is required.');
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const payload: ProfileData = {
        full_name: fullName,
        province: formData.province.trim(),
        district: formData.district.trim(),
        sector: formData.sector.trim(),
      };

      const { error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', user.id);
      if (error) throw error;

      if (mountedRef.current) {
        setProfile(payload);
        setFormData(payload);
        setSnapshot(payload);
        setEditMode(false);
        toast.success('Profile updated successfully.');
      }
    } catch (err) {
      console.error('Error updating profile:', err);
      if (mountedRef.current) toast.error('Failed to update profile.');
    } finally {
      if (mountedRef.current) setSaving(false);
    }
  };

  /* --------------------------- UI --------------------------- */

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 p-4 md:p-6 2xl:p-10">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stroke bg-white text-bodydark2 transition-colors hover:bg-gray-100 dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:bg-meta-4"
        >
          <BsArrowLeft size={18} />
        </button>
        <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl">
          My Profile
        </h2>
      </div>

      {/* Profile card */}
      <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
        {/* Card header */}
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BsPersonCircle size={40} aria-hidden />
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-xl font-semibold text-black dark:text-white">
              {profile?.full_name || 'Parent'}
            </h3>
            <p className="text-sm text-body dark:text-gray-400">
              Account information
            </p>
          </div>

          {!editMode && (
            <button
              type="button"
              onClick={handleEdit}
              className="ml-auto flex shrink-0 items-center gap-2 rounded-lg bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-white"
            >
              <BsPencil size={16} />
              <span className="hidden sm:inline">Edit</span>
            </button>
          )}
        </div>

        {/* Body */}
        {editMode ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSave();
            }}
            className="flex flex-col gap-4"
          >
            {EDITABLE_FIELDS.map(({ name, label }) => (
              <div key={name}>
                <label
                  htmlFor={name}
                  className="mb-2 block text-sm font-medium text-black dark:text-white"
                >
                  {label}
                </label>
                <input
                  id={name}
                  type="text"
                  name={name}
                  value={formData[name]}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-stroke bg-transparent px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:text-white"
                />
              </div>
            ))}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="rounded-lg border border-stroke bg-white px-6 py-2.5 text-sm font-medium text-black transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-gray-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-white border-t-transparent" />
                    Saving...
                  </>
                ) : (
                  <>
                    <BsCheckCircle size={18} />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            {DISPLAY_FIELDS.map((field) => (
              <div
                key={field}
                className="rounded-lg bg-gray-50 p-4 dark:bg-meta-4"
              >
                <p className="text-xs capitalize text-body dark:text-gray-400">
                  {field}
                </p>
                <p className="font-medium text-black dark:text-white">
                  {profile?.[field] || 'N/A'}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;