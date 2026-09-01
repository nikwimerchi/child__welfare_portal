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
import { format, parseISO } from 'date-fns';

interface Child {
  id: string;
  first_name: string;
  last_name: string;
  dob: string;
}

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
    recorded_at: new Date().toISOString().split('T')[0],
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
        .select('id, first_name, last_name, dob')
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.weight || isNaN(Number(formData.weight))) newErrors.weight = 'Valid weight is required.';
    if (!formData.height || isNaN(Number(formData.height))) newErrors.height = 'Valid height is required.';
    if (!formData.muac || isNaN(Number(formData.muac))) newErrors.muac = 'Valid MUAC is required.';
    if (!formData.recorded_at) newErrors.recorded_at = 'Date is required.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    if (!child) return;

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('measurements')
        .insert([
          {
            child_id: child.id,
            weight: Number(formData.weight),
            height: Number(formData.height),
            muac: Number(formData.muac),
            recorded_at: formData.recorded_at,
            // status will be calculated by backend or set default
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
            <BsPersonCircle size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl">Record Measurement</h2>
            <p className="text-sm text-body dark:text-gray-400">
              {child ? `${child.first_name} ${child.last_name}` : 'Child'}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Measurement Details</h3>
          <div className="flex flex-col gap-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white">
                Date of Measurement <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="recorded_at"
                value={formData.recorded_at}
                onChange={handleChange}
                className={`w-full rounded-lg border ${errors.recorded_at ? 'border-red-500' : 'border-stroke'} bg-transparent px-4 py-2.5 text-sm outline-none dark:border-strokedark dark:text-white focus:border-primary`}
              />
              {errors.recorded_at && <p className="mt-1 text-xs text-red-500">{errors.recorded_at}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-black dark:text-white">
                  Weight (kg) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="weight"
                  value={formData.weight}
                  onChange={handleChange}
                  placeholder="0.00"
                  className={`w-full rounded-lg border ${errors.weight ? 'border-red-500' : 'border-stroke'} bg-transparent px-4 py-2.5 text-sm outline-none dark:border-strokedark dark:text-white focus:border-primary`}
                />
                {errors.weight && <p className="mt-1 text-xs text-red-500">{errors.weight}</p>}
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-black dark:text-white">
                  Height (cm) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  name="height"
                  value={formData.height}
                  onChange={handleChange}
                  placeholder="0.0"
                  className={`w-full rounded-lg border ${errors.height ? 'border-red-500' : 'border-stroke'} bg-transparent px-4 py-2.5 text-sm outline-none dark:border-strokedark dark:text-white focus:border-primary`}
                />
                {errors.height && <p className="mt-1 text-xs text-red-500">{errors.height}</p>}
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-black dark:text-white">
                  MUAC (cm) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  name="muac"
                  value={formData.muac}
                  onChange={handleChange}
                  placeholder="0.0"
                  className={`w-full rounded-lg border ${errors.muac ? 'border-red-500' : 'border-stroke'} bg-transparent px-4 py-2.5 text-sm outline-none dark:border-strokedark dark:text-white focus:border-primary`}
                />
                {errors.muac && <p className="mt-1 text-xs text-red-500">{errors.muac}</p>}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Summary</h3>
          <div className="flex flex-col gap-4 text-sm">
            <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3 dark:bg-meta-4">
              <BsClipboardData className="text-primary" size={18} />
              <div>
                <p className="text-xs text-body dark:text-gray-400">Child</p>
                <p className="font-medium text-black dark:text-white">{child?.first_name} {child?.last_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3 dark:bg-meta-4">
              <BsActivity className="text-primary" size={18} />
              <div>
                <p className="text-xs text-body dark:text-gray-400">Readings</p>
                <p className="font-medium text-black dark:text-white">
                  Weight: {formData.weight || '-'} kg, Height: {formData.height || '-'} cm, MUAC: {formData.muac || '-'} cm
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3 dark:bg-meta-4">
              <BsCalendar3 className="text-primary" size={18} />
              <div>
                <p className="text-xs text-body dark:text-gray-400">Date</p>
                <p className="font-medium text-black dark:text-white">{formData.recorded_at}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center justify-center gap-2 rounded-lg border border-stroke bg-white px-6 py-2.5 text-sm font-medium text-black hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-gray-800"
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