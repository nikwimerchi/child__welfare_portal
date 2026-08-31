import React, { useState, useEffect } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';
import { BsArrowLeft, BsPencil, BsTrash } from 'react-icons/bs';
import { format } from 'date-fns';

const ViewParentPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [parent, setParent] = useState<any>(null);

  useEffect(() => {
    if (id) fetchParent();
  }, [id]);

  const fetchParent = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      setParent(data);
    } catch (error: any) {
      toast.error('Failed to load parent details: ' + error.message);
      navigate('/admin/parents');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete this parent?`)) return;
    try {
      const { error } = await supabase.from('profiles').delete().eq('id', id);
      if (error) throw error;
      toast.success('Parent deleted');
      navigate('/admin/parents');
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

  if (!parent) {
    return <div className="p-10 text-center">Parent not found.</div>;
  }

  return (
    <div className="mx-auto max-w-4xl p-4 md:p-6 2xl:p-10">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/admin/parents')}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
          >
            <BsArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-black dark:text-white">Parent Details</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">{parent.full_name}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate(`/admin/parents/edit/${parent.id}`)}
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

      <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Full Name</dt>
            <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.full_name}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Email</dt>
            <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.email || 'N/A'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">National ID</dt>
            <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.national_id || 'N/A'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Phone</dt>
            <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.phone || 'N/A'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Status</dt>
            <dd className="mt-1">
              <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                parent.status === 'active' ? 'bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400' :
                parent.status === 'inactive' ? 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400' :
                'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/20 dark:text-yellow-400'
              }`}>
                {parent.status || 'N/A'}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Province</dt>
            <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.province || 'N/A'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">District</dt>
            <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.district || 'N/A'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Sector</dt>
            <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.sector || 'N/A'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Village</dt>
            <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.village || 'N/A'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Joined Date</dt>
            <dd className="mt-1 text-lg font-medium text-black dark:text-white">
              {parent.created_at ? format(new Date(parent.created_at), 'PPPp') : 'N/A'}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Last Updated</dt>
            <dd className="mt-1 text-lg font-medium text-black dark:text-white">
              {parent.updated_at ? format(new Date(parent.updated_at), 'PPPp') : 'N/A'}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
};

export default ViewParentPage;