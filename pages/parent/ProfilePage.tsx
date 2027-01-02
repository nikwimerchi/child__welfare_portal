/* src/pages/parent/ProfilePage.tsx */
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BsArrowLeft,
  BsPersonCircle,
  BsPencil,
  BsCheckCircle,
  BsArrowRepeat,
  BsGeoAlt,
  BsEnvelope,
  BsX,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { format, parseISO, isValid } from 'date-fns';

// ─── Types ───────────────────────────────────────────────
interface ProfileData {
  full_name: string;
  province: string;
  district: string;
  sector: string;
  updated_at?: string;
}

const EMPTY_PROFILE: ProfileData = {
  full_name: '',
  province: '',
  district: '',
  sector: '',
};

const EDITABLE_FIELDS: Array<{ name: keyof Omit<ProfileData, 'updated_at'>; label: string; placeholder: string }> = [
  { name: 'full_name', label: 'Full Name', placeholder: 'Enter your full name' },
  { name: 'province', label: 'Province', placeholder: 'e.g., Northern, Kigali City' },
  { name: 'district', label: 'District', placeholder: 'e.g., Musanze, Gasabo' },
  { name: 'sector', label: 'Sector', placeholder: 'e.g., Muhoza, Kimironko' },
];

const DISPLAY_FIELDS: Array<keyof Omit<ProfileData, 'full_name' | 'updated_at'>> = [
  'province',
  'district',
  'sector',
];

// ─── Helpers ─────────────────────────────────────────────
const safeParseDate = (dateStr?: string | null): Date | null => {
  if (!dateStr) return null;
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? parsed : null;
};

// ─── Component ───────────────────────────────────────────
const ProfilePage = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [formData, setFormData] = useState<ProfileData>(EMPTY_PROFILE);
  const [snapshot, setSnapshot] = useState<ProfileData>(EMPTY_PROFILE);
  const [userEmail, setUserEmail] = useState<string>('');
  const [userId, setUserId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<'full_name' | 'province' | 'district' | 'sector', string>>>({});

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const channelNameRef = useRef(`parent_profile_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchProfile = useCallback(
    async ({ silent = false, showToast = false } = {}) => {
      const requestId = ++requestIdRef.current;
      if (!silent) setLoading(true);
      if (showToast) setRefreshing(true);

      try {
        const {
          data: { user },
          error: authError,
        } = await (supabase.auth as any).getUser();

        if (authError) throw authError;

        if (!user) {
          if (mountedRef.current && requestId === requestIdRef.current) {
            setUserId(null);
            toast.error('Not authenticated.');
            navigate('/login');
          }
          return;
        }

        if (mountedRef.current && requestId === requestIdRef.current) {
          setUserId(user.id);
          setUserEmail(user.email || '');
        }

        const { data, error } = await supabase
          .from('profiles')
          .select('full_name, province, district, sector, updated_at')
          .eq('id', user.id)
          .single();

        if (!mountedRef.current || requestId !== requestIdRef.current) return;

        if (data && !error) {
          const loaded: ProfileData = {
            full_name: data.full_name ?? '',
            province: data.province ?? '',
            district: data.district ?? '',
            sector: data.sector ?? '',
            updated_at: data.updated_at,
          };
          setProfile(loaded);
          if (!editMode) {
            setFormData(loaded);
            setSnapshot(loaded);
          }
          if (showToast) toast.success('Profile refreshed');
        } else {
          console.error('Error fetching profile:', error);
          toast.error('Failed to load profile.');
        }
      } catch (err) {
        console.error('Error loading profile:', err);
        if (mountedRef.current && requestId === requestIdRef.current) {
          toast.error('Failed to load profile.');
        }
      } finally {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [navigate, editMode]
  );

  useEffect(() => {
    fetchProfile({ silent: false });
  }, [fetchProfile]);

  useEffect(() => {
    if (!userId) return;
    let refetchTimer: ReturnType<typeof setTimeout> | null = null;

    const channel = supabase
      .channel(channelNameRef.current)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` },
        () => {
          if (refetchTimer) clearTimeout(refetchTimer);
          refetchTimer = setTimeout(() => fetchProfile({ silent: true }), 400);
        }
      )
      .subscribe();

    return () => {
      if (refetchTimer) clearTimeout(refetchTimer);
      supabase.removeChannel(channel);
    };
  }, [userId, fetchProfile]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleEdit = () => {
    setErrors({});
    setSnapshot(formData);
    setEditMode(true);
  };

  const handleCancel = () => {
    setErrors({});
    setFormData(snapshot);
    setEditMode(false);
  };

  const validate = () => {
    const nextErrors: Partial<Record<'full_name' | 'province' | 'district' | 'sector', string>> = {};
    if (!formData.full_name.trim()) {
      nextErrors.full_name = 'Full name is required.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate() || saving) return;

    const fullName = formData.full_name.trim();
    setSaving(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await (supabase.auth as any).getUser();

      if (authError || !user) throw new Error('Not authenticated');

      const nowIso = new Date().toISOString();
      const payload: ProfileData = {
        full_name: fullName,
        province: formData.province.trim(),
        district: formData.district.trim(),
        sector: formData.sector.trim(),
        updated_at: nowIso,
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

  const updatedDate = safeParseDate(profile?.updated_at);
  const initials = (profile?.full_name || 'P')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'P';

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50/60 dark:bg-transparent">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate('/parent/dashboard')}
            aria-label="Back to dashboard"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stroke bg-white text-bodydark2 transition-colors hover:bg-gray-100 hover:text-primary dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:bg-meta-4"
          >
            <BsArrowLeft size={18} />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl">
              My Profile
            </h2>
            <p className="mt-0.5 text-sm text-body dark:text-gray-400">
              Manage your account identity and administrative location.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchProfile({ silent: true, showToast: true })}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-1.5 self-start rounded-lg border border-stroke bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800 sm:self-auto"
          title="Refresh profile"
        >
          <BsArrowRepeat size={15} className={refreshing ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Profile Card */}
      <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-8">
        {/* Card Header */}
        <div className="mb-6 flex flex-col gap-4 border-b border-stroke pb-6 dark:border-strokedark sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-blue-400 text-xl font-bold text-white shadow-md">
            {initials || <BsPersonCircle size={32} aria-hidden />}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-xl font-bold text-black dark:text-white">
              {profile?.full_name || 'Parent'}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-body dark:text-gray-400">
              {userEmail && (
                <span className="inline-flex items-center gap-1">
                  <BsEnvelope size={12} />
                  {userEmail}
                </span>
              )}
              {(profile?.sector || profile?.district) && (
                <>
                  {userEmail && <span>•</span>}
                  <span className="inline-flex items-center gap-1">
                    <BsGeoAlt size={12} />
                    {[profile?.sector, profile?.district, profile?.province].filter(Boolean).join(', ')}
                  </span>
                </>
              )}
            </div>
          </div>

          {!editMode && (
            <button
              type="button"
              onClick={handleEdit}
              className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-white"
            >
              <BsPencil size={15} />
              <span>Edit Profile</span>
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {EDITABLE_FIELDS.map(({ name, label, placeholder }) => (
                <div key={name} className={name === 'full_name' ? 'sm:col-span-2' : ''}>
                  <label
                    htmlFor={name}
                    className="mb-2 block text-sm font-medium text-black dark:text-white"
                  >
                    {label} {name === 'full_name' && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    id={name}
                    type="text"
                    name={name}
                    value={formData[name]}
                    onChange={handleChange}
                    placeholder={placeholder}
                    className={`w-full rounded-lg border ${errors[name] ? 'border-red-500' : 'border-stroke'
                      } bg-transparent px-4 py-2.5 text-sm text-black outline-none placeholder:text-bodydark2 focus:border-primary dark:border-strokedark dark:text-white dark:placeholder:text-gray-400`}
                  />
                  {errors[name] && (
                    <p className="mt-1 text-xs text-red-500">{errors[name]}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-stroke bg-white px-6 py-2.5 text-sm font-medium text-black transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-gray-800"
              >
                <BsX size={18} />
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
          <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
            {DISPLAY_FIELDS.map((field) => (
              <div
                key={field}
                className="rounded-xl border border-stroke/60 bg-gray-50 p-4 dark:border-strokedark/60 dark:bg-meta-4"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">
                  {field}
                </p>
                <p className="mt-1 font-semibold text-black dark:text-white">
                  {profile?.[field] || 'N/A'}
                </p>
              </div>
            ))}
          </div>
        )}

        {updatedDate && (
          <p className="mt-6 text-center text-[10px] text-gray-400 dark:text-gray-500">
            Last updated: {format(updatedDate, 'MMM d, yyyy h:mm a')}
          </p>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;