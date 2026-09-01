import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BsArrowLeft,
  BsPersonCircle,
  BsCalendar2Check,
  BsCheckCircle,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';

interface Child {
  id: string;
  first_name: string;
  last_name: string;
}

const RequestAppointmentPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const childId = searchParams.get('childId');

  const [child, setChild] = useState<Child | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    advisor_name: '',
    type: 'Routine',
    scheduled_date: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!childId) {
      toast.error('No child selected.');
      navigate('/parent/children');
      return;
    }
    const fetchChild = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('children')
        .select('id, first_name, last_name')
        .eq('id', childId)
        .single();

      if (mountedRef.current && data && !error) {
        setChild(data);
      } else if (mountedRef.current) {
        toast.error('Child not found.');
        navigate('/parent/children');
      }
      if (mountedRef.current) setLoading(false);
    };
    fetchChild();
  }, [childId, navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.title.trim()) newErrors.title = 'Title is required.';
    if (!formData.scheduled_date) newErrors.scheduled_date = 'Date is required.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    if (!child) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('appointments')
        .insert([
          {
            child_id: child.id,
            title: formData.title,
            advisor_name: formData.advisor_name,
            type: formData.type,
            scheduled_date: formData.scheduled_date,
            status: 'pending',
          },
        ]);

      if (error) throw error;

      if (mountedRef.current) {
        toast.success('Appointment requested successfully.');
        navigate(`/parent/appointments?childId=${child.id}`);
      }
    } catch (error: any) {
      if (mountedRef.current) {
        console.error('Error requesting appointment:', error);
        toast.error('Failed to request appointment: ' + (error.message || 'Unknown error'));
      }
    } finally {
      if (mountedRef.current) setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 p-4 md:p-6 2xl:p-10">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stroke bg-white text-bodydark2 hover:bg-gray-100 dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:bg-meta-4"
          aria-label="Go back"
        >
          <BsArrowLeft size={18} />
        </button>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BsCalendar2Check size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl">Request Appointment</h2>
            <p className="text-sm text-body dark:text-gray-400">
              {child ? `${child.first_name} ${child.last_name}` : 'Child'}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-xl rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
        <div className="flex flex-col gap-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-black dark:text-white">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Monthly checkup"
              className={`w-full rounded-lg border ${errors.title ? 'border-red-500' : 'border-stroke'} bg-transparent px-4 py-2.5 text-sm outline-none dark:border-strokedark dark:text-white focus:border-primary`}
            />
            {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title}</p>}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-black dark:text-white">
              Advisor Name (optional)
            </label>
            <input
              type="text"
              name="advisor_name"
              value={formData.advisor_name}
              onChange={handleChange}
              placeholder="e.g., Dr. Smith"
              className="w-full rounded-lg border border-stroke bg-transparent px-4 py-2.5 text-sm outline-none dark:border-strokedark dark:text-white focus:border-primary"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-black dark:text-white">
              Type
            </label>
            <select
              name="type"
              value={formData.type}
              onChange={handleChange}
              className="w-full rounded-lg border border-stroke bg-transparent px-4 py-2.5 text-sm outline-none dark:border-strokedark dark:text-white focus:border-primary"
            >
              <option value="Routine">Routine</option>
              <option value="Follow-up">Follow-up</option>
              <option value="Emergency">Emergency</option>
              <option value="Vaccination">Vaccination</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-black dark:text-white">
              Preferred Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="scheduled_date"
              value={formData.scheduled_date}
              onChange={handleChange}
              className={`w-full rounded-lg border ${errors.scheduled_date ? 'border-red-500' : 'border-stroke'} bg-transparent px-4 py-2.5 text-sm outline-none dark:border-strokedark dark:text-white focus:border-primary`}
            />
            {errors.scheduled_date && <p className="mt-1 text-xs text-red-500">{errors.scheduled_date}</p>}
          </div>

          <div className="flex gap-3 justify-end">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-lg border border-stroke bg-white px-6 py-2.5 text-sm font-medium text-black hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 hover:bg-primary/90 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-white border-t-transparent" />
                  Requesting...
                </>
              ) : (
                <>
                  <BsCheckCircle size={18} />
                  Submit Request
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default RequestAppointmentPage;