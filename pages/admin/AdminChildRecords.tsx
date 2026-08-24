/* src/pages/admin/AdminChildRecords.tsx */
import { useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '../../utils/supabaseClient';
import {
  BsSearch,
  BsPersonPlus,
  BsArrowRight,
  BsPersonCircle,
  BsFilter,
  BsDownload,
  BsPencilSquare,
  BsTrash,
  BsEye,
  BsInfoCircle,
  BsGenderMale,
  BsGenderFemale,
  BsGenderAmbiguous,
  BsCalendar3,
  BsGeoAlt,
  BsEnvelope,
  BsPhone,
  BsX,
  BsCheckCircle,
  BsExclamationCircle,
  BsClock,
  BsChevronDown,
  BsChevronUp,
  BsArrowRepeat
} from 'react-icons/bs';
import { toast } from 'react-hot-toast';
import AddChildModal from '../../src/components/Modals/AddChildModal';
import UpdateChildModal from '../../src/components/Modals/UpdateChildModal';
import { ChildWithDetails } from '../../src/types';

interface FilterOptions {
  gender: string;
  district: string;
  sector: string;
  village: string;
  status: string;
  dateRange: 'all' | 'week' | 'month' | 'year';
  ageGroup: string;
}

interface ChildStats {
  total: number;
  red: number;
  yellow: number;
  green: number;
  male: number;
  female: number;
}

const AdminChildRecords = () => {
  const [children, setChildren] = useState<ChildWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedChild, setSelectedChild] = useState<ChildWithDetails | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({
    gender: '',
    district: '',
    sector: '',
    village: '',
    status: '',
    dateRange: 'all',
    ageGroup: '',
  });
  const [selectedChildren, setSelectedChildren] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showChildDetails, setShowChildDetails] = useState<ChildWithDetails | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [stats, setStats] = useState<ChildStats>({
    total: 0,
    red: 0,
    yellow: 0,
    green: 0,
    male: 0,
    female: 0,
  });

  const fetchAllChildren = useCallback(async () => {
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
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      console.log('Children fetched:', data);
      console.log('Number of children:', data?.length || 0);

      const formattedData: ChildWithDetails[] = (data || []).map((item: any) => ({
        ...item,
        parent_id: item.parent_id || '',
        first_name: item.first_name || '',
        middle_name: item.middle_name || '',
        last_name: item.last_name || '',
        sex: item.sex || 'N/A',
        province: item.province || '',
        district: item.district || '',
        sector: item.sector || '',
        village: item.village || '',
        cell: item.cell || '',
        national_id: item.national_id || '',
        phone_number: item.phone_number || '',
        email: item.email || '',
        full_name: `${item.first_name || ''} ${item.middle_name || ''} ${item.last_name || ''}`.trim(),
        profiles: item.profiles || undefined,
        measurements: item.measurements || [],
      }));

      setChildren(formattedData);
      calculateStats(formattedData);

      if (formattedData.length === 0) {
        toast('No children found. Add a child to get started.', {
          icon: '📝',
          duration: 5000,
        });
      }

    } catch (error: any) {
      console.error('Error fetching child records:', error);
      toast.error('Failed to load children records: ' + error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const calculateStats = (data: ChildWithDetails[]) => {
    const stats = {
      total: data.length,
      red: 0,
      yellow: 0,
      green: 0,
      male: 0,
      female: 0,
    };

    data.forEach(child => {
      if (child.sex?.toLowerCase() === 'male') stats.male++;
      if (child.sex?.toLowerCase() === 'female') stats.female++;

      const status = getLatestStatus(child.measurements);
      if (status === 'SAM' || status === 'Red') stats.red++;
      else if (status === 'MAM' || status === 'Yellow') stats.yellow++;
      else if (status === 'NORMAL' || status === 'Green') stats.green++;
    });

    setStats(stats);
  };

  const getLatestStatus = (measurements?: ChildWithDetails['measurements']) => {
    if (!measurements || measurements.length === 0) return 'No Data';
    const sorted = [...measurements].sort((a, b) =>
      new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
    );
    return sorted[0]?.status || 'No Data';
  };

  const getLatestMeasurementDate = (measurements?: ChildWithDetails['measurements']) => {
    if (!measurements || measurements.length === 0) return null;
    const sorted = [...measurements].sort((a, b) =>
      new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
    );
    return sorted[0]?.recorded_at || null;
  };

  const calculateAge = (dob: string): string => {
    if (!dob) return 'N/A';
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age.toString();
  };

  const getGenderIcon = (sex?: string) => {
    if (sex?.toLowerCase() === 'male') return <BsGenderMale className="text-blue-500" />;
    if (sex?.toLowerCase() === 'female') return <BsGenderFemale className="text-pink-500" />;
    return <BsGenderAmbiguous className="text-gray-400" />;
  };

  const getStatusColor = (status: string) => {
    const statusMap: Record<string, string> = {
      'SAM': 'border-red-500/30 bg-red-500/10 text-red-600 dark:border-red-400/30 dark:bg-red-400/20 dark:text-red-400',
      'Red': 'border-red-500/30 bg-red-500/10 text-red-600 dark:border-red-400/30 dark:bg-red-400/20 dark:text-red-400',
      'MAM': 'border-yellow-500/30 bg-yellow-500/10 text-yellow-600 dark:border-yellow-400/30 dark:bg-yellow-400/20 dark:text-yellow-400',
      'Yellow': 'border-yellow-500/30 bg-yellow-500/10 text-yellow-600 dark:border-yellow-400/30 dark:bg-yellow-400/20 dark:text-yellow-400',
      'NORMAL': 'border-green-500/30 bg-green-500/10 text-green-600 dark:border-green-400/30 dark:bg-green-400/20 dark:text-green-400',
      'Green': 'border-green-500/30 bg-green-500/10 text-green-600 dark:border-green-400/30 dark:bg-green-400/20 dark:text-green-400',
      'No Data': 'border-gray-200 bg-gray-100 text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400',
    };
    return statusMap[status] || 'border-gray-200 bg-gray-100 text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400';
  };

  const getStatusIcon = (status: string) => {
    const iconMap: Record<string, JSX.Element> = {
      'SAM': <BsExclamationCircle className="text-red-600 dark:text-red-400" />,
      'Red': <BsExclamationCircle className="text-red-600 dark:text-red-400" />,
      'MAM': <BsClock className="text-yellow-600 dark:text-yellow-400" />,
      'Yellow': <BsClock className="text-yellow-600 dark:text-yellow-400" />,
      'NORMAL': <BsCheckCircle className="text-green-600 dark:text-green-400" />,
      'Green': <BsCheckCircle className="text-green-600 dark:text-green-400" />,
      'No Data': <BsInfoCircle className="text-gray-400 dark:text-gray-500" />,
    };
    return iconMap[status] || <BsInfoCircle className="text-gray-400 dark:text-gray-500" />;
  };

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
    if (window.confirm(`Are you sure you want to delete child "${name}"?`)) {
      try {
        await supabase.from('measurements').delete().eq('child_id', id);

        const { error } = await supabase.from('children').delete().eq('id', id);

        if (error) throw error;

        setChildren(prev => prev.filter(child => child.id !== id));
        toast.success(`Child "${name}" deleted successfully`);
      } catch (error: any) {
        console.error('Delete error:', error);
        toast.error('Error deleting child: ' + error.message);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedChildren.length === 0) {
      toast.error('No children selected');
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${selectedChildren.length} child record(s)?`)) {
      setIsDeleting(true);
      try {
        await supabase.from('measurements').delete().in('child_id', selectedChildren);

        const { error } = await supabase.from('children').delete().in('id', selectedChildren);

        if (error) throw error;

        setChildren(prev => prev.filter(child => !selectedChildren.includes(child.id)));
        setSelectedChildren([]);
        toast.success(`${selectedChildren.length} child record(s) deleted successfully`);
      } catch (error: any) {
        console.error('Bulk delete error:', error);
        toast.error('Error deleting children: ' + error.message);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleEdit = (child: ChildWithDetails) => {
    setSelectedChild(child);
    setIsEditModalOpen(true);
  };

  const handleViewDetails = (child: ChildWithDetails) => {
    setShowChildDetails(child);
  };

  const handleSelectAll = () => {
    if (selectedChildren.length === filteredChildren.length) {
      setSelectedChildren([]);
    } else {
      setSelectedChildren(filteredChildren.map(child => child.id));
    }
  };

  const handleSelect = (id: string) => {
    setSelectedChildren(prev =>
      prev.includes(id)
        ? prev.filter(childId => childId !== id)
        : [...prev, id]
    );
  };

  const handleExport = () => {
    if (filteredChildren.length === 0) {
      toast.error('No records to export');
      return;
    }

    try {
      const headers = [
        'First Name', 'Middle Name', 'Last Name', 'Gender', 'Date of Birth',
        'Age', 'Parent', 'Parent Phone', 'Parent Email', 'National ID',
        'Phone', 'Email', 'Province', 'District', 'Sector', 'Cell', 'Village',
        'Status', 'Registered By', 'Registered Date'
      ];

      const rows = filteredChildren.map(child => [
        child.first_name || '',
        child.middle_name || '',
        child.last_name || '',
        child.sex || '',
        child.dob ? new Date(child.dob).toLocaleDateString() : '',
        calculateAge(child.dob || ''),
        child.profiles?.full_name || '',
        child.profiles?.phone_number || '',
        child.profiles?.email || '',
        child.national_id || '',
        child.phone_number || '',
        child.email || '',
        child.province || '',
        child.district || '',
        child.sector || '',
        child.cell || '',
        child.village || '',
        getLatestStatus(child.measurements),
        child.registered_by || '',
        child.created_at ? new Date(child.created_at).toLocaleDateString() : '',
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `children_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast.success('Children records exported successfully');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export records');
    }
  };

  const filteredChildren = useMemo(() => {
    return children.filter((child) => {
      const fullName = `${child.first_name || ''} ${child.middle_name || ''} ${child.last_name || ''}`.toLowerCase();
      const searchMatch = !searchTerm ||
        fullName.includes(searchTerm.toLowerCase()) ||
        (child.village?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (child.sector?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (child.district?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (child.national_id?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (child.profiles?.full_name?.toLowerCase() || '').includes(searchTerm.toLowerCase());

      const genderMatch = !filters.gender || child.sex === filters.gender;
      const districtMatch = !filters.district || child.district === filters.district;
      const sectorMatch = !filters.sector || child.sector === filters.sector;
      const villageMatch = !filters.village ||
        (child.village?.toLowerCase() || '').includes(filters.village.toLowerCase());

      const status = getLatestStatus(child.measurements);
      const statusMatch = !filters.status || status === filters.status;

      let ageMatch = true;
      if (filters.ageGroup) {
        const age = parseInt(calculateAge(child.dob || ''));
        switch (filters.ageGroup) {
          case '0-5': ageMatch = age <= 5; break;
          case '6-12': ageMatch = age >= 6 && age <= 12; break;
          case '13-18': ageMatch = age >= 13 && age <= 18; break;
          case '18+': ageMatch = age > 18; break;
        }
      }

      let dateMatch = true;
      if (filters.dateRange !== 'all') {
        const now = new Date();
        const cutoff = new Date();
        switch (filters.dateRange) {
          case 'week': cutoff.setDate(now.getDate() - 7); break;
          case 'month': cutoff.setMonth(now.getMonth() - 1); break;
          case 'year': cutoff.setFullYear(now.getFullYear() - 1); break;
        }
        dateMatch = new Date(child.created_at) >= cutoff;
      }

      return searchMatch && genderMatch && districtMatch && sectorMatch &&
        villageMatch && statusMatch && ageMatch && dateMatch;
    });
  }, [children, searchTerm, filters]);

  const uniqueDistricts = useMemo(() =>
    [...new Set(children.map(c => c.district).filter(Boolean))].sort(),
    [children]
  );

  const uniqueSectors = useMemo(() =>
    [...new Set(children.map(c => c.sector).filter(Boolean))].sort(),
    [children]
  );

  const clearFilters = () => {
    setSearchTerm('');
    setFilters({
      gender: '',
      district: '',
      sector: '',
      village: '',
      status: '',
      dateRange: 'all',
      ageGroup: '',
    });
    setSelectedChildren([]);
  };

  const hasActiveFilters = filters.gender || filters.district || filters.sector ||
    filters.village || filters.status || filters.dateRange !== 'all' || filters.ageGroup;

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
    fetchAllChildren();

    const channel = supabase
      .channel('children_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'children' }, () => {
        fetchAllChildren();
        toast.success('Children list updated', { icon: '🔄' });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'measurements' }, () => {
        fetchAllChildren();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAllChildren]);

  const statCards = [
    { label: 'Total', value: stats.total, icon: BsPersonCircle, color: 'blue' },
    { label: 'Normal', value: stats.green, icon: BsCheckCircle, color: 'green' },
    { label: 'Moderate', value: stats.yellow, icon: BsClock, color: 'yellow' },
    { label: 'Severe', value: stats.red, icon: BsExclamationCircle, color: 'red' },
    { label: 'Male', value: stats.male, icon: BsGenderMale, color: 'blue' },
    { label: 'Female', value: stats.female, icon: BsGenderFemale, color: 'pink' },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string; darkBg: string; darkText: string }> = {
      blue: { bg: 'bg-blue-100', text: 'text-blue-600', darkBg: 'dark:bg-blue-900/20', darkText: 'dark:text-blue-400' },
      green: { bg: 'bg-green-100', text: 'text-green-600', darkBg: 'dark:bg-green-900/20', darkText: 'dark:text-green-400' },
      yellow: { bg: 'bg-yellow-100', text: 'text-yellow-600', darkBg: 'dark:bg-yellow-900/20', darkText: 'dark:text-yellow-400' },
      red: { bg: 'bg-red-100', text: 'text-red-600', darkBg: 'dark:bg-red-900/20', darkText: 'dark:text-red-400' },
      pink: { bg: 'bg-pink-100', text: 'text-pink-600', darkBg: 'dark:bg-pink-900/20', darkText: 'dark:text-pink-400' },
    };
    return colors[color] || colors.blue;
  };

  return (
    <div className="mx-auto max-w-screen-2xl bg-slate-50/60 p-3 dark:bg-transparent sm:p-4 md:p-6 2xl:p-10">
      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-black dark:text-white sm:text-2xl">Children</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Monitoring child nutrition and welfare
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
            <div key={index} className="rounded-2xl border border-stroke bg-white p-2 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg dark:border-strokedark dark:bg-boxdark sm:p-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${colors.bg} ${colors.text} ${colors.darkBg} ${colors.darkText} sm:h-10 sm:w-10`}>
                  <Icon size={14} className="sm:size-[20]" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-black dark:text-white sm:text-2xl">{stat.value}</h4>
                  <p className="truncate text-[10px] text-gray-500 dark:text-gray-400 sm:text-sm">{stat.label}</p>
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
              placeholder="Search by name, village, parent..."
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
                  {[filters.gender, filters.district, filters.sector, filters.village, filters.status, filters.ageGroup, filters.dateRange !== 'all' ? '1' : ''].filter(Boolean).length}
                </span>
              )}
            </button>
            {selectedChildren.length > 0 && (
              <button
                onClick={handleBulkDelete}
                disabled={isDeleting}
                className="flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-50 sm:gap-2 sm:px-4 sm:py-2.5"
              >
                <BsTrash size={14} className="sm:size-[18]" />
                <span className="hidden sm:inline">Delete Selected ({selectedChildren.length})</span>
                <span className="sm:hidden">Del ({selectedChildren.length})</span>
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
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-stroke pt-3 dark:border-strokedark sm:mt-4 sm:grid-cols-4 sm:gap-4 sm:pt-4">
            <div>
              <label className="mb-1 block text-[10px] font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Gender</label>
              <select
                className="w-full rounded-lg border border-stroke bg-gray-50 px-2 py-1.5 text-xs outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-3 sm:py-2 sm:text-sm"
                value={filters.gender}
                onChange={(e) => setFilters(prev => ({ ...prev, gender: e.target.value }))}
              >
                <option value="">All</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-medium text-gray-700 dark:text-gray-300 sm:text-sm">District</label>
              <select
                className="w-full rounded-lg border border-stroke bg-gray-50 px-2 py-1.5 text-xs outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-3 sm:py-2 sm:text-sm"
                value={filters.district}
                onChange={(e) => setFilters(prev => ({ ...prev, district: e.target.value }))}
              >
                <option value="">All</option>
                {uniqueDistricts.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Sector</label>
              <select
                className="w-full rounded-lg border border-stroke bg-gray-50 px-2 py-1.5 text-xs outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-3 sm:py-2 sm:text-sm"
                value={filters.sector}
                onChange={(e) => setFilters(prev => ({ ...prev, sector: e.target.value }))}
              >
                <option value="">All</option>
                {uniqueSectors.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Village</label>
              <input
                type="text"
                placeholder="Search..."
                className="w-full rounded-lg border border-stroke bg-gray-50 px-2 py-1.5 text-xs outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white dark:placeholder-gray-400 sm:px-3 sm:py-2 sm:text-sm"
                value={filters.village}
                onChange={(e) => setFilters(prev => ({ ...prev, village: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Status</label>
              <select
                className="w-full rounded-lg border border-stroke bg-gray-50 px-2 py-1.5 text-xs outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-3 sm:py-2 sm:text-sm"
                value={filters.status}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
              >
                <option value="">All</option>
                <option value="SAM">Severe</option>
                <option value="MAM">Moderate</option>
                <option value="NORMAL">Normal</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Age Group</label>
              <select
                className="w-full rounded-lg border border-stroke bg-gray-50 px-2 py-1.5 text-xs outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-3 sm:py-2 sm:text-sm"
                value={filters.ageGroup}
                onChange={(e) => setFilters(prev => ({ ...prev, ageGroup: e.target.value }))}
              >
                <option value="">All</option>
                <option value="0-5">0-5</option>
                <option value="6-12">6-12</option>
                <option value="13-18">13-18</option>
                <option value="18+">18+</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[10px] font-medium text-gray-700 dark:text-gray-300 sm:text-sm">Date Range</label>
              <select
                className="w-full rounded-lg border border-stroke bg-gray-50 px-2 py-1.5 text-xs outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:px-3 sm:py-2 sm:text-sm"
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
        <span>Showing {filteredChildren.length} of {children.length} children</span>
        {loading && <span>Loading...</span>}
      </div>

      {/* Table - Desktop with Dark Mode Support */}
      <div className="hidden rounded-2xl border border-stroke bg-white shadow-xl dark:border-strokedark dark:bg-boxdark sm:block">
        <div className="max-w-full overflow-x-auto">
          <table className="w-full table-auto">
            <thead>
              <tr className="bg-gray-50 dark:bg-boxdark-2">
                <th className="py-3 px-4">
                  <input
                    type="checkbox"
                    checked={selectedChildren.length === filteredChildren.length && filteredChildren.length > 0}
                    onChange={handleSelectAll}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-strokedark dark:bg-boxdark"
                  />
                </th>
                <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Child</th>
                <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Family & Location</th>
                <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Status</th>
                <th className="py-3 px-4 text-right text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-strokedark">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <div className="flex items-center justify-center">
                      <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
                      <span className="ml-3 text-gray-500 dark:text-gray-400">Loading children records...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredChildren.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <BsInfoCircle className="text-4xl text-gray-300 dark:text-gray-600" />
                      <p className="font-medium text-gray-500 dark:text-gray-400">No children found</p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        {searchTerm || hasActiveFilters ?
                          'Try adjusting your search or filters' :
                          'Click "Register Child" to get started'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredChildren.map((child) => {
                  const status = getLatestStatus(child.measurements);
                  const latestMeasurementDate = getLatestMeasurementDate(child.measurements);

                  return (
                    <tr key={child.id} className="hover:bg-gray-50 dark:hover:bg-boxdark-2 transition-colors group">
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedChildren.includes(child.id)}
                          onChange={() => handleSelect(child.id)}
                          className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-strokedark dark:bg-boxdark"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-boxdark-2 dark:text-gray-500">
                            <BsPersonCircle size={22} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="truncate font-bold text-black dark:text-white">
                                {child.first_name} {child.middle_name || ''} {child.last_name || ''}
                              </p>
                              <button
                                onClick={() => handleViewDetails(child)}
                                className="text-gray-400 hover:text-primary transition-colors"
                              >
                                <BsEye size={14} />
                              </button>
                            </div>
                            <div className="flex flex-wrap items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                              <span className="flex items-center gap-0.5">
                                {getGenderIcon(child.sex)}
                                {child.sex || 'N/A'}
                              </span>
                              <span>•</span>
                              <span>DOB: {child.dob ? new Date(child.dob).toLocaleDateString() : 'N/A'}</span>
                              <span>•</span>
                              <span>{calculateAge(child.dob || '')}y</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-black dark:text-white">
                            {child.profiles?.full_name || 'Unknown Parent'}
                          </p>
                          <p className="truncate text-xs text-gray-400 dark:text-gray-500">
                            {child.village || child.sector || 'N/A'}
                          </p>
                          <p className="truncate text-xs text-gray-400 dark:text-gray-500">
                            {child.district || ''} {child.sector ? `• ${child.sector}` : ''}
                          </p>
                          {child.profiles?.phone_number && (
                            <p className="flex items-center gap-1 truncate text-xs text-gray-400 dark:text-gray-500">
                              <BsPhone size={10} className="shrink-0" />
                              <span className="truncate">{child.profiles.phone_number}</span>
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="space-y-1">
                          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold uppercase ${getStatusColor(status)}`}>
                            {getStatusIcon(status)}
                            {status}
                          </span>
                          {latestMeasurementDate && (
                            <p className="text-[10px] text-gray-400 dark:text-gray-500">{formatDate(latestMeasurementDate)}</p>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleEdit(child)}
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-primary/10 hover:text-primary transition-all dark:hover:bg-primary/20 sm:p-2"
                            title="Edit child"
                          >
                            <BsPencilSquare size={16} className="sm:size-[18]" />
                          </button>
                          <button
                            onClick={() => handleDelete(child.id, `${child.first_name} ${child.last_name || ''}`)}
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-red-500/10 hover:text-red-500 transition-all dark:hover:bg-red-500/20 sm:p-2"
                            title="Delete child"
                          >
                            <BsTrash size={16} className="sm:size-[18]" />
                          </button>
                          <button
                            onClick={() => {
                              window.location.href = `/admin/measurements?child=${child.id}`;
                            }}
                            className="flex items-center gap-1 text-sm font-bold text-primary hover:underline"
                          >
                            History <BsArrowRight />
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
        {loading && children.length === 0 ? (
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
        ) : filteredChildren.length === 0 ? (
          <div className="rounded-xl border border-stroke bg-white p-8 text-center dark:border-strokedark dark:bg-boxdark">
            <BsInfoCircle className="mx-auto text-3xl text-gray-300 dark:text-gray-600" />
            <p className="mt-2 font-medium text-gray-500 dark:text-gray-400">No children found</p>
          </div>
        ) : (
          filteredChildren.map((child) => {
            const status = getLatestStatus(child.measurements);
            const isExpanded = expandedRows.has(child.id);

            return (
              <div key={child.id} className="rounded-xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark overflow-hidden">
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-boxdark-2 dark:text-gray-500">
                    <BsPersonCircle size={28} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-black dark:text-white">
                      {child.first_name} {child.middle_name || ''} {child.last_name || ''}
                    </p>
                    <div className="flex flex-wrap items-center gap-1 mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                      <span className="flex items-center gap-0.5">
                        {getGenderIcon(child.sex)}
                        {child.sex || 'N/A'}
                      </span>
                      <span>•</span>
                      <span>{calculateAge(child.dob || '')}y</span>
                      <span>•</span>
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${getStatusColor(status)}`}>
                        {status}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleRow(child.id)}
                    className="mt-1 rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-boxdark-2"
                  >
                    {isExpanded ? <BsChevronUp size={18} /> : <BsChevronDown size={18} />}
                  </button>
                </div>

                <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                  <p className="truncate">Parent: {child.profiles?.full_name || 'Unknown'}</p>
                  <p className="truncate">{child.village || child.sector || 'N/A'}</p>
                </div>

                {isExpanded && (
                  <div className="mt-3 border-t border-gray-200 pt-3 dark:border-strokedark space-y-2">
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      <span className="font-medium">DOB:</span> {child.dob ? new Date(child.dob).toLocaleDateString() : 'N/A'}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      <span className="font-medium">Location:</span> {child.district || ''} {child.sector ? `• ${child.sector}` : ''}
                    </p>
                    {child.profiles?.phone_number && (
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        <span className="font-medium">Phone:</span> {child.profiles.phone_number}
                      </p>
                    )}
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => handleViewDetails(child)}
                        className="flex-1 rounded-lg bg-primary/10 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => handleEdit(child)}
                        className="flex-1 rounded-lg border border-stroke py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors dark:border-strokedark dark:text-gray-300 dark:hover:bg-boxdark-2"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(child.id, `${child.first_name} ${child.last_name || ''}`)}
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

      {/* Child Details Modal - Dark Mode Support */}
      {showChildDetails && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-stroke bg-white shadow-lg dark:border-strokedark dark:bg-boxdark">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white p-4 dark:border-strokedark dark:bg-boxdark sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <BsPersonCircle size={20} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-bold text-black dark:text-white sm:text-xl">Child Details</h3>
                  <p className="truncate text-sm text-gray-500 dark:text-gray-400">
                    {showChildDetails.first_name} {showChildDetails.last_name || ''}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowChildDetails(null)}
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
                    <p className="text-xs text-gray-500 dark:text-gray-400">First Name</p>
                    <p className="font-medium text-black dark:text-white">{showChildDetails.first_name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Middle Name</p>
                    <p className="font-medium text-black dark:text-white">{showChildDetails.middle_name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Last Name</p>
                    <p className="font-medium text-black dark:text-white">{showChildDetails.last_name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Gender</p>
                    <p className="font-medium text-black dark:text-white flex items-center gap-1.5">
                      {getGenderIcon(showChildDetails.sex)}
                      {showChildDetails.sex || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Date of Birth</p>
                    <p className="font-medium text-black dark:text-white">
                      {showChildDetails.dob ? new Date(showChildDetails.dob).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Age</p>
                    <p className="font-medium text-black dark:text-white">
                      {calculateAge(showChildDetails.dob || '')} years
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">National ID</p>
                    <p className="font-medium text-black dark:text-white">{showChildDetails.national_id || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Phone</p>
                    <p className="font-medium text-black dark:text-white">{showChildDetails.phone_number || 'N/A'}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Email</p>
                    <p className="font-medium text-black dark:text-white break-all">{showChildDetails.email || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Parent Information */}
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">Parent/Guardian Information</h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Parent Name</p>
                    <p className="font-medium text-black dark:text-white">{showChildDetails.profiles?.full_name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Parent Phone</p>
                    <p className="font-medium text-black dark:text-white">{showChildDetails.profiles?.phone_number || 'N/A'}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Parent Email</p>
                    <p className="font-medium text-black dark:text-white break-all">{showChildDetails.profiles?.email || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Location Information */}
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">Location Information</h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Province</p>
                    <p className="font-medium text-black dark:text-white">{showChildDetails.province || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">District</p>
                    <p className="font-medium text-black dark:text-white">{showChildDetails.district || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Sector</p>
                    <p className="font-medium text-black dark:text-white">{showChildDetails.sector || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Cell</p>
                    <p className="font-medium text-black dark:text-white">{showChildDetails.cell || 'N/A'}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Village</p>
                    <p className="font-medium text-black dark:text-white">{showChildDetails.village || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Nutrition Status */}
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">Nutrition Status</h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Status</p>
                    <p className="font-medium">
                      <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm font-medium ${getStatusColor(getLatestStatus(showChildDetails.measurements))}`}>
                        {getStatusIcon(getLatestStatus(showChildDetails.measurements))}
                        {getLatestStatus(showChildDetails.measurements)}
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Last Checked</p>
                    <p className="font-medium text-black dark:text-white">
                      {getLatestMeasurementDate(showChildDetails.measurements)
                        ? new Date(getLatestMeasurementDate(showChildDetails.measurements)!).toLocaleString()
                        : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Registration Information */}
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">Registration Information</h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Registered By</p>
                    <p className="font-medium text-black dark:text-white">{showChildDetails.registered_by || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Registered Date</p>
                    <p className="font-medium text-black dark:text-white">
                      {showChildDetails.created_at ? new Date(showChildDetails.created_at).toLocaleString() : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <AddChildModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={() => {
          setIsAddModalOpen(false);
          fetchAllChildren();
        }}
      />

      <UpdateChildModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedChild(null);
        }}
        onSuccess={() => {
          setIsEditModalOpen(false);
          setSelectedChild(null);
          fetchAllChildren();
        }}
        child={selectedChild}
      />
    </div>
  );
};

export default AdminChildRecords;