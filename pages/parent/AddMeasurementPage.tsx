/* src/pages/parent/AddMeasurementPage.tsx */
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BsArrowLeft,
  BsPersonCircle,
  BsActivity,
  BsCalendar3,
  BsClipboardData,
  BsCheckCircle,
  BsExclamationTriangle,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { format, parseISO, isValid, differenceInMonths } from 'date-fns';

// ─── Types ───────────────────────────────────────────────
interface Child {
  id: string;
  first_name: string;
  last_name: string;
  dob: string;
  sex?: 'M' | 'F';
}

// ─── Helpers ─────────────────────────────────────────────
const safeParseDate = (dateStr?: string | null): Date | null => {
  if (!dateStr) return null;
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? parsed : null;
};

const getTodayIsoDate = () => format(new Date(), 'yyyy-MM-dd');

const formatAgeLabel = (dobStr?: string | null): string => {
  const dob = safeParseDate(dobStr);
  if (!dob) return 'Age unknown';
  const months = Math.max(0, differenceInMonths(new Date(), dob));
  if (months === 0) return 'Newborn (<1m)';
  if (months < 24) return `${months} months`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return `${years} year${years > 1 ? 's' : ''}${rem > 0 ? ` ${rem}mo` : ''}`;
};

// ─── Component ───────────────────────────────────────────
const AddMeasurementPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const childId = searchParams.get('childId');

  const [child, setChild] = useState<Child | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    weight: '',
    height: '',
    muac: '',
    recorded_at: getTodayIsoDate(),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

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
          .select('id, first_name, last_name, dob, sex')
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    const todayStr = getTodayIsoDate();

    const weightVal = Number(formData.weight);
    if (!formData.weight.trim() || Number.isNaN(weightVal) || weightVal <= 0 || weightVal > 150) {
      newErrors.weight = 'Enter a valid weight greater than 0 kg.';
    }

    const heightVal = Number(formData.height);
    if (!formData.height.trim() || Number.isNaN(heightVal) || heightVal <= 20 || heightVal > 250) {
      newErrors.height = 'Enter a valid height/length between 20 and 250 cm.';
    }

    const muacVal = Number(formData.muac);
    if (!formData.muac.trim() || Number.isNaN(muacVal) || muacVal < 5 || muacVal > 60) {
      newErrors.muac = 'Enter a valid MUAC between 5 and 60 cm.';
    }

    const parsedDate = safeParseDate(formData.recorded_at);
    if (!formData.recorded_at || !parsedDate) {
      newErrors.recorded_at = 'A valid measurement date is required.';
    } else if (formData.recorded_at > todayStr) {
      newErrors.recorded_at = 'Measurement date cannot be in the future.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !child || saving) return;

    setSaving(true);
    try {
      const dobDate = safeParseDate(child.dob);
      const recDate = safeParseDate(formData.recorded_at) || new Date();
      const computedAgeMonths = dobDate
        ? Math.max(0, differenceInMonths(recDate, dobDate))
        : undefined;

      const weightNum = Number(formData.weight);
      const heightNum = Number(formData.height);
      const heightM = heightNum / 100;
      const computedBmi = heightM > 0 ? Number((weightNum / (heightM * heightM)).toFixed(2)) : undefined;

      const { error } = await supabase
        .from('measurements')
        .insert([
          {
            child_id: child.id,
            weight: weightNum,
            height: heightNum,
            muac: Number(formData.muac),
            ...(computedAgeMonths !== undefined ? { age_months: computedAgeMonths } : {}),
            ...(computedBmi !== undefined ? { bmi: computedBmi } : {}),
            recorded_at: formData.recorded_at,
            status: 'PENDING',
          },
        ])
        .select()
        .single();

      if (error) throw error;

      if (mountedRef.current) {
        toast.success('Measurement recorded successfully.');
        navigate(`/parent/measurements?childId=${child.id}`);
      }
    } catch (error: any) {
      if (mountedRef.current) {
        console.error('Error saving measurement:', error);
        toast.error('Failed to save measurement: ' + (error.message || 'Unknown error'));
      }
    } finally {
      if (mountedRef.current) setSaving(false);
    }
  };

  const muacNum = Number(formData.muac);
  const showMuacWarning =
    formData.muac.trim() !== '' && !Number.isNaN(muacNum) && muacNum > 0 && muacNum < 12.5;

  const formattedSummaryDate = (() => {
    const d = safeParseDate(formData.recorded_at);
    return d ? format(d, 'MMM d, yyyy') : formData.recorded_at || 'N/A';
  })();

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
          onClick={() => navigate(`/parent/children`)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stroke bg-white text-bodydark2 transition-colors hover:bg-gray-100 hover:text-primary dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:bg-meta-4"
          aria-label="Back to children"
        >
          <BsArrowLeft size={18} />
        </button>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BsPersonCircle size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl">
              Record Measurement
            </h2>
            <p className="text-sm text-body dark:text-gray-400">
              {child ? `${child.first_name} ${child.last_name} • ${formatAgeLabel(child.dob)}` : 'Child'}
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">
            Measurement Details
          </h3>
          <div className="flex flex-col gap-4">
            <div>
              <label
                htmlFor="recorded_at"
                className="mb-2 block text-sm font-medium text-black dark:text-white"
              >
                Date of Measurement <span className="text-red-500">*</span>
              </label>
              <input
                id="recorded_at"
                type="date"
                name="recorded_at"
                max={getTodayIsoDate()}
                value={formData.recorded_at}
                onChange={handleChange}
                className={`w-full rounded-lg border ${errors.recorded_at ? 'border-red-500' : 'border-stroke'
                  } bg-transparent px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:text-white`}
              />
              {errors.recorded_at && (
                <p className="mt-1 text-xs text-red-500">{errors.recorded_at}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="weight"
                  className="mb-2 block text-sm font-medium text-black dark:text-white"
                >
                  Weight (kg) <span className="text-red-500">*</span>
                </label>
                <input
                  id="weight"
                  type="number"
                  step="0.01"
                  min="0.1"
                  max="150"
                  name="weight"
                  value={formData.weight}
                  onChange={handleChange}
                  placeholder="0.00"
                  className={`w-full rounded-lg border ${errors.weight ? 'border-red-500' : 'border-stroke'
                    } bg-transparent px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:text-white`}
                />
                {errors.weight && <p className="mt-1 text-xs text-red-500">{errors.weight}</p>}
              </div>

              <div>
                <label
                  htmlFor="height"
                  className="mb-2 block text-sm font-medium text-black dark:text-white"
                >
                  Height (cm) <span className="text-red-500">*</span>
                </label>
                <input
                  id="height"
                  type="number"
                  step="0.1"
                  min="20"
                  max="250"
                  name="height"
                  value={formData.height}
                  onChange={handleChange}
                  placeholder="0.0"
                  className={`w-full rounded-lg border ${errors.height ? 'border-red-500' : 'border-stroke'
                    } bg-transparent px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:text-white`}
                />
                {errors.height && <p className="mt-1 text-xs text-red-500">{errors.height}</p>}
              </div>

              <div>
                <label
                  htmlFor="muac"
                  className="mb-2 block text-sm font-medium text-black dark:text-white"
                >
                  MUAC (cm) <span className="text-red-500">*</span>
                </label>
                <input
                  id="muac"
                  type="number"
                  step="0.1"
                  min="5"
                  max="60"
                  name="muac"
                  value={formData.muac}
                  onChange={handleChange}
                  placeholder="0.0"
                  className={`w-full rounded-lg border ${errors.muac ? 'border-red-500' : 'border-stroke'
                    } bg-transparent px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:text-white`}
                />
                {errors.muac && <p className="mt-1 text-xs text-red-500">{errors.muac}</p>}
              </div>
            </div>

            {showMuacWarning && (
              <div className="flex items-start gap-2.5 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs text-orange-800 dark:border-orange-800/40 dark:bg-orange-900/20 dark:text-orange-300">
                <BsExclamationTriangle className="mt-0.5 shrink-0 text-orange-600 dark:text-orange-400" size={15} />
                <div>
                  <span className="font-bold">Low MUAC Reading (&lt; 12.5 cm):</span>{' '}
                  {muacNum < 11.5
                    ? 'Readings below 11.5 cm indicate potential severe acute malnutrition (SAM). Please seek prompt clinical evaluation.'
                    : 'Readings between 11.5 cm and 12.4 cm indicate potential moderate acute malnutrition (MAM). Consider scheduling a follow-up check.'}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Summary Card */}
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Summary</h3>
          <div className="flex flex-col gap-4 text-sm">
            <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3 dark:bg-meta-4">
              <BsClipboardData className="shrink-0 text-primary" size={18} />
              <div>
                <p className="text-xs text-body dark:text-gray-400">Child</p>
                <p className="font-medium text-black dark:text-white">
                  {child ? `${child.first_name} ${child.last_name}` : 'N/A'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3 dark:bg-meta-4">
              <BsActivity className="shrink-0 text-primary" size={18} />
              <div>
                <p className="text-xs text-body dark:text-gray-400">Readings</p>
                <p className="font-medium text-black dark:text-white">
                  Weight: {formData.weight || '-'} kg, Height: {formData.height || '-'} cm, MUAC:{' '}
                  {formData.muac || '-'} cm
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3 dark:bg-meta-4">
              <BsCalendar3 className="shrink-0 text-primary" size={18} />
              <div>
                <p className="text-xs text-body dark:text-gray-400">Date</p>
                <p className="font-medium text-black dark:text-white">{formattedSummaryDate}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end lg:col-span-2">
          <button
            type="button"
            onClick={() => navigate(`/parent/measurements?childId=${child?.id || childId || ''}`)}
            className="flex items-center justify-center gap-2 rounded-lg border border-stroke bg-white px-6 py-2.5 text-sm font-medium text-black transition-colors hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition-all hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-white border-t-transparent" />
                Saving...
              </>
            ) : (
              <>
                <BsCheckCircle size={18} />
                Save Measurement
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddMeasurementPage;