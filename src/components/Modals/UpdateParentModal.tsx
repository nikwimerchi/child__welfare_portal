/* src/components/Modals/UpdateParentModal.tsx */
import React, { useState, useEffect, useMemo } from 'react';
import {
    BsXLg,
    BsPerson,
    BsEnvelope,
    BsPhone,
    BsGeoAlt,
    BsHouseDoor,
    BsChevronDown,
    BsSave,
    BsTrash,
    BsExclamationCircle,
    BsCheckCircle,
    BsPersonCircle,
    BsArrowCounterclockwise,
    BsInfoCircle
} from 'react-icons/bs';
import { supabase } from '../../../utils/supabaseClient';
import { RWANDA_LOCATIONS } from '../../data/rwandaLocations';
import { toast } from 'react-hot-toast';
import { Parent } from '../../types';

export interface UpdateParentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    parent: Parent | null;
}

interface FormData {
    full_name: string;
    email: string;
    phone_number: string;
    national_id: string;
    province: string;
    district: string;
    sector: string;
    cell: string;
    village: string;
    status: string;
}

interface FormErrors {
    full_name?: string;
    email?: string;
    phone_number?: string;
    national_id?: string;
    province?: string;
    district?: string;
    sector?: string;
    village?: string;
    cell?: string;
    // status is intentionally omitted here because we never validate it
}

const UpdateParentModal: React.FC<UpdateParentModalProps> = ({
    isOpen,
    onClose,
    onSuccess,
    parent
}) => {
    const [loading, setLoading] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [selectedProvince, setSelectedProvince] = useState('');
    const [selectedDistrict, setSelectedDistrict] = useState('');
    const [touched, setTouched] = useState<Record<string, boolean>>({});
    const [childrenCount, setChildrenCount] = useState(0);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    const [formData, setFormData] = useState<FormData>({
        full_name: '',
        email: '',
        phone_number: '',
        national_id: '',
        province: '',
        district: '',
        sector: '',
        cell: '',
        village: '',
        status: 'active'
    });

    const [errors, setErrors] = useState<FormErrors>({});

    useEffect(() => {
        const fetchChildrenCount = async () => {
            if (parent && isOpen) {
                const { data, error } = await supabase
                    .from('children')
                    .select('id', { count: 'exact', head: true })
                    .eq('parent_id', parent.id);

                if (!error && data) {
                    setChildrenCount(data.length || 0);
                }
            }
        };

        fetchChildrenCount();
    }, [parent, isOpen]);

    useEffect(() => {
        if (parent && isOpen) {
            setFormData({
                full_name: parent.full_name || '',
                email: parent.email || '',
                phone_number: parent.phone_number || '',
                national_id: parent.national_id || '',
                province: parent.province || '',
                district: parent.district || '',
                sector: parent.sector || '',
                cell: parent.cell || '',
                village: parent.village || '',
                status: parent.status || 'active'
            });

            setSelectedProvince(parent.province || '');
            setSelectedDistrict(parent.district || '');
            setErrors({});
            setTouched({});
            setShowDeleteConfirm(false);
        }
    }, [parent, isOpen]);

    const provinces = useMemo(() => Object.keys(RWANDA_LOCATIONS), []);
    const districts = useMemo(() =>
        selectedProvince ? Object.keys(RWANDA_LOCATIONS[selectedProvince]) : [],
        [selectedProvince]
    );
    const sectors = useMemo(() =>
        (selectedProvince && selectedDistrict) ? RWANDA_LOCATIONS[selectedProvince][selectedDistrict] : [],
        [selectedProvince, selectedDistrict]
    );

    const validateField = (field: keyof FormData, value: string): string => {
        switch (field) {
            case 'full_name':
                if (!value.trim()) return 'Full name is required';
                if (value.trim().length < 2) return 'Name must be at least 2 characters';
                return '';
            case 'email':
                if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                    return 'Please enter a valid email address';
                }
                return '';
            case 'phone_number':
                if (value && !/^\+?[\d\s-]{10,}$/.test(value)) {
                    return 'Please enter a valid phone number';
                }
                return '';
            case 'national_id':
                if (value && value.length < 16) return 'National ID must be at least 16 characters';
                if (value && !/^\d+$/.test(value)) return 'National ID must contain only numbers';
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

    // Status is intentionally excluded here because it has no validation errors
    const fieldsToValidate: (keyof FormData)[] = [
        'full_name', 'province', 'district', 'sector', 'village',
        'national_id', 'phone_number', 'email', 'cell'
    ];

    const handleFieldChange = (field: keyof FormData, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        setTouched(prev => ({ ...prev, [field]: true }));

        if (fieldsToValidate.includes(field)) {
            const error = validateField(field, value);
            setErrors(prev => ({ ...prev, [field as keyof FormErrors]: error }));
        }
    };

    const handleBlur = (field: keyof FormData) => {
        setTouched(prev => ({ ...prev, [field]: true }));
        if (fieldsToValidate.includes(field)) {
            const error = validateField(field, formData[field]);
            setErrors(prev => ({ ...prev, [field as keyof FormErrors]: error }));
        }
    };

    const validateForm = (): boolean => {
        const newErrors: FormErrors = {};
        let isValid = true;

        const requiredFields: (keyof FormData)[] = [
            'full_name', 'province', 'district', 'sector', 'village'
        ];

        requiredFields.forEach(field => {
            const error = validateField(field, formData[field]);
            if (error) {
                newErrors[field as keyof FormErrors] = error;
                isValid = false;
            }
        });

        if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = 'Please enter a valid email address';
            isValid = false;
        }

        if (formData.phone_number && !/^\+?[\d\s-]{10,}$/.test(formData.phone_number)) {
            newErrors.phone_number = 'Please enter a valid phone number';
            isValid = false;
        }

        if (formData.national_id && formData.national_id.length !== 16) {
            newErrors.national_id = 'National ID must be 16 digits';
            isValid = false;
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!parent) {
            toast.error('No parent selected for update');
            return;
        }

        if (!validateForm()) {
            toast.error('Please fix all errors before submitting');
            return;
        }

        setLoading(true);
        const loadingToast = toast.loading('Updating parent information...');

        try {
            const updateData = {
                full_name: formData.full_name.trim(),
                email: formData.email.trim() || null,
                phone_number: formData.phone_number.trim() || null,
                national_id: formData.national_id.trim() || null,
                province: formData.province,
                district: formData.district,
                sector: formData.sector,
                cell: formData.cell.trim() || null,
                village: formData.village.trim(),
                status: formData.status,
                updated_at: new Date().toISOString()
            };

            const { error } = await supabase
                .from('profiles')
                .update(updateData)
                .eq('id', parent.id);

            if (error) throw error;

            toast.success('Parent information updated successfully!', { id: loadingToast });
            onSuccess();
            onClose();

        } catch (error: any) {
            console.error('Update error:', error);
            toast.error(error.message || 'Failed to update parent', { id: loadingToast });
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!parent) return;

        if (!showDeleteConfirm) {
            setShowDeleteConfirm(true);
            return;
        }

        const childMessage = childrenCount > 0
            ? `This parent has ${childrenCount} child record(s). Deleting will also remove all associated child records.`
            : '';

        const message = `Are you sure you want to delete "${parent.full_name}"? ${childMessage} This action cannot be undone.`;

        if (!window.confirm(message)) {
            setShowDeleteConfirm(false);
            return;
        }

        setIsDeleting(true);
        const loadingToast = toast.loading('Deleting parent...');

        try {
            if (childrenCount > 0) {
                const { error: childrenError } = await supabase
                    .from('children')
                    .delete()
                    .eq('parent_id', parent.id);

                if (childrenError) throw childrenError;
            }

            const { error } = await supabase
                .from('profiles')
                .delete()
                .eq('id', parent.id);

            if (error) throw error;

            toast.success(`Parent "${parent.full_name}" deleted successfully!`, { id: loadingToast });
            onSuccess();
            onClose();

        } catch (error: any) {
            console.error('Delete error:', error);
            toast.error(error.message || 'Failed to delete parent', { id: loadingToast });
        } finally {
            setIsDeleting(false);
            setShowDeleteConfirm(false);
        }
    };

    const handleClose = () => {
        if (!loading && !isDeleting) {
            setShowDeleteConfirm(false);
            onClose();
        }
    };

    if (!isOpen || !parent) return null;

    const getFieldClass = (field: keyof FormData) => {
        // We know 'status' isn't part of FormErrors, so we cast only for fields that are.
        const hasError = errors[field as keyof FormErrors] && touched[field];
        return hasError
            ? 'border-danger focus:border-danger dark:border-danger'
            : 'border-stroke focus:border-primary dark:border-strokedark';
    };

    // 🛑 FIX: We create a specific function for the status dropdown to bypass the type conflict entirely
    const getStatusClass = () => {
        return 'border-stroke focus:border-primary dark:border-strokedark';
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
                            <h3 className="text-lg font-bold text-black dark:text-white sm:text-xl">Edit Parent</h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Updating: {parent.full_name}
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
                    {childrenCount > 0 && (
                        <div className="mb-4 rounded-lg bg-warning/10 border border-warning/20 p-3 flex items-start gap-2 sm:p-4">
                            <BsInfoCircle className="text-warning shrink-0 mt-0.5" size={18} />
                            <div>
                                <p className="text-sm font-medium text-warning">This parent has {childrenCount} child record(s)</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    Editing parent information will not affect child records.
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                                Full Name <span className="text-danger">*</span>
                            </label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                    <BsPerson size={18} />
                                </span>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g., John Doe"
                                    className={`w-full rounded-lg border-[1.5px] ${getFieldClass('full_name')} bg-transparent py-3 pl-11 pr-4 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all`}
                                    value={formData.full_name}
                                    onChange={(e) => handleFieldChange('full_name', e.target.value)}
                                    onBlur={() => handleBlur('full_name')}
                                    disabled={loading || isDeleting}
                                />
                            </div>
                            {errors.full_name && touched.full_name && (
                                <p className="mt-1.5 text-xs text-danger flex items-center gap-1">
                                    <BsExclamationCircle size={12} />
                                    {errors.full_name}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                                Email <span className="text-gray-400 text-xs">(Optional)</span>
                            </label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                    <BsEnvelope size={18} />
                                </span>
                                <input
                                    type="email"
                                    placeholder="e.g., parent@example.com"
                                    className={`w-full rounded-lg border-[1.5px] ${getFieldClass('email')} bg-transparent py-3 pl-11 pr-4 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all`}
                                    value={formData.email}
                                    onChange={(e) => handleFieldChange('email', e.target.value)}
                                    onBlur={() => handleBlur('email')}
                                    disabled={loading || isDeleting}
                                />
                            </div>
                            {errors.email && touched.email && (
                                <p className="mt-1.5 text-xs text-danger flex items-center gap-1">
                                    <BsExclamationCircle size={12} />
                                    {errors.email}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                                Phone Number <span className="text-gray-400 text-xs">(Optional)</span>
                            </label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                    <BsPhone size={18} />
                                </span>
                                <input
                                    type="tel"
                                    placeholder="e.g., +250 788 123 456"
                                    className={`w-full rounded-lg border-[1.5px] ${getFieldClass('phone_number')} bg-transparent py-3 pl-11 pr-4 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all`}
                                    value={formData.phone_number}
                                    onChange={(e) => handleFieldChange('phone_number', e.target.value)}
                                    onBlur={() => handleBlur('phone_number')}
                                    disabled={loading || isDeleting}
                                />
                            </div>
                            {errors.phone_number && touched.phone_number && (
                                <p className="mt-1.5 text-xs text-danger flex items-center gap-1">
                                    <BsExclamationCircle size={12} />
                                    {errors.phone_number}
                                </p>
                            )}
                        </div>

                        <div className="sm:col-span-2">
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

                        <div className="sm:col-span-2">
                            <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                                Status <span className="text-danger">*</span>
                            </label>
                            <div className="relative">
                                <select
                                    required
                                    // ✅ FIX: We call getStatusClass() here instead of generic getFieldClass('status')
                                    className={`w-full appearance-none rounded-lg border-[1.5px] ${getStatusClass()} bg-transparent py-3 px-4 pr-10 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white transition-all dark:border-strokedark`}
                                    value={formData.status}
                                    onChange={(e) => handleFieldChange('status', e.target.value)}
                                    disabled={loading || isDeleting}
                                >
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                    <BsChevronDown size={16} />
                                </div>
                            </div>
                        </div>

                        <div className="sm:col-span-2 border-t border-stroke dark:border-strokedark pt-4 sm:pt-6 mt-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-4 sm:mb-6">
                                <h4 className="text-sm font-bold flex items-center gap-2 text-black dark:text-white sm:text-md">
                                    <BsGeoAlt className="text-primary" /> Location Information
                                </h4>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedProvince('');
                                        setSelectedDistrict('');
                                        setFormData(prev => ({
                                            ...prev,
                                            province: '',
                                            district: '',
                                            sector: '',
                                            cell: '',
                                            village: ''
                                        }));
                                    }}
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
                                    Update Parent
                                </>
                            )}
                        </button>
                    </div>

                    <div className="mt-4 text-center">
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={loading || isDeleting}
                            className={`text-sm transition-colors flex items-center justify-center gap-1.5 mx-auto disabled:opacity-50 disabled:cursor-not-allowed ${showDeleteConfirm
                                ? 'text-danger hover:text-danger/80'
                                : 'text-gray-400 hover:text-danger'
                                }`}
                        >
                            {isDeleting ? (
                                <>
                                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-danger border-t-transparent"></div>
                                    Deleting...
                                </>
                            ) : showDeleteConfirm ? (
                                <>
                                    <BsExclamationCircle size={14} />
                                    Click again to confirm delete
                                </>
                            ) : (
                                <>
                                    <BsTrash size={14} />
                                    Delete this parent
                                </>
                            )}
                        </button>
                        {childrenCount > 0 && showDeleteConfirm && (
                            <p className="mt-1 text-xs text-warning">
                                ⚠️ This will also delete {childrenCount} child record(s)
                            </p>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
};

export default UpdateParentModal;