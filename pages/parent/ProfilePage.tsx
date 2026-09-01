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

const ProfilePage = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    province: '',
    district: '',
    sector: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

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

      if (mountedRef.current && data && !error) {
        setProfile(data);
        setFormData({
          full_name: data.full_name || '',
          province: data.province || '',
          district: data.district || '',
          sector: data.sector || '',
        });
      } else if (mountedRef.current) {
        console.error('Error fetching profile:', error);
        toast.error('Failed to load profile.');
      }
      if (mountedRef.current) setLoading(false);
    };
    fetchProfile();
  }, [navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('profiles')
        .update(formData)
        .eq('id', user.id);

      if (error) throw error;

      if (mountedRef.current) {
        setProfile(formData);
        setEditMode(false);
        toast.success('Profile updated successfully.');
      }
    } catch (error: any) {
      if (mountedRef.current) {
        console.error('Error updating profile:', error);
        toast.error('Failed to update profile.');
      }
    } finally {
      if (mountedRef.current) setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 p-4 md:p-6 2xl:p-10">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stroke bg-white text-bodydark2 hover:bg-gray-100 dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:bg-meta-4"
          aria-label="Go back"
        >
          <BsArrowLeft size={18} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl">My Profile</h2>
        </div>
      </div>

      <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
        <div className="flex items-center gap-4 mb-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BsPersonCircle size={40} />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-black dark:text-white">{profile?.full_name || 'Parent'}</h3>
            <p className="text-sm text-body dark:text-gray-400">Account information</p>
          </div>
          {!editMode && (
            <button
              onClick={() => setEditMode(true)}
              className="ml-auto flex items-center gap-2 rounded-lg bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary hover:text-white transition-colors"
            >
              <BsPencil size={16} />
              Edit
            </button>
          )}
        </div>

        {editMode ? (
          <div className="flex flex-col gap-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white">Full Name</label>
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-transparent px-4 py-2.5 text-sm outline-none dark:border-strokedark dark:text-white focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white">Province</label>
              <input
                type="text"
                name="province"
                value={formData.province}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-transparent px-4 py-2.5 text-sm outline-none dark:border-strokedark dark:text-white focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white">District</label>
              <input
                type="text"
                name="district"
                value={formData.district}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-transparent px-4 py-2.5 text-sm outline-none dark:border-strokedark dark:text-white focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white">Sector</label>
              <input
                type="text"
                name="sector"
                value={formData.sector}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-transparent px-4 py-2.5 text-sm outline-none dark:border-strokedark dark:text-white focus:border-primary"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setEditMode(false)}
                className="rounded-lg border border-stroke bg-white px-6 py-2.5 text-sm font-medium text-black hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-gray-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 hover:bg-primary/90 disabled:opacity-50"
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
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-lg bg-gray-50 p-4 dark:bg-meta-4">
              <p className="text-xs text-body dark:text-gray-400">Province</p>
              <p className="font-medium text-black dark:text-white">{profile?.province || 'N/A'}</p>
            </div>
            <div className="rounded-lg bg-gray-50 p-4 dark:bg-meta-4">
              <p className="text-xs text-body dark:text-gray-400">District</p>
              <p className="font-medium text-black dark:text-white">{profile?.district || 'N/A'}</p>
            </div>
            <div className="rounded-lg bg-gray-50 p-4 dark:bg-meta-4">
              <p className="text-xs text-body dark:text-gray-400">Sector</p>
              <p className="font-medium text-black dark:text-white">{profile?.sector || 'N/A'}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;