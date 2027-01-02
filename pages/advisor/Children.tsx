import { useEffect, useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../utils/supabaseClient';
import { useAuth } from '../../src/hooks/useAuth';
import { toast } from 'react-hot-toast';
import {
  BsSearch, BsPlus, BsEye, BsPersonCircle, BsThreeDotsVertical,
  BsClipboardData, BsInfoCircle, BsChevronDown, BsChevronUp, BsPencil
} from 'react-icons/bs';
import { differenceInMonths, parseISO } from 'date-fns';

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
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchChildren = async () => {
      try {
        setLoading(true);
        let query = supabase
          .from('children')
          .select('id, first_name, last_name, village, sector, dob, created_at')
          .order('created_at', { ascending: false });

        if (profile?.village) {
          query = query.eq('village', profile.village);
        } else if (profile?.sector) {
          query = query.eq('sector', profile.sector);
        }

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
      } finally {
        setLoading(false);
      }
    };
    fetchChildren();
  }, [profile?.village, profile?.sector]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenDropdownId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  };

  const filteredChildren = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return children;
    return children.filter(c =>
      `${c.first_name} ${c.last_name}`.toLowerCase().includes(term) ||
      c.village?.toLowerCase().includes(term) ||
      c.sector?.toLowerCase().includes(term)
    );
  }, [children, search]);

  const calculateAge = (dob: string) => {
    if (!dob) return 'Age unknown';
    const birthDate = parseISO(dob);
    if (isNaN(birthDate.getTime())) return 'Age unknown';
    const months = differenceInMonths(new Date(), birthDate);
    if (months <= 0) return 'Newborn';
    if (months < 24) return `${months} months`;
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    return `${years}y ${remainingMonths}m`;
  };

  const getStatusBadge = (status: string | null) => {
    if (!status) return <span className="rounded-full border border-gray-200 bg-gray-100 px-2.5 py-0.5 text-[10px] font-bold text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">No data</span>;
    const isHealthy = ['Normal', 'Green', 'NORMAL'].includes(status);
    const isAtRisk = ['SAM', 'MAM', 'Red', 'Yellow'].includes(status);
    if (isHealthy) return <span className="rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:border-emerald-800/30 dark:bg-emerald-900/20 dark:text-emerald-400">Healthy</span>;
    if (isAtRisk) return <span className="rounded-full border border-red-200 bg-red-100 px-2.5 py-0.5 text-[10px] font-bold text-red-700 dark:border-red-800/30 dark:bg-red-900/20 dark:text-red-400">At Risk</span>;
    return <span className="rounded-full border border-gray-200 bg-gray-100 px-2.5 py-0.5 text-[10px] font-bold text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">{status}</span>;
  };

  return (
    <div className="mx-auto max-w-screen-2xl bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-black dark:text-white sm:text-2xl">
            Children in {profile?.village || profile?.sector || 'Your Area'}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Manage profiles and track health records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <button
            onClick={() => navigate('/advisor/children/add')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors sm:px-4 sm:py-2.5"
          >
            <BsPlus size={16} className="sm:size-[20]" />
            <span className="hidden sm:inline">Add Child</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>

      <div className="mb-4 rounded-lg border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-4">
        <div className="relative w-full sm:max-w-sm">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 sm:left-4">
            <BsSearch size={14} className="sm:size-[18]" />
          </span>
          <input
            type="text"
            placeholder="Search by name, village, sector..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-stroke bg-gray-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white dark:placeholder-gray-400 sm:py-2.5 sm:pl-11 sm:pr-4"
          />
        </div>
      </div>

      <div className="mb-2 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">
        <span>Showing {filteredChildren.length} of {children.length} children</span>
      </div>

      <div className="hidden rounded-2xl border border-stroke bg-white shadow-xl dark:border-strokedark dark:bg-boxdark sm:block">
        <div className="max-w-full overflow-x-auto">
          <table className="w-full table-auto">
            <thead>
              <tr className="bg-gray-50 dark:bg-boxdark-2">
                <th className="py-3 px-4 text-left text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Name</th>
                <th className="py-3 px-4 text-left text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Village</th>
                <th className="py-3 px-4 text-left text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Age</th>
                <th className="py-3 px-4 text-left text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Registered</th>
                <th className="py-3 px-4 text-left text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Status</th>
                <th className="py-3 px-4 text-right text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-strokedark">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <div className="flex items-center justify-center">
                      <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
                      <span className="ml-3 text-gray-500 dark:text-gray-400">Loading children...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredChildren.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <BsInfoCircle className="text-4xl text-gray-300 dark:text-gray-600" />
                      <p className="font-medium text-gray-500 dark:text-gray-400">No children found</p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">Try adjusting your search terms.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredChildren.map((child) => (
                  <tr key={child.id} className="hover:bg-gray-50 dark:hover:bg-boxdark-2 transition-colors group">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <BsPersonCircle size={22} />
                        </div>
                        <div className="min-w-0">
                          <h5 className="truncate font-bold text-black dark:text-white group-hover:text-primary transition-colors">
                            {child.first_name} {child.last_name}
                          </h5>
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">{child.sector}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-300">
                      {child.village || 'N/A'}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-300">
                      {calculateAge(child.dob)}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-300">
                      {new Date(child.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(child.latest_status)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="relative inline-block text-left" ref={openDropdownId === child.id ? dropdownRef : null}>
                        <button
                          onClick={() => setOpenDropdownId(openDropdownId === child.id ? null : child.id)}
                          className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors dark:text-gray-400 dark:hover:bg-boxdark-2 dark:hover:text-gray-200"
                        >
                          <BsThreeDotsVertical size={18} />
                        </button>

                        {openDropdownId === child.id && (
                          <div className="absolute right-0 z-50 mt-1 w-48 origin-top-right rounded-lg bg-white py-1 shadow-xl ring-1 ring-black/5 focus:outline-none dark:bg-boxdark dark:ring-strokedark">
                            <div role="menu" aria-orientation="vertical">
                              <button
                                onClick={() => { setOpenDropdownId(null); navigate(`/advisor/children/view/${child.id}`); }}
                                className="group flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-boxdark-2"
                              >
                                <BsEye size={15} className="text-gray-400 group-hover:text-blue-500" />
                                View Details
                              </button>
                              <button
                                onClick={() => { setOpenDropdownId(null); navigate(`/advisor/children/edit/${child.id}`); }}
                                className="group flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-boxdark-2"
                              >
                                <BsPencil size={15} className="text-gray-400 group-hover:text-primary" />
                                Edit Child
                              </button>
                              <button
                                onClick={() => { setOpenDropdownId(null); navigate(`/advisor/measurements/add?childId=${child.id}`); }}
                                className="group flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-boxdark-2"
                              >
                                <BsClipboardData size={15} className="text-gray-400 group-hover:text-primary" />
                                Add Measurement
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-2 sm:hidden">
        {loading && children.length === 0 ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark animate-pulse">
              <div className="flex items-center gap-2">
                <div className="h-10 w-10 rounded-full bg-gray-200 dark:bg-white/10"></div>
                <div className="flex-1">
                  <div className="h-4 w-24 rounded bg-gray-200 dark:bg-white/10"></div>
                  <div className="mt-1 h-3 w-16 rounded bg-gray-200 dark:bg-white/10"></div>
                </div>
              </div>
            </div>
          ))
        ) : filteredChildren.length === 0 ? (
          <div className="rounded-lg border border-stroke bg-white p-6 text-center dark:border-strokedark dark:bg-boxdark">
            <BsInfoCircle className="mx-auto text-2xl text-gray-300 dark:text-gray-600" />
            <p className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">No children found</p>
          </div>
        ) : (
          filteredChildren.map((child) => {
            const isExpanded = expandedRows.has(child.id);
            return (
              <div key={child.id} className="rounded-lg border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark overflow-hidden">
                <div className="flex items-start gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <BsPersonCircle size={22} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h5 className="text-sm font-bold text-black dark:text-white truncate">
                      {child.first_name} {child.last_name}
                    </h5>
                    <div className="flex flex-wrap items-center gap-1 mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                      <span>{child.village || 'N/A'}</span>
                      <span>•</span>
                      <span>{calculateAge(child.dob)}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleRow(child.id)}
                    className="mt-0.5 rounded-lg p-0.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-boxdark-2"
                  >
                    {isExpanded ? <BsChevronUp size={14} /> : <BsChevronDown size={14} />}
                  </button>
                </div>

                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[10px] text-gray-400">
                    Reg: {new Date(child.created_at).toLocaleDateString()}
                  </span>
                  {getStatusBadge(child.latest_status)}
                </div>

                {isExpanded && (
                  <div className="mt-2 border-t border-gray-200 pt-2 dark:border-strokedark space-y-1.5">
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => navigate(`/advisor/children/view/${child.id}`)}
                        className="flex-1 rounded-lg bg-blue-500/10 py-1.5 text-xs font-medium text-blue-500 hover:bg-blue-500/20 transition-colors"
                      >
                        View
                      </button>
                      <button
                        onClick={() => navigate(`/advisor/children/edit/${child.id}`)}
                        className="flex-1 rounded-lg border border-stroke py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors dark:border-strokedark dark:text-gray-300"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => navigate(`/advisor/measurements/add?childId=${child.id}`)}
                        className="flex-1 rounded-lg bg-primary/10 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
                      >
                        Measure
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default AdvisorChildrenList;