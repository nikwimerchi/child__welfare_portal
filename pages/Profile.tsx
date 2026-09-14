import { useState, useEffect } from 'react';
import { BsPersonCircle, BsShieldCheck, BsPencilSquare, BsCheckLg, BsXLg, BsGeoAlt, BsInfoCircle } from 'react-icons/bs';
import { useAuth } from '../src/hooks/useAuth';
import { supabase } from '../utils/supabaseClient';
import { toast } from 'react-hot-toast';

// Helper for role-based styling
const roleColors: Record<string, string> = {
  admin: 'bg-red-500/10 text-red-500',
  advisor: 'bg-blue-500/10 text-blue-500',
  parent: 'bg-green-500/10 text-green-500',
};

const Profile = () => {
  const { user, role, profile, loading: authLoading } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    location: '',
    bio: ''
  });

  useEffect(() => {
    if (user?.user_metadata || profile) {
      setFormData({
        fullName: profile?.full_name || user?.user_metadata?.full_name || '',
        location: profile?.sector || user?.user_metadata?.location || '',
        bio: user?.user_metadata?.bio || ''
      });
    }
  }, [profile, user]);

  const handleUpdate = async () => {
    if (!formData.fullName.trim()) {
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

      // Update the 'profiles' table (So AddChildPage picks up the new location)
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: formData.fullName,
          sector: formData.location, 
        })
        .eq('id', authUser.id);

      if (profileError) throw profileError;

      // Update Auth User Metadata
      const { error: authError } = await supabase.auth.updateUser({
        data: {
          full_name: formData.fullName,
          location: formData.location,
          bio: formData.bio
        }
      });

      if (authError) throw authError;

      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch (error) {
      console.error('Update failed:', error);
      toast.error('Failed to update profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  if (authLoading) return (
    <div className="flex h-screen items-center justify-center bg-white dark:bg-boxdark">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
    </div>
  );

  return (
    // ... The rest of your JSX is completely fine, as all icons and variables are used.
    // (Original JSX pasted here unchanged)
    <div className="mx-auto max-w-242.5 p-3 sm:p-4 md:p-6 2xl:p-10">
      <div className="overflow-hidden rounded-2xl border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark">
        {/* Banner Section */}
        <div className="relative z-20 h-32 bg-gradient-to-r from-primary/30 via-blue-100 to-emerald-50 dark:h-44 dark:from-primary/20 dark:via-boxdark-2 dark:to-boxdark" />

        <div className="px-4 pb-6 text-center lg:pb-8 xl:pb-11.5">
          {/* Avatar Container */}
          <div className="relative z-30 mx-auto -mt-16 h-28 w-28 rounded-full bg-white/40 p-1 backdrop-blur sm:-mt-20 sm:h-40 sm:w-40 sm:p-3">
            <div className="relative flex h-full w-full items-center justify-center rounded-full bg-gray-2 dark:bg-meta-4 shadow-solid-3">
              <BsPersonCircle size={72} className="text-bodydark2 sm:h-[100px] sm:w-[100px]" />
            </div>
          </div>

          <div className="mt-4">
            {!isEditing ? (
              <div className="flex flex-col items-center">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                  <h3 className="max-w-full break-words text-xl font-bold uppercase tracking-tight text-black dark:text-white sm:text-2xl">
                    {formData.fullName || 'System User'}
                  </h3>
                  <span className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wide ${roleColors[role as string] || 'bg-gray-2 text-body'}`}>
                    {role}
                  </span>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="rounded-lg p-2 text-primary transition-all hover:bg-primary/10 hover:scale-110"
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
              <div className="mx-auto max-w-125 space-y-4 rounded-2xl border border-stroke bg-gray-2 p-4 text-left dark:border-strokedark dark:bg-meta-4 sm:p-6">
                <div>
                  <label className="mb-2 block text-xs font-bold text-black dark:text-white uppercase">Full Name</label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full rounded border border-stroke bg-white py-2.5 px-4 text-black focus:border-primary outline-none dark:border-strokedark dark:bg-boxdark dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-bold text-black dark:text-white uppercase">Location</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full rounded border border-stroke bg-white py-2.5 px-4 text-black focus:border-primary outline-none dark:border-strokedark dark:bg-boxdark dark:text-white"
                  />
                </div>
                <div className="flex flex-col items-stretch gap-2 pt-2 sm:flex-row sm:items-center sm:gap-3">
                  <button
                    onClick={handleUpdate}
                    disabled={isSaving}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-success font-semibold text-white transition-all hover:bg-opacity-90 disabled:bg-opacity-50"
                  >
                    {isSaving ? <span className="h-5 w-5 animate-spin border-2 border-white border-t-transparent rounded-full" /> : <BsCheckLg />}
                    Save Changes
                  </button>
                  <button
                    onClick={() => setIsEditing(false)}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-danger font-semibold text-white transition-all hover:bg-opacity-90"
                  >
                    <BsXLg /> Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Quick Stats Grid */}
            <div className="mx-auto mb-8 mt-8 grid max-w-150 grid-cols-1 rounded-2xl border border-stroke py-4 dark:border-strokedark dark:bg-[#37404F] sm:grid-cols-2">
              <div className="flex flex-col items-center border-b border-stroke px-4 pb-3 dark:border-strokedark sm:border-b-0 sm:border-r sm:pb-0">
                <span className="text-[10px] font-black text-bodydark2 uppercase tracking-widest">Security Level</span>
                <span className="text-sm font-bold flex items-center gap-1.5 text-success mt-1">
                  <BsShieldCheck /> {role?.toString().toUpperCase()}
                </span>
              </div>
              <div className="flex flex-col items-center px-4">
                <span className="text-[10px] font-black text-bodydark2 uppercase tracking-widest">Verified Email</span>
                <span className="max-w-full truncate px-3 text-center text-sm font-bold text-black dark:text-white sm:px-0 mt-1">
                  {user?.email}
                </span>
              </div>
            </div>

            {/* About Me Section */}
            <div className="mx-auto max-w-150 text-left border-t border-stroke dark:border-strokedark pt-6">
              <h4 className="font-bold text-black dark:text-white flex items-center gap-2 mb-3 uppercase text-sm tracking-wider">
                <BsInfoCircle className="text-primary" /> About User
              </h4>
              {isEditing ? (
                <textarea
                  rows={4}
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  className="w-full rounded border border-stroke bg-gray-2 py-3 px-4.5 text-black focus:border-primary outline-none dark:border-strokedark dark:bg-meta-4 dark:text-white transition-all"
                  placeholder="Share a brief bio..."
                ></textarea>
              ) : (
                <p className="text-sm leading-relaxed text-bodydark2 italic">
                  {formData.bio || "No bio information provided. Update your profile to add a personal touch."}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;