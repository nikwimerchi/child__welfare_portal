import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import {
    BsArrowLeft,
    BsEnvelope,
    BsTelephone,
    BsSave,
    BsX,
    BsGeoAlt,
    BsBuildings
} from 'react-icons/bs';
import { RWANDA_LOCATIONS } from '../../src/data/rwandaLocations';

interface ParentFormData {
    full_name: string;
    email: string;
    phone: string;
    village: string;
    sector: string;
    district: string;
    province: string;
    cell: string;
    national_id: string;
    status: 'active' | 'inactive' | 'pending';
    gender: string;
    dob: string;
}

const AdminParentEdit = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [availableDistricts, setAvailableDistricts] = useState<string[]>([]);
    const [availableSectors, setAvailableSectors] = useState<string[]>([]);

    const [formData, setFormData] = useState<ParentFormData>({
        full_name: '',
        email: '',
        phone: '',
        village: '',
        sector: '',
        district: '',
        province: '',
        cell: '',
        national_id: '',
        status: 'active',
        gender: '',
        dob: '',
    });

    useEffect(() => {
        if (id) {
            fetchParent();
        }
    }, [id]);

    // Update available districts when province changes
    useEffect(() => {
        if (formData.province) {
            const districts = Object.keys(RWANDA_LOCATIONS[formData.province] || {});
            setAvailableDistricts(districts);
            setFormData(prev => ({ ...prev, district: '', sector: '', village: '' }));
        } else {
            setAvailableDistricts([]);
        }
    }, [formData.province]);

    // Update available sectors when district changes
    useEffect(() => {
        if (formData.district && formData.province) {
            const sectors = RWANDA_LOCATIONS[formData.province]?.[formData.district] || [];
            setAvailableSectors(sectors);
            setFormData(prev => ({ ...prev, sector: '', village: '' }));
        } else {
            setAvailableSectors([]);
        }
    }, [formData.district, formData.province]);

    const fetchParent = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', id)
                .single();

            if (error) throw error;

            if (data) {
                setFormData({
                    full_name: data.full_name || '',
                    email: data.email || '',
                    phone: data.phone || data.phone_number || '',
                    village: data.village || '',
                    sector: data.sector || '',
                    district: data.district || '',
                    province: data.province || '',
                    cell: data.cell || '',
                    national_id: data.national_id || data.nid || '',
                    status: data.status || 'active',
                    gender: data.gender || '',
                    dob: data.dob || '',
                });

                // Load dependent dropdowns based on existing data
                if (data.province) {
                    const districts = Object.keys(RWANDA_LOCATIONS[data.province] || {});
                    setAvailableDistricts(districts);
                }
                if (data.district && data.province) {
                    const sectors = RWANDA_LOCATIONS[data.province]?.[data.district] || [];
                    setAvailableSectors(sectors);
                }
            }
        } catch (error: any) {
            console.error('Error fetching parent:', error);
            toast.error('Failed to load parent data');
            navigate('/admin/parents');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.full_name.trim()) {
            toast.error('Full name is required');
            return;
        }

        try {
            setSaving(true);
            const toastId = toast.loading('Updating parent...');

            // Only include fields that exist in the profiles table
            const updateData: any = {
                full_name: formData.full_name.trim(),
                email: formData.email || null,
                phone: formData.phone || null,
                village: formData.village || null,
                sector: formData.sector || null,
                district: formData.district || null,
                province: formData.province || null,
                cell: formData.cell || null,
                national_id: formData.national_id || null,
                status: formData.status,
                gender: formData.gender || null,
                updated_at: new Date().toISOString(),
            };

            // Only include dob if it exists in the table (and has a value)
            if (formData.dob) {
                updateData.dob = formData.dob;
            }

            console.log('Updating parent with data:', updateData);

            const { error } = await supabase
                .from('profiles')
                .update(updateData)
                .eq('id', id);

            if (error) {
                console.error('Supabase error:', error);
                throw error;
            }

            toast.success('Parent updated successfully!', { id: toastId });
            navigate('/admin/parents');
        } catch (error: any) {
            console.error('Error updating parent:', error);

            // Show more specific error message
            let errorMessage = 'Failed to update parent';
            if (error.message) {
                errorMessage += `: ${error.message}`;
            }
            if (error.details) {
                errorMessage += ` (${error.details})`;
            }

            toast.error(errorMessage);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-96 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
            </div>
        );
    }

    const provinces = Object.keys(RWANDA_LOCATIONS);

    return (
        <div className="mx-auto max-w-4xl bg-slate-50/60 p-3 dark:bg-transparent sm:p-4 md:p-6 2xl:p-10">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate('/admin/parents')}
                        className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors dark:hover:bg-gray-800"
                    >
                        <BsArrowLeft size={20} />
                    </button>
                    <div>
                        <h2 className="text-xl font-bold text-black dark:text-white sm:text-2xl">Edit Parent</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Update parent information
                        </p>
                    </div>
                </div>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                    <button
                        onClick={() => navigate('/admin/parents')}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-stroke bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                        <BsX size={18} />
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={saving}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
                    >
                        <BsSave size={18} />
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Personal Information */}
                <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-6">
                    <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Personal Information</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Full Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                name="full_name"
                                value={formData.full_name}
                                onChange={handleChange}
                                required
                                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                                placeholder="Enter full name"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                National ID
                            </label>
                            <input
                                type="text"
                                name="national_id"
                                value={formData.national_id}
                                onChange={handleChange}
                                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                                placeholder="Enter national ID"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Gender
                            </label>
                            <select
                                name="gender"
                                value={formData.gender}
                                onChange={handleChange}
                                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                            >
                                <option value="">Select Gender</option>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="other">Other</option>
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Date of Birth
                            </label>
                            <input
                                type="date"
                                name="dob"
                                value={formData.dob}
                                onChange={handleChange}
                                className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Email
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                    <BsEnvelope size={16} />
                                </span>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="w-full rounded-lg border border-stroke bg-gray-50 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                                    placeholder="Enter email address"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Phone
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                    <BsTelephone size={16} />
                                </span>
                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    className="w-full rounded-lg border border-stroke bg-gray-50 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                                    placeholder="Enter phone number"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Location Information */}
                <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-6">
                    <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Location Information</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Province */}
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Province
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                    <BsGeoAlt size={16} />
                                </span>
                                <select
                                    name="province"
                                    value={formData.province}
                                    onChange={handleChange}
                                    className="w-full rounded-lg border border-stroke bg-gray-50 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                                >
                                    <option value="">Select Province</option>
                                    {provinces.map((province) => (
                                        <option key={province} value={province}>
                                            {province}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* District */}
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                District
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                    <BsBuildings size={16} />
                                </span>
                                <select
                                    name="district"
                                    value={formData.district}
                                    onChange={handleChange}
                                    disabled={!formData.province}
                                    className="w-full rounded-lg border border-stroke bg-gray-50 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                                >
                                    <option value="">Select District</option>
                                    {availableDistricts.map((district) => (
                                        <option key={district} value={district}>
                                            {district}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Sector */}
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Sector
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                    <BsBuildings size={16} />
                                </span>
                                <select
                                    name="sector"
                                    value={formData.sector}
                                    onChange={handleChange}
                                    disabled={!formData.district}
                                    className="w-full rounded-lg border border-stroke bg-gray-50 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                                >
                                    <option value="">Select Sector</option>
                                    {availableSectors.map((sector) => (
                                        <option key={sector} value={sector}>
                                            {sector}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Village */}
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Village
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                    <BsGeoAlt size={16} />
                                </span>
                                <input
                                    type="text"
                                    name="village"
                                    value={formData.village}
                                    onChange={handleChange}
                                    className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                                    placeholder="Enter village"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Status */}
                <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-6">
                    <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Status</h3>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Status
                        </label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                        >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                            <option value="pending">Pending</option>
                        </select>
                    </div>
                </div>

                {/* Form Actions */}
                <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={() => navigate('/admin/parents')}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-stroke bg-white px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                        <BsX size={18} />
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-white hover:bg-primary/90 transition-colors disabled:opacity-50"
                    >
                        <BsSave size={18} />
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default AdminParentEdit;