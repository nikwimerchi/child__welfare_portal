import React, { useState, useEffect } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { BsArrowLeft, BsSave } from 'react-icons/bs';
import { useAuth } from '../../src/hooks/useAuth';

const AddAppointmentPage = () => {
    const navigate = useNavigate();
    const { role, profile } = useAuth();
    const [loading, setLoading] = useState(false);
    const [children, setChildren] = useState<any[]>([]);
    const [formData, setFormData] = useState({
        child_id: '',
        title: '',
        type: 'Routine Checkup',
        scheduled_date: new Date().toISOString().split('T')[0],
        status: 'pending',
    });

    useEffect(() => {
        const fetchChildren = async () => {
            let query = supabase.from('children').select('id, first_name, last_name, village, sector');

            // Restrict children list if Advisor
            if (role === 'advisor') {
                if (profile?.village) query = query.eq('village', profile.village);
                else if (profile?.sector) query = query.eq('sector', profile.sector);
            }

            const { data } = await query;
            setChildren(data || []);
        };
        fetchChildren();
    }, [role, profile]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.child_id || !formData.title || !formData.scheduled_date) {
            toast.error('Please fill in required fields.');
            return;
        }

        setLoading(true);
        const toastId = toast.loading('Scheduling appointment...');

        try {
            const { error } = await supabase.from('appointments').insert([{
                child_id: formData.child_id,
                title: formData.title,
                type: formData.type,
                scheduled_date: formData.scheduled_date,
                status: formData.status,
                advisor_id: profile?.id || null,
            }]);

            if (error) throw error;

            toast.success('Appointment scheduled!', { id: toastId });
            navigate(role === 'advisor' ? '/advisor/appointments' : '/admin/appointments');
        } catch (error: any) {
            toast.error('Failed to schedule: ' + error.message, { id: toastId });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto max-w-2xl p-4 md:p-6 2xl:p-10">
            <div className="mb-6 flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800">
                    <BsArrowLeft size={20} />
                </button>
                <div>
                    <h2 className="text-2xl font-bold text-black dark:text-white">Schedule Appointment</h2>
                    <p className="text-sm text-gray-500">Create a new checkup or visit.</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
                <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Select Child *</label>
                    <select
                        name="child_id"
                        required
                        value={formData.child_id}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                    >
                        <option value="">Choose a child...</option>
                        {children.map(c => (
                            <option key={c.id} value={c.id}>{c.first_name} {c.last_name} ({c.village})</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Title *</label>
                    <input type="text" name="title" required value={formData.title} onChange={handleChange} className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white" placeholder="e.g. Monthly Growth Check" />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Appointment Type</label>
                        <select name="type" value={formData.type} onChange={handleChange} className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white">
                            <option value="Routine Checkup">Routine Checkup</option>
                            <option value="Vaccination">Vaccination</option>
                            <option value="Nutrition Consultation">Nutrition Consultation</option>
                            <option value="Follow-up">Follow-up</option>
                        </select>
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Date *</label>
                        <input type="date" name="scheduled_date" required value={formData.scheduled_date} onChange={handleChange} className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white" />
                    </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-stroke dark:border-strokedark">
                    <button type="button" onClick={() => navigate(-1)} className="rounded-lg border border-stroke px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-strokedark dark:text-gray-300">
                        Cancel
                    </button>
                    <button type="submit" disabled={loading} className="rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2">
                        <BsSave size={18} /> {loading ? 'Scheduling...' : 'Schedule'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default AddAppointmentPage;