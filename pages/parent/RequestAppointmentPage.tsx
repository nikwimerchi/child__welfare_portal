/* src/pages/parent/RequestAppointmentPage.tsx */
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BsArrowLeft,
  BsCalendar2Check,
  BsCheckCircle,
  BsExclamationTriangle,
  BsClock,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { format, parseISO, isValid, differenceInDays, startOfDay } from 'date-fns';

// ─── Types ───────────────────────────────────────────────
interface Child {
  id: string;
  first_name: string;
  last_name: string;
  dob?: string;
}

interface AppointmentFormData {
  title: string;
  advisor_name: string;
  type: 'Routine' | 'Follow-up' | 'Emergency' | 'Vaccination';
  scheduled_date: string;
}

// ─── Helpers ─────────────────────────────────────────────
const safeParseDate = (dateStr?: string | null): Date | null => {
  if (!dateStr) return null;
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? parsed : null;
};

const getTodayIsoDate = () => format(new Date(), 'yyyy-MM-dd');

const formatScheduledPreview = (dateStr?: string | null): string | null => {
  const parsed = safeParseDate(dateStr);
  if (!parsed) return null;
  const diff = differenceInDays(startOfDay(parsed), startOfDay(new Date()));
  const formatted = format(parsed, 'MMM d, yyyy');
  if (diff === 0) return `${formatted} (Today)`;
  if (diff === 1) return `${formatted} (Tomorrow)`;
  if (diff > 1) return `${formatted} (in ${diff} days)`;
  return formatted;
};

// ─── Component ───────────────────────────────────────────
const RequestAppointmentPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const childId = searchParams.get('childId');

  const [child, setChild] = useState<Child | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<AppointmentFormData>({
    title: '',
    advisor_name: '',
    type: 'Routine',
    scheduled_date: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof AppointmentFormData, string>>>({});

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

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

    const requestId = ++requestIdRef.current;

    const fetchChild = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('children')
          .select('id, first_name, last_name, dob')
          .eq('id', childId)
          .single();

        if (!mountedRef.current || requestId !== requestIdRef.current) return;

        if (data && !error) {
          setChild(data);
        } else {
          toast.error('Child not found.');
          navigate('/parent/children');
        }
      } catch {
        if (mountedRef.current && requestId === requestIdRef.current) {
          toast.error('Failed to load child profile.');
          navigate('/parent/children');
        }
      } finally {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    };

    fetchChild();
  }, [childId, navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validate = () => {
    const newErrors: Partial<Record<keyof AppointmentFormData, string>> = {};
    const todayStr = getTodayIsoDate();

    if (!formData.title.trim()) {
      newErrors.title = 'Appointment title is required.';
    }

    const parsedDate = safeParseDate(formData.scheduled_date);
    if (!formData.scheduled_date || !parsedDate) {
      newErrors.scheduled_date = 'A valid preferred date is required.';
    } else if (formData.type !== 'Emergency' && formData.scheduled_date < todayStr) {
      newErrors.scheduled_date = 'Preferred date cannot be in the past.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !child || saving) return;

    setSaving(true);
    try {
      const { data: createdAppt, error } = await supabase
        .from('appointments')
        .insert([
          {
            child_id: child.id,
            title: formData.title.trim(),
            advisor_name: formData.advisor_name.trim() || null,
            type: formData.type,
            scheduled_date: formData.scheduled_date,
            status: 'pending',
          },
        ])
        .select()
        .single();

      if (error) throw error;

      if (mountedRef.current) {
        toast.success(
          createdAppt?.title
            ? `"${createdAppt.title}" requested successfully.`
            : 'Appointment requested successfully.'
        );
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

  const datePreview = formatScheduledPreview(formData.scheduled_date);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50/60 dark:bg-transparent">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate(`/parent/appointments?childId=${child?.id || childId || ''}`)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stroke bg-white text-bodydark2 transition-colors hover:bg-gray-100 hover:text-primary dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:bg-meta-4"
          aria-label="Back to appointments"
        >
          <BsArrowLeft size={18} />
        </button>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BsCalendar2Check size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl">
              Request Appointment
            </h2>
            <p className="text-sm text-body dark:text-gray-400">
              {child ? `${child.first_name} ${child.last_name}` : 'Child'}
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="max-w-2xl rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-8"
      >
        <div className="flex flex-col gap-4">
          <div>
            <label
              htmlFor="title"
              className="mb-2 block text-sm font-medium text-black dark:text-white"
            >
              Title <span className="text-red-500">*</span>
            </label>
            <input
              id="title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Monthly growth & nutrition checkup"
              className={`w-full rounded-lg border ${errors.title ? 'border-red-500' : 'border-stroke'
                } bg-transparent px-4 py-2.5 text-sm text-black outline-none placeholder:text-bodydark2 focus:border-primary dark:border-strokedark dark:text-white dark:placeholder:text-gray-400`}
            />
            {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="advisor_name"
                className="mb-2 block text-sm font-medium text-black dark:text-white"
              >
                Advisor Name (optional)
              </label>
              <input
                id="advisor_name"
                type="text"
                name="advisor_name"
                value={formData.advisor_name}
                onChange={handleChange}
                placeholder="e.g., Community Health Advisor"
                className="w-full rounded-lg border border-stroke bg-transparent px-4 py-2.5 text-sm text-black outline-none placeholder:text-bodydark2 focus:border-primary dark:border-strokedark dark:text-white dark:placeholder:text-gray-400"
              />
            </div>

            <div>
              <label
                htmlFor="type"
                className="mb-2 block text-sm font-medium text-black dark:text-white"
              >
                Type
              </label>
              <select
                id="type"
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="w-full rounded-lg border border-stroke bg-transparent px-4 py-2.5 text-sm text-black outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark dark:text-white"
              >
                <option value="Routine">Routine</option>
                <option value="Follow-up">Follow-up</option>
                <option value="Emergency">Emergency</option>
                <option value="Vaccination">Vaccination</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="scheduled_date"
              className="mb-2 block text-sm font-medium text-black dark:text-white"
            >
              Preferred Date <span className="text-red-500">*</span>
            </label>
            <input
              id="scheduled_date"
              type="date"
              name="scheduled_date"
              min={formData.type === 'Emergency' ? undefined : getTodayIsoDate()}
              value={formData.scheduled_date}
              onChange={handleChange}
              className={`w-full rounded-lg border ${errors.scheduled_date ? 'border-red-500' : 'border-stroke'
                } bg-transparent px-4 py-2.5 text-sm text-black outline-none focus:border-primary dark:border-strokedark dark:text-white`}
            />
            {datePreview && !errors.scheduled_date && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                <BsClock size={12} />
                {datePreview}
              </p>
            )}
            {errors.scheduled_date && (
              <p className="mt-1 text-xs text-red-500">{errors.scheduled_date}</p>
            )}
          </div>

          {formData.type === 'Emergency' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-800/40 dark:bg-red-900/20 dark:text-red-300">
              <BsExclamationTriangle
                className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
                size={15}
              />
              <span>
                For severe or acute symptoms (such as severe malnutrition, persistent vomiting, or
                high fever), please proceed immediately to the nearest health center or clinic in
                addition to submitting this request.
              </span>
            </div>
          )}

          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => navigate(`/parent/appointments?childId=${child?.id || childId || ''}`)}
              className="rounded-lg border border-stroke bg-white px-6 py-2.5 text-sm font-medium text-black transition-colors hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition-all hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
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