/* src/components/Modals/UpdateChildModal.tsx */
import React, { useState, useEffect, useMemo } from 'react';
import {
    BsXLg,
    BsCalendar3,
    BsSearch,
    BsGeoAlt,
    BsArrowCounterclockwise,
    BsHouseDoor,
    BsChevronDown,
    BsPerson,
    BsEnvelope,
    BsPhone,
    BsPersonCircle,
    BsCheckCircle,
    BsExclamationCircle,
    BsSave,
    BsTrash
} from 'react-icons/bs';
import { supabase } from '../../../utils/supabaseClient';
import { RWANDA_LOCATIONS } from '../../data/rwandaLocations';
import { toast } from 'react-hot-toast';
import { Child } from '../../types';

export interface UpdateChildModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    child: Child | null;
}

interface Parent {
    id: string;
    full_name: string;
    email?: string;
    phone_number?: string;
    province?: string;
    district?: string;
    sector?: string;
    cell?: string;
    village?: string;
}

interface FormData {
    parent_id: string;
    first_name: string;
    middle_name: string;
    last_name: string;
    dob: string;
    sex: string;
    province: string;
    district: string;
    sector: string;
    cell: string;
    village: string;
    national_id: string;
    phone_number: string;
    email: string;
}

interface FormErrors {
    parent_id?: string;
    first_name?: string;
    last_name?: string;
    dob?: string;
    province?: string;
    district?: string;
    sector?: string;
    village?: string;
    national_id?: string;
    phone_number?: string;
    email?: string;
    cell?: string;
    middle_name?: string;
    sex?: string;
}

const UpdateChildModal: React.FC<UpdateChildModalProps> = ({ isOpen, onClose, onSuccess, child }) => {
    const [loading, setLoading] = useState(false);
    const [parents, setParents] = useState<Parent[]>([]);
    const [searchParentTerm, setSearchParentTerm] = useState('');
    const [selectedProvince, setSelectedProvince] = useState('');
    const [selectedDistrict, setSelectedDistrict] = useState('');
    const [touched, setTouched] = useState<Record<string, boolean>>({});
    const [showParentDropdown, setShowParentDropdown] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const [formData, setFormData] = useState<FormData>({
        parent_id: '',
        first_name: '',
        middle_name: '',
        last_name: '',
        dob: '',
        sex: 'Male',
        province: '',
        district: '',
        sector: '',
        cell: '',
        village: '',
        national_id: '',
        phone_number: '',
        email: '',
    });

    const [errors, setErrors] = useState<FormErrors>({});

    const today = new Date().toISOString().split('T')[0];

    useEffect(() => {
        const fetchParents = async () => {
            const { data, error } = await supabase
                .from('profiles')
                .select('id, full_name, email, phone_number, province, district, sector, cell, village')
                .eq('role', 'parent')
                .order('full_name');

            if (!error && data) {
                setParents(data);
            }
        };

        if (isOpen) {
            fetchParents();

            if (child) {
                setFormData({
                    parent_id: child.parent_id || '',
                    first_name: child.first_name || '',
                    middle_name: child.middle_name || '',
                    last_name: child.last_name || '',
                    dob: child.dob || '',
                    sex: child.sex || 'Male',
                    province: child.province || '',
                    district: child.district || '',
                    sector: child.sector || '',
                    cell: child.cell || '',
                    village: child.village || '',
                    national_id: child.national_id || '',
                    phone_number: child.phone_number || '',
                    email: child.email || '',
                });

                setSelectedProvince(child.province || '');
                setSelectedDistrict(child.district || '');

                if (child.parent_id) {
                    const parent = parents.find(p => p.id === child.parent_id);
                    if (parent) {
                        setSearchParentTerm(parent.full_name || '');
                    }
                }
            }

            setErrors({});
            setTouched({});
        }
    }, [isOpen, child, parents]);

    const filteredParents = useMemo(() => {
        if (!searchParentTerm) return parents;
        const term = searchParentTerm.toLowerCase();
        return parents.filter(p =>
            p.full_name?.toLowerCase().includes(term) ||
            p.email?.toLowerCase().includes(term) ||
            p.phone_number?.includes(term)
        );
    }, [parents, searchParentTerm]);

    const provinces = useMemo(() => Object.keys(RWANDA_LOCATIONS), []);
    const districts = useMemo(() =>
        selectedProvince ? Object.keys(RWANDA_LOCATIONS[selectedProvince]) : [],
        [selectedProvince]
    );
    const sectors = useMemo(() =>
        (selectedProvince && selectedDistrict) ? RWANDA_LOCATIONS[selectedProvince][selectedDistrict] : [],
        [selectedProvince, selectedDistrict]
    );

    const handleParentSelect = (parentId: string) => {
        const parent = parents.find(p => p.id === parentId);

        if (parent) {
            setSelectedProvince(parent.province || '');
            setSelectedDistrict(parent.district || '');

            setFormData(prev => ({
                ...prev,
                parent_id: parentId,
                province: parent.province || '',
                district: parent.district || '',
                sector: parent.sector || '',
                cell: parent.cell || '',
                village: parent.village || ''
            }));
            setShowParentDropdown(false);
            setSearchParentTerm(parent.full_name || '');
            setErrors(prev => ({ ...prev, parent_id: undefined }));
        }
    };

    const handleResetLocation = () => {
        setSelectedProvince('');
        setSelectedDistrict('');
        setFormData(prev => ({
            ...prev, province: '', district: '', sector: '', cell: '', village: ''
        }));
    };

    const validateField = (field: keyof FormData, value: string): string => {
        switch (field) {
            case 'first_name':
                if (!value.trim()) return 'First name is required';
                if (value.trim().length < 2) return 'First name must be at least 2 characters';
                return '';
            case 'last_name':
                if (!value.trim()) return 'Last name is required';
                if (value.trim().length < 2) return 'Last name must be at least 2 characters';
                return '';
            case 'dob':
                if (!value) return 'Date of birth is required';
                const birthDate = new Date(value);
                const age = new Date().getFullYear() - birthDate.getFullYear();
                if (age > 18) return 'Child must be under 18 years old';
                if (age < 0) return 'Invalid date of birth';
                return '';
            case 'national_id':
                if (value && value.length < 16) return 'National ID must be at least 16 characters';
                if (value && !/^\d+$/.test(value)) return 'National ID must contain only numbers';
                return '';
            case 'phone_number':
                if (value && !/^\+?[\d\s-]{10,}$/.test(value)) return 'Please enter a valid phone number';
                return '';
            case 'email':
                if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Please enter a valid email address';
                return '';
            case 'province':
                if (!value) return 'Province is required';
                return '';
            case 'district':
                if (!value) return 'District is required';
                return '';
            case 'sector':
                if (!value) return 'Sector is required';
                return '';
            case 'village':
                if (!value.trim()) return 'Village is required';
                return '';
            default:
                return '';
        }
    };

    const fieldsToValidate: (keyof FormData)[] = [
        'parent_id', 'first_name', 'last_name', 'dob',
        'province', 'district', 'sector', 'village',
        'national_id', 'phone_number', 'email'
    ];

    const handleFieldChange = (field: keyof FormData, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        setTouched(prev => ({ ...prev, [field]: true }));

        if (fieldsToValidate.includes(field)) {
            const error = validateField(field, value);
            setErrors(prev => ({ ...prev, [field]: error }));
        }
    };

    const handleBlur = (field: keyof FormData) => {
        setTouched(prev => ({ ...prev, [field]: true }));
        if (fieldsToValidate.includes(field)) {
            const error = validateField(field, formData[field]);
            setErrors(prev => ({ ...prev, [field]: error }));
        }
    };

    const validateForm = (): boolean => {
        const newErrors: FormErrors = {};
        let isValid = true;

        const requiredFields: (keyof FormData)[] = [
            'parent_id', 'first_name', 'last_name', 'dob',
            'province', 'district', 'sector', 'village'
        ];

        requiredFields.forEach(field => {
            const error = validateField(field, formData[field]);
            if (error) {
                newErrors[field] = error;
                isValid = false;
            }
        });

        if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = 'Please enter a valid email address';
            isValid = false;
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!child) {
            toast.error('No child selected for update');
            return;
        }

        if (!validateForm()) {
            toast.error('Please fix all errors before submitting');
            return;
        }

        setLoading(true);
        const loadingToast = toast.loading('Updating child record...');

        try {
            const updateData = {
                parent_id: formData.parent_id,
                first_name: formData.first_name.trim(),
                middle_name: formData.middle_name.trim() || null,
                last_name: formData.last_name.trim(),
                dob: formData.dob,
                sex: formData.sex,
                province: formData.province,
                district: formData.district,
                sector: formData.sector,
                cell: formData.cell.trim() || null,
                village: formData.village.trim(),
                national_id: formData.national_id.trim() || null,
                phone_number: formData.phone_number.trim() || null,
                email: formData.email.trim() || null,
                updated_at: new Date().toISOString(),
            };

            const { error } = await supabase
                .from('children')
                .update(updateData)
                .eq('id', child.id);

            if (error) throw error;

            toast.success('Child record updated successfully!', { id: loadingToast });
            onSuccess();
            onClose();

        } catch (error: any) {
            console.error('Update error:', error);
            toast.error(error.message || 'Failed to update child record', { id: loadingToast });
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!child) return;

        if (window.confirm(`Are you sure you want to delete "${child.first_name} ${child.last_name}"? This action cannot be undone.`)) {
            setIsDeleting(true);
            const loadingToast = toast.loading('Deleting child record...');

            try {
                await supabase.from('measurements').delete().eq('child_id', child.id);

                const { error } = await supabase.from('children').delete().eq('id', child.id);

                if (error) throw error;

                toast.success('Child record deleted successfully!', { id: loadingToast });
                onSuccess();
                onClose();

            } catch (error: any) {
                console.error('Delete error:', error);
                toast.error(error.message || 'Failed to delete child record', { id: loadingToast });
            } finally {
                setIsDeleting(false);
            }
        }
    };

    const handleClose = () => {
        if (!loading && !isDeleting) {
            onClose();
        }
    };

    if (!isOpen || !child) return null;

    const getFieldClass = (field: keyof FormData) => {
        const hasError = errors[field] && touched[field];
        return hasError
            ? 'border-danger focus:border-danger dark:border-danger'
            : 'border-stroke focus:border-primary dark:border-strokedark';
    };

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4">
            <div className="w-full max-w-3xl max-h-[95vh] overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-boxdark border border-stroke dark:border-strokedark">
                <div className="flex items-center justify-between border-b border-stroke bg-[#F9FAFB] px-4 py-4 dark:border-strokedark dark:bg-[#24303F] sm:px-8 sm:py-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <BsPersonCircle size={20} />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-black dark:text-white sm:text-xl">Edit Child Record</h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Updating: {child.first_name} {child.last_name}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={handleClose}
                        className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-all dark:hover:bg-gray-800"
                        disabled={loading || isDeleting}
                    >
                        <BsXLg size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="max-h-[calc(95vh-80px)] overflow-y-auto p-4 sm:p-8 custom-scrollbar">
                    <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-3">
                        <div className="sm:col-span-3">
                            <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                                Head of Family <span className="text-danger">*</span>
                            </label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                    <BsSearch size={18} />
                                </span>
                                <input
                                    type="text"
                                    placeholder="Search or select parent..."
                                    className={`w-full rounded-lg border-[1.5px] ${getFieldClass('parent_id')} bg-transparent py-3 pl-11 pr-10 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all`}
                                    value={searchParentTerm}
                                    onChange={(e) => {
                                        setSearchParentTerm(e.target.value);
                                        setShowParentDropdown(true);
                                        if (e.target.value === '') {
                                            setFormData(prev => ({ ...prev, parent_id: '' }));
                                        }
                                    }}
                                    onFocus={() => setShowParentDropdown(true)}
                                    onBlur={() => {
                                        setTimeout(() => setShowParentDropdown(false), 200);
                                        setTouched(prev => ({ ...prev, parent_id: true }));
                                    }}
                                    disabled={loading || isDeleting}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowParentDropdown(!showParentDropdown)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary transition-colors"
                                >
                                    <BsChevronDown className={`transition-transform ${showParentDropdown ? 'rotate-180' : ''}`} />
                                </button>

                                {showParentDropdown && filteredParents.length > 0 && (
                                    <div className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-stroke bg-white shadow-lg dark:border-strokedark dark:bg-boxdark custom-scrollbar">
                                        {filteredParents.map((parent) => (
                                            <button
                                                key={parent.id}
                                                type="button"
                                                className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors border-b border-stroke last:border-0 dark:border-strokedark"
                                                onClick={() => handleParentSelect(parent.id)}
                                            >
                                                <BsPerson className="text-primary shrink-0" size={16} />
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate font-medium text-black dark:text-white">{parent.full_name}</p>
                                                    {parent.phone_number && (
                                                        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                                                            <BsPhone className="inline mr-1" size={10} />
                                                            {parent.phone_number}
                                                        </p>
                                                    )}
                                                </div>
                                                {parent.email && (
                                                    <BsEnvelope className="text-gray-400 shrink-0" size={14} />
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            {errors.parent_id && touched.parent_id && (
                                <p className="mt-1.5 text-xs text-danger flex items-center gap-1">
                                    <BsExclamationCircle size={12} />
                                    {errors.parent_id}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                                First Name <span className="text-danger">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="e.g., Jean"
                                className={`w-full rounded-lg border-[1.5px] ${getFieldClass('first_name')} bg-transparent py-3 px-4 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all`}
                                value={formData.first_name}
                                onChange={(e) => handleFieldChange('first_name', e.target.value)}
                                onBlur={() => handleBlur('first_name')}
                                disabled={loading || isDeleting}
                            />
                            {errors.first_name && touched.first_name && (
                                <p className="mt-1.5 text-xs text-danger flex items-center gap-1">
                                    <BsExclamationCircle size={12} />
                                    {errors.first_name}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                                Middle Name <span className="text-gray-400 text-xs">(Optional)</span>
                            </label>
                            <input
                                type="text"
                                placeholder="e.g., Pierre"
                                className="w-full rounded-lg border-[1.5px] border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all dark:border-strokedark"
                                value={formData.middle_name}
                                onChange={(e) => handleFieldChange('middle_name', e.target.value)}
                                disabled={loading || isDeleting}
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                                Last Name <span className="text-danger">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="e.g., Habimana"
                                className={`w-full rounded-lg border-[1.5px] ${getFieldClass('last_name')} bg-transparent py-3 px-4 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all`}
                                value={formData.last_name}
                                onChange={(e) => handleFieldChange('last_name', e.target.value)}
                                onBlur={() => handleBlur('last_name')}
                                disabled={loading || isDeleting}
                            />
                            {errors.last_name && touched.last_name && (
                                <p className="mt-1.5 text-xs text-danger flex items-center gap-1">
                                    <BsExclamationCircle size={12} />
                                    {errors.last_name}
                                </p>
                            )}
                        </div>

                        <div className="sm:col-span-2">
                            <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                                Date of Birth <span className="text-danger">*</span>
                            </label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                    <BsCalendar3 size={18} />
                                </span>
                                <input
                                    type="date"
                                    required
                                    max={today}
                                    className={`w-full rounded-lg border-[1.5px] ${getFieldClass('dob')} bg-transparent py-3 pl-11 pr-4 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all`}
                                    value={formData.dob}
                                    onChange={(e) => handleFieldChange('dob', e.target.value)}
                                    onBlur={() => handleBlur('dob')}
                                    disabled={loading || isDeleting}
                                />
                            </div>
                            {errors.dob && touched.dob && (
                                <p className="mt-1.5 text-xs text-danger flex items-center gap-1">
                                    <BsExclamationCircle size={12} />
                                    {errors.dob}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                                Sex <span className="text-danger">*</span>
                            </label>
                            <div className="relative">
                                <select
                                    required
                                    className="w-full appearance-none rounded-lg border-[1.5px] border-stroke bg-transparent py-3 px-4 pr-10 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all dark:border-strokedark"
                                    value={formData.sex}
                                    onChange={(e) => handleFieldChange('sex', e.target.value)}
                                    disabled={loading || isDeleting}
                                >
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                    <BsChevronDown size={16} />
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                                National ID <span className="text-gray-400 text-xs">(Optional)</span>
                            </label>
                            <input
                                type="text"
                                placeholder="e.g., 1234567890123456"
                                className={`w-full rounded-lg border-[1.5px] ${getFieldClass('national_id')} bg-transparent py-3 px-4 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all`}
                                value={formData.national_id}
                                onChange={(e) => handleFieldChange('national_id', e.target.value)}
                                onBlur={() => handleBlur('national_id')}
                                disabled={loading || isDeleting}
                                maxLength={16}
                            />
                            {errors.national_id && touched.national_id && (
                                <p className="mt-1.5 text-xs text-danger flex items-center gap-1">
                                    <BsExclamationCircle size={12} />
                                    {errors.national_id}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                                Phone Number <span className="text-gray-400 text-xs">(Optional)</span>
                            </label>
                            <input
                                type="tel"
                                placeholder="e.g., +250 788 123 456"
                                className={`w-full rounded-lg border-[1.5px] ${getFieldClass('phone_number')} bg-transparent py-3 px-4 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all`}
                                value={formData.phone_number}
                                onChange={(e) => handleFieldChange('phone_number', e.target.value)}
                                onBlur={() => handleBlur('phone_number')}
                                disabled={loading || isDeleting}
                            />
                            {errors.phone_number && touched.phone_number && (
                                <p className="mt-1.5 text-xs text-danger flex items-center gap-1">
                                    <BsExclamationCircle size={12} />
                                    {errors.phone_number}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                                Email <span className="text-gray-400 text-xs">(Optional)</span>
                            </label>
                            <input
                                type="email"
                                placeholder="e.g., child@example.com"
                                className={`w-full rounded-lg border-[1.5px] ${getFieldClass('email')} bg-transparent py-3 px-4 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all`}
                                value={formData.email}
                                onChange={(e) => handleFieldChange('email', e.target.value)}
                                onBlur={() => handleBlur('email')}
                                disabled={loading || isDeleting}
                            />
                            {errors.email && touched.email && (
                                <p className="mt-1.5 text-xs text-danger flex items-center gap-1">
                                    <BsExclamationCircle size={12} />
                                    {errors.email}
                                </p>
                            )}
                        </div>

                        <div className="sm:col-span-3 border-t border-stroke dark:border-strokedark pt-4 sm:pt-6 mt-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-4 sm:mb-6">
                                <h4 className="text-sm font-bold flex items-center gap-2 text-black dark:text-white sm:text-md">
                                    <BsGeoAlt className="text-primary" /> Family Residence
                                </h4>
                                <button
                                    type="button"
                                    onClick={handleResetLocation}
                                    className="text-xs flex items-center gap-1 text-primary hover:underline transition-all"
                                    disabled={loading || isDeleting}
                                >
                                    <BsArrowCounterclockwise /> Reset Location
                                </button>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                        Province <span className="text-danger">*</span>
                                    </label>
                                    <div className="relative">
                                        <select
                                            required
                                            value={selectedProvince}
                                            className={`w-full appearance-none rounded-lg border-[1.5px] ${getFieldClass('province')} bg-transparent py-2.5 px-4 pr-10 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all`}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                setSelectedProvince(val);
                                                setSelectedDistrict('');
                                                setFormData(prev => ({
                                                    ...prev,
                                                    province: val,
                                                    district: '',
                                                    sector: '',
                                                    cell: '',
                                                    village: ''
                                                }));
                                                setTouched(prev => ({ ...prev, province: true }));
                                                setErrors(prev => ({ ...prev, province: '' }));
                                            }}
                                            onBlur={() => handleBlur('province')}
                                            disabled={loading || isDeleting}
                                        >
                                            <option value="">Select Province</option>
                                            {provinces.map(p => (
                                                <option key={p} value={p} className="bg-white dark:bg-boxdark">{p}</option>
                                            ))}
                                        </select>
                                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                            <BsChevronDown size={14} />
                                        </div>
                                    </div>
                                    {errors.province && touched.province && (
                                        <p className="mt-1 text-xs text-danger flex items-center gap-1">
                                            <BsExclamationCircle size={12} />
                                            {errors.province}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                        District <span className="text-danger">*</span>
                                    </label>
                                    <div className="relative">
                                        <select
                                            required
                                            value={selectedDistrict}
                                            disabled={!selectedProvince || loading || isDeleting}
                                            className={`w-full appearance-none rounded-lg border-[1.5px] ${getFieldClass('district')} bg-transparent py-2.5 px-4 pr-10 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed`}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                setSelectedDistrict(val);
                                                setFormData(prev => ({ ...prev, district: val, sector: '', cell: '', village: '' }));
                                                setTouched(prev => ({ ...prev, district: true }));
                                                setErrors(prev => ({ ...prev, district: '' }));
                                            }}
                                            onBlur={() => handleBlur('district')}
                                        >
                                            <option value="">Select District</option>
                                            {districts.map(d => (
                                                <option key={d} value={d} className="bg-white dark:bg-boxdark">{d}</option>
                                            ))}
                                        </select>
                                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                            <BsChevronDown size={14} />
                                        </div>
                                    </div>
                                    {errors.district && touched.district && (
                                        <p className="mt-1 text-xs text-danger flex items-center gap-1">
                                            <BsExclamationCircle size={12} />
                                            {errors.district}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                        Sector <span className="text-danger">*</span>
                                    </label>
                                    <div className="relative">
                                        <select
                                            required
                                            value={formData.sector}
                                            disabled={!selectedDistrict || loading || isDeleting}
                                            className={`w-full appearance-none rounded-lg border-[1.5px] ${getFieldClass('sector')} bg-transparent py-2.5 px-4 pr-10 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed`}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                setFormData(prev => ({ ...prev, sector: val, cell: '', village: '' }));
                                                setTouched(prev => ({ ...prev, sector: true }));
                                                setErrors(prev => ({ ...prev, sector: '' }));
                                            }}
                                            onBlur={() => handleBlur('sector')}
                                        >
                                            <option value="">Select Sector</option>
                                            {sectors.map(s => (
                                                <option key={s} value={s} className="bg-white dark:bg-boxdark">{s}</option>
                                            ))}
                                        </select>
                                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                            <BsChevronDown size={14} />
                                        </div>
                                    </div>
                                    {errors.sector && touched.sector && (
                                        <p className="mt-1 text-xs text-danger flex items-center gap-1">
                                            <BsExclamationCircle size={12} />
                                            {errors.sector}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                        Cell <span className="text-gray-400">(Optional)</span>
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Cell name"
                                        className="w-full rounded-lg border-[1.5px] border-stroke bg-transparent py-2.5 px-4 outline-none focus:border-primary dark:border-strokedark dark:bg-form-input text-black dark:text-white transition-all"
                                        value={formData.cell}
                                        onChange={(e) => handleFieldChange('cell', e.target.value)}
                                        disabled={loading || isDeleting}
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                        Village / Umudugudu <span className="text-danger">*</span>
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                            <BsHouseDoor size={16} />
                                        </span>
                                        <input
                                            type="text"
                                            required
                                            placeholder="Village name"
                                            className={`w-full rounded-lg border-[1.5px] ${getFieldClass('village')} bg-transparent py-2.5 pl-11 pr-4 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all`}
                                            value={formData.village}
                                            onChange={(e) => handleFieldChange('village', e.target.value)}
                                            onBlur={() => handleBlur('village')}
                                            disabled={loading || isDeleting}
                                        />
                                    </div>
                                    {errors.village && touched.village && (
                                        <p className="mt-1 text-xs text-danger flex items-center gap-1">
                                            <BsExclamationCircle size={12} />
                                            {errors.village}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:mt-8 sm:gap-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="flex-1 rounded-lg border border-stroke bg-white py-3.5 font-bold text-black hover:bg-gray-50 transition-all dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-gray-800 sm:py-4"
                            disabled={loading || isDeleting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading || isDeleting}
                            className="flex-1 rounded-lg bg-primary py-3.5 font-bold text-white shadow-lg hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed sm:py-4"
                        >
                            {loading ? (
                                <>
                                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <BsSave size={20} />
                                    Update Child
                                </>
                            )}
                        </button>
                    </div>

                    <div className="mt-4 text-center">
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={loading || isDeleting}
                            className="text-sm text-danger hover:text-danger/80 transition-colors flex items-center justify-center gap-1.5 mx-auto disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isDeleting ? (
                                <>
                                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-danger border-t-transparent"></div>
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <BsTrash size={14} />
                                    Delete this child record
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default UpdateChildModal;