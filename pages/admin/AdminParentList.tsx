import { useEffect, useState, useCallback } from 'react';
import {
  BsPeople, BsSearch, BsPlus, BsDownload, BsEye,
  BsPencil, BsTrash, BsChevronLeft, BsChevronRight,
  BsFilter, BsGrid, BsList, BsPerson, BsEnvelope,
  BsTelephone, BsGeoAlt, BsCheckCircle, BsXCircle,
  BsClock, BsArrowUp, BsArrowDown, BsThreeDotsVertical
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

interface Parent {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  village: string;
  sector: string;
  district: string;
  status: 'active' | 'inactive' | 'pending';
  children_count: number;
  created_at: string;
  updated_at: string;
  nid?: string;
  gender?: string;
  dob?: string;
}

interface FilterOptions {
  status: string;
  search: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

const AdminParentList = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [parents, setParents] = useState<Parent[]>([]);
  const [filteredParents, setFilteredParents] = useState<Parent[]>([]);
  const [filters, setFilters] = useState<FilterOptions>({
    status: 'all',
    search: '',
    sortBy: 'created_at',
    sortOrder: 'desc'
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalParents, setTotalParents] = useState(0);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [selectedParents, setSelectedParents] = useState<string[]>([]);
  const itemsPerPage = 10;

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    pending: 0,
    withChildren: 0,
    noChildren: 0
  });

  // Fetch parents data
  const fetchParents = useCallback(async () => {
    try {
      setLoading(true);

      let query = supabase
        .from('profiles')
        .select('*', { count: 'exact' })
        .eq('role', 'parent');

      // Apply status filter
      if (filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }

      // Apply search
      if (filters.search) {
        query = query.or(
          `full_name.ilike.%${filters.search}%,` +
          `email.ilike.%${filters.search}%,` +
          `phone.ilike.%${filters.search}%,` +
          `nid.ilike.%${filters.search}%`
        );
      }

      // Apply sorting
      query = query.order(filters.sortBy, { ascending: filters.sortOrder === 'asc' });

      // Apply pagination
      const from = (currentPage - 1) * itemsPerPage;
      const to = from + itemsPerPage - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) throw error;

      // Get children counts for each parent
      const parentsWithChildren = await Promise.all(
        (data || []).map(async (parent) => {
          const { count: childrenCount } = await supabase
            .from('children')
            .select('*', { count: 'exact', head: true })
            .eq('parent_id', parent.id);

          return {
            ...parent,
            children_count: childrenCount || 0
          };
        })
      );

      setParents(parentsWithChildren);
      setFilteredParents(parentsWithChildren);
      setTotalParents(count || 0);

      // Update stats
      await fetchStats();

    } catch (error) {
      console.error('Error fetching parents:', error);
      toast.error('Failed to load parents');
    } finally {
      setLoading(false);
    }
  }, [filters, currentPage]);

  // Fetch stats
  const fetchStats = async () => {
    try {
      const [
        { count: total },
        { count: active },
        { count: inactive },
        { count: pending },
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'parent'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'parent').eq('status', 'active'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'parent').eq('status', 'inactive'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'parent').eq('status', 'pending'),
      ]);

      // Get parents with children
      const { data: parents } = await supabase
        .from('profiles')
        .select('id')
        .eq('role', 'parent');

      let withChildren = 0;
      let noChildren = 0;

      if (parents) {
        for (const parent of parents) {
          const { count } = await supabase
            .from('children')
            .select('*', { count: 'exact', head: true })
            .eq('parent_id', parent.id);

          if (count && count > 0) {
            withChildren++;
          } else {
            noChildren++;
          }
        }
      }

      setStats({
        total: total || 0,
        active: active || 0,
        inactive: inactive || 0,
        pending: pending || 0,
        withChildren,
        noChildren
      });

    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  useEffect(() => {
    fetchParents();
  }, [fetchParents]);

  // Handle search
  const handleSearch = (value: string) => {
    setFilters(prev => ({ ...prev, search: value }));
    setCurrentPage(1);
  };

  // Handle status filter
  const handleStatusFilter = (status: string) => {
    setFilters(prev => ({ ...prev, status }));
    setCurrentPage(1);
  };

  // Handle sort
  const handleSort = (field: string) => {
    setFilters(prev => ({
      ...prev,
      sortBy: field,
      sortOrder: prev.sortBy === field && prev.sortOrder === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // Handle export
  const handleExport = async () => {
    try {
      toast.loading('Exporting data...');

      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'parent');

      if (data) {
        // Create CSV
        const headers = ['ID', 'Name', 'Email', 'Phone', 'Village', 'Status', 'Children', 'Created At'];
        const csvData = data.map(p => [
          p.id,
          p.full_name,
          p.email || '',
          p.phone || '',
          p.village || '',
          p.status || 'active',
          p.children_count || 0,
          new Date(p.created_at).toLocaleDateString()
        ]);

        const csv = [headers.join(','), ...csvData.map(row => row.join(','))].join('\n');

        // Download
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `parents_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);

        toast.dismiss();
        toast.success('Export completed!');
      }
    } catch (error) {
      console.error('Error exporting:', error);
      toast.dismiss();
      toast.error('Failed to export data');
    }
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    const statusMap = {
      active: { label: 'Active', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', icon: <BsCheckCircle size={12} /> },
      inactive: { label: 'Inactive', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', icon: <BsXCircle size={12} /> },
      pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400', icon: <BsClock size={12} /> },
    };
    return statusMap[status as keyof typeof statusMap] || statusMap.pending;
  };

  // Stat cards
  const statCards = [
    { label: 'Total', value: stats.total, icon: <BsPeople className="text-blue-600 dark:text-blue-400" size={20} />, color: 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' },
    { label: 'Active', value: stats.active, icon: <BsCheckCircle className="text-green-600 dark:text-green-400" size={20} />, color: 'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400' },
    { label: 'Inactive', value: stats.inactive, icon: <BsXCircle className="text-red-600 dark:text-red-400" size={20} />, color: 'bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400' },
    { label: 'New This Month', value: '0', icon: <BsClock className="text-purple-600 dark:text-purple-400" size={20} />, color: 'bg-purple-100 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400' },
    { label: 'With Children', value: stats.withChildren, icon: <BsPeople className="text-indigo-600 dark:text-indigo-400" size={20} />, color: 'bg-indigo-100 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400' },
    { label: 'No Children', value: stats.noChildren, icon: <BsPerson className="text-gray-600 dark:text-gray-400" size={20} />, color: 'bg-gray-100 dark:bg-gray-700/30 text-gray-600 dark:text-gray-400' },
  ];

  const totalPages = Math.ceil(totalParents / itemsPerPage);

  return (
    <div className="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-black dark:text-white md:text-3xl">
            Parents
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {totalParents} registered family heads in the system.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExport}
            className="flex items-center gap-2 rounded-lg border border-stroke bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <BsDownload size={18} />
            Export
          </button>
          <button
            onClick={() => navigate('/admin/parents/add')}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary/90"
          >
            <BsPlus size={20} />
            Add Parent
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {statCards.map((stat, index) => (
          <div
            key={index}
            className="rounded-xl border border-stroke bg-white p-4 shadow-sm transition-all hover:shadow-md dark:border-strokedark dark:bg-boxdark"
          >
            <div className={`inline-flex rounded-lg p-2 ${stat.color}`}>
              {stat.icon}
            </div>
            <p className="mt-2 text-xl font-bold text-black dark:text-white">
              {loading ? '...' : stat.value}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* Search and Filters */}
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <BsSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
            <input
              type="text"
              placeholder="Search by name, NID, phone..."
              value={filters.search}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full rounded-lg border border-stroke bg-white pl-10 pr-4 py-2.5 text-sm text-black outline-none transition-colors focus:border-primary dark:border-strokedark dark:bg-boxdark dark:text-white dark:placeholder-gray-400"
            />
          </div>

          {/* Status Filter */}
          <div className="flex flex-wrap gap-1.5">
            {['all', 'active', 'inactive', 'pending'].map((status) => (
              <button
                key={status}
                onClick={() => handleStatusFilter(status)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${filters.status === status
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* View Toggle */}
          <div className="flex rounded-lg border border-stroke dark:border-strokedark overflow-hidden">
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 transition-colors ${viewMode === 'list'
                ? 'bg-primary text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50 dark:bg-boxdark dark:text-gray-400 dark:hover:bg-gray-800'
                }`}
            >
              <BsList size={18} />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 transition-colors ${viewMode === 'grid'
                ? 'bg-primary text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50 dark:bg-boxdark dark:text-gray-400 dark:hover:bg-gray-800'
                }`}
            >
              <BsGrid size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stroke bg-gray-50 dark:border-strokedark dark:bg-boxdark-2">
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                <input
                  type="checkbox"
                  className="rounded border-stroke text-primary focus:ring-primary dark:border-strokedark"
                />
              </th>
              <th
                className="cursor-pointer px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                onClick={() => handleSort('full_name')}
              >
                <div className="flex items-center gap-1">
                  Name
                  {filters.sortBy === 'full_name' && (
                    filters.sortOrder === 'asc' ? <BsArrowUp size={12} /> : <BsArrowDown size={12} />
                  )}
                </div>
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Contact
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Location
              </th>
              <th
                className="cursor-pointer px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                onClick={() => handleSort('children_count')}
              >
                <div className="flex items-center gap-1">
                  Children
                  {filters.sortBy === 'children_count' && (
                    filters.sortOrder === 'asc' ? <BsArrowUp size={12} /> : <BsArrowDown size={12} />
                  )}
                </div>
              </th>
              <th
                className="cursor-pointer px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                onClick={() => handleSort('status')}
              >
                <div className="flex items-center gap-1">
                  Status
                  {filters.sortBy === 'status' && (
                    filters.sortOrder === 'asc' ? <BsArrowUp size={12} /> : <BsArrowDown size={12} />
                  )}
                </div>
              </th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              // Loading skeleton
              [...Array(5)].map((_, i) => (
                <tr key={i} className="border-b border-stroke dark:border-strokedark">
                  <td className="px-4 py-3"><div className="skeleton h-4 w-4 rounded" /></td>
                  <td className="px-4 py-3"><div className="skeleton h-4 w-32 rounded" /></td>
                  <td className="px-4 py-3"><div className="skeleton h-4 w-40 rounded" /></td>
                  <td className="px-4 py-3"><div className="skeleton h-4 w-24 rounded" /></td>
                  <td className="px-4 py-3"><div className="skeleton h-4 w-12 rounded" /></td>
                  <td className="px-4 py-3"><div className="skeleton h-6 w-16 rounded-full" /></td>
                  <td className="px-4 py-3"><div className="skeleton h-8 w-20 rounded ml-auto" /></td>
                </tr>
              ))
            ) : filteredParents.length > 0 ? (
              filteredParents.map((parent) => {
                const status = getStatusBadge(parent.status);
                return (
                  <tr
                    key={parent.id}
                    className="border-b border-stroke transition-colors hover:bg-gray-50 dark:border-strokedark dark:hover:bg-gray-800/50"
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        className="rounded border-stroke text-primary focus:ring-primary dark:border-strokedark"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <span className="text-sm font-bold">
                            {parent.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-black dark:text-white">
                            {parent.full_name}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {parent.nid ? `NID: ${parent.nid}` : 'No NID'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-0.5">
                        {parent.email && (
                          <p className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
                            <BsEnvelope size={12} /> {parent.email}
                          </p>
                        )}
                        {parent.phone && (
                          <p className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
                            <BsTelephone size={12} /> {parent.phone}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-0.5">
                        {parent.village && (
                          <p className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
                            <BsGeoAlt size={12} /> {parent.village}
                          </p>
                        )}
                        {parent.sector && (
                          <p className="text-xs text-gray-500 dark:text-gray-500">
                            {parent.sector}, {parent.district || ''}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                        {parent.children_count || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${status.color}`}>
                        {status.icon}
                        {status.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => navigate(`/admin/parents/${parent.id}`)}
                          className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-primary/10 hover:text-primary dark:text-gray-500 dark:hover:bg-primary/20 dark:hover:text-primary"
                          title="View"
                        >
                          <BsEye size={16} />
                        </button>
                        <button
                          onClick={() => navigate(`/admin/parents/edit/${parent.id}`)}
                          className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-blue-500/10 hover:text-blue-500 dark:text-gray-500 dark:hover:bg-blue-500/20 dark:hover:text-blue-400"
                          title="Edit"
                        >
                          <BsPencil size={16} />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('Are you sure you want to delete this parent?')) {
                              // Handle delete
                              toast.error('Delete functionality coming soon');
                            }
                          }}
                          className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-500/10 hover:text-red-500 dark:text-gray-500 dark:hover:bg-red-500/20 dark:hover:text-red-400"
                          title="Delete"
                        >
                          <BsTrash size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} className="py-12 text-center text-gray-500 dark:text-gray-400">
                  <BsPeople className="mx-auto mb-3 text-4xl text-gray-300 dark:text-gray-600" />
                  <p className="text-sm">No parents found</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    Try adjusting your search or filters
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Showing {((currentPage - 1) * itemsPerPage) + 1} to{' '}
            {Math.min(currentPage * itemsPerPage, totalParents)} of {totalParents} parents
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-800"
            >
              <BsChevronLeft size={16} />
            </button>
            {[...Array(totalPages)].map((_, i) => (
              <button
                key={i}
                onClick={() => handlePageChange(i + 1)}
                className={`rounded-lg px-3 py-1 text-sm transition-colors ${currentPage === i + 1
                  ? 'bg-primary text-white'
                  : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
                  }`}
              >
                {i + 1}
              </button>
            ))}
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-800"
            >
              <BsChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminParentList;