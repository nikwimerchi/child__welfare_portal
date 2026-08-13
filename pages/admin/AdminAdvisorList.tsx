/* src/pages/admin/AdminAdvisorList.tsx */
import { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '../../utils/supabaseClient';
import {
  BsPersonPlus, BsTrash, BsPencilSquare, BsSearch,
  BsFilter, BsDownload, BsEye, BsX, BsCheckCircle,
  BsExclamationTriangle, BsInfoCircle, BsArrowRepeat,
  BsCalendar3, BsGeoAlt, BsEnvelope, BsTelephone,
  BsPersonCircle
} from 'react-icons/bs';
import { toast } from 'react-hot-toast';
import AddAdvisorModal from '../../src/components/Modals/AddAdvisorModal';
import UpdateAdvisorModal from '../../src/components/Modals/UpdateAdvisorModal';
import { Advisor } from '../../src/types';
import { format, formatDistanceToNow, parseISO } from 'date-fns';

// 💡 FIX: Extend the imported Advisor type to include 'status'
interface ExtendedAdvisor extends Advisor {
  status: string;
}

interface FilterOptions {
  sector: string;
  district: string;
  dateRange: 'all' | 'week' | 'month' | 'year';
  status: 'all' | 'active' | 'inactive';
}

interface AdvisorStats {
  total: number;
  active: number;
  inactive: number;
  sectors: number;
  districts: number;
}

const AdminAdvisorList = () => {
  // 💡 FIX: Use ExtendedAdvisor instead of Advisor
  const [advisors, setAdvisors] = useState<ExtendedAdvisor[]>([]);
  const [filteredAdvisors, setFilteredAdvisors] = useState<ExtendedAdvisor[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedAdvisor, setSelectedAdvisor] = useState<ExtendedAdvisor | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({
    sector: '',
    district: '',
    dateRange: 'all',
    status: 'all',
  });
  const [selectedAdvisors, setSelectedAdvisors] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [stats, setStats] = useState<AdvisorStats>({
    total: 0,
    active: 0,
    inactive: 0,
    sectors: 0,
    districts: 0,
  });

  // Format date helper
  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    try {
      const date = parseISO(dateString);
      return format(date, 'MMM dd, yyyy');
    } catch {
      return 'N/A';
    }
  };

  const formatTime = (dateString: string) => {
    if (!dateString) return '';
    try {
      const date = parseISO(dateString);
      return format(date, 'h:mm a');
    } catch {
      return '';
    }
  };

  const getTimeAgo = (dateString: string) => {
    if (!dateString) return 'N/A';
    try {
      const date = parseISO(dateString);
      return formatDistanceToNow(date, { addSuffix: true });
    } catch {
      return 'N/A';
    }
  };

  // Fetch advisors
  const fetchAdvisors = useCallback(async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'advisor')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      console.log('Advisors fetched:', data);
      console.log('Number of advisors:', data?.length || 0);

      // 💡 FIX: Map to ExtendedAdvisor
      const formattedData: ExtendedAdvisor[] = (data || []).map((item: any) => ({
        id: item.id,
        full_name: item.full_name || '',
        email: item.email || '',
        sector: item.sector || '',
        district: item.district || '',
        village: item.village || '',
        phone: item.phone_number || item.phone || '',
        province: item.province || '',
        status: item.status || 'active',
        created_at: item.created_at || '',
        updated_at: item.updated_at || '',
        national_id: item.national_id || '',
        gender: item.gender || '',
        dob: item.dob || '',
      }));

      setAdvisors(formattedData);
      setFilteredAdvisors(formattedData);

      // Calculate stats
      const active = formattedData.filter(a => a.status !== 'inactive');
      const inactive = formattedData.filter(a => a.status === 'inactive');
      const sectors = new Set(formattedData.map(a => a.sector).filter(Boolean));
      const districts = new Set(formattedData.map(a => a.district).filter(Boolean));

      setStats({
        total: formattedData.length,
        active: active.length,
        inactive: inactive.length,
        sectors: sectors.size,
        districts: districts.size,
      });

      if (formattedData.length === 0) {
        toast('No advisors found. Click "Add Advisor" to create one.', {
          icon: '📝',
          duration: 5000,
        });
      }

    } catch (error: any) {
      console.error('Fetch error:', error.message);
      toast.error('Failed to load advisors: ' + error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Apply filters and search
  const applyFilters = useCallback(() => {
    let result = [...advisors];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(adv =>
        (adv.full_name?.toLowerCase() || '').includes(term) ||
        (adv.sector?.toLowerCase() || '').includes(term) ||
        (adv.district?.toLowerCase() || '').includes(term) ||
        (adv.email?.toLowerCase() || '').includes(term) ||
        (adv.village?.toLowerCase() || '').includes(term) ||
        (adv.phone?.toLowerCase() || '').includes(term)
      );
    }

    if (filters.sector) {
      result = result.filter(adv => adv.sector === filters.sector);
    }

    if (filters.district) {
      result = result.filter(adv => adv.district === filters.district);
    }

    if (filters.status !== 'all') {
      result = result.filter(adv =>
        filters.status === 'active' ? adv.status !== 'inactive' : adv.status === 'inactive'
      );
    }

    if (filters.dateRange !== 'all') {
      const now = new Date();
      const cutoff = new Date();
      switch (filters.dateRange) {
        case 'week':
          cutoff.setDate(now.getDate() - 7);
          break;
        case 'month':
          cutoff.setMonth(now.getMonth() - 1);
          break;
        case 'year':
          cutoff.setFullYear(now.getFullYear() - 1);
          break;
      }
      result = result.filter(adv => {
        if (!adv.created_at) return false;
        try {
          const date = parseISO(adv.created_at);
          return date >= cutoff;
        } catch {
          return false;
        }
      });
    }

    setFilteredAdvisors(result);
  }, [advisors, searchTerm, filters]);

  // Handle delete
  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to delete advisor "${name}"?`)) {
      try {
        const { error } = await supabase
          .from('profiles')
          .delete()
          .eq('id', id);

        if (error) throw error;

        setAdvisors(prev => prev.filter(adv => adv.id !== id));
        toast.success(`Advisor "${name}" deleted successfully`);
      } catch (error: any) {
        console.error('Delete error:', error);
        toast.error('Error deleting advisor: ' + error.message);
      }
    }
  };

  // Handle bulk delete
  const handleBulkDelete = async () => {
    if (selectedAdvisors.length === 0) {
      toast.error('No advisors selected');
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${selectedAdvisors.length} advisor(s)?`)) {
      setIsDeleting(true);
      try {
        const { error } = await supabase
          .from('profiles')
          .delete()
          .in('id', selectedAdvisors);

        if (error) throw error;

        setAdvisors(prev => prev.filter(adv => !selectedAdvisors.includes(adv.id)));
        setSelectedAdvisors([]);
        toast.success(`${selectedAdvisors.length} advisor(s) deleted successfully`);
      } catch (error: any) {
        console.error('Bulk delete error:', error);
        toast.error('Error deleting advisors: ' + error.message);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  // Handle edit

  const handleEdit = (advisor: ExtendedAdvisor) => {
    setSelectedAdvisor(advisor);
    setIsEditModalOpen(true);
  };

  // Handle select all
  const handleSelectAll = () => {
    if (selectedAdvisors.length === filteredAdvisors.length) {
      setSelectedAdvisors([]);
    } else {
      setSelectedAdvisors(filteredAdvisors.map(adv => adv.id));
    }
  };

  // Handle single select
  const handleSelect = (id: string) => {
    setSelectedAdvisors(prev =>
      prev.includes(id)
        ? prev.filter(advId => advId !== id)
        : [...prev, id]
    );
  };

  // Export to CSV
  const handleExport = () => {
    if (filteredAdvisors.length === 0) {
      toast.error('No advisors to export');
      return;
    }

    try {
      const headers = ['Name', 'Email', 'Phone', 'Sector', 'District', 'Village', 'Status', 'Joined Date', 'Joined Time'];
      const rows = filteredAdvisors.map(adv => [
        adv.full_name || '',
        adv.email || '',
        adv.phone || '',
        adv.sector || '',
        adv.district || '',
        adv.village || '',
        adv.status !== 'inactive' ? 'Active' : 'Inactive',
        formatDate(adv.created_at),
        formatTime(adv.created_at),
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `advisors_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast.success('Advisors exported successfully');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export advisors');
    }
  };

  // Get unique sectors and districts for filters
  const uniqueSectors = useMemo(() =>
    [...new Set(advisors.map(adv => adv.sector).filter(Boolean))].sort(),
    [advisors]
  );

  const uniqueDistricts = useMemo(() =>
    [...new Set(advisors.map(adv => adv.district).filter(Boolean))].sort(),
    [advisors]
  );

  // Initial fetch
  useEffect(() => {
    fetchAdvisors();

    // Real-time subscription
    const channel = supabase
      .channel('advisor_changes')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: 'role=eq.advisor' },
        () => {
          fetchAdvisors();
          toast.success('Advisor list updated', { icon: '🔄' });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAdvisors]);

  // Apply filters when dependencies change
  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  // Clear filters
  const clearFilters = () => {
    setSearchTerm('');
    setFilters({
      sector: '',
      district: '',
      dateRange: 'all',
      status: 'all',
    });
    setSelectedAdvisors([]);
  };

  // Helper to check if filters are active
  const hasActiveFilters = filters.sector || filters.district || filters.status !== 'all' || filters.dateRange !== 'all';

  // Stat cards
  const statCards = [
    { label: 'Total', value: stats.total, icon: BsPersonCircle, color: 'blue' },
    { label: 'Active', value: stats.active, icon: BsCheckCircle, color: 'green' },
    { label: 'Inactive', value: stats.inactive, icon: BsExclamationTriangle, color: 'red' },
    { label: 'Sectors', value: stats.sectors, icon: BsGeoAlt, color: 'purple' },
    { label: 'Districts', value: stats.districts, icon: BsGeoAlt, color: 'indigo' },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string; darkBg: string; darkText: string }> = {
      blue: { bg: 'bg-blue-100', text: 'text-blue-600', darkBg: 'dark:bg-blue-900/20', darkText: 'dark:text-blue-400' },
      green: { bg: 'bg-green-100', text: 'text-green-600', darkBg: 'dark:bg-green-900/20', darkText: 'dark:text-green-400' },
      red: { bg: 'bg-red-100', text: 'text-red-600', darkBg: 'dark:bg-red-900/20', darkText: 'dark:text-red-400' },
      purple: { bg: 'bg-purple-100', text: 'text-purple-600', darkBg: 'dark:bg-purple-900/20', darkText: 'dark:text-purple-400' },
      indigo: { bg: 'bg-indigo-100', text: 'text-indigo-600', darkBg: 'dark:bg-indigo-900/20', darkText: 'dark:text-indigo-400' },
      yellow: { bg: 'bg-yellow-100', text: 'text-yellow-600', darkBg: 'dark:bg-yellow-900/20', darkText: 'dark:text-yellow-400' },
    };
    return colors[color] || colors.blue;
  };

  return (
    <div className="mx-auto max-w-screen-2xl p-3 sm:p-4 md:p-6 2xl:p-10">
      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-black dark:text-white sm:text-2xl">Advisors</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Manage your team of advisors and counselors
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <button
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-stroke bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <BsDownload size={16} className="sm:size-[18]" />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors sm:px-4 sm:py-2.5"
          >
            <BsPersonPlus size={16} className="sm:size-[20]" />
            <span className="hidden sm:inline">Add New</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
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

      {/* Search and Filters */}
      <div className="mb-4 rounded-lg border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 sm:left-4">
              <BsSearch size={14} className="sm:size-[18]" />
            </span>
            <input
              type="text"
              placeholder="Search by name, sector, district..."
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
                  {[filters.sector, filters.district, filters.status !== 'all' ? '1' : '', filters.dateRange !== 'all' ? '1' : ''].filter(Boolean).length}
                </span>
              )}
            </button>
            {selectedAdvisors.length > 0 && (
              <button
                onClick={handleBulkDelete}
                disabled={isDeleting}
                className="flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-50 sm:gap-2 sm:px-4 sm:py-2.5"
              >
                <BsTrash size={14} className="sm:size-[18]" />
                <span className="hidden sm:inline">Delete Selected ({selectedAdvisors.length})</span>
                <span className="sm:hidden">Del ({selectedAdvisors.length})</span>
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
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-stroke pt-3 dark:border-strokedark sm:mt-4 sm:grid-cols-4 sm:gap-4 sm:pt-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Sector</label>
              <select
                className="w-full rounded-lg border border-stroke bg-gray-50 px-3 py-2 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-4 sm:py-2.5"
                value={filters.sector}
                onChange={(e) => setFilters(prev => ({ ...prev, sector: e.target.value }))}
              >
                <option value="">All Sectors</option>
                {uniqueSectors.map(sector => (
                  <option key={sector} value={sector}>{sector}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">District</label>
              <select
                className="w-full rounded-lg border border-stroke bg-gray-50 px-3 py-2 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-4 sm:py-2.5"
                value={filters.district}
                onChange={(e) => setFilters(prev => ({ ...prev, district: e.target.value }))}
              >
                <option value="">All Districts</option>
                {uniqueDistricts.map(district => (
                  <option key={district} value={district}>{district}</option>
                ))}
              </select>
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
            <div>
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
        <span>
          Showing {filteredAdvisors.length} of {advisors.length} advisors
        </span>
        {loading && <span>Loading...</span>}
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-stroke bg-white shadow-xl dark:border-strokedark dark:bg-boxdark">
        <div className="max-w-full overflow-x-auto">
          <table className="w-full table-auto">
            <thead>
              <tr className="bg-gray-50 dark:bg-boxdark-2">
                <th className="py-3 px-4">
                  <input
                    type="checkbox"
                    checked={selectedAdvisors.length === filteredAdvisors.length && filteredAdvisors.length > 0}
                    onChange={handleSelectAll}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-strokedark dark:bg-boxdark"
                  />
                </th>
                <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Name</th>
                <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Contact</th>
                <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Location</th>
                <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Status</th>
                <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Joined</th>
                <th className="py-3 px-4 text-right text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-strokedark">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="flex items-center justify-center">
                      <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
                      <span className="ml-3 text-gray-500 dark:text-gray-400">Loading advisors...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredAdvisors.length > 0 ? (
                filteredAdvisors.map((adv) => (
                  <tr key={adv.id} className="hover:bg-gray-50 dark:hover:bg-boxdark-2 transition-colors">
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={selectedAdvisors.includes(adv.id)}
                        onChange={() => handleSelect(adv.id)}
                        className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-strokedark dark:bg-boxdark"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <BsPersonCircle size={22} />
                        </div>
                        <div>
                          <h5 className="font-medium text-black dark:text-white">{adv.full_name}</h5>
                          {adv.phone && (
                            <p className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                              <BsTelephone size={12} />
                              {adv.phone}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {adv.email && (
                        <p className="flex items-center gap-1 text-sm text-gray-700 dark:text-gray-300">
                          <BsEnvelope size={14} className="text-gray-400" />
                          <span className="truncate max-w-[150px]">{adv.email}</span>
                        </p>
                      )}
                      {!adv.email && (
                        <span className="text-sm text-gray-400 dark:text-gray-500">N/A</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-sm">
                        <p className="text-black dark:text-white">{adv.sector || 'N/A'}</p>
                        <p className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                          <BsGeoAlt size={12} className="text-gray-400" />
                          {adv.district || ''} {adv.village ? `• ${adv.village}` : ''}
                        </p>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${adv.status !== 'inactive'
                        ? 'bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400'
                        : 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400'
                        }`}>
                        {adv.status !== 'inactive' ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div>
                        <p className="text-sm text-black dark:text-white">
                          {formatDate(adv.created_at)}
                        </p>
                        <p className="flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
                          <BsCalendar3 size={12} />
                          {formatTime(adv.created_at)}
                        </p>
                        <p className="text-[10px] text-gray-400 dark:text-gray-500">
                          {getTimeAgo(adv.created_at)}
                        </p>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleEdit(adv)}
                          className="rounded-lg p-1.5 text-gray-400 hover:bg-primary/10 hover:text-primary transition-all dark:hover:bg-primary/20 sm:p-2"
                          title="Edit advisor"
                        >
                          <BsPencilSquare size={16} className="sm:size-[18]" />
                        </button>
                        <button
                          onClick={() => handleDelete(adv.id, adv.full_name)}
                          className="rounded-lg p-1.5 text-gray-400 hover:bg-red-500/10 hover:text-red-500 transition-all dark:hover:bg-red-500/20 sm:p-2"
                          title="Delete advisor"
                        >
                          <BsTrash size={16} className="sm:size-[18]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="flex flex-col items-center">
                      <BsInfoCircle className="text-4xl text-gray-300 dark:text-gray-600" />
                      <p className="mt-2 font-medium text-gray-500 dark:text-gray-400">No advisors found</p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        {searchTerm || hasActiveFilters ?
                          'Try adjusting your search or filters' :
                          'Click "Add Advisor" to get started'}
                      </p>
                      <button
                        onClick={fetchAdvisors}
                        className="mt-4 flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
                      >
                        <BsArrowRepeat className={loading ? 'animate-spin' : ''} />
                        Refresh Data
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <AddAdvisorModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          setIsModalOpen(false);
          fetchAdvisors();
        }}
      />

      <UpdateAdvisorModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedAdvisor(null);
        }}
        onSuccess={() => {
          setIsEditModalOpen(false);
          setSelectedAdvisor(null);
          fetchAdvisors();
        }}
        advisor={selectedAdvisor}
      />
    </div>
  );
};

export default AdminAdvisorList;