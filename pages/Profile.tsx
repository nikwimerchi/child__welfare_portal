import { useState, useEffect } from 'react';
import { BsPersonCircle, BsShieldCheck, BsPencilSquare, BsCheckLg, BsXLg } from 'react-icons/bs';
import { useAuth } from '../src/hooks/useAuth';
import { supabase } from '../utils/supabaseClient';

const Profile = () => {
  const { user, role, loading: authLoading } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user?.user_metadata?.full_name) {
      setFullName(user.user_metadata.full_name);
    }
  }, [user]);

  const handleUpdate = async () => {
    try {
      setIsSaving(true);
      const { error } = await supabase.auth.updateUser({
        data: { full_name: fullName }
      });

      if (error) throw error;

      setIsEditing(false);
      alert('Profile updated successfully!');
    } catch (error: any) {
      console.error('Update failed:', error.message);
      alert('Error updating profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
    
  };

  if (authLoading) return <div className="p-10 text-center font-bold text-white">Loading...</div>;

  return (
    <div className="mx-auto max-w-242.5">
      <div className="overflow-hidden rounded-sm border border-stroke bg-white shadow-default dark:border-strokedark dark:bg-boxdark">
        <div className="relative z-20 h-35 md:h-65 bg-[#1C2434]/10 dark:bg-primary/10" />

        <div className="px-4 pb-6 text-center lg:pb-8 xl:pb-11.5">
          <div className="relative z-30 mx-auto -mt-22 h-30 w-full max-w-30 rounded-full bg-white/20 p-1 backdrop-blur sm:h-44 sm:max-w-44 sm:p-3">
            <div className="relative flex h-full w-full items-center justify-center rounded-full bg-gray-2 dark:bg-meta-4">
              <BsPersonCircle size={80} className="text-bodydark2" />
            </div>
          </div>

          <div className="mt-4">
            {!isEditing ? (
              <>
                <div className="flex items-center justify-center gap-2">
                  <h3 className="text-2xl font-bold text-black dark:text-white uppercase">
                    {fullName || 'System User'}
                  </h3>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="text-primary hover:text-opacity-70 transition"
                  >
                    <BsPencilSquare size={18} />
                  </button>
                </div>
              </>
            ) : (
              <div className="mx-auto max-w-94 flex items-center gap-2">
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded border border-stroke bg-gray py-2 px-4 font-bold text-black focus:border-primary focus-visible:outline-none dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:border-primary"
                  placeholder="Enter full name"
                />
                <button
                  onClick={handleUpdate}
                  disabled={isSaving}
                  className="flex h-10 w-10 items-center justify-center rounded bg-success text-white hover:bg-opacity-90"
                >
                  {isSaving ? <span className="h-4 w-4 animate-spin border-2 border-white border-t-transparent rounded-full" /> : <BsCheckLg />}
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="flex h-10 w-10 items-center justify-center rounded bg-danger text-white hover:bg-opacity-90"
                >
                  <BsXLg />
                </button>
              </div>
            )}

            <p className="mt-2 font-bold text-primary uppercase tracking-wider text-sm">
              {role} | CFWP Portal
            </p>

            <div className="mx-auto mt-6 mb-6 grid max-w-94 grid-cols-2 rounded-md border border-stroke py-3 dark:border-strokedark dark:bg-[#37404F]">
              <div className="flex flex-col items-center justify-center border-r border-stroke px-4 dark:border-strokedark">
                <span className="text-xs font-bold text-gray-500 dark:text-white/50 uppercase">Role</span>
                <span className="text-sm font-bold flex items-center gap-1 text-success uppercase">
                  <BsShieldCheck /> {role}
                </span>
              </div>
              <div className="flex flex-col items-center justify-center px-4">
                <span className="text-xs font-bold text-gray-500 dark:text-white/50 uppercase">Email</span>
                <span className="text-sm font-bold text-black dark:text-white truncate max-w-full">
                  {user?.email}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;