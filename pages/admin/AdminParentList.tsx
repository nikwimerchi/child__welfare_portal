/* src/pages/admin/AdminParentList.tsx */
import { useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '../../utils/supabaseClient';
import {
  BsSearch,
  BsEnvelope,
  BsGeoAlt,
  BsPersonPlus,
  BsPersonCircle,
  BsTelephone,
  BsBuildings,
  BsFilter,
  BsDownload,
  BsPencilSquare,
  BsTrash,
  BsEye,
  BsInfoCircle,
  BsX,
  BsCheckCircle,
  BsExclamationCircle,
  BsCalendar3,
  BsPeople,
  BsChevronDown,
  BsChevronUp
} from 'react-icons/bs';
import { toast } from 'react-hot-toast';
import AddParentModal from '../../src/components/Modals/AddParentModal';
import UpdateParentModal from '../../src/components/Modals/UpdateParentModal';
import { Parent } from '../../src/types';

interface FilterOptions {
  district: string;
  sector: string;
  village: string;
  status: 'all' | 'active' | 'inactive';
  dateRange: 'all' | 'week' | 'month' | 'year';
}

interface ParentStats {
  total: number;
  active: number;
  inactive: number;
  newThisMonth: number;
  withChildren: number;
  withoutChildren: number;
}

const AdminParentList = () => {
  const [parents, setParents] = useState<Parent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedParent, setSelectedParent] = useState<Parent | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({
    district: '',
    sector: '',
    village: '',
    status: 'all',
    dateRange: 'all',
  });
  const [selectedParents, setSelectedParents] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showParentDetails, setShowParentDetails] = useState<Parent | null>(null);
  const [childrenCount, setChildrenCount] = useState<Record<string, number>>({});
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Fetch parents with child counts
  const fetchParents = useCallback(async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'parent')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const parentData = data as Parent[] || [];
      setParents(parentData);

      const parentIds = parentData.map(p => p.id);
      if (parentIds.length > 0) {
        const { data: childrenData, error: childrenError } = await supabase
          .from('children')
          .select('parent_id, id')
          .in('parent_id', parentIds);

        if (!childrenError && childrenData) {
          const counts: Record<string, number> = {};
          childrenData.forEach((child: any) => {
            counts[child.parent_id] = (counts[child.parent_id] || 0) + 1;
          });
          setChildrenCount(counts);
        }
      }

    } catch (error: any) {
      console.error('Error fetching parents:', error);
      toast.error('Failed to load parents');
    } finally {
      setLoading(false);
    }
  }, []);

  // Calculate stats
  const stats = useMemo<ParentStats>(() => {
    const active = parents.filter(p => p.status !== 'inactive');
    const inactive = parents.filter(p => p.status === 'inactive');
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const newThisMonth = parents.filter(
      p => new Date(p.created_at) >= firstDayOfMonth
    );
    const withChildren = parents.filter(p => (childrenCount[p.id] || 0) > 0);
    const withoutChildren = parents.filter(p => (childrenCount[p.id] || 0) === 0);

    return {
      total: parents.length,
      active: active.length,
      inactive: inactive.length,
      newThisMonth: newThisMonth.length,
      withChildren: withChildren.length,
      withoutChildren: withoutChildren.length,
    };
  }, [parents, childrenCount]);

  // Apply filters
  const filteredParents = useMemo(() => {
    let result = [...parents];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(parent =>
        (parent.full_name?.toLowerCase() || '').includes(term) ||
        (parent.email?.toLowerCase() || '').includes(term) ||
        (parent.phone_number?.toLowerCase() || '').includes(term) ||
        (parent.national_id?.toLowerCase() || '').includes(term) ||
        (parent.village?.toLowerCase() || '').includes(term) ||
        (parent.sector?.toLowerCase() || '').includes(term) ||
        (parent.district?.toLowerCase() || '').includes(term)
      );
    }

    if (filters.district) {
      result = result.filter(p => p.district === filters.district);
    }

    if (filters.sector) {
      result = result.filter(p => p.sector === filters.sector);
    }

    if (filters.village) {
      result = result.filter(p =>
        (p.village?.toLowerCase() || '').includes(filters.village.toLowerCase())
      );
    }

    if (filters.status !== 'all') {
      const isActive = filters.status === 'active';
      result = result.filter(p =>
        isActive ? p.status !== 'inactive' : p.status === 'inactive'
      );
    }

    if (filters.dateRange !== 'all') {
      const now = new Date();
      const cutoff = new Date();
      switch (filters.dateRange) {
        case 'week': cutoff.setDate(now.getDate() - 7); break;
        case 'month': cutoff.setMonth(now.getMonth() - 1); break;
        case 'year': cutoff.setFullYear(now.getFullYear() - 1); break;
      }
      result = result.filter(p => new Date(p.created_at) >= cutoff);
    }

    return result;
  }, [parents, searchTerm, filters]);

  const uniqueDistricts = useMemo(() =>
    [...new Set(parents.map(p => p.district).filter(Boolean))].sort(),
    [parents]
  );

  const uniqueSectors = useMemo(() =>
    [...new Set(parents.map(p => p.sector).filter(Boolean))].sort(),
    [parents]
  );

  const uniqueVillages = useMemo(() =>
    [...new Set(parents.map(p => p.village).filter(Boolean))].sort(),
    [parents]
  );

  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handleDelete = async (id: string, name: string) => {
    const childCount = childrenCount[id] || 0;
    const message = childCount > 0
      ? `Parent "${name}" has ${childCount} child record(s). Deleting will also remove all associated child records. Are you sure?`
      : `Are you sure you want to delete parent "${name}"?`;

    if (window.confirm(message)) {
      try {
        if (childCount > 0) {
          const { error: childrenError } = await supabase
            .from('children')
            .delete()
            .eq('parent_id', id);

          if (childrenError) throw childrenError;
        }

        const { error } = await supabase
          .from('profiles')
          .delete()
          .eq('id', id);

        if (error) throw error;

        setParents(prev => prev.filter(p => p.id !== id));
        toast.success(`Parent "${name}" deleted successfully`);
      } catch (error: any) {
        console.error('Delete error:', error);
        toast.error('Error deleting parent: ' + error.message);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedParents.length === 0) {
      toast.error('No parents selected');
      return;
    }

    const totalChildren = selectedParents.reduce((sum, id) => sum + (childrenCount[id] || 0), 0);
    const message = totalChildren > 0
      ? `Selected parents have ${totalChildren} child record(s). Deleting will also remove all associated child records. Are you sure?`
      : `Are you sure you want to delete ${selectedParents.length} parent(s)?`;

    if (window.confirm(message)) {
      setIsDeleting(true);
      try {
        if (totalChildren > 0) {
          const { error: childrenError } = await supabase
            .from('children')
            .delete()
            .in('parent_id', selectedParents);

          if (childrenError) throw childrenError;
        }

        const { error } = await supabase
          .from('profiles')
          .delete()
          .in('id', selectedParents);

        if (error) throw error;

        setParents(prev => prev.filter(p => !selectedParents.includes(p.id)));
        setSelectedParents([]);
        toast.success(`${selectedParents.length} parent(s) deleted successfully`);
      } catch (error: any) {
        console.error('Bulk delete error:', error);
        toast.error('Error deleting parents: ' + error.message);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleEdit = (parent: Parent) => {
    setSelectedParent(parent);
    setIsEditModalOpen(true);
  };

  const handleViewDetails = (parent: Parent) => {
    setShowParentDetails(parent);
  };

  const handleSelectAll = () => {
    if (selectedParents.length === filteredParents.length) {
      setSelectedParents([]);
    } else {
      setSelectedParents(filteredParents.map(p => p.id));
    }
  };

  const handleSelect = (id: string) => {
    setSelectedParents(prev =>
      prev.includes(id)
        ? prev.filter(pid => pid !== id)
        : [...prev, id]
    );
  };

  const handleExport = () => {
    if (filteredParents.length === 0) {
      toast.error('No parents to export');
      return;
    }

    try {
      const headers = [
        'Full Name', 'Email', 'Phone', 'National ID',
        'Province', 'District', 'Sector', 'Cell', 'Village',
        'Children Count', 'Status', 'Registered Date'
      ];

      const rows = filteredParents.map(parent => [
        parent.full_name || '',
        parent.email || '',
        parent.phone_number || '',
        parent.national_id || '',
        parent.province || '',
        parent.district || '',
        parent.sector || '',
        parent.cell || '',
        parent.village || '',
        childrenCount[parent.id] || 0,
        parent.status !== 'inactive' ? 'Active' : 'Inactive',
        parent.created_at ? new Date(parent.created_at).toLocaleDateString() : '',
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `parents_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast.success('Parents exported successfully');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export parents');
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setFilters({
      district: '',
      sector: '',
      village: '',
      status: 'all',
      dateRange: 'all',
    });
    setSelectedParents([]);
  };

  const hasActiveFilters = filters.district || filters.sector || filters.village ||
    filters.status !== 'all' || filters.dateRange !== 'all';

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  useEffect(() => {
    fetchParents();

    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: 'role=eq.parent'
        },
        () => {
          fetchParents();
          toast.success('Parent list updated', { icon: '🔄' });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'children'
        },
        () => {
          fetchParents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchParents]);

  const statCards = [
    { label: 'Total', value: stats.total, icon: BsPeople, color: 'blue' },
    { label: 'Active', value: stats.active, icon: BsCheckCircle, color: 'green' },
    { label: 'Inactive', value: stats.inactive, icon: BsExclamationCircle, color: 'red' },
    { label: 'New This Month', value: stats.newThisMonth, icon: BsCalendar3, color: 'purple' },
    { label: 'With Children', value: stats.withChildren, icon: BsPersonCircle, color: 'indigo' },
    { label: 'No Children', value: stats.withoutChildren, icon: BsInfoCircle, color: 'gray' },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string; darkBg: string; darkText: string }> = {
      blue: { bg: 'bg-blue-100', text: 'text-blue-600', darkBg: 'dark:bg-blue-900/20', darkText: 'dark:text-blue-400' },
      green: { bg: 'bg-green-100', text: 'text-green-600', darkBg: 'dark:bg-green-900/20', darkText: 'dark:text-green-400' },
      red: { bg: 'bg-red-100', text: 'text-red-600', darkBg: 'dark:bg-red-900/20', darkText: 'dark:text-red-400' },
      purple: { bg: 'bg-purple-100', text: 'text-purple-600', darkBg: 'dark:bg-purple-900/20', darkText: 'dark:text-purple-400' },
      indigo: { bg: 'bg-indigo-100', text: 'text-indigo-600', darkBg: 'dark:bg-indigo-900/20', darkText: 'dark:text-indigo-400' },
      gray: { bg: 'bg-gray-100', text: 'text-gray-600', darkBg: 'dark:bg-gray-800', darkText: 'dark:text-gray-400' },
    };
    return colors[color] || colors.blue;
  };

  return (
    <div className="mx-auto max-w-screen-2xl p-3 sm:p-4 md:p-6 2xl:p-10">
      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-black dark:text-white sm:text-2xl">Parents</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {parents.length} registered family heads in the system.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <button
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-stroke bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800 sm:px-4 sm:py-2.5"
          >
            <BsDownload size={16} className="sm:size-[18]" />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors sm:px-4 sm:py-2.5"
          >
            <BsPersonPlus size={16} className="sm:size-[20]" />
            <span className="hidden sm:inline">Add New</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>

      {/* Stats Cards - Dark Mode Support */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
        {statCards.map((stat, index) => {
          const colors = getColorClasses(stat.color);
          const Icon = stat.icon;
          return (
            <div key={index} className="rounded-xl border border-stroke bg-white p-3 shadow-sm transition-all hover:shadow-md dark:border-strokedark dark:bg-boxdark sm:p-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${colors.bg} ${colors.text} ${colors.darkBg} ${colors.darkText} sm:h-10 sm:w-10`}>
                  <Icon size={16} className="sm:size-[20]" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-lg font-bold text-black dark:text-white sm:text-2xl">{stat.value}</h4>
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400 sm:text-sm">{stat.label}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Search and Filters - Dark Mode Support */}
      <div className="mb-4 rounded-lg border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 sm:left-4">
              <BsSearch size={14} className="sm:size-[18]" />
            </span>
            <input
              type="text"
              placeholder="Search by name, NID, phone..."
              className="w-full rounded-lg border border-stroke bg-gray-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white dark:placeholder-gray-400 sm:py-2.5 sm:pl-11 sm:pr-4"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors sm:gap-2 sm:px-4 ${showFilters || hasActiveFilters
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-stroke text-gray-700 hover:bg-gray-50 dark:border-strokedark dark:text-gray-300 dark:hover:bg-gray-800'
                }`}
            >
              <BsFilter size={14} className="sm:size-[18]" />
              <span>Filters</span>
              {hasActiveFilters && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] text-white sm:h-5 sm:w-5 sm:text-xs">
                  {[filters.district, filters.sector, filters.village, filters.status !== 'all' ? '1' : '', filters.dateRange !== 'all' ? '1' : ''].filter(Boolean).length}
                </span>
              )}
            </button>
            {selectedParents.length > 0 && (
              <button
                onClick={handleBulkDelete}
                disabled={isDeleting}
                className="flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-50 sm:gap-2 sm:px-4 sm:py-2.5"
              >
                <BsTrash size={14} className="sm:size-[18]" />
                <span className="hidden sm:inline">Delete Selected ({selectedParents.length})</span>
                <span className="sm:hidden">Del ({selectedParents.length})</span>
              </button>
            )}
            <button
              onClick={clearFilters}
              className="text-xs text-gray-500 hover:text-primary transition-colors dark:text-gray-400 sm:text-sm"
            >
              Clear All
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-stroke pt-3 dark:border-strokedark sm:mt-4 sm:grid-cols-2 sm:gap-4 sm:pt-4 md:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">District</label>
              <select
                className="w-full rounded-lg border border-stroke bg-gray-50 px-3 py-2 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-4 sm:py-2.5"
                value={filters.district}
                onChange={(e) => setFilters(prev => ({ ...prev, district: e.target.value }))}
              >
                <option value="">All Districts</option>
                {uniqueDistricts.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Sector</label>
              <select
                className="w-full rounded-lg border border-stroke bg-gray-50 px-3 py-2 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-4 sm:py-2.5"
                value={filters.sector}
                onChange={(e) => setFilters(prev => ({ ...prev, sector: e.target.value }))}
              >
                <option value="">All Sectors</option>
                {uniqueSectors.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Village</label>
              <input
                type="text"
                placeholder="Search village..."
                className="w-full rounded-lg border border-stroke bg-gray-50 px-3 py-2 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white dark:placeholder-gray-400 sm:px-4 sm:py-2.5"
                value={filters.village}
                onChange={(e) => setFilters(prev => ({ ...prev, village: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Status</label>
              <select
                className="w-full rounded-lg border border-stroke bg-gray-50 px-3 py-2 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-4 sm:py-2.5"
                value={filters.status}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as FilterOptions['status'] }))}
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Date Range</label>
              <select
                className="w-full rounded-lg border border-stroke bg-gray-50 px-3 py-2 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-4 sm:py-2.5"
                value={filters.dateRange}
                onChange={(e) => setFilters(prev => ({ ...prev, dateRange: e.target.value as FilterOptions['dateRange'] }))}
              >
                <option value="all">All Time</option>
                <option value="week">Last 7 Days</option>
                <option value="month">Last 30 Days</option>
                <option value="year">Last Year</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Results Count */}
      <div className="mb-2 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">
        <span>Showing {filteredParents.length} of {parents.length} parents</span>
        {loading && <span>Loading...</span>}
      </div>

      {/* Table - Desktop with Dark Mode */}
      <div className="hidden rounded-2xl border border-stroke bg-white shadow-xl dark:border-strokedark dark:bg-boxdark sm:block">
        <div className="max-w-full overflow-x-auto">
          <table className="w-full table-auto">
            <thead>
              <tr className="bg-gray-50 dark:bg-boxdark-2">
                <th className="py-3 px-4">
                  <input
                    type="checkbox"
                    checked={selectedParents.length === filteredParents.length && filteredParents.length > 0}
                    onChange={handleSelectAll}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-strokedark dark:bg-boxdark"
                  />
                </th>
                <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Parent</th>
                <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Location</th>
                <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Contact</th>
                <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Children</th>
                <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Status</th>
                <th className="py-3 px-4 text-right text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-strokedark">
              {loading && parents.length === 0 ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-3 px-4"><div className="h-5 w-5 rounded bg-gray-200 dark:bg-white/10"></div></td>
                    <td className="py-3 px-4"><div className="h-10 w-40 rounded-lg bg-gray-200 dark:bg-white/10"></div></td>
                    <td className="py-3 px-4"><div className="h-10 w-32 rounded-lg bg-gray-200 dark:bg-white/10"></div></td>
                    <td className="py-3 px-4"><div className="h-10 w-36 rounded-lg bg-gray-200 dark:bg-white/10"></div></td>
                    <td className="py-3 px-4"><div className="h-8 w-12 rounded-lg bg-gray-200 dark:bg-white/10"></div></td>
                    <td className="py-3 px-4"><div className="h-8 w-20 rounded-full bg-gray-200 dark:bg-white/10"></div></td>
                    <td className="py-3 px-4"><div className="ml-auto h-10 w-10 rounded-lg bg-gray-200 dark:bg-white/10"></div></td>
                  </tr>
                ))
              ) : filteredParents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <BsInfoCircle className="text-4xl text-gray-300 dark:text-gray-600" />
                      <p className="font-medium text-gray-500 dark:text-gray-400">No parents found</p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        {searchTerm || hasActiveFilters ? 'Try adjusting your search or filters' : 'Click "Add Parent" to register a parent'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredParents.map((parent) => {
                  const childCount = childrenCount[parent.id] || 0;
                  return (
                    <tr key={parent.id} className="hover:bg-gray-50 dark:hover:bg-boxdark-2 transition-colors group">
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedParents.includes(parent.id)}
                          onChange={() => handleSelect(parent.id)}
                          className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-strokedark dark:bg-boxdark"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                            <BsPersonCircle size={22} />
                          </div>
                          <div className="min-w-0">
                            <h5 className="truncate font-bold text-black dark:text-white group-hover:text-primary transition-colors">
                              {parent.full_name}
                            </h5>
                            <div className="flex items-center gap-1">
                              <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-gray-400 dark:bg-white/5 dark:text-gray-500">ID</span>
                              <span className="truncate text-xs font-medium text-gray-500 dark:text-gray-400 font-mono">
                                {parent.national_id || 'Not Provided'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-0.5">
                          <p className="flex items-center gap-1.5 text-sm font-medium text-black dark:text-white">
                            <BsGeoAlt className="text-primary shrink-0" size={14} />
                            <span className="truncate">{parent.village || 'N/A'}</span>
                          </p>
                          <p className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                            <BsBuildings className="shrink-0" size={12} />
                            <span className="truncate">{parent.sector || 'N/A'} {parent.district ? `• ${parent.district}` : ''}</span>
                          </p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-0.5">
                          {parent.phone_number && (
                            <p className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
                              <BsTelephone className="shrink-0 text-primary/70" size={14} />
                              <span className="truncate">{parent.phone_number}</span>
                            </p>
                          )}
                          {parent.email && (
                            <p className="flex items-center gap-1.5 truncate text-xs text-gray-400 dark:text-gray-500">
                              <BsEnvelope className="shrink-0" size={12} />
                              <span className="truncate max-w-[120px]">{parent.email}</span>
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center justify-center rounded-full border px-3 py-1 text-xs font-bold ${childCount > 0
                          ? 'border-primary/20 bg-primary/10 text-primary'
                          : 'border-gray-200 bg-gray-100 text-gray-400 dark:border-gray-700 dark:bg-gray-800'
                          }`}>
                          {childCount} {childCount === 1 ? 'child' : 'children'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${parent.status !== 'inactive'
                          ? 'border-green-200 bg-green-100 text-green-600 dark:border-green-800/30 dark:bg-green-900/20 dark:text-green-400'
                          : 'border-red-200 bg-red-100 text-red-600 dark:border-red-800/30 dark:bg-red-900/20 dark:text-red-400'
                          }`}>
                          {parent.status !== 'inactive' ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleViewDetails(parent)}
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-primary/10 hover:text-primary transition-all dark:hover:bg-primary/20 sm:p-2"
                            title="View details"
                          >
                            <BsEye size={16} className="sm:size-[18]" />
                          </button>
                          <button
                            onClick={() => handleEdit(parent)}
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-primary/10 hover:text-primary transition-all dark:hover:bg-primary/20 sm:p-2"
                            title="Edit parent"
                          >
                            <BsPencilSquare size={16} className="sm:size-[18]" />
                          </button>
                          <button
                            onClick={() => handleDelete(parent.id, parent.full_name)}
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-red-500/10 hover:text-red-500 transition-all dark:hover:bg-red-500/20 sm:p-2"
                            title="Delete parent"
                          >
                            <BsTrash size={16} className="sm:size-[18]" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card View - Dark Mode Support */}
      <div className="space-y-3 sm:hidden">
        {loading && parents.length === 0 ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark animate-pulse">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-gray-200 dark:bg-white/10"></div>
                <div className="flex-1">
                  <div className="h-5 w-32 rounded bg-gray-200 dark:bg-white/10"></div>
                  <div className="mt-1 h-4 w-24 rounded bg-gray-200 dark:bg-white/10"></div>
                </div>
              </div>
            </div>
          ))
        ) : filteredParents.length === 0 ? (
          <div className="rounded-xl border border-stroke bg-white p-8 text-center dark:border-strokedark dark:bg-boxdark">
            <BsInfoCircle className="mx-auto text-3xl text-gray-300 dark:text-gray-600" />
            <p className="mt-2 font-medium text-gray-500 dark:text-gray-400">No parents found</p>
          </div>
        ) : (
          filteredParents.map((parent) => {
            const childCount = childrenCount[parent.id] || 0;
            const isExpanded = expandedRows.has(parent.id);

            return (
              <div key={parent.id} className="rounded-xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark overflow-hidden">
                {/* Header */}
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                    <BsPersonCircle size={28} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h5 className="font-bold text-black dark:text-white">{parent.full_name}</h5>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-gray-400 dark:bg-white/5 dark:text-gray-500">ID</span>
                      <span className="truncate text-xs font-medium text-gray-500 dark:text-gray-400 font-mono">
                        {parent.national_id || 'Not Provided'}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleRow(parent.id)}
                    className="mt-1 rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-boxdark-2"
                  >
                    {isExpanded ? <BsChevronUp size={18} /> : <BsChevronDown size={18} />}
                  </button>
                </div>

                {/* Basic Info */}
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                    <BsGeoAlt className="text-primary shrink-0" size={14} />
                    <span className="truncate">{parent.village || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                    <BsTelephone className="shrink-0 text-primary/70" size={14} />
                    <span className="truncate">{parent.phone_number || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${parent.status !== 'inactive'
                      ? 'bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400'
                      : 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400'
                      }`}>
                      {parent.status !== 'inactive' ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${childCount > 0
                      ? 'bg-primary/10 text-primary'
                      : 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500'
                      }`}>
                      {childCount} {childCount === 1 ? 'child' : 'children'}
                    </span>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="mt-3 border-t border-gray-200 pt-3 dark:border-strokedark space-y-2">
                    {parent.email && (
                      <p className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <BsEnvelope size={14} className="text-gray-400" />
                        {parent.email}
                      </p>
                    )}
                    {parent.sector && (
                      <p className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <BsBuildings size={14} className="text-gray-400" />
                        {parent.sector} {parent.district ? `• ${parent.district}` : ''}
                      </p>
                    )}
                    <p className="flex items-center gap-2 text-xs text-gray-400 dark:text-gray-500">
                      <BsCalendar3 size={12} />
                      Joined: {parent.created_at ? new Date(parent.created_at).toLocaleDateString() : 'N/A'}
                    </p>
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => handleViewDetails(parent)}
                        className="flex-1 rounded-lg bg-primary/10 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => handleEdit(parent)}
                        className="flex-1 rounded-lg border border-stroke py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors dark:border-strokedark dark:text-gray-300 dark:hover:bg-boxdark-2"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(parent.id, parent.full_name)}
                        className="flex-1 rounded-lg bg-red-500/10 py-2 text-sm font-medium text-red-500 hover:bg-red-500/20 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Parent Details Modal - Dark Mode Support */}
      {showParentDetails && (
        <div className="fixed inset-0 z-999 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-stroke bg-white shadow-lg dark:border-strokedark dark:bg-boxdark">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white p-4 dark:border-strokedark dark:bg-boxdark sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <BsPersonCircle size={20} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-bold text-black dark:text-white sm:text-xl">Parent Details</h3>
                  <p className="truncate text-sm text-gray-500 dark:text-gray-400">{showParentDetails.full_name}</p>
                </div>
              </div>
              <button
                onClick={() => setShowParentDetails(null)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors dark:hover:bg-gray-800"
              >
                <BsX size={24} />
              </button>
            </div>

            <div className="p-4 space-y-4 sm:p-6 sm:space-y-6">
              {/* Personal Information */}
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">Personal Information</h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Full Name</p>
                    <p className="font-medium text-black dark:text-white">{showParentDetails.full_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">National ID</p>
                    <p className="font-medium text-black dark:text-white">{showParentDetails.national_id || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Email</p>
                    <p className="font-medium text-black dark:text-white break-all">{showParentDetails.email || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Phone</p>
                    <p className="font-medium text-black dark:text-white">{showParentDetails.phone_number || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Children</p>
                    <p className="font-medium text-black dark:text-white">{childrenCount[showParentDetails.id] || 0}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Status</p>
                    <p className="font-medium">
                      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${showParentDetails.status !== 'inactive'
                        ? 'bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400'
                        : 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400'
                        }`}>
                        {showParentDetails.status !== 'inactive' ? 'Active' : 'Inactive'}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Location Information */}
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">Location Information</h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Province</p>
                    <p className="font-medium text-black dark:text-white">{showParentDetails.province || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">District</p>
                    <p className="font-medium text-black dark:text-white">{showParentDetails.district || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Sector</p>
                    <p className="font-medium text-black dark:text-white">{showParentDetails.sector || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Cell</p>
                    <p className="font-medium text-black dark:text-white">{showParentDetails.cell || 'N/A'}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Village</p>
                    <p className="font-medium text-black dark:text-white">{showParentDetails.village || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Registration Information */}
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">Registration Information</h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Registered Date</p>
                    <p className="font-medium text-black dark:text-white">
                      {showParentDetails.created_at ? new Date(showParentDetails.created_at).toLocaleString() : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Last Updated</p>
                    <p className="font-medium text-black dark:text-white">
                      {showParentDetails.updated_at ? new Date(showParentDetails.updated_at).toLocaleString() : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <AddParentModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={() => {
          setIsAddModalOpen(false);
          fetchParents();
        }}
      />

      <UpdateParentModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedParent(null);
        }}
        onSuccess={() => {
          setIsEditModalOpen(false);
          setSelectedParent(null);
          fetchParents();
        }}
        parent={selectedParent}
      />
    </div>
  );
};

export default AdminParentList;