/* src/pages/advisor/Children.tsx */
import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../utils/supabaseClient';
import { useAuth } from '../../src/hooks/useAuth'; // fixed path
import { toast } from 'react-hot-toast';
import { BsSearch, BsPlus, BsEye } from 'react-icons/bs';

interface Child {
  id: string;
  first_name: string;
  last_name: string;
  village: string;
  sector: string;
  dob: string;
  created_at: string;
}

interface ChildWithStatus extends Child {
  latest_status: string | null;
  latest_measured_at: string | null;
}

const AdvisorChildrenList = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [children, setChildren] = useState<ChildWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchChildren = async () => {
      try {
        const sector = profile?.sector;
        let query = supabase
          .from('children')
          .select('id, first_name, last_name, village, sector, dob, created_at')
          .order('created_at', { ascending: false });
        if (sector) query = query.eq('sector', sector);

        const { data, error } = await query;
        if (error) throw error;
        const childrenData = (data || []) as Child[];

        const childIds = childrenData.map(c => c.id);
        let measurements: { child_id: string; status: string; recorded_at: string }[] = [];
        if (childIds.length > 0) {
          const { data: mData, error: mError } = await supabase
            .from('measurements')
            .select('child_id, status, recorded_at')
            .in('child_id', childIds)
            .order('recorded_at', { ascending: false });
          if (!mError && mData) {
            measurements = mData;
          }
        }

        const latestMap = new Map<string, { status: string; recorded_at: string }>();
        measurements.forEach(m => {
          if (!latestMap.has(m.child_id)) {
            latestMap.set(m.child_id, { status: m.status, recorded_at: m.recorded_at });
          }
        });

        const enriched = childrenData.map(child => ({
          ...child,
          latest_status: latestMap.get(child.id)?.status || null,
          latest_measured_at: latestMap.get(child.id)?.recorded_at || null,
        }));

        setChildren(enriched);
      } catch (error: any) {
        toast.error('Failed to load children');
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchChildren();
  }, [profile?.sector]);

  const filteredChildren = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return children;
    return children.filter(c =>
      `${c.first_name} ${c.last_name}`.toLowerCase().includes(term) ||
      c.village?.toLowerCase().includes(term) ||
      c.sector?.toLowerCase().includes(term)
    );
  }, [children, search]);

  const getStatusBadge = (status: string | null) => {
    if (!status) return <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">No data</span>;
    const isHealthy = ['Normal', 'Green'].includes(status);
    const isAtRisk = ['SAM', 'MAM', 'Red', 'Yellow'].includes(status);
    if (isHealthy) return <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">Healthy</span>;
    if (isAtRisk) return <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">At Risk</span>;
    return <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">{status}</span>;
  };

  return (
    <div className="p-4 md:p-6">
      <div className="rounded-2xl border border-gray-200 bg-white shadow-md dark:border-gray-700 dark:bg-gray-800">
        {/* Header */}
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-xl font-semibold text-gray-800 dark:text-white">
            Children in {profile?.sector || 'Your Sector'}
          </h3>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search by name, village, sector..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-gray-50 py-2 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
              <BsSearch className="absolute left-3 top-2.5 text-gray-400" />
            </div>
            <button
              onClick={() => navigate('/advisor/children/add')}
              className="flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              <BsPlus size={18} /> Add Child
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-700 dark:text-gray-300">
              <tr>
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Village</th>
                <th className="px-6 py-3">Sector</th>
                <th className="px-6 py-3">DOB</th>
                <th className="px-6 py-3">Registered</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="p-6 text-center text-gray-500">Loading...</td></tr>
              ) : filteredChildren.length === 0 ? (
                <tr><td colSpan={7} className="p-6 text-center text-gray-500">No children found.</td></tr>
              ) : (
                filteredChildren.map((child, idx) => (
                  <tr
                    key={child.id}
                    className={`border-b border-gray-100 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700 ${
                      idx % 2 === 0 ? 'bg-white dark:bg-gray-800' : 'bg-gray-50/50 dark:bg-gray-800/50'
                    }`}
                  >
                    <td className="px-6 py-4 font-medium text-gray-800 dark:text-white">
                      {child.first_name} {child.last_name}
                    </td>
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-300">{child.village}</td>
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-300">{child.sector}</td>
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-300">
                      {new Date(child.dob).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-300">
                      {new Date(child.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(child.latest_status)}</td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => navigate(`/advisor/children/view/${child.id}`)}
                        className="inline-flex items-center gap-1 text-blue-600 transition hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        <BsEye size={16} /> <span className="text-xs">View</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdvisorChildrenList;