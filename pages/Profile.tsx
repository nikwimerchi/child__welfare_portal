import { useState, useEffect } from 'react';
import { BsPersonCircle, BsShieldCheck, BsPencilSquare, BsCheckLg, BsXLg, BsGeoAlt, BsInfoCircle } from 'react-icons/bs';
import { useAuth } from '../src/hooks/useAuth';
import { supabase } from '../utils/supabaseClient';

// Helper for role-based styling
const roleColors: Record<string, string> = {
  admin: 'bg-red-500/10 text-red-500',
  advisor: 'bg-blue-500/10 text-blue-500',
  parent: 'bg-green-500/10 text-green-500',
};

const Profile = () => {
  const { user, role, loading: authLoading } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    location: '',
    bio: ''
  });

  useEffect(() => {
    if (user?.user_metadata) {
      setFormData({
        fullName: user.user_metadata.full_name || '',
        location: user.user_metadata.location || '',
        bio: user.user_metadata.bio || ''
      });
    }
  }, [user]);

  const handleUpdate = async () => {
    try {
      setIsSaving(true);
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: formData.fullName,
          location: formData.location,
          bio: formData.bio
        }
      });

      if (error) throw error;
      setIsEditing(false);
    } catch (error: any) {
      console.error('Update failed:', error.message);
      alert('Failed to update profile. Please try again.');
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
    <div className="mx-auto max-w-242.5">
      <div className="overflow-hidden rounded-sm border border-stroke bg-white shadow-default dark:border-strokedark dark:bg-boxdark">
        {/* Banner Section */}
        <div className="relative z-20 h-35 md:h-48 bg-gradient-to-r from-primary/20 to-secondary/20 dark:from-primary/10 dark:to-boxdark" />

        <div className="px-4 pb-6 text-center lg:pb-8 xl:pb-11.5">
          {/* Avatar Container */}
          <div className="relative z-30 mx-auto -mt-22 h-30 w-full max-w-30 rounded-full bg-white/20 p-1 backdrop-blur sm:h-44 sm:max-w-44 sm:p-3">
            <div className="relative flex h-full w-full items-center justify-center rounded-full bg-gray-2 dark:bg-meta-4 shadow-solid-3">
              <BsPersonCircle size={100} className="text-bodydark2" />
            </div>
          </div>

          <div className="mt-4">
            {!isEditing ? (
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-3">
                  <h3 className="text-2xl font-bold text-black dark:text-white uppercase tracking-tight">
                    {formData.fullName || 'System User'}
                  </h3>
                  {/* Dynamic Role Badge */}
                  <span className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wide ${roleColors[role as string] || 'bg-gray-2 text-body'}`}>
                    {role}
                  </span>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="text-primary hover:scale-110 transition-transform"
                    title="Edit Profile"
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
              <div className="mx-auto max-w-125 space-y-4 text-left p-6 bg-gray-2 dark:bg-meta-4 rounded-md border border-stroke dark:border-strokedark">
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
                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={handleUpdate}
                    disabled={isSaving}
                    className="flex-1 flex h-11 items-center justify-center gap-2 rounded bg-success font-semibold text-white hover:bg-opacity-90 disabled:bg-opacity-50 transition-all"
                  >
                    {isSaving ? <span className="h-5 w-5 animate-spin border-2 border-white border-t-transparent rounded-full" /> : <BsCheckLg />}
                    Save Changes
                  </button>
                  <button
                    onClick={() => setIsEditing(false)}
                    className="flex-1 flex h-11 items-center justify-center gap-2 rounded bg-danger font-semibold text-white hover:bg-opacity-90 transition-all"
                  >
                    <BsXLg /> Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Quick Stats Grid */}
            <div className="mx-auto mt-8 mb-8 grid max-w-150 grid-cols-2 rounded-md border border-stroke py-4 dark:border-strokedark dark:bg-[#37404F]">
              <div className="flex flex-col items-center border-r border-stroke px-4 dark:border-strokedark">
                <span className="text-[10px] font-black text-bodydark2 uppercase tracking-widest">Security Level</span>
                <span className="text-sm font-bold flex items-center gap-1.5 text-success mt-1">
                  <BsShieldCheck /> {role?.toString().toUpperCase()}
                </span>
              </div>
              <div className="flex flex-col items-center px-4">
                <span className="text-[10px] font-black text-bodydark2 uppercase tracking-widest">Verified Email</span>
                <span className="text-sm font-bold text-black dark:text-white truncate max-w-full mt-1">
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