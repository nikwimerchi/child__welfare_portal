import React, { useState, useEffect } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';
import { BsArrowLeft, BsPencil, BsTrash, BsPersonCircle, BsArrowRight } from 'react-icons/bs';

interface AdvisorDetails {
  id: string;
  full_name: string;
  email: string;
  phone_number: string;
  national_id: string;
  province: string;
  district: string;
  sector: string;
  cell: string;
  village: string;
  status: string;
}

const ViewAdvisorPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [advisor, setAdvisor] = useState<AdvisorDetails | null>(null);
  const [assignedParents, setAssignedParents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdvisorAndParents = async () => {
      if (!id) return;
      try {
        setLoading(true);

        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', id)
          .single();

        if (error) throw error;

        const formattedAdvisor = {
          id: data.id,
          full_name: data.full_name || '',
          email: data.email || '',
          phone_number: data.phone_number || data.phone || '',
          national_id: data.national_id || '',
          province: data.province || '',
          district: data.district || '',
          sector: data.sector || '',
          cell: data.cell || '',
          village: data.village || '',
          status: data.status || 'active',
        };
        setAdvisor(formattedAdvisor);

        if (data.village) {
          const { data: parentsData, error: parentsError } = await supabase
            .from('profiles')
            .select('*')
            .eq('role', 'parent')
            .eq('village', data.village);

          if (parentsError) throw parentsError;
          setAssignedParents(parentsData || []);
        }

      } catch (error: any) {
        toast.error('Failed to load advisor: ' + error.message);
        navigate('/admin/advisors');
      } finally {
        setLoading(false);
      }
    };
    fetchAdvisorAndParents();
  }, [id, navigate]);

  const handleDelete = async () => {
    if (!advisor) return;
    if (!window.confirm(`Are you sure you want to delete advisor "${advisor.full_name}"?`)) return;

    try {
      const toastId = toast.loading('Deleting advisor...');
      const { error } = await supabase.from('profiles').delete().eq('id', advisor.id);
      if (error) throw error;
      toast.success('Advisor deleted successfully', { id: toastId });
      navigate('/admin/advisors');
    } catch (error: any) {
      toast.error('Delete failed: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (!advisor) {
    return <div className="p-10 text-center">Advisor not found.</div>;
  }

  return (
    <div className="mx-auto max-w-4xl p-4 md:p-6 2xl:p-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/admin/advisors')}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
          >
            <BsArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-black dark:text-white">Advisor Details</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">{advisor.full_name}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigate(`/admin/advisors/edit/${advisor.id}`)}
            className="inline-flex items-center gap-2 rounded-lg border border-stroke bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <BsPencil size={16} /> Edit
          </button>
          <button
            onClick={handleDelete}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-800/30 dark:bg-boxdark dark:text-red-400 dark:hover:bg-red-900/20"
          >
            <BsTrash size={16} /> Delete
          </button>
        </div>
      </div>

      <div className="space-y-6">
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Personal Information</h3>
          <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Full Name</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{advisor.full_name}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Email</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white break-all">{advisor.email || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Phone</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{advisor.phone_number || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">National ID</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white font-mono">{advisor.national_id || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Status</dt>
              <dd className="mt-1">
                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${advisor.status !== 'inactive'
                  ? 'bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400'
                  : 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400'
                  }`}>
                  {advisor.status !== 'inactive' ? 'Active' : 'Inactive'}
                </span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Location Information</h3>
          <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Province</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{advisor.province || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">District</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{advisor.district || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Sector</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{advisor.sector || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Cell</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{advisor.cell || 'N/A'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Village</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{advisor.village || 'N/A'}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-lg font-semibold text-black dark:text-white">
              Parents in this Village ({assignedParents.length})
            </h3>
            <button
              onClick={() => navigate('/admin/parents')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              Manage Parents <BsArrowRight size={14} />
            </button>
          </div>

          {assignedParents.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No parents found in {advisor.village ? `village ${advisor.village}` : 'this area'}.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-strokedark">
              {assignedParents.map((parent) => (
                <div key={parent.id} className="py-4 flex flex-col sm:flex-row gap-4 items-start first:pt-0 last:pb-0">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                    <BsPersonCircle size={24} />
                  </div>

                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 w-full">
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Full Name</p>
                      <p className="font-medium text-black dark:text-white">{parent.full_name || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Phone</p>
                      <p className="font-medium text-black dark:text-white">{parent.phone_number || parent.phone || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Email</p>
                      <p className="font-medium text-black dark:text-white break-all">{parent.email || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Location</p>
                      <p className="font-medium text-black dark:text-white">
                        {parent.cell ? `${parent.cell}, ` : ''}{parent.village || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ViewAdvisorPage;