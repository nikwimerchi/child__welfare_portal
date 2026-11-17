import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { supabase } from '../../utils/supabaseClient';
import {
  BsPersonPlus, BsTrash, BsPencilSquare, BsSearch,
  BsFilter, BsDownload, BsEye, BsCheckCircle,
  BsExclamationTriangle, BsInfoCircle, BsArrowRepeat,
  BsCalendar3, BsGeoAlt, BsEnvelope, BsTelephone,
  BsPersonCircle, BsChevronDown, BsChevronUp, BsBuildings, BsXLg,
  BsKey, BsThreeDotsVertical
} from 'react-icons/bs';
import { toast } from 'react-hot-toast';
import { Advisor } from '../../src/types';
import { format, formatDistanceToNow, parseISO, isValid } from 'date-fns';
import { useNavigate } from 'react-router-dom';

interface ExtendedAdvisor extends Advisor {
  status: string;
  national_id?: string;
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

type AdvisorStatus = 'active' | 'inactive';

const normalizeStatus = (raw?: string | null): AdvisorStatus =>
  raw === 'inactive' ? 'inactive' : 'active';

const generatePassword = (length = 16): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  const max = Math.floor(0xffffffff / chars.length) * chars.length;
  let out = '';
  while (out.length < length) {
    const bytes = crypto.getRandomValues(new Uint32Array(length * 2));
    for (const b of bytes) {
      if (b >= max) continue;
      out += chars[b % chars.length];
      if (out.length === length) break;
    }
  }
  return out;
};

const escapeCsvField = (field: string): string => {
  let value = field ?? '';
  if (/^[=+\-@\t\r]/.test(value)) {
    value = `'${value}`;
  }
  if (value.includes('"') || value.includes(',') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
};

const AdminAdvisorList = () => {
  const navigate = useNavigate();
  const [advisors, setAdvisors] = useState<ExtendedAdvisor[]>([]);
  const [filteredAdvisors, setFilteredAdvisors] = useState<ExtendedAdvisor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({
    sector: '',
    district: '',
    dateRange: 'all',
    status: 'all',
  });
  const [selectedAdvisors, setSelectedAdvisors] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [stats, setStats] = useState<AdvisorStats>({
    total: 0,
    active: 0,
    inactive: 0,
    sectors: 0,
    districts: 0,
  });

  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [resetTarget, setResetTarget] = useState<ExtendedAdvisor | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isSendingLink, setIsSendingLink] = useState(false);

  const channelNameRef = useRef(`advisor_changes_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);

  const safeParse = (dateString: string): Date | null => {
    if (!dateString) return null;
    const d = parseISO(dateString);
    return isValid(d) ? d : null;
  };

  const formatDate = (dateString: string) => {
    const d = safeParse(dateString);
    return d ? format(d, 'MMM dd, yyyy') : 'N/A';
  };

  const formatTime = (dateString: string) => {
    const d = safeParse(dateString);
    return d ? format(d, 'h:mm a') : '';
  };

  const getTimeAgo = (dateString: string) => {
    const d = safeParse(dateString);
    return d ? formatDistanceToNow(d, { addSuffix: true }) : 'N/A';
  };

  const fetchAdvisors = useCallback(async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'advisor')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedData: ExtendedAdvisor[] = (data || []).map((item: any) => ({
        id: item.id,
        full_name: item.full_name || '',
        email: item.email || '',
        sector: item.sector || '',
        district: item.district || '',
        village: item.village || '',
        phone: item.phone_number || item.phone || '',
        province: item.province || '',
        status: normalizeStatus(item.status),
        created_at: item.created_at || '',
        updated_at: item.updated_at || '',
        national_id: item.national_id || '',
        gender: item.gender || '',
        dob: item.dob || '',
      }));

      setAdvisors(formattedData);

      const active = formattedData.filter(a => normalizeStatus(a.status) === 'active');
      const inactive = formattedData.filter(a => normalizeStatus(a.status) === 'inactive');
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

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchTerm), 250);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const applyFilters = useCallback(() => {
    let result = [...advisors];

    if (debouncedSearch) {
      const term = debouncedSearch.toLowerCase();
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
      result = result.filter(adv => normalizeStatus(adv.status) === filters.status);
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
        const d = safeParse(adv.created_at);
        return d ? d >= cutoff : false;
      });
    }

    setFilteredAdvisors(result);
  }, [advisors, debouncedSearch, filters]);

  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  };

  const visibleSelectedIds = useMemo(() => {
    const visible = new Set(filteredAdvisors.map(a => a.id));
    return selectedAdvisors.filter(id => visible.has(id));
  }, [selectedAdvisors, filteredAdvisors]);

  const allVisibleSelected =
    filteredAdvisors.length > 0 &&
    filteredAdvisors.every(a => selectedAdvisors.includes(a.id));

  const handleSelectAll = () => {
    if (allVisibleSelected) {
      const visible = new Set(filteredAdvisors.map(a => a.id));
      setSelectedAdvisors(prev => prev.filter(id => !visible.has(id)));
    } else {
      setSelectedAdvisors(prev => {
        const merged = new Set(prev);
        filteredAdvisors.forEach(a => merged.add(a.id));
        return Array.from(merged);
      });
    }
  };

  const handleSelect = (id: string) => {
    setSelectedAdvisors(prev =>
      prev.includes(id) ? prev.filter(advId => advId !== id) : [...prev, id]
    );
  };

  useEffect(() => {
    setSelectedAdvisors([]);
  }, [debouncedSearch, filters.sector, filters.district, filters.status, filters.dateRange]);

  const deleteAdvisors = async (ids: string[]): Promise<void> => {
    const { data, error } = await supabase.functions.invoke('admin-delete-users', {
      body: { user_ids: ids },
    });

    if (error) throw error;
    if (data?.error) throw new Error(data.error);

    if (Array.isArray(data?.failed) && data.failed.length > 0) {
      throw new Error(
        `${data.failed.length} advisor(s) could not be deleted: ${data.failed
          .map((f: any) => f.id)
          .join(', ')}`
      );
    }
  };

  const handleDelete = async (id: string, name: string) => {
    setOpenDropdownId(null);
    if (!window.confirm(`Are you sure you want to delete advisor "${name}"?`)) return;

    setIsDeleting(true);
    const toastId = toast.loading(`Deleting advisor "${name}"...`);
    try {
      await deleteAdvisors([id]);
      toast.success(`Advisor "${name}" deleted successfully`, { id: toastId });
      await fetchAdvisors();
    } catch (error: any) {
      console.error('Delete error:', error);
      toast.error('Error deleting advisor: ' + error.message, { id: toastId });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (visibleSelectedIds.length === 0) {
      toast.error('No advisors selected');
      return;
    }

    if (
      !window.confirm(
        `Are you sure you want to delete ${visibleSelectedIds.length} advisor(s)?`
      )
    ) {
      return;
    }

    setIsDeleting(true);
    const toastId = toast.loading(`Deleting ${visibleSelectedIds.length} advisor(s)...`);
    try {
      await deleteAdvisors(visibleSelectedIds);
      toast.success(`${visibleSelectedIds.length} advisor(s) deleted successfully`, {
        id: toastId,
      });
      setSelectedAdvisors([]);
      await fetchAdvisors();
    } catch (error: any) {
      console.error('Bulk delete error:', error);
      toast.error('Error deleting advisors: ' + error.message, { id: toastId });
    } finally {
      setIsDeleting(false);
    }
  };

  const openResetModal = (advisor: ExtendedAdvisor) => {
    setOpenDropdownId(null);
    setResetTarget(advisor);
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

  const handleGeneratePassword = () => {
    const pwd = generatePassword();
    setNewPassword(pwd);
    setConfirmNewPassword(pwd);
    setShowNewPassword(true);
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

    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    setIsResetting(true);
    const toastId = toast.loading('Updating password...');
    try {
      const { data, error } = await supabase.functions.invoke('admin-reset-password', {
        body: { user_id: resetTarget.id, password: newPassword },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success(`Password updated for ${resetTarget.full_name}`, { id: toastId });
      setResetTarget(null);
      setNewPassword('');
      setConfirmNewPassword('');
      setShowNewPassword(false);
    } catch (error: any) {
      console.error('Reset password error:', error);
      toast.error(error.message || 'Failed to update password.', { id: toastId });
    } finally {
      setIsResetting(false);
    }
  };

  const handleSendResetLink = async () => {
    if (!resetTarget) return;
    if (!resetTarget.email) {
      toast.error('This advisor has no email address.');
      return;
    }

    setIsSendingLink(true);
    const toastId = toast.loading('Sending reset link...');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetTarget.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success(`Reset link sent to ${resetTarget.email}`, { id: toastId });
      setResetTarget(null);
    } catch (error: any) {
      console.error('Send reset link error:', error);
      toast.error(error.message || 'Failed to send reset link.', { id: toastId });
    } finally {
      setIsSendingLink(false);
    }
  };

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
        normalizeStatus(adv.status) === 'active' ? 'Active' : 'Inactive',
        formatDate(adv.created_at),
        formatTime(adv.created_at),
      ]);

      const csvContent = [
        headers.map(escapeCsvField).join(','),
        ...rows.map(row => row.map(escapeCsvField).join(',')),
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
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

  const uniqueSectors = useMemo(
    () => [...new Set(advisors.map(adv => adv.sector).filter(Boolean))].sort(),
    [advisors]
  );

  const uniqueDistricts = useMemo(
    () => [...new Set(advisors.map(adv => adv.district).filter(Boolean))].sort(),
    [advisors]
  );

  useEffect(() => {
    fetchAdvisors();

    let refetchTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefetch = () => {
      if (refetchTimer) clearTimeout(refetchTimer);
      refetchTimer = setTimeout(() => {
        refetchTimer = null;
        fetchAdvisors();
      }, 300);
    };

    const channel = supabase
      .channel(channelNameRef.current)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => scheduleRefetch()
      )
      .subscribe();

    return () => {
      if (refetchTimer) clearTimeout(refetchTimer);
      supabase.removeChannel(channel);
    };
  }, [fetchAdvisors]);

  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  useEffect(() => {
    if (!resetTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeResetModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [resetTarget, isResetting, isSendingLink]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenDropdownId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const clearFilters = () => {
    setSearchTerm('');
    setFilters({ sector: '', district: '', dateRange: 'all', status: 'all' });
    setSelectedAdvisors([]);
    setShowFilters(false);
  };

  const hasActiveFilters =
    filters.sector ||
    filters.district ||
    filters.status !== 'all' ||
    filters.dateRange !== 'all' ||
    searchTerm;

  const statCards = [
    { label: 'Total', value: stats.total, icon: BsPersonCircle, color: 'blue' },
    { label: 'Active', value: stats.active, icon: BsCheckCircle, color: 'green' },
    { label: 'Inactive', value: stats.inactive, icon: BsExclamationTriangle, color: 'red' },
    { label: 'Sectors', value: stats.sectors, icon: BsGeoAlt, color: 'purple' },
    { label: 'Districts', value: stats.districts, icon: BsBuildings, color: 'indigo' },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string; darkBg: string; darkText: string }> = {
      blue: { bg: 'bg-blue-100', text: 'text-blue-600', darkBg: 'dark:bg-blue-900/20', darkText: 'dark:text-blue-400' },
      green: { bg: 'bg-green-100', text: 'text-green-600', darkBg: 'dark:bg-green-900/20', darkText: 'dark:text-green-400' },
      red: { bg: 'bg-red-100', text: 'text-red-600', darkBg: 'dark:bg-red-900/20', darkText: 'dark:text-red-400' },
      purple: { bg: 'bg-purple-100', text: 'text-purple-600', darkBg: 'dark:bg-purple-900/20', darkText: 'dark:text-purple-400' },
      indigo: { bg: 'bg-indigo-100', text: 'text-indigo-600', darkBg: 'dark:bg-indigo-900/20', darkText: 'dark:text-indigo-400' },
    };
    return colors[color] || colors.blue;
  };

  const modalInputClass =
    'w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white';

  return (
    <div className="mx-auto max-w-screen-2xl bg-slate-50/60 p-3 dark:bg-transparent sm:p-4 md:p-6 2xl:p-10">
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
            onClick={() => navigate('/admin/advisors/add')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors sm:px-4 sm:py-2.5"
          >
            <BsPersonPlus size={16} className="sm:size-[20]" />
            <span className="hidden sm:inline">Add Advisor</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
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

      <div className="mb-4 rounded-2xl border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-4">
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
            {visibleSelectedIds.length > 0 && (
              <button
                onClick={handleBulkDelete}
                disabled={isDeleting}
                className="flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-50 sm:gap-2 sm:px-4 sm:py-2.5"
              >
                <BsTrash size={14} className="sm:size-[18]" />
                <span className="hidden sm:inline">Delete Selected ({visibleSelectedIds.length})</span>
                <span className="sm:hidden">Del ({visibleSelectedIds.length})</span>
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

      <div className="mb-2 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">
        <span>
          Showing {filteredAdvisors.length} of {advisors.length} advisors
          {selectedAdvisors.length > 0 && visibleSelectedIds.length !== selectedAdvisors.length && (
            <span className="ml-1 text-amber-500">
              ({selectedAdvisors.length - visibleSelectedIds.length} selected hidden by filters)
            </span>
          )}
        </span>
        {loading && <span>Loading...</span>}
      </div>

      <div className="space-y-2 sm:hidden">
        {loading && advisors.length === 0 ? (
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
        ) : filteredAdvisors.length === 0 ? (
          <div className="rounded-lg border border-stroke bg-white p-6 text-center dark:border-strokedark dark:bg-boxdark">
            <BsInfoCircle className="mx-auto text-2xl text-gray-300 dark:text-gray-600" />
            <p className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">No advisors found</p>
          </div>
        ) : (
          filteredAdvisors.map((advisor) => {
            const isExpanded = expandedRows.has(advisor.id);
            const isActive = normalizeStatus(advisor.status) === 'active';
            return (
              <div key={advisor.id} className="rounded-lg border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark overflow-hidden">
                <div className="flex items-start gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                    <BsPersonCircle size={22} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h5 className="text-sm font-bold text-black dark:text-white truncate">{advisor.full_name}</h5>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className="rounded bg-gray-100 px-1 py-0.5 text-[8px] font-bold uppercase text-gray-400 dark:bg-white/5">ID</span>
                      <span className="truncate text-xs font-medium text-gray-500 dark:text-gray-400 font-mono">
                        {advisor.national_id || 'Not Provided'}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleRow(advisor.id)}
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
                    <span className="truncate">{advisor.sector || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                    <BsTelephone className="shrink-0 text-primary/70" size={11} />
                    <span className="truncate">{advisor.phone || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className={`inline-flex rounded-full px-1.5 py-0.5 text-[8px] font-bold ${isActive
                      ? 'bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400'
                      : 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400'
                      }`}>
                      {isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[8px] text-gray-400 dark:text-gray-500">
                      {formatDate(advisor.created_at)}
                    </span>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-2 border-t border-gray-200 pt-2 dark:border-strokedark space-y-1.5">
                    {advisor.email && (
                      <p className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
                        <BsEnvelope size={11} className="text-gray-400" />
                        <span className="truncate">{advisor.email}</span>
                      </p>
                    )}
                    {advisor.district && (
                      <p className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
                        <BsBuildings size={11} className="text-gray-400" />
                        {advisor.district} {advisor.village ? `• ${advisor.village}` : ''}
                      </p>
                    )}
                    <p className="flex items-center gap-1.5 text-[10px] text-gray-400 dark:text-gray-500">
                      <BsCalendar3 size={10} />
                      Joined: {formatDate(advisor.created_at)}
                    </p>
                    <div className="flex gap-1.5 pt-1.5">
                      <button
                        onClick={() => navigate(`/admin/advisors/view/${advisor.id}`)}
                        className="flex-1 rounded-lg bg-blue-500/10 py-1.5 text-xs font-medium text-blue-500 hover:bg-blue-500/20 transition-colors"
                        aria-label={`View details of ${advisor.full_name}`}
                      >
                        View
                      </button>
                      <button
                        onClick={() => navigate(`/admin/advisors/edit/${advisor.id}`)}
                        className="flex-1 rounded-lg border border-stroke py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors dark:border-strokedark dark:text-gray-300"
                        aria-label={`Edit ${advisor.full_name}`}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => openResetModal(advisor)}
                        className="flex-1 rounded-lg bg-amber-500/10 py-1.5 text-xs font-medium text-amber-600 hover:bg-amber-500/20 transition-colors dark:text-amber-400"
                        aria-label={`Reset password for ${advisor.full_name}`}
                      >
                        Reset
                      </button>
                      <button
                        onClick={() => handleDelete(advisor.id, advisor.full_name)}
                        disabled={isDeleting}
                        className="flex-1 rounded-lg bg-red-500/10 py-1.5 text-xs font-medium text-red-500 hover:bg-red-500/20 transition-colors disabled:opacity-50"
                        aria-label={`Delete ${advisor.full_name}`}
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

      <div className="hidden rounded-2xl border border-stroke bg-white shadow-xl dark:border-strokedark dark:bg-boxdark sm:block">
        <div className="max-w-full overflow-x-auto">
          <table className="w-full table-auto">
            <thead>
              <tr className="bg-gray-50 dark:bg-boxdark-2">
                <th className="py-3 px-4">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={handleSelectAll}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-strokedark dark:bg-boxdark"
                    aria-label="Select all advisors"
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
                filteredAdvisors.map((adv) => {
                  const isActive = normalizeStatus(adv.status) === 'active';
                  return (
                    <tr key={adv.id} className="hover:bg-gray-50 dark:hover:bg-boxdark-2 transition-colors group">
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedAdvisors.includes(adv.id)}
                          onChange={() => handleSelect(adv.id)}
                          className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-strokedark dark:bg-boxdark"
                          aria-label={`Select ${adv.full_name}`}
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                            <BsPersonCircle size={22} />
                          </div>
                          <div className="min-w-0">
                            <h5 className="truncate font-bold text-black dark:text-white group-hover:text-primary transition-colors">
                              {adv.full_name}
                            </h5>
                            <div className="flex items-center gap-1">
                              <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-gray-400 dark:bg-white/5 dark:text-gray-500">ID</span>
                              <span className="truncate text-xs font-medium text-gray-500 dark:text-gray-400 font-mono">
                                {adv.national_id || 'Not Provided'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-0.5">
                          {adv.phone && (
                            <p className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
                              <BsTelephone className="shrink-0 text-primary/70" size={14} />
                              <span className="truncate">{adv.phone}</span>
                            </p>
                          )}
                          {adv.email && (
                            <p className="flex items-center gap-1.5 truncate text-xs text-gray-400 dark:text-gray-500">
                              <BsEnvelope className="shrink-0" size={12} />
                              <span className="truncate max-w-[120px]">{adv.email}</span>
                            </p>
                          )}
                          {!adv.phone && !adv.email && (
                            <span className="text-xs text-gray-400 dark:text-gray-500">No contact</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-0.5">
                          <p className="flex items-center gap-1.5 text-sm font-medium text-black dark:text-white">
                            <BsGeoAlt className="text-primary shrink-0" size={14} />
                            <span className="truncate">{adv.sector || 'N/A'}</span>
                          </p>
                          <p className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                            <BsBuildings className="shrink-0" size={12} />
                            <span className="truncate">{adv.district || 'N/A'} {adv.village ? `• ${adv.village}` : ''}</span>
                          </p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${isActive
                          ? 'border-green-200 bg-green-100 text-green-600 dark:border-green-800/30 dark:bg-green-900/20 dark:text-green-400'
                          : 'border-red-200 bg-red-100 text-red-600 dark:border-red-800/30 dark:bg-red-900/20 dark:text-red-400'
                          }`}>
                          {isActive ? 'Active' : 'Inactive'}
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
                        <div className="relative inline-block text-left" ref={openDropdownId === adv.id ? dropdownRef : null}>
                          <button
                            onClick={() => setOpenDropdownId(openDropdownId === adv.id ? null : adv.id)}
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors dark:text-gray-400 dark:hover:bg-boxdark-2 dark:hover:text-gray-200"
                            aria-label="Actions menu"
                          >
                            <BsThreeDotsVertical size={18} />
                          </button>

                          {openDropdownId === adv.id && (
                            <div className="absolute right-0 z-50 mt-1 w-44 origin-top-right rounded-lg bg-white py-1 shadow-xl ring-1 ring-black/5 focus:outline-none dark:bg-boxdark dark:ring-strokedark">
                              <div role="menu" aria-orientation="vertical">
                                <button
                                  onClick={() => navigate(`/admin/advisors/view/${adv.id}`)}
                                  className="group flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-boxdark-2"
                                  role="menuitem"
                                >
                                  <BsEye size={15} className="text-gray-400 group-hover:text-blue-500" />
                                  View Details
                                </button>
                                <button
                                  onClick={() => navigate(`/admin/advisors/edit/${adv.id}`)}
                                  className="group flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-boxdark-2"
                                  role="menuitem"
                                >
                                  <BsPencilSquare size={15} className="text-gray-400 group-hover:text-primary" />
                                  Edit Advisor
                                </button>
                                <button
                                  onClick={() => openResetModal(adv)}
                                  className="group flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-boxdark-2"
                                  role="menuitem"
                                >
                                  <BsKey size={15} className="text-gray-400 group-hover:text-amber-500" />
                                  Reset Password
                                </button>
                                <div className="my-1 h-px bg-gray-100 dark:bg-strokedark" />
                                <button
                                  onClick={() => handleDelete(adv.id, adv.full_name)}
                                  disabled={isDeleting}
                                  className="group flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-900/10"
                                  role="menuitem"
                                >
                                  <BsTrash size={15} className="text-red-400 group-hover:text-red-600 dark:group-hover:text-red-400" />
                                  Delete Advisor
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="flex flex-col items-center">
                      <BsInfoCircle className="text-4xl text-gray-300 dark:text-gray-600" />
                      <p className="mt-2 font-medium text-gray-500 dark:text-gray-400">No advisors found</p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        {searchTerm || hasActiveFilters
                          ? 'Try adjusting your search or filters'
                          : 'Click "Add Advisor" to get started'}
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

      {resetTarget && (
        <div
          className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 p-4"
          onClick={closeResetModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-password-title"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-stroke bg-white p-5 shadow-xl dark:border-strokedark dark:bg-boxdark sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 id="reset-password-title" className="text-lg font-bold text-black dark:text-white">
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
                aria-label="Close"
              >
                <BsXLg size={16} />
              </button>
            </div>

            <form onSubmit={handleSetPassword} className="space-y-4">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">New password</label>
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="text-xs text-primary hover:underline"
                  >
                    Generate
                  </button>
                </div>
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

export default AdminAdvisorList;