/* src/components/Modals/AddMeasurementModal.tsx */
import React, { useState, useMemo, useEffect } from 'react';
import { supabase } from '../../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { BsXLg, BsCalculator } from 'react-icons/bs';

interface AddMeasurementModalProps {
  isOpen: boolean;
  child: any | null; // Pre-selected child from the table
  onClose: () => void;
  onSuccess: () => void;
}

const AddMeasurementModal = ({ isOpen, child, onClose, onSuccess }: AddMeasurementModalProps) => {
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setWeight('');
      setHeight('');
    }
  }, [isOpen]);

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
      toast.error("No child selected. Please try again from the measurements list.");
      return;
    }

    const wNum = parseFloat(weight);
    const hNum = parseFloat(height);

    // Basic range validation
    if (wNum < 0.5 || wNum > 150) return toast.error("Please enter a valid weight (0.5kg - 150kg)");
    if (hNum < 30 || hNum > 250) return toast.error("Please enter a valid height (30cm - 250cm)");

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('measurements')
        .insert([{
          child_id: child.id,
          weight: wNum,
          height: hNum,
          bmi: parseFloat(bmi), // Store the calculated BMI
          sex: child.sex,
          age_months: child.age_months,
          recorded_at: new Date().toISOString()
        }]);

      if (error) throw error;
      
      toast.success(`Measurement saved for ${child.first_name}`);
      onSuccess();
    } catch (err: any) {
      console.error("Save error:", err);
      toast.error(err.message || "Failed to save measurement");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div 
        className="w-full max-w-lg rounded-xl bg-white shadow-2xl dark:bg-boxdark overflow-hidden animate-in fade-in zoom-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b border-stroke py-4 px-6 dark:border-strokedark flex items-center justify-between bg-gray-50 dark:bg-meta-4/20">
          <div>
            <h3 className="font-bold text-black dark:text-white">
              Add Triage Entry
            </h3>
            <p className="text-xs text-body">
              {child ? `Recording for: ${child.first_name} ${child.last_name}` : "Manual Entry"}
            </p>
          </div>
          <button 
            onClick={onClose} 
            className="text-body hover:text-danger transition-colors p-1"
          >
            <BsXLg size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 flex flex-col gap-6">
          
          {/* Quick Metrics Dashboard */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-stroke bg-gray-2 p-4 dark:border-strokedark dark:bg-meta-4">
              <span className="text-[10px] uppercase font-bold text-body tracking-wider">Calculated BMI</span>
              <div className="flex items-center gap-2">
                <BsCalculator className="text-primary" />
                <p className={`text-2xl font-black ${parseFloat(bmi) > 0 ? 'text-primary' : 'text-slate-300'}`}>
                  {bmi}
                </p>
              </div>
            </div>
            <div className="rounded-lg border border-stroke bg-gray-2 p-4 dark:border-strokedark dark:bg-meta-4">
              <span className="text-[10px] uppercase font-bold text-body tracking-wider">Sector/Area</span>
              <p className="text-lg font-bold text-black dark:text-white truncate">
                {child?.sector || "N/A"}
              </p>
            </div>
          </div>

          {/* Inputs */}
          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                Weight <span className="font-normal text-body">(kg)</span>
              </label>
              <input
                type="number"
                step="0.01"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg border-[1.5px] border-stroke bg-transparent py-3 px-5 font-medium outline-none transition focus:border-primary active:border-primary disabled:cursor-default disabled:bg-whiter dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-black dark:text-white">
                Height <span className="font-normal text-body">(cm)</span>
              </label>
              <input
                type="number"
                step="0.1"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                placeholder="0.0"
                className="w-full rounded-lg border-[1.5px] border-stroke bg-transparent py-3 px-5 font-medium outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                required
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4 mt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-stroke py-3 px-6 font-medium text-black transition hover:bg-gray-100 dark:border-strokedark dark:text-white dark:hover:bg-meta-4"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !child}
              className="flex-1 rounded-lg bg-primary py-3 px-6 font-medium text-white transition hover:bg-opacity-90 disabled:bg-slate-400 shadow-md active:scale-95"
            >
              {isSubmitting ? 'Processing...' : 'Save Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddMeasurementModal;