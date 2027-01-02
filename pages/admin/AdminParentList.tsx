import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  BsPeople, BsSearch, BsDownload, BsEye, BsPencil, BsTrash,
  BsChevronLeft, BsChevronRight, BsFilter, BsPerson, BsEnvelope,
  BsTelephone, BsGeoAlt, BsCheckCircle, BsXCircle, BsClock,
  BsPersonPlus, BsPersonCircle, BsBuildings, BsCalendar3,
  BsInfoCircle, BsChevronUp, BsChevronDown, BsThreeDotsVertical,
  BsKey, BsXLg
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

interface Parent {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  phone_number?: string;
  cell?: string;
  village: string;
  sector: string;
  district: string;
  status: 'active' | 'inactive' | 'pending';
  children_count: number;
  created_at: string;
  updated_at: string;
  nid?: string;
  national_id?: string;
}

interface FilterOptions {
  status: string;
  search: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  district: string;
  sector: string;
  village: string;
  dateRange: 'all' | 'week' | 'month' | 'year';
}

const AdminParentList = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [parents, setParents] = useState<Parent[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalParents, setTotalParents] = useState(0);
  const [selectedParents, setSelectedParents] = useState<string[]>([]);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);

  const [filters, setFilters] = useState<FilterOptions>({
    status: 'all', search: '', sortBy: 'created_at', sortOrder: 'desc',
    district: '', sector: '', village: '', dateRange: 'all',
  });
  const [showFilters, setShowFilters] = useState(false);

  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [resetTarget, setResetTarget] = useState<Parent | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isSendingLink, setIsSendingLink] = useState(false);

  const [stats, setStats] = useState({
    total: 0, active: 0, inactive: 0, pending: 0, withChildren: 0, noChildren: 0,
  });

  const itemsPerPage = 10;
  const channelNameRef = useRef(`parent_changes_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);

  const buildQuery = useCallback(() => {
    let query = supabase.from('profiles').select('*', { count: 'exact' }).eq('role', 'parent');

    if (filters.search.trim()) {
      const term = `%${filters.search.trim()}%`;
      query = query.or(`full_name.ilike.${term},email.ilike.${term},phone_number.ilike.${term},national_id.ilike.${term}`);
    }
    if (filters.status !== 'all') query = query.eq('status', filters.status);
    if (filters.district) query = query.eq('district', filters.district);
    if (filters.sector) query = query.eq('sector', filters.sector);
    if (filters.village) query = query.ilike('village', `%${filters.village}%`);

    if (filters.dateRange !== 'all') {
      const now = new Date();
      const cutoff = new Date();
      switch (filters.dateRange) {
        case 'week': cutoff.setDate(now.getDate() - 7); break;
        case 'month': cutoff.setMonth(now.getMonth() - 1); break;
        case 'year': cutoff.setFullYear(now.getFullYear() - 1); break;
      }
      query = query.gte('created_at', cutoff.toISOString());
    }
    return query.order(filters.sortBy, { ascending: filters.sortOrder === 'asc' });
  }, [filters]);

  const fetchParents = useCallback(async () => {
    try {
      setLoading(true);
      const query = buildQuery();
      const from = (currentPage - 1) * itemsPerPage;
      const to = from + itemsPerPage - 1;
      const { data, error, count } = await query.range(from, to);

      if (error) throw error;

      const parentIds = (data || []).map(p => p.id);
      let childrenCountMap: Record<string, number> = {};

      if (parentIds.length > 0) {
        const { data: childrenData, error: childrenError } = await supabase
          .from('children').select('parent_id').in('parent_id', parentIds);
        if (childrenError) throw childrenError;
        childrenCountMap = (childrenData || []).reduce((acc, child) => {
          acc[child.parent_id] = (acc[child.parent_id] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
      }

      const parentsWithChildren: Parent[] = (data || []).map(parent => ({
        ...parent,
        children_count: childrenCountMap[parent.id] || 0,
        phone: parent.phone_number || parent.phone || '',
        nid: parent.national_id || parent.nid || '',
        cell: parent.cell || '',
        village: parent.village || 'N/A',
        sector: parent.sector || 'N/A',
        district: parent.district || 'N/A',
        status: parent.status || 'active',
      }));

      setParents(parentsWithChildren);
      setTotalParents(count || 0);
    } catch (error) {
      console.error('Error fetching parents:', error);
      toast.error('Failed to load parents');
    } finally {
      setLoading(false);
    }
  }, [currentPage, filters, buildQuery]);

  const fetchStats = useCallback(async () => {
    try {
      const [
        { count: total }, { count: active }, { count: inactive }, { count: pending }
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'parent'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'parent').eq('status', 'active'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'parent').eq('status', 'inactive'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'parent').eq('status', 'pending'),
      ]);

      const { data: parentsData, error: parentsError } = await supabase.from('profiles').select('id').eq('role', 'parent');
      if (parentsError) throw parentsError;

      const allParentIds = parentsData.map(p => p.id);
      let withChildren = 0;
      let noChildren = 0;

      if (allParentIds.length > 0) {
        const { data: childrenData, error: childrenError } = await supabase
          .from('children').select('parent_id').in('parent_id', allParentIds);
        if (childrenError) throw childrenError;
        const parentIdsWithChildren = new Set(childrenData.map(c => c.parent_id));
        withChildren = parentIdsWithChildren.size;
        noChildren = allParentIds.length - withChildren;
      }

      setStats({ total: total || 0, active: active || 0, inactive: inactive || 0, pending: pending || 0, withChildren, noChildren });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  }, []);

  useEffect(() => {
    fetchParents();
    const channel = supabase
      .channel(channelNameRef.current)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: 'role=eq.parent' }, () => { fetchParents(); fetchStats(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'children' }, () => { fetchParents(); fetchStats(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchParents, fetchStats]);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenDropdownId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!resetTarget) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeResetModal(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [resetTarget, isResetting, isSendingLink]);

  const handlePageChange = (page: number) => setCurrentPage(page);
  const handleSearch = (value: string) => { setFilters(prev => ({ ...prev, search: value })); setCurrentPage(1); };
  const updateFilter = (key: keyof FilterOptions, value: any) => { setFilters(prev => ({ ...prev, [key]: value })); setCurrentPage(1); };
  const clearFilters = () => {
    setFilters({ status: 'all', search: '', sortBy: 'created_at', sortOrder: 'desc', district: '', sector: '', village: '', dateRange: 'all' });
    setSelectedParents([]);
    setShowFilters(false);
  };

  const handleDelete = async (id: string, name: string) => {
    setOpenDropdownId(null);
    const childCount = parents.find(p => p.id === id)?.children_count || 0;
    const confirmMsg = childCount > 0
      ? `Parent "${name}" has ${childCount} child record(s). Deleting will also remove all associated child records. Are you sure?`
      : `Are you sure you want to delete parent "${name}"?`;
    if (!window.confirm(confirmMsg)) return;

    try {
      setIsDeleting(true);
      const toastId = toast.loading(`Deleting parent "${name}"...`);
      if (childCount > 0) {
        const { error: childrenError } = await supabase.from('children').delete().eq('parent_id', id);
        if (childrenError) throw childrenError;
      }
      const { error } = await supabase.from('profiles').delete().eq('id', id);
      if (error) throw error;
      toast.success(`Parent "${name}" deleted successfully`, { id: toastId });
      await fetchParents();
      await fetchStats();
    } catch (error: any) {
      toast.error(`Error deleting parent: ${error.message}`, { id: toast.loading('Deleting...') });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedParents.length === 0) return;
    const totalChildren = selectedParents.reduce((sum, id) => sum + (parents.find(p => p.id === id)?.children_count || 0), 0);
    const confirmMsg = totalChildren > 0
      ? `Selected parents have ${totalChildren} child record(s). Deleting will also remove all associated child records. Are you sure?`
      : `Are you sure you want to delete ${selectedParents.length} parent(s)?`;
    if (!window.confirm(confirmMsg)) return;

    try {
      setIsDeleting(true);
      const toastId = toast.loading(`Deleting ${selectedParents.length} parent(s)...`);
      if (totalChildren > 0) {
        const { error: childrenError } = await supabase.from('children').delete().in('parent_id', selectedParents);
        if (childrenError) throw childrenError;
      }
      const { error } = await supabase.from('profiles').delete().in('id', selectedParents);
      if (error) throw error;
      toast.success(`${selectedParents.length} parent(s) deleted successfully`, { id: toastId });
      setSelectedParents([]);
      await fetchParents();
      await fetchStats();
    } catch (error: any) {
      toast.error(`Error deleting parents: ${error.message}`, { id: toast.loading('Deleting...') });
    } finally {
      setIsDeleting(false);
    }
  };

  const openResetModal = (parent: Parent) => {
    setOpenDropdownId(null);
    setResetTarget(parent);
    setNewPassword('');
    setConfirmNewPassword('');
    setShowNewPassword(false);
  };

  const closeResetModal = () => {
    if (isResetting || isSendingLink) return;
    setResetTarget(null);
    setNewPassword('');
    setConfirmNewPassword('');
    setShowNewPassword(false);
  };

  const handleCopyPassword = async () => {
    if (!newPassword) return;
    try {
      await navigator.clipboard.writeText(newPassword);
      toast.success('Password copied');
    } catch {
      toast.error('Could not copy password');
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (newPassword.length < 8) return toast.error('Password must be at least 8 characters.');
    if (newPassword !== confirmNewPassword) return toast.error('Passwords do not match.');

    setIsResetting(true);
    const toastId = toast.loading('Updating password...');
    try {
      const { data, error } = await supabase.functions.invoke('admin-reset-password', {
        body: { user_id: resetTarget.id, password: newPassword },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success(`Password updated for ${resetTarget.full_name}`, { id: toastId });
      closeResetModal();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update password.', { id: toastId });
    } finally {
      setIsResetting(false);
    }
  };

  const handleSendResetLink = async () => {
    if (!resetTarget || !resetTarget.email) return toast.error('This parent has no email address.');
    setIsSendingLink(true);
    const toastId = toast.loading('Sending reset link...');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetTarget.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success(`Reset link sent to ${resetTarget.email}`, { id: toastId });
      closeResetModal();
    } catch (error: any) {
      toast.error(error.message || 'Failed to send reset link.', { id: toastId });
    } finally {
      setIsSendingLink(false);
    }
  };

  const handleExport = async () => {
    try {
      toast.loading('Exporting data...');
      const { data, error } = await buildQuery();
      if (error) throw error;
      if (!data) return;

      const parentIds = data.map(p => p.id);
      let childrenCountMap: Record<string, number> = {};
      if (parentIds.length > 0) {
        const { data: childrenData } = await supabase.from('children').select('parent_id').in('parent_id', parentIds);
        childrenCountMap = (childrenData || []).reduce((acc, child) => {
          acc[child.parent_id] = (acc[child.parent_id] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
      }

      const headers = ['ID', 'Name', 'Email', 'Phone', 'Cell', 'Village', 'Sector', 'District', 'Status', 'Children', 'Created At'];
      const rows = data.map(p => [
        p.id,
        p.full_name || '',
        p.email || '',
        p.phone_number || p.phone || '', // FIXED: Map to phone_number
        p.cell || '',
        p.village || '',
        p.sector || '',
        p.district || '',
        p.status || 'active',
        childrenCountMap[p.id] || 0,
        p.created_at ? new Date(p.created_at).toLocaleDateString() : '',
      ]);

      const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `parents_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.dismiss();
      toast.success('Export completed!');
    } catch (error) {
      console.error('Error exporting:', error);
      toast.dismiss();
      toast.error('Failed to export data');
    }
  };

  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (selectedParents.length === parents.length) setSelectedParents([]);
    else setSelectedParents(parents.map(p => p.id));
  };

  const handleSelect = (id: string) => {
    setSelectedParents(prev => prev.includes(id) ? prev.filter(pid => pid !== id) : [...prev, id]);
  };

  const totalPages = Math.ceil(totalParents / itemsPerPage);
  const hasActiveFilters = filters.status !== 'all' || filters.search || filters.district || filters.sector || filters.village || filters.dateRange !== 'all';

  const statCards = [
    { label: 'Total', value: stats.total, icon: BsPeople, color: 'blue' },
    { label: 'Active', value: stats.active, icon: BsCheckCircle, color: 'green' },
    { label: 'Inactive', value: stats.inactive, icon: BsXCircle, color: 'red' },
    { label: 'Pending', value: stats.pending, icon: BsClock, color: 'purple' },
    { label: 'With Children', value: stats.withChildren, icon: BsPersonCircle, color: 'indigo' },
    { label: 'No Children', value: stats.noChildren, icon: BsPerson, color: 'gray' },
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

  const modalInputClass = "w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white";

  return (
    <div className="mx-auto max-w-screen-2xl bg-slate-50/60 p-3 dark:bg-transparent sm:p-4 md:p-6 2xl:p-10">

      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-black dark:text-white sm:text-2xl">Parents</h2>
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
            onClick={() => navigate('/admin/parents/add')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors sm:px-4 sm:py-2.5"
          >
            <BsPersonPlus size={16} className="sm:size-[20]" />
            <span className="hidden sm:inline">Add</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
        {statCards.map((stat, index) => {
          const colors = getColorClasses(stat.color);
          const Icon = stat.icon;
          return (
            <div key={index} className="rounded-2xl border border-stroke bg-white p-3 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg dark:border-strokedark dark:bg-boxdark sm:p-4">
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

      {/* Filters */}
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
              value={filters.search}
              onChange={(e) => handleSearch(e.target.value)}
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
            <button onClick={clearFilters} className="text-xs text-gray-500 hover:text-primary transition-colors dark:text-gray-400 sm:text-sm">
              Clear All
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-stroke pt-3 dark:border-strokedark sm:mt-4 sm:grid-cols-2 sm:gap-4 sm:pt-4 md:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">District</label>
              <select className="w-full rounded-lg border border-stroke bg-gray-50 px-3 py-2 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-4 sm:py-2.5" value={filters.district} onChange={(e) => updateFilter('district', e.target.value)}>
                <option value="">All Districts</option>
                <option value="Kicukiro">Kicukiro</option>
                <option value="Gasabo">Gasabo</option>
                <option value="Nyarugenge">Nyarugenge</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Sector</label>
              <select className="w-full rounded-lg border border-stroke bg-gray-50 px-3 py-2 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-4 sm:py-2.5" value={filters.sector} onChange={(e) => updateFilter('sector', e.target.value)}>
                <option value="">All Sectors</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Village</label>
              <input type="text" placeholder="Search village..." className="w-full rounded-lg border border-stroke bg-gray-50 px-3 py-2 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white dark:placeholder-gray-400 sm:px-4 sm:py-2.5" value={filters.village} onChange={(e) => updateFilter('village', e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Status</label>
              <select className="w-full rounded-lg border border-stroke bg-gray-50 px-3 py-2 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-4 sm:py-2.5" value={filters.status} onChange={(e) => updateFilter('status', e.target.value)}>
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="pending">Pending</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Date Range</label>
              <select className="w-full rounded-lg border border-stroke bg-gray-50 px-3 py-2 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-4 sm:py-2.5" value={filters.dateRange} onChange={(e) => updateFilter('dateRange', e.target.value)}>
                <option value="all">All Time</option>
                <option value="week">Last 7 Days</option>
                <option value="month">Last 30 Days</option>
                <option value="year">Last Year</option>
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="mb-2 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">
        <span>Showing {parents.length} of {totalParents} parents</span>
        {loading && <span>Loading...</span>}
      </div>

      {/* MOBILE VIEW */}
      <div className="space-y-2 sm:hidden">
        {loading && parents.length === 0 ? (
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
        ) : parents.length === 0 ? (
          <div className="rounded-lg border border-stroke bg-white p-6 text-center dark:border-strokedark dark:bg-boxdark">
            <BsInfoCircle className="mx-auto text-2xl text-gray-300 dark:text-gray-600" />
            <p className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">No parents found</p>
          </div>
        ) : (
          parents.map((parent) => {
            const isExpanded = expandedRows.has(parent.id);
            return (
              <div key={parent.id} className="rounded-lg border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark overflow-hidden">
                <div className="flex items-start gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                    <BsPersonCircle size={22} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h5 className="text-sm font-bold text-black dark:text-white truncate">{parent.full_name || 'Unknown'}</h5>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className="rounded bg-gray-100 px-1 py-0.5 text-[8px] font-bold uppercase text-gray-400 dark:bg-white/5">ID</span>
                      <span className="truncate text-xs font-medium text-gray-500 dark:text-gray-400 font-mono">
                        {parent.nid || parent.national_id || 'Not Provided'}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleRow(parent.id)}
                    className="mt-0.5 rounded-lg p-0.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-boxdark-2"
                    aria-label={isExpanded ? 'Collapse details' : 'Expand details'}
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? <BsChevronUp size={14} /> : <BsChevronDown size={14} />}
                  </button>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-1 text-xs">
                  <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                    <BsGeoAlt className="text-primary shrink-0" size={11} />
                    <span className="truncate">
                      {parent.cell ? `${parent.cell}, ` : ''}{parent.village || 'N/A'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                    <BsTelephone className="shrink-0 text-primary/70" size={11} />
                    <span className="truncate">{parent.phone || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className={`inline-flex rounded-full px-1.5 py-0.5 text-[8px] font-bold ${parent.status !== 'inactive'
                      ? 'bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400'
                      : 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400'
                      }`}>
                      {parent.status !== 'inactive' ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className={`inline-flex rounded-full px-1.5 py-0.5 text-[8px] font-bold ${parent.children_count > 0
                      ? 'bg-primary/10 text-primary'
                      : 'bg-gray-100 text-gray-400 dark:bg-gray-800'
                      }`}>
                      {parent.children_count} {parent.children_count === 1 ? 'child' : 'children'}
                    </span>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-2 border-t border-gray-200 pt-2 dark:border-strokedark space-y-1.5">
                    {parent.email && (
                      <p className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
                        <BsEnvelope size={11} className="text-gray-400" />
                        <span className="truncate">{parent.email}</span>
                      </p>
                    )}
                    {parent.sector && (
                      <p className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
                        <BsBuildings size={11} className="text-gray-400" />
                        {parent.sector} {parent.district ? `• ${parent.district}` : ''}
                      </p>
                    )}
                    <p className="flex items-center gap-1.5 text-[10px] text-gray-400 dark:text-gray-500">
                      <BsCalendar3 size={10} />
                      Joined: {parent.created_at ? new Date(parent.created_at).toLocaleDateString() : 'N/A'}
                    </p>
                    <div className="flex gap-1.5 pt-1.5">
                      <button
                        onClick={() => navigate(`/admin/parents/view/${parent.id}`)}
                        className="flex-1 rounded-lg bg-blue-500/10 py-1.5 text-xs font-medium text-blue-500 hover:bg-blue-500/20 transition-colors"
                      >
                        View
                      </button>
                      <button
                        onClick={() => navigate(`/admin/parents/edit/${parent.id}`)}
                        className="flex-1 rounded-lg border border-stroke py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors dark:border-strokedark dark:text-gray-300"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => openResetModal(parent)}
                        className="flex-1 rounded-lg bg-amber-500/10 py-1.5 text-xs font-medium text-amber-600 hover:bg-amber-500/20 transition-colors dark:text-amber-400"
                      >
                        Reset
                      </button>
                      <button
                        onClick={() => handleDelete(parent.id, parent.full_name || 'Unknown')}
                        disabled={isDeleting}
                        className="flex-1 rounded-lg bg-red-500/10 py-1.5 text-xs font-medium text-red-500 hover:bg-red-500/20 transition-colors disabled:opacity-50"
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

      {/* DESKTOP VIEW */}
      <div className="hidden rounded-2xl border border-stroke bg-white shadow-xl dark:border-strokedark dark:bg-boxdark sm:block">
        <div className="max-w-full overflow-x-auto">
          <table className="w-full table-auto">
            <thead>
              <tr className="bg-gray-50 dark:bg-boxdark-2">
                <th className="py-3 px-4">
                  <input type="checkbox" checked={selectedParents.length === parents.length && parents.length > 0} onChange={handleSelectAll} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-strokedark dark:bg-boxdark" />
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
              ) : parents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <BsInfoCircle className="text-4xl text-gray-300 dark:text-gray-600" />
                      <p className="font-medium text-gray-500 dark:text-gray-400">No parents found</p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        {hasActiveFilters ? 'Try adjusting your search or filters' : 'Click "Add Parent" to register a parent'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                parents.map((parent) => (
                  <tr key={parent.id} className="hover:bg-gray-50 dark:hover:bg-boxdark-2 transition-colors group">
                    <td className="py-3 px-4">
                      <input type="checkbox" checked={selectedParents.includes(parent.id)} onChange={() => handleSelect(parent.id)} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-strokedark dark:bg-boxdark" />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                          <BsPersonCircle size={22} />
                        </div>
                        <div className="min-w-0">
                          <h5 className="truncate font-bold text-black dark:text-white group-hover:text-primary transition-colors">
                            {parent.full_name || 'Unknown'}
                          </h5>
                          <div className="flex items-center gap-1">
                            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-gray-400 dark:bg-white/5 dark:text-gray-500">ID</span>
                            <span className="truncate text-xs font-medium text-gray-500 dark:text-gray-400 font-mono">
                              {parent.nid || parent.national_id || 'Not Provided'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col gap-0.5">
                        <p className="flex items-center gap-1.5 text-sm font-medium text-black dark:text-white">
                          <BsGeoAlt className="text-primary shrink-0" size={14} />
                          <span className="truncate">{parent.cell || parent.village || 'N/A'}</span>
                        </p>
                        <p className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                          <BsBuildings className="shrink-0" size={12} />
                          <span className="truncate">{parent.sector || 'N/A'} {parent.district ? `• ${parent.district}` : ''}</span>
                        </p>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col gap-0.5">
                        {parent.phone && (
                          <p className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
                            <BsTelephone className="shrink-0 text-primary/70" size={14} />
                            <span className="truncate">{parent.phone}</span>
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
                      <span className={`inline-flex items-center justify-center rounded-full border px-3 py-1 text-xs font-bold ${parent.children_count > 0
                        ? 'border-primary/20 bg-primary/10 text-primary'
                        : 'border-gray-200 bg-gray-100 text-gray-400 dark:border-gray-700 dark:bg-gray-800'
                        }`}>
                        {parent.children_count} {parent.children_count === 1 ? 'child' : 'children'}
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
                      <div className="relative inline-block text-left" ref={openDropdownId === parent.id ? dropdownRef : null}>
                        <button
                          onClick={() => setOpenDropdownId(openDropdownId === parent.id ? null : parent.id)}
                          className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors dark:text-gray-400 dark:hover:bg-boxdark-2 dark:hover:text-gray-200"
                        >
                          <BsThreeDotsVertical size={18} />
                        </button>

                        {openDropdownId === parent.id && (
                          <div className="absolute right-0 z-50 mt-1 w-48 origin-top-right rounded-lg bg-white py-1 shadow-xl ring-1 ring-black/5 focus:outline-none dark:bg-boxdark dark:ring-strokedark">
                            <div role="menu" aria-orientation="vertical">
                              <button
                                onClick={() => { setOpenDropdownId(null); navigate(`/admin/parents/view/${parent.id}`); }}
                                className="group flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-boxdark-2"
                              >
                                <BsEye size={15} className="text-gray-400 group-hover:text-blue-500" />
                                View
                              </button>
                              <button
                                onClick={() => { setOpenDropdownId(null); navigate(`/admin/parents/edit/${parent.id}`); }}
                                className="group flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-boxdark-2"
                              >
                                <BsPencil size={15} className="text-gray-400 group-hover:text-primary" />
                                Edit
                              </button>
                              <button
                                onClick={() => openResetModal(parent)}
                                className="group flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-boxdark-2"
                              >
                                <BsKey size={15} className="text-gray-400 group-hover:text-amber-500" />
                                Reset Password
                              </button>
                              <div className="my-1 h-px bg-gray-100 dark:bg-strokedark" />
                              <button
                                onClick={() => handleDelete(parent.id, parent.full_name || 'Unknown')}
                                disabled={isDeleting}
                                className="group flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-900/10"
                              >
                                <BsTrash size={15} className="text-red-400 group-hover:text-red-600 dark:group-hover:text-red-400" />
                                Delete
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

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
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
            {[...Array(Math.min(totalPages, 5))].map((_, i) => {
              let pageNum;
              if (totalPages <= 5) pageNum = i + 1;
              else if (currentPage <= 3) pageNum = i + 1;
              else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
              else pageNum = currentPage - 2 + i;

              return (
                <button
                  key={i}
                  onClick={() => handlePageChange(pageNum)}
                  className={`rounded-lg px-3 py-1 text-sm transition-colors ${currentPage === pageNum
                    ? 'bg-primary text-white'
                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
                    }`}
                >
                  {pageNum}
                </button>
              );
            })}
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

      {/* RESET PASSWORD MODAL */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 p-4"
          onClick={closeResetModal}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-stroke bg-white p-5 shadow-xl dark:border-strokedark dark:bg-boxdark sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-black dark:text-white">
                  Reset password
                </h3>
                <p className="truncate text-sm text-gray-500 dark:text-gray-400">
                  {resetTarget.full_name}{resetTarget.email ? ` · ${resetTarget.email}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={closeResetModal}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-boxdark-2"
              >
                <BsXLg size={16} />
              </button>
            </div>

            <form onSubmit={handleSetPassword} className="space-y-4">
              <div>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    minLength={8}
                    autoComplete="new-password"
                    className={`${modalInputClass} pr-16`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-primary"
                  >
                    {showNewPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Confirm new password</label>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  className={modalInputClass}
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="submit"
                  disabled={isResetting || isSendingLink}
                  className="flex-1 rounded-lg bg-primary py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                  {isResetting ? 'Updating...' : 'Set password'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyPassword}
                  disabled={!newPassword}
                  className="rounded-lg border border-stroke px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-strokedark dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Copy
                </button>
              </div>
            </form>

            <div className="my-4 flex items-center gap-3 text-xs text-gray-400">
              <span className="h-px flex-1 bg-gray-200 dark:bg-strokedark" />
              or
              <span className="h-px flex-1 bg-gray-200 dark:bg-strokedark" />
            </div>

            <button
              type="button"
              onClick={handleSendResetLink}
              disabled={isSendingLink || isResetting || !resetTarget.email}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-stroke py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-strokedark dark:text-gray-300 dark:hover:bg-gray-800"
            >
              <BsEnvelope size={14} />
              {isSendingLink ? 'Sending...' : 'Email a reset link instead'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminParentList;