/* src/components/Modals/AddMeasurementModal.tsx */
import React, { useState, useMemo, useEffect } from 'react';
import { supabase } from '../../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { BsXLg, BsExclamationTriangleFill, BsCheckCircleFill, BsSearch } from 'react-icons/bs';
// Import your new growth logic helpers
import { calculateZScore, calculateBMI, getClinicalStatus } from '../../../utils/growthLogic';

const AddMeasurementModal = ({ isOpen, child: initialChild, onClose, onSuccess }: any) => {
  const [selectedChild, setSelectedChild] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [childrenList, setChildrenList] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [muac, setMuac] = useState('');
  const [history, setHistory] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // In a real app, you'd fetch the LMS reference from a JSON table or DB based on height/sex
  // Placeholder LMS for demonstration (e.g., Male, 75cm)
  const [currentLMS, setCurrentLMS] = useState({ L: -0.3521, M: 9.4765, S: 0.0823 });

  const activeChild = initialChild || selectedChild;

  // 1. Fetch Children Logic (Unchanged)
  useEffect(() => {
    if (isOpen && !initialChild) {
      const fetchChildren = async () => {
        setIsSearching(true);
        const { data } = await supabase
          .from('children')
          .select('id, first_name, last_name, sector, age_months, sex')
          .ilike('first_name', `%${searchQuery}%`)
          .limit(5);
        setChildrenList(data || []);
        setIsSearching(false);
      };
      const debounce = setTimeout(fetchChildren, 300);
      return () => clearTimeout(debounce);
    }
  }, [searchQuery, isOpen, initialChild]);

  // 2. Fetch History (Unchanged)
  useEffect(() => {
    const fetchHistory = async () => {
      if (!activeChild?.id) return;
      const { data } = await supabase.from('measurements')
        .select('weight, height, recorded_at, whz_score')
        .eq('child_id', activeChild.id)
        .order('recorded_at', { ascending: false })
        .limit(1);
      setHistory(data || []);
    };
    if (isOpen && activeChild?.id) fetchHistory();
  }, [isOpen, activeChild?.id]);

  // 3. Integrated Advanced Triage Logic
  const triageResult = useMemo(() => {
    const w = parseFloat(weight);
    const m = parseFloat(muac);

    if (!w || isNaN(m) || !weight) {
      return { label: 'Incomplete', color: 'text-body', bg: 'bg-gray-100', whz: 0 };
    }

    // A. Calculate WHZ using your linear-corrected utility
    const whz = calculateZScore(w, currentLMS);

    // B. Get Clinical Status (converting cm to mm for the helper)
    const status = getClinicalStatus(whz, m * 10);

    return { ...status, whz, bg: status.label === 'Normal' ? 'bg-meta-3/10' : 'bg-red-500/10' };
  }, [weight, muac, currentLMS]);

  const alerts = useMemo(() => {
    const messages = [];
    const currW = parseFloat(weight);
    const currH = parseFloat(height);
    const lastRecord = history[0];

    if (lastRecord) {
      const wChange = ((currW - lastRecord.weight) / lastRecord.weight) * 100;
      if (currW && wChange <= -5) messages.push(`Severe Weight Loss: ${Math.abs(wChange).toFixed(1)}%`);
      if (currH && currH < lastRecord.height) messages.push(`Data Warning: Height is lower than previous record (${lastRecord.height}cm)`);
    }
    return messages;
  }, [weight, height, history]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild?.id) return;

    setIsSubmitting(true);

    // Calculate final metrics for the DB
    const finalBMI = calculateBMI(parseFloat(weight), parseFloat(height));

    const { error } = await supabase.from('measurements').insert([{
      child_id: activeChild.id,
      weight: parseFloat(weight),
      height: parseFloat(height),
      muac: parseFloat(muac),
      whz_score: triageResult.whz, // Using the advanced Z-score
      bmi: finalBMI,
      status: triageResult.label,
      age_months: activeChild.age_months || 0,
      recorded_at: new Date().toISOString()
    }]);

    if (!error) {
      toast.success("Clinical Record Saved");
      onSuccess();
      onClose();
    } else {
      toast.error("Failed to save record");
    }
    setIsSubmitting(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-boxdark shadow-2xl overflow-hidden border border-stroke dark:border-strokedark">
        <div className="p-6 border-b border-stroke dark:border-strokedark flex justify-between items-center bg-gray-50 dark:bg-meta-4/20">
          <h3 className="font-bold text-lg text-black dark:text-white">New Triage Session</h3>
          <button onClick={onClose} className="hover:text-danger p-2"><BsXLg /></button>
        </div>

        <div className="p-6 space-y-5">
          {/* Patient Selection (Condensed for brevity, same as your search logic) */}
          {!activeChild ? (
            <div className="space-y-3">
              <div className="relative">
                <BsSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-body" />
                <input
                  type="text"
                  className="w-full pl-10 pr-4 py-3 rounded-lg border border-stroke dark:border-strokedark bg-transparent outline-none focus:border-primary"
                  placeholder="Search child name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              {/* Result mapping logic here... */}
            </div>
          ) : (
            <div className="p-4 bg-primary/5 rounded-lg border border-primary/20 flex justify-between items-center">
              <div>
                <p className="text-[10px] font-bold text-primary uppercase">Patient Profile</p>
                <h4 className="font-black text-lg text-black dark:text-white">{activeChild.first_name} {activeChild.last_name}</h4>
                <p className="text-xs text-body">{activeChild.sector} • {activeChild.age_months} Months</p>
              </div>
              {!initialChild && <button onClick={() => setSelectedChild(null)} className="text-xs font-bold text-primary">Change</button>}
            </div>
          )}

          {activeChild && (
            <form onSubmit={handleSubmit} className="space-y-5">
              {alerts.map((msg, i) => (
                <div key={i} className="p-3 bg-red-50 text-red-700 rounded-lg flex items-center gap-2 font-bold text-xs border border-red-100">
                  <BsExclamationTriangleFill className="shrink-0" /> {msg}
                </div>
              ))}

              <div className="grid grid-cols-2 gap-4">
                <div className={`p-4 rounded-lg border border-stroke ${triageResult.bg}`}>
                  <span className="text-[10px] uppercase font-bold text-body block mb-1">Status (WHZ)</span>
                  <p className={`text-xl font-black ${triageResult.color}`}>
                    {triageResult.label} <span className="text-sm font-normal opacity-70">({triageResult.whz})</span>
                  </p>
                </div>
                <div className="p-4 rounded-lg border border-stroke bg-gray-2 dark:bg-meta-4/50">
                  <span className="text-[10px] uppercase font-bold text-body block mb-1">BMI</span>
                  <p className="text-xl font-black text-black dark:text-white">
                    {weight && height ? calculateBMI(parseFloat(weight), parseFloat(height)) : '--'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-body mb-1 block">Weight (kg)</label>
                  <input type="number" step="0.01" value={weight} onChange={e => setWeight(e.target.value)} className="w-full p-3 border border-stroke rounded-lg bg-transparent focus:border-primary outline-none" required />
                </div>
                <div>
                  <label className="text-xs font-bold text-body mb-1 block">Height (cm)</label>
                  <input type="number" step="0.1" value={height} onChange={e => setHeight(e.target.value)} className="w-full p-3 border border-stroke rounded-lg bg-transparent focus:border-primary outline-none" required />
                </div>
                <div>
                  <label className="text-xs font-bold text-body mb-1 block">MUAC (cm)</label>
                  <input type="number" step="0.1" value={muac} onChange={e => setMuac(e.target.value)} className="w-full p-3 border border-stroke rounded-lg bg-transparent focus:border-primary outline-none" required />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-primary text-white py-4 rounded-lg font-bold shadow-lg flex items-center justify-center gap-2 disabled:bg-opacity-50"
              >
                {isSubmitting ? <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <><BsCheckCircleFill /> Save Clinical Record</>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddMeasurementModal;