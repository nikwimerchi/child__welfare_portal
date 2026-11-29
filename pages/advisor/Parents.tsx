import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../utils/supabaseClient';
import { useAuth } from '../../src/hooks/useAuth';
import { toast } from 'react-hot-toast';
import {
    BsSearch, BsEye, BsPersonCircle, BsThreeDotsVertical,
    BsInfoCircle, BsGeoAlt, BsTelephone, BsEnvelope, BsBuildings, BsPlus, BsPencil
} from 'react-icons/bs';

interface Parent {
    id: string;
    full_name: string;
    email: string;
    phone_number?: string;
    village: string;
    sector: string;
    cell?: string;
    status: string;
    created_at: string;
    national_id?: string;
}

const AdvisorParentsList = () => {
    const { profile } = useAuth();
    const navigate = useNavigate();
    const [parents, setParents] = useState<Parent[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const fetchParents = useCallback(async () => {
        try {
            setLoading(true);
            let query = supabase
                .from('profiles')
                .select('*')
                .eq('role', 'parent')
                .order('created_at', { ascending: false });

            if (profile?.village) {
                query = query.eq('village', profile.village);
            } else if (profile?.sector) {
                query = query.eq('sector', profile.sector);
            }

            const { data, error } = await query;
            if (error) throw error;
            setParents(data || []);
        } catch (error: any) {
            toast.error('Failed to load parents');
        } finally {
            setLoading(false);
        }
    }, [profile?.village, profile?.sector]);

    useEffect(() => {
        fetchParents();
    }, [fetchParents]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setOpenDropdownId(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filteredParents = parents.filter(p => {
        const term = search.toLowerCase().trim();
        return !term ||
            p.full_name?.toLowerCase().includes(term) ||
            p.village?.toLowerCase().includes(term) ||
            p.sector?.toLowerCase().includes(term);
    });

    return (
        <div className="mx-auto max-w-screen-2xl bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-bold text-black dark:text-white sm:text-2xl">
                        Parents in {profile?.village || profile?.sector || 'Your Area'}
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Manage families under your assigned jurisdiction.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2 sm:gap-3">
                    <button
                        onClick={() => navigate('/advisor/parents/add')}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors sm:px-4 sm:py-2.5"
                    >
                        <BsPlus size={16} className="sm:size-[20]" />
                        <span className="hidden sm:inline">Add Parent</span>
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
                        placeholder="Search by name, village..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-lg border border-stroke bg-gray-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white sm:py-2.5 sm:pl-11 sm:pr-4"
                    />
                </div>
            </div>

            <div className="mb-2 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">
                <span>Showing {filteredParents.length} of {parents.length} parents</span>
            </div>

            <div className="hidden rounded-2xl border border-stroke bg-white shadow-xl dark:border-strokedark dark:bg-boxdark sm:block">
                <div className="max-w-full overflow-x-auto">
                    <table className="w-full table-auto">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-boxdark-2">
                                <th className="py-3 px-4 text-left text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Parent</th>
                                <th className="py-3 px-4 text-left text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Contact</th>
                                <th className="py-3 px-4 text-left text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Location</th>
                                <th className="py-3 px-4 text-left text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Status</th>
                                <th className="py-3 px-4 text-right text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-strokedark">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="py-12 text-center">
                                        <div className="flex items-center justify-center">
                                            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredParents.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="py-12 text-center">
                                        <BsInfoCircle className="mx-auto text-4xl text-gray-300 dark:text-gray-600 mb-2" />
                                        <p className="font-medium text-gray-500 dark:text-gray-400">No parents found</p>
                                    </td>
                                </tr>
                            ) : (
                                filteredParents.map((parent) => (
                                    <tr key={parent.id} className="hover:bg-gray-50 dark:hover:bg-boxdark-2 transition-colors group">
                                        <td className="py-3 px-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                                    <BsPersonCircle size={22} />
                                                </div>
                                                <div className="min-w-0">
                                                    <h5 className="truncate font-bold text-black dark:text-white group-hover:text-primary transition-colors">
                                                        {parent.full_name}
                                                    </h5>
                                                    <p className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                                                        {parent.national_id || 'No NID'}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3 px-4">
                                            {parent.phone_number && (
                                                <p className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
                                                    <BsTelephone className="text-primary/70" size={12} /> {parent.phone_number}
                                                </p>
                                            )}
                                            {parent.email && (
                                                <p className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                                                    <BsEnvelope size={12} /> {parent.email}
                                                </p>
                                            )}
                                        </td>
                                        <td className="py-3 px-4">
                                            <p className="flex items-center gap-1.5 text-sm font-medium text-black dark:text-white">
                                                <BsGeoAlt className="text-primary" size={14} />
                                                {parent.village || 'N/A'}
                                            </p>
                                            <p className="flex items-center gap-1.5 text-xs text-gray-500">
                                                <BsBuildings size={12} /> {parent.sector || 'N/A'}
                                            </p>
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
                                                                onClick={() => { setOpenDropdownId(null); navigate(`/advisor/parents/view/${parent.id}`); }}
                                                                className="group flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-boxdark-2"
                                                            >
                                                                <BsEye size={15} className="text-gray-400 group-hover:text-blue-500" />
                                                                View Details
                                                            </button>
                                                            <button
                                                                onClick={() => { setOpenDropdownId(null); navigate(`/advisor/parents/edit/${parent.id}`); }}
                                                                className="group flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-boxdark-2"
                                                            >
                                                                <BsPencil size={15} className="text-gray-400 group-hover:text-primary" />
                                                                Edit Parent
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
                {loading ? (
                    <div className="py-10 text-center"><div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div></div>
                ) : filteredParents.length === 0 ? (
                    <div className="rounded-lg border border-stroke bg-white p-6 text-center dark:border-strokedark dark:bg-boxdark">
                        <BsInfoCircle className="mx-auto text-2xl text-gray-300" />
                        <p className="mt-1 text-sm font-medium text-gray-500">No parents found</p>
                    </div>
                ) : (
                    filteredParents.map((parent) => (
                        <div key={parent.id} className="rounded-lg border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark">
                            <div className="flex items-start gap-2">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                    <BsPersonCircle size={22} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h5 className="text-sm font-bold text-black dark:text-white truncate">{parent.full_name}</h5>
                                    <p className="text-xs text-gray-500 truncate">{parent.village || parent.sector}</p>
                                </div>
                                <span className={`inline-flex rounded-full px-2 py-0.5 text-[8px] font-bold ${parent.status !== 'inactive' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                                    }`}>
                                    {parent.status !== 'inactive' ? 'Active' : 'Inactive'}
                                </span>
                            </div>
                            <div className="mt-3 flex gap-2">
                                <button
                                    onClick={() => navigate(`/advisor/parents/view/${parent.id}`)}
                                    className="flex-1 rounded-lg bg-blue-500/10 py-1.5 text-xs font-medium text-blue-500 hover:bg-blue-500/20 transition-colors"
                                >
                                    View
                                </button>
                                <button
                                    onClick={() => navigate(`/advisor/parents/edit/${parent.id}`)}
                                    className="flex-1 rounded-lg bg-primary/10 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
                                >
                                    Edit
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default AdvisorParentsList;