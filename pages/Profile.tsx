import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  BsShieldCheck,
  BsPencilSquare,
  BsCheckLg,
  BsXLg,
  BsGeoAlt,
  BsInfoCircle,
} from 'react-icons/bs';
import { toast } from 'react-hot-toast';

import { useAuth } from '../src/hooks/useAuth';
import { supabase } from '../utils/supabaseClient';
import { AvatarUploader, ChangePasswordForm } from '../src/components/profile';
import Loader from '../src/common/Loader/Index';

const roleColors: Record<string, string> = {
  admin: 'bg-red-500/10 text-red-500',
  advisor: 'bg-blue-500/10 text-blue-500',
  parent: 'bg-green-500/10 text-green-500',
};

interface ProfileFormData {
  fullName: string;
  location: string;
  bio: string;
}

const EMPTY_FORM: ProfileFormData = { fullName: '', location: '', bio: '' };

const Profile = () => {
  const { user, role, profile, loading: authLoading } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<ProfileFormData>(EMPTY_FORM);
  const [snapshot, setSnapshot] = useState<ProfileFormData>(EMPTY_FORM);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const initialData = useMemo<ProfileFormData>(
    () => ({
      fullName: profile?.full_name ?? user?.user_metadata?.full_name ?? '',
      location: profile?.sector ?? user?.user_metadata?.location ?? '',
      bio: user?.user_metadata?.bio ?? '',
    }),
    [profile, user],
  );

  useEffect(() => {
    setFormData(initialData);
    setSnapshot(initialData);
  }, [initialData]);

  useEffect(() => {
    setAvatarUrl(profile?.avatar_url ?? null);
  }, [profile?.avatar_url]);

  const handleEdit = useCallback(() => {
    setSnapshot(formData);
    setIsEditing(true);
  }, [formData]);

  const handleCancel = useCallback(() => {
    setFormData(snapshot);
    setIsEditing(false);
  }, [snapshot]);

  const handleChange = useCallback(
    <K extends keyof ProfileFormData>(key: K, value: ProfileFormData[K]) => {
      setFormData((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleUpdate = useCallback(async () => {
    const fullName = formData.fullName.trim();
    if (!fullName) {
      toast.error('Full name is required');
      return;
    }

    try {
      setIsSaving(true);

      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) {
        toast.error('Not authenticated');
        return;
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .update({ full_name: fullName, sector: formData.location })
        .eq('id', authUser.id);
      if (profileError) throw profileError;

      const { error: authError } = await supabase.auth.updateUser({
        data: {
          full_name: fullName,
          location: formData.location,
          bio: formData.bio,
        },
      });
      if (authError) throw authError;

      const updated = { ...formData, fullName };
      setFormData(updated);
      setSnapshot(updated);
      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch (error) {
      console.error('Update failed:', error);
      toast.error('Failed to update profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }, [formData]);

  /* -------------------- Loading state (new) -------------------- */
  if (authLoading) {
    return <Loader label="Loading your profile..." />;
  }

  return (
    <div className="mx-auto max-w-242.5 p-3 sm:p-4 md:p-6 2xl:p-10">
      <div className="overflow-hidden rounded-2xl border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark">
        {/* Banner */}
        <div className="relative z-20 h-32 bg-gradient-to-r from-primary/30 via-blue-100 to-emerald-50 dark:h-44 dark:from-primary/20 dark:via-boxdark-2 dark:to-boxdark" />

        <div className="px-4 pb-6 text-center lg:pb-8 xl:pb-11.5">
          {/* Avatar with upload */}
          {user && (
            <AvatarUploader
              userId={user.id}
              fullName={profile?.full_name}
              currentUrl={avatarUrl}
              onUploaded={setAvatarUrl}
            />
          )}

          <div className="mt-4">
            {!isEditing ? (
              <div className="flex flex-col items-center">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                  <h3 className="max-w-full break-words text-xl font-bold uppercase tracking-tight text-black dark:text-white sm:text-2xl">
                    {formData.fullName || 'System User'}
                  </h3>
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wide ${
                      roleColors[role as string] ?? 'bg-gray-2 text-body'
                    }`}
                  >
                    {role}
                  </span>
                  <button
                    type="button"
                    onClick={handleEdit}
                    className="rounded-lg p-2 text-primary transition-all hover:scale-110 hover:bg-primary/10"
                    title="Edit Profile"
                    aria-label="Edit profile"
                  >
                    <BsPencilSquare size={20} />
                  </button>
                </div>

                {formData.location && (
                  <p className="mt-1 flex items-center gap-1 text-sm font-medium text-bodydark2">
                    <BsGeoAlt /> {formData.location}
                  </p>
                )}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleUpdate();
                }}
                className="mx-auto max-w-125 space-y-4 rounded-2xl border border-stroke bg-gray-2 p-4 text-left dark:border-strokedark dark:bg-meta-4 sm:p-6"
              >
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase text-black dark:text-white">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => handleChange('fullName', e.target.value)}
                    className="w-full rounded border border-stroke bg-white px-4 py-2.5 text-black outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase text-black dark:text-white">
                    Location
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => handleChange('location', e.target.value)}
                    className="w-full rounded border border-stroke bg-white px-4 py-2.5 text-black outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark dark:text-white"
                  />
                </div>

                <div className="flex flex-col items-stretch gap-2 pt-2 sm:flex-row sm:items-center sm:gap-3">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-success font-semibold text-white transition-all hover:bg-opacity-90 disabled:bg-opacity-50"
                  >
                    {isSaving ? (
                      <Loader fullScreen={false} size="sm" color="border-white" />
                    ) : (
                      <BsCheckLg />
                    )}
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={isSaving}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-danger font-semibold text-white transition-all hover:bg-opacity-90 disabled:bg-opacity-50"
                  >
                    <BsXLg /> Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Quick Stats */}
            <div className="mx-auto mb-8 mt-8 grid max-w-150 grid-cols-1 rounded-2xl border border-stroke py-4 dark:border-strokedark dark:bg-[#37404F] sm:grid-cols-2">
              <div className="flex flex-col items-center border-b border-stroke px-4 pb-3 dark:border-strokedark sm:border-b-0 sm:border-r sm:pb-0">
                <span className="text-[10px] font-black uppercase tracking-widest text-bodydark2">
                  Security Level
                </span>
                <span className="mt-1 flex items-center gap-1.5 text-sm font-bold text-success">
                  <BsShieldCheck /> {role?.toString().toUpperCase()}
                </span>
              </div>
              <div className="flex flex-col items-center px-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-bodydark2">
                  Verified Email
                </span>
                <span className="mt-1 max-w-full truncate px-3 text-center text-sm font-bold text-black dark:text-white sm:px-0">
                  {user?.email}
                </span>
              </div>
            </div>

            {/* About User */}
            <div className="mx-auto max-w-150 border-t border-stroke pt-6 text-left dark:border-strokedark">
              <h4 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-black dark:text-white">
                <BsInfoCircle className="text-primary" /> About User
              </h4>
              {isEditing ? (
                <textarea
                  rows={4}
                  value={formData.bio}
                  onChange={(e) => handleChange('bio', e.target.value)}
                  className="w-full rounded border border-stroke bg-gray-2 px-4.5 py-3 text-black outline-none transition-all focus:border-primary dark:border-strokedark dark:bg-meta-4 dark:text-white"
                  placeholder="Share a brief bio..."
                />
              ) : (
                <p className="text-sm italic leading-relaxed text-bodydark2">
                  {formData.bio ||
                    'No bio information provided. Update your profile to add a personal touch.'}
                </p>
              )}
            </div>

            {/* Change Password */}
            <div className="mx-auto mt-8 max-w-150">
              <ChangePasswordForm />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;