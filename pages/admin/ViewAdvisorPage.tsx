/* src/pages/admin/ViewAdvisorPage.tsx */
import React, { useState, useEffect } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';

interface AdvisorDetails {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  national_id: string;
  province: string;
  district: string;
  sector: string;
  village: string;
  status: string;
  created_at: string;
  updated_at: string;
}

const ViewAdvisorPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [advisor, setAdvisor] = useState<AdvisorDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdvisor = async () => {
      if (!id) return;
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', id)
          .single();

        if (error) throw error;
        setAdvisor({
          id: data.id,
          full_name: data.full_name || '',
          email: data.email || '',
          phone: data.phone_number || data.phone || '',
          national_id: data.national_id || '',
          province: data.province || '',
          district: data.district || '',
          sector: data.sector || '',
          village: data.village || '',
          status: data.status || 'active',
          created_at: data.created_at || '',
          updated_at: data.updated_at || '',
        });
      } catch (error: any) {
        toast.error('Failed to load advisor: ' + error.message);
        navigate('/admin/advisors');
      } finally {
        setLoading(false);
      }
    };
    fetchAdvisor();
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (!advisor) {
    return (
      <div className="p-6 text-center">
        <p className="text-lg font-medium text-gray-500">Advisor not found</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">
      <button
        onClick={() => navigate('/admin/advisors')}
        className="mb-4 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-primary"
      >
        ← Back to Advisors
      </button>
      <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-8">
        <div className="mb-6 flex items-center justify-between border-b border-stroke pb-4 dark:border-strokedark">
          <h2 className="text-xl font-bold text-black dark:text-white sm:text-2xl">Advisor Details</h2>
          <button
            onClick={() => navigate(`/admin/advisors/edit/${advisor.id}`)}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
          >
            Edit
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Full Name</p>
            <p className="font-medium text-black dark:text-white">{advisor.full_name}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Email</p>
            <p className="font-medium text-black dark:text-white break-all">{advisor.email || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Phone</p>
            <p className="font-medium text-black dark:text-white">{advisor.phone || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">National ID</p>
            <p className="font-medium text-black dark:text-white">{advisor.national_id || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Province</p>
            <p className="font-medium text-black dark:text-white">{advisor.province || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">District</p>
            <p className="font-medium text-black dark:text-white">{advisor.district || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Sector</p>
            <p className="font-medium text-black dark:text-white">{advisor.sector || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Village</p>
            <p className="font-medium text-black dark:text-white">{advisor.village || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Status</p>
            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
              advisor.status !== 'inactive'
                ? 'bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400'
                : 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400'
            }`}>
              {advisor.status !== 'inactive' ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Created At</p>
            <p className="font-medium text-black dark:text-white">
              {advisor.created_at ? new Date(advisor.created_at).toLocaleString() : 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Last Updated</p>
            <p className="font-medium text-black dark:text-white">
              {advisor.updated_at ? new Date(advisor.updated_at).toLocaleString() : 'N/A'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewAdvisorPage;