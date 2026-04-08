/* src/components/Modals/AddMeasurementModal.tsx */
import React, { useState, useMemo, useEffect } from 'react';
import { supabase } from '../../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { BsXLg, BsExclamationTriangleFill, BsCheckCircleFill } from 'react-icons/bs';

const AddMeasurementModal = ({ isOpen, child, onClose, onSuccess }: any) => {
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [muac, setMuac] = useState('');
  const [history, setHistory] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch last measurement to calculate trends in real-time
  useEffect(() => {
    if (isOpen && child?.id) {
      supabase.from('measurements')
        .select('weight, height, recorded_at')
        .eq('child_id', child.id)
        .order('recorded_at', { ascending: false })
        .limit(1)
        .then(({ data }) => setHistory(data || []));
    }
  }, [isOpen, child]);

  // MUAC-based Triage Status
  const triage = useMemo(() => {
    const m = parseFloat(muac);
    if (!m) return { label: 'Incomplete', color: 'text-body', bg: 'bg-gray-100' };
    if (m < 11.5) return { label: 'SAM', color: 'text-red-500', bg: 'bg-red-500/10' };
    if (m < 12.5) return { label: 'MAM', color: 'text-orange-500', bg: 'bg-orange-500/10' };
    return { label: 'Healthy', color: 'text-meta-3', bg: 'bg-meta-3/10' };
  }, [muac]);

  // Clinical Alerts: Weight loss and Height measurement validation
  const alerts = useMemo(() => {
    const messages = [];
    const currW = parseFloat(weight);
    const currH = parseFloat(height);
    const lastRecord = history[0];

    if (lastRecord) {
      // Alert on >5% weight loss
      const wChange = ((currW - lastRecord.weight) / lastRecord.weight) * 100;
      if (currW && wChange <= -5) messages.push(`Severe Weight Loss: ${Math.abs(wChange).toFixed(1)}%`);

      // Alert on negative height growth (likely measurement error)
      if (currH && currH < lastRecord.height) messages.push(`Height error: Lower than previous (${lastRecord.height}cm)`);
    }
    return messages;
  }, [weight, height, history]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const { error } = await supabase.from('measurements').insert([{
      child_id: child.id,
      weight: parseFloat(weight),
      height: parseFloat(height),
      muac: parseFloat(muac),
      status: triage.label,
      age_months: child.age_months, // Required for GrowthChart X-axis
      recorded_at: new Date().toISOString()
    }]);

    if (!error) {
      toast.success("Triage Record Saved");
      onSuccess();
      // Reset local state
      setWeight('');
      setHeight('');
      setMuac('');
    } else {
      toast.error("Failed to save record");
      console.error(error);
    }
    setIsSubmitting(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-boxdark shadow-2xl overflow-hidden border border-stroke dark:border-strokedark">
        <div className="p-6 border-b border-stroke dark:border-strokedark flex justify-between items-center bg-gray-50 dark:bg-meta-4/20">
          <div>
            <h3 className="font-bold text-lg text-black dark:text-white">New Triage Session</h3>
            <p className="text-xs text-body uppercase font-medium">{child?.first_name} {child?.last_name} • {child?.sex}</p>
          </div>
          <button onClick={onClose} className="hover:text-danger transition-colors p-2"><BsXLg /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Real-time Alerts */}
          {alerts.length > 0 && (
            <div className="space-y-2">
              {alerts.map((msg, i) => (
                <div key={i} className="p-3 bg-red-50 text-red-700 rounded-lg flex items-center gap-2 font-bold text-xs border border-red-100">
                  <BsExclamationTriangleFill className="shrink-0" /> {msg}
                </div>
              ))}
            </div>
          )}

          {/* Status Dashboards */}
          <div className="grid grid-cols-2 gap-4">
            <div className={`p-4 rounded-lg border border-stroke transition-colors ${triage.bg}`}>
              <span className="text-[10px] uppercase font-bold text-body block mb-1">Calculated Status</span>
              <p className={`text-xl font-black ${triage.color}`}>{triage.label}</p>
            </div>
            <div className="p-4 rounded-lg border border-stroke bg-gray-2 dark:bg-meta-4/50">
              <span className="text-[10px] uppercase font-bold text-body block mb-1">Last Height</span>
              <p className="text-xl font-black text-black dark:text-white">
                {history[0]?.height ? `${history[0].height} cm` : '--'}
              </p>
            </div>
          </div>

          {/* Form Inputs */}
          <div className="space-y-4">
            <div className="relative">
              <label className="text-xs font-bold text-body mb-1 block">Current Weight (kg)</label>
              <input type="number" step="0.01" value={weight} onChange={e => setWeight(e.target.value)} placeholder="0.00" className="w-full p-3 border border-stroke dark:border-strokedark rounded-lg bg-transparent focus:border-primary outline-none transition" required />
            </div>

            <div className="relative">
              <label className="text-xs font-bold text-body mb-1 block">Current Height / Length (cm)</label>
              <input type="number" step="0.1" value={height} onChange={e => setHeight(e.target.value)} placeholder="0.0" className="w-full p-3 border border-stroke dark:border-strokedark rounded-lg bg-transparent focus:border-primary outline-none transition" required />
            </div>

            <div className="relative">
              <label className="text-xs font-bold text-body mb-1 block">MUAC (cm)</label>
              <input type="number" step="0.1" value={muac} onChange={e => setMuac(e.target.value)} placeholder="0.0" className="w-full p-3 border border-stroke dark:border-strokedark rounded-lg bg-transparent focus:border-primary outline-none transition" required />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-primary hover:bg-opacity-90 text-white py-4 rounded-lg font-bold shadow-lg transition-all flex items-center justify-center gap-2 disabled:bg-opacity-50"
          >
            {isSubmitting ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <><BsCheckCircleFill /> Save Triage Record</>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddMeasurementModal;