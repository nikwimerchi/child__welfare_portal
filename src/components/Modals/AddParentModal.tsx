import React, { useState, useEffect, useMemo } from 'react';
import { BsXLg, BsPerson, BsHouseDoor, BsCardText, BsTelephone, BsGeoAlt, BsCheck2Circle, BsEnvelope, BsLock, BsChevronDown, BsArrowCounterclockwise } from 'react-icons/bs';
import { supabase } from '../../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { z } from 'zod';
import { RWANDA_LOCATIONS } from '../../data/rwandaLocations';

const parentSchema = z.object({
    full_name: z.string().min(3, "Full name must be at least 3 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters").optional().or(z.literal('')),
    national_id: z.string().length(16, "National ID must be 16 digits").regex(/^\d+$/, "Numbers only"),
    phone_number: z.string().regex(/^(07[2389])\d{7}$/, "Invalid Rwandan format"),
    province: z.string().min(1, "Province is required"),
    district: z.string().min(1, "District is required"),
    sector: z.string().min(1, "Sector is required"),
    cell: z.string().min(1, "Cell is required"),
    village: z.string().min(1, "Village is required"),
});

interface AddParentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    initialData?: any;
}

const AddParentModal = ({ isOpen, onClose, onSuccess, initialData }: AddParentModalProps) => {
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const isEditMode = !!initialData;

    // Location State
    const [selectedProvince, setSelectedProvince] = useState('');
    const [selectedDistrict, setSelectedDistrict] = useState('');

    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        password: '',
        national_id: '',
        phone_number: '',
        province: '',
        district: '',
        sector: '',
        cell: '',
        village: '',
    });

    // --- Geographical Memoization ---
    const provinces = useMemo(() => Object.keys(RWANDA_LOCATIONS), []);
    const districts = useMemo(() => selectedProvince ? Object.keys(RWANDA_LOCATIONS[selectedProvince]) : [], [selectedProvince]);
    const sectors = useMemo(() => (selectedProvince && selectedDistrict) ? RWANDA_LOCATIONS[selectedProvince][selectedDistrict] : [], [selectedProvince, selectedDistrict]);

    useEffect(() => {
        if (isOpen) {
            if (initialData) {
                setFormData({
                    full_name: initialData.full_name || '',
                    email: initialData.email || '',
                    password: '',
                    national_id: initialData.national_id || '',
                    phone_number: initialData.phone_number || '',
                    province: initialData.province || '',
                    district: initialData.district || '',
                    sector: initialData.sector || '',
                    cell: initialData.cell || '',
                    village: initialData.village || '',
                });
                setSelectedProvince(initialData.province || '');
                setSelectedDistrict(initialData.district || '');
            } else {
                setFormData({
                    full_name: '', email: '', password: '', national_id: '', phone_number: '',
                    province: '', district: '', sector: '', cell: '', village: ''
                });
                setSelectedProvince('');
                setSelectedDistrict('');
            }
            setErrors({});
        }
    }, [initialData, isOpen]);

    const handleResetLocation = () => {
        setSelectedProvince('');
        setSelectedDistrict('');
        setFormData(prev => ({ ...prev, province: '', district: '', sector: '', cell: '', village: '' }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});

        const validation = parentSchema.safeParse(formData);
        if (!validation.success) {
            const fieldErrors: Record<string, string> = {};
            validation.error.issues.forEach((issue) => {
                fieldErrors[issue.path[0] as string] = issue.message;
            });
            if (isEditMode) delete fieldErrors.password;
            if (Object.keys(fieldErrors).length > 0) {
                setErrors(fieldErrors);
                return;
            }
        }

        setLoading(true);
        const loadToast = toast.loading(`${isEditMode ? 'Updating' : 'Registering'} parent...`);

        try {
            let userId = initialData?.id;

            if (!isEditMode) {
                const { data: authData, error: authError } = await supabase.auth.signUp({
                    email: formData.email,
                    password: formData.password,
                    options: { data: { full_name: formData.full_name, role: 'parent' } }
                });
                if (authError) throw authError;
                userId = authData.user?.id;
            }

            const { error: profileError } = await supabase
                .from('profiles')
                .upsert({
                    id: userId,
                    ...formData,
                    role: 'parent',
                    updated_at: new Date().toISOString(),
                });

            if (profileError) throw profileError;

            toast.success("Success!", { id: loadToast });
            onSuccess();
            onClose();
        } catch (error: any) {
            toast.error(error.message, { id: loadToast });
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    const inputClasses = (field: string) => `w-full rounded-lg border-[1.5px] bg-transparent py-2.5 pl-10 pr-4 outline-none transition focus:border-primary dark:bg-form-input ${errors[field] ? 'border-red-500' : 'border-stroke dark:border-strokedark'}`;

    // Reusable Dropdown Component for Geography
    const LocationSelect = ({ label, value, options, onChange, disabled, fieldName }: any) => (
        <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{label}</label>
            <div className="relative group">
                <select
                    disabled={disabled}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={`w-full appearance-none rounded-lg border-[1.5px] bg-transparent py-2.5 pl-4 pr-10 outline-none transition focus:border-primary dark:bg-form-input disabled:opacity-50 ${errors[fieldName] ? 'border-red-500' : 'border-stroke dark:border-strokedark'}`}
                >
                    <option value="">Select {label}</option>
                    {options.map((opt: string) => <option key={opt} value={opt} className="dark:bg-boxdark">{opt}</option>)}
                </select>
                <BsChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={14} />
            </div>
            {errors[fieldName] && <p className="text-[10px] text-red-500 mt-0.5">{errors[fieldName]}</p>}
        </div>
    );

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
            <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl dark:bg-boxdark border border-stroke dark:border-strokedark overflow-hidden">

                <div className="flex justify-between items-center bg-gray-50 dark:bg-[#24303F] px-8 py-5 border-b border-stroke dark:border-strokedark">
                    <div>
                        <h3 className="text-xl font-bold text-black dark:text-white">{isEditMode ? 'Edit Parent Profile' : 'Register New Parent'}</h3>
                        <p className="text-xs text-gray-500">Provide personal and geographical details.</p>
                    </div>
                    <button onClick={onClose} className="rounded-full p-2 hover:bg-gray-200 dark:hover:bg-meta-4"><BsXLg /></button>
                </div>

                <form onSubmit={handleSubmit} className="p-8 max-h-[80vh] overflow-y-auto custom-scrollbar">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Personal Info */}
                        <div className="sm:col-span-2">
                            <label className="mb-1 text-xs font-semibold uppercase text-gray-500">Full Name</label>
                            <div className="relative">
                                <input type="text" value={formData.full_name} className={inputClasses('full_name')} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} />
                                <BsPerson className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 text-xs font-semibold uppercase text-gray-500">Email</label>
                            <div className="relative">
                                <input type="email" disabled={isEditMode} value={formData.email} className={`${inputClasses('email')} ${isEditMode && 'bg-gray-100 opacity-60'}`} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                                <BsEnvelope className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                            </div>
                        </div>

                        {!isEditMode && (
                            <div>
                                <label className="mb-1 text-xs font-semibold uppercase text-gray-500">Password</label>
                                <div className="relative">
                                    <input type="password" value={formData.password} className={inputClasses('password')} onChange={(e) => setFormData({ ...formData, password: e.target.value })} />
                                    <BsLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="mb-1 text-xs font-semibold uppercase text-gray-500">National ID</label>
                            <div className="relative">
                                <input type="text" maxLength={16} value={formData.national_id} className={inputClasses('national_id')} onChange={(e) => setFormData({ ...formData, national_id: e.target.value })} />
                                <BsCardText className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 text-xs font-semibold uppercase text-gray-500">Phone Number</label>
                            <div className="relative">
                                <input type="text" value={formData.phone_number} className={inputClasses('phone_number')} onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })} />
                                <BsTelephone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                            </div>
                        </div>

                        {/* Geography Section */}
                        <div className="sm:col-span-2 mt-4 border-t border-stroke dark:border-strokedark pt-6">
                            <div className="flex justify-between items-center mb-4">
                                <h4 className="text-sm font-bold text-primary flex items-center gap-2"><BsGeoAlt /> Geographical Location</h4>
                                <button type="button" onClick={handleResetLocation} className="text-[10px] flex items-center gap-1 text-primary hover:underline">
                                    <BsArrowCounterclockwise /> Reset Location
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <LocationSelect
                                    label="Province"
                                    fieldName="province"
                                    value={selectedProvince}
                                    options={provinces}
                                    onChange={(val: string) => {
                                        setSelectedProvince(val);
                                        setSelectedDistrict('');
                                        setFormData({ ...formData, province: val, district: '', sector: '', cell: '', village: '' });
                                    }}
                                />

                                <LocationSelect
                                    label="District"
                                    fieldName="district"
                                    value={selectedDistrict}
                                    options={districts}
                                    disabled={!selectedProvince}
                                    onChange={(val: string) => {
                                        setSelectedDistrict(val);
                                        setFormData({ ...formData, district: val, sector: '', cell: '', village: '' });
                                    }}
                                />

                                <LocationSelect
                                    label="Sector"
                                    fieldName="sector"
                                    value={formData.sector}
                                    options={sectors}
                                    disabled={!selectedDistrict}
                                    onChange={(val: string) => setFormData({ ...formData, sector: val, cell: '', village: '' })}
                                />

                                <div>
                                    <label className="mb-1 text-[10px] font-bold uppercase text-gray-500">Cell</label>
                                    <input type="text" value={formData.cell} className={inputClasses('cell').replace('pl-10', 'pl-4')} onChange={(e) => setFormData({ ...formData, cell: e.target.value })} />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="mb-1 text-[10px] font-bold uppercase text-gray-500">Village</label>
                                    <div className="relative">
                                        <input type="text" value={formData.village} className={inputClasses('village')} onChange={(e) => setFormData({ ...formData, village: e.target.value })} />
                                        <BsHouseDoor className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-8 flex gap-3">
                        <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-stroke py-3 font-medium hover:bg-gray-50 dark:border-strokedark dark:text-white dark:hover:bg-meta-4">Cancel</button>
                        <button type="submit" disabled={loading} className="flex-[2] rounded-lg bg-primary py-3 font-bold text-white shadow-lg disabled:opacity-70 flex items-center justify-center gap-2">
                            {loading ? <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <><BsCheck2Circle /> {isEditMode ? 'Update Profile' : 'Register Parent'}</>}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddParentModal;