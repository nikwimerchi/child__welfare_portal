import React, { useState, useEffect } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';
import { BsArrowLeft, BsPencil, BsTrash, BsArrowRight } from 'react-icons/bs';
import { format } from 'date-fns';
import { useAuth } from '../../src/hooks/useAuth';

const ViewChildPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { role } = useAuth();
  const [loading, setLoading] = useState(true);
  const [child, setChild] = useState<any>(null);

  useEffect(() => {
    if (id) fetchChild();
  }, [id]);

  const fetchChild = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('children')
        .select(`
          *,
          profiles:parent_id (
            full_name,
            email,
            phone_number
          ),
          measurements (
            status,
            recorded_at,
            weight,
            height,
            muac
          )
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      setChild(data);
    } catch (error: any) {
      toast.error('Failed to load child details: ' + error.message);
      navigate(role === 'advisor' ? '/advisor/children' : '/admin/children');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete this child?`)) return;
    try {
      await supabase.from('measurements').delete().eq('child_id', id);
      const { error } = await supabase.from('children').delete().eq('id', id);
      if (error) throw error;
      toast.success('Child deleted');
      navigate(role === 'advisor' ? '/advisor/children' : '/admin/children');
    } catch (error: any) {
      toast.error('Delete failed: ' + error.message);
    }
  };

  const getLatestStatus = () => {
    if (!child?.measurements || child.measurements.length === 0) return 'No Data';
    const sorted = [...child.measurements].sort((a, b) =>
      new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
    );
    return sorted[0]?.status || 'No Data';
  };

  const getStatusColor = (status: string) => {
    const map: Record<string, string> = {
      'SAM': 'border-red-500/30 bg-red-500/10 text-red-600 dark:border-red-400/30 dark:bg-red-400/20 dark:text-red-400',
      'Red': 'border-red-500/30 bg-red-500/10 text-red-600 dark:border-red-400/30 dark:bg-red-400/20 dark:text-red-400',
      'MAM': 'border-yellow-500/30 bg-yellow-500/10 text-yellow-600 dark:border-yellow-400/30 dark:bg-yellow-400/20 dark:text-yellow-400',
      'Yellow': 'border-yellow-500/30 bg-yellow-500/10 text-yellow-600 dark:border-yellow-400/30 dark:bg-yellow-400/20 dark:text-yellow-400',
      'NORMAL': 'border-green-500/30 bg-green-500/10 text-green-600 dark:border-green-400/30 dark:bg-green-400/20 dark:text-green-400',
      'Green': 'border-green-500/30 bg-green-500/10 text-green-600 dark:border-green-400/30 dark:bg-green-400/20 dark:text-green-400',
      'No Data': 'border-gray-200 bg-gray-100 text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400',
    };
    return map[status] || 'border-gray-200 bg-gray-100 text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400';
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (!child) {
    return <div className="p-10 text-center">Child not found.</div>;
  }

  const latestStatus = getLatestStatus();

  return (
    <div className="mx-auto max-w-4xl p-4 md:p-6 2xl:p-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
          >
            <BsArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-black dark:text-white">Child Details</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {child.first_name} {child.last_name}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigate(`/${role}/children/edit/${child.id}`)}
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
          <button
            onClick={() => navigate(`/${role}/measurements?child=${child.id}`)}
            className="inline-flex items-center gap-2 rounded-lg border border-stroke bg-white px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5 dark:border-strokedark dark:bg-boxdark dark:text-primary dark:hover:bg-primary/10"
          >
            Measurements <BsArrowRight size={16} />
          </button>
        </div>
      </div>

      <div className="space-y-6">
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Personal Information</h3>
          <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">First Name</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{child.first_name || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Middle Name</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{child.middle_name || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Last Name</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{child.last_name || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Gender</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white capitalize">{child.sex || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Date of Birth</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">
                {child.dob ? format(new Date(child.dob), 'PPP') : 'N/A'}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">National ID</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white font-mono">{child.national_id || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Phone</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{child.phone_number || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Email</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{child.email || 'N/A'}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Parents</h3>
          <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Full Name</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{child.profiles?.full_name || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Phone</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{child.profiles?.phone_number || 'N/A'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Email</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{child.profiles?.email || 'N/A'}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Location</h3>
          <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Province</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{child.province || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">District</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{child.district || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Sector</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{child.sector || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Cell</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{child.cell || 'N/A'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Village</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{child.village || 'N/A'}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Health Status</h3>
          <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Latest Nutrition Status</dt>
              <dd className="mt-1">
                <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold uppercase ${getStatusColor(latestStatus)}`}>
                  {latestStatus}
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
};

export default ViewChildPage;