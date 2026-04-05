import React, { useState, useMemo } from 'react';
import { supabase } from '../../../utils/supabaseClient';

interface AddMeasurementModalProps {
  isOpen: boolean;
  child: any | null;
  onClose: () => void;
  onSuccess: () => void;
}

const AddMeasurementModal = ({ isOpen, child, onClose, onSuccess }: AddMeasurementModalProps) => {
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);


  const bmi = useMemo(() => {
    const w = parseFloat(weight);
    const h = parseFloat(height);
    if (!w || !h || h <= 0) return "0.00";

    const heightInMeters = h / 100;
    const result = w / (heightInMeters * heightInMeters);
    return result.toFixed(2);
  }, [weight, height]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!child) {
      alert("Please select a child to save this measurement.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('measurements')
        .insert([{
          child_id: child.id,
          weight: parseFloat(weight),
          height: parseFloat(height),
          sex: child.sex,
          age_months: child.age_months,
          recorded_at: new Date().toISOString()
        }]);

      if (error) throw error;
      onSuccess();
    } catch (err) {
      console.error("Save error:", err);
      alert("Failed to save measurement. Check console for details.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl dark:bg-boxdark sm:p-10">
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-xl font-bold text-black dark:text-white">
            {child ? `New Entry: ${child.first_name} ${child.last_name}` : "New Measurement"}
          </h3>
          <button onClick={onClose} className="text-2xl">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* BMI Dashboard Item */}
          <div className="rounded-sm border border-stroke bg-gray-2 py-4 px-6 dark:border-strokedark dark:bg-meta-4">
            <span className="text-sm font-medium">Calculated BMI</span>
            <p className={`text-3xl font-bold ${parseFloat(bmi) > 0 ? 'text-primary' : 'text-slate-400'}`}>
              {bmi}
            </p>
          </div>

          <div>
            <label className="mb-2.5 block font-medium text-black dark:text-white">
              Weight (kg)
            </label>
            <input
              type="number"
              step="0.1"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="e.g. 12.5"
              className="w-full rounded border-[1.5px] border-stroke bg-transparent py-3 px-5 outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input"
              required
            />
          </div>

          <div>
            <label className="mb-2.5 block font-medium text-black dark:text-white">
              Height (cm)
            </label>
            <input
              type="number"
              step="0.1"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              placeholder="e.g. 85.0"
              className="w-full rounded border-[1.5px] border-stroke bg-transparent py-3 px-5 outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input"
              required
            />
          </div>

          <div className="mt-4 flex gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded border border-stroke p-3 font-medium text-black transition hover:shadow-1 dark:border-strokedark dark:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !child}
              className="flex-1 rounded bg-primary p-3 font-medium text-white transition hover:bg-opacity-90 disabled:bg-slate-400"
            >
              {isSubmitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddMeasurementModal;