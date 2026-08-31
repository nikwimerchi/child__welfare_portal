/* src/pages/admin/AddMeasurementPage.tsx */
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { sendEmailNotification } from '../../src/services/EmailNotificationService';
import {
  BsArrowLeft,
  BsXLg,
  BsExclamationTriangleFill,
  BsCheckCircleFill,
  BsSearch,
  BsPerson,
  BsRulers,
  BsHeartPulse,
  BsClock,
  BsArrowUpRight,
  BsArrowDownRight,
  BsDash,
  BsFillBagFill,
  BsInfoCircle,
  BsPersonCircle,
  BsGeoAlt,
  BsCalendar3,
  BsGenderMale,
  BsGenderFemale,
  BsGenderAmbiguous,
  BsPlusCircle,
  BsClipboard,
  BsActivity,
  BsHospital,
  BsFileMedical,
  BsSave,
  BsExclamationCircle,
  BsPersonPlus
} from 'react-icons/bs';
import {
  calculateZScore,
  calculateBMI,
  getClinicalStatus,
  getAgeGroup,
  getGrowthStage
} from '../../utils/growthLogic';

// Types
interface Child {
  id: string;
  first_name: string;
  last_name: string;
  sector: string;
  district: string;
  village: string;
  sex: 'M' | 'F';
  age_months?: number;
  dob?: string;
}

interface Measurement {
  id: string;
  child_id: string;
  weight: number;
  height: number;
  muac: number;
  head_circumference?: number;
  mid_upper_arm_circumference?: number;
  chest_circumference?: number;
  skinfold_thickness?: number;
  whz_score: number;
  waz_score: number;
  haz_score: number;
  bmi: number;
  bmi_z_score?: number;
  status: string;
  recorded_at: string;
  age_months: number;
  recorded_by?: string;
  notes?: string;
  symptoms?: string;
  diagnosis?: string;
  treatment?: string;
  referral_required?: boolean;
  referral_to?: string;
  created_at?: string;
}

interface LMS {
  L: number;
  M: number;
  S: number;
}

interface TriageResult {
  status: string;
  label: string;
  color: string;
  bg: string;
  whz: number;
  waz: number;
  haz: number;
  baz: number;
  ageGroup: string;
  growthStage: string;
  isUnderFive: boolean;
}

// Helper Input Component
const MeasurementInput = ({ id, label, icon, value, onChange, required, placeholder, step, min }: any) => (
  <div>
    <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">{icon}</span>
      <input
        id={id}
        type="number"
        step={step || '0.01'}
        min={min || '0'}
        placeholder={placeholder || '0.0'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-stroke bg-white py-3 pl-10 pr-4 text-gray-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:ring-primary/30"
        required={required}
      />
    </div>
  </div>
);

// Main Component
const AddMeasurementPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const childIdParam = searchParams.get('child');

  // ─── State ──────────────────────────────────
  const [loading, setLoading] = useState(true);
  const [selectedChild, setSelectedChild] = useState<Child | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [childrenList, setChildrenList] = useState<Child[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Measurements
  const [weight, setWeight] = useState<string>('');
  const [height, setHeight] = useState<string>('');
  const [muac, setMuac] = useState<string>('');
  const [headCircumference, setHeadCircumference] = useState<string>('');
  const [midUpperArm, setMidUpperArm] = useState<string>('');
  const [chestCircumference, setChestCircumference] = useState<string>('');
  const [skinfoldThickness, setSkinfoldThickness] = useState<string>('');

  // Clinical
  const [notes, setNotes] = useState<string>('');
  const [symptoms, setSymptoms] = useState<string>('');
  const [diagnosis, setDiagnosis] = useState<string>('');
  const [treatment, setTreatment] = useState<string>('');
  const [referralRequired, setReferralRequired] = useState<boolean>(false);
  const [referralTo, setReferralTo] = useState<string>('');

  const [history, setHistory] = useState<Measurement[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // LMS references
  const [whzLMS, setWhzLMS] = useState<LMS | null>(null);
  const [bazLMS, setBazLMS] = useState<LMS | null>(null);

  // ─── Load child from URL ────────────────────
  useEffect(() => {
    const loadChild = async () => {
      if (childIdParam) {
        try {
          const { data, error } = await supabase
            .from('children')
            .select('id, first_name, last_name, sector, district, village, sex, age_months, dob')
            .eq('id', childIdParam)
            .single();

          if (error) throw error;
          if (data) {
            setSelectedChild(data);
            // Pre-fill previous measurements? We'll fetch history in a separate effect.
          }
        } catch (error) {
          console.error('Error loading child:', error);
          toast.error('Failed to load child details');
        }
      }
      setLoading(false);
    };
    loadChild();
  }, [childIdParam]);

  // ─── Child search ──────────────────────────
  useEffect(() => {
    if (!selectedChild && searchQuery.length > 1) {
      const controller = new AbortController();
      const fetchChildren = async () => {
        setIsSearching(true);
        try {
          const { data, error } = await supabase
            .from('children')
            .select('id, first_name, last_name, sector, district, village, age_months, sex, dob')
            .or(`first_name.ilike.%${searchQuery}%,last_name.ilike.%${searchQuery}%`)
            .limit(5)
            .abortSignal(controller.signal);
          if (error) throw error;
          setChildrenList(data || []);
        } catch (error: any) {
          if (error.name !== 'AbortError') {
            console.error('Error fetching children:', error);
            toast.error('Failed to search children');
          }
        } finally {
          setIsSearching(false);
        }
      };
      const timer = setTimeout(fetchChildren, 300);
      return () => { clearTimeout(timer); controller.abort(); };
    }
  }, [searchQuery, selectedChild]);

  // ─── Fetch measurement history ─────────────
  useEffect(() => {
    if (!selectedChild?.id) return;
    const fetchHistory = async () => {
      try {
        const { data, error } = await supabase
          .from('measurements')
          .select('*')
          .eq('child_id', selectedChild.id)
          .order('recorded_at', { ascending: false })
          .limit(5);
        if (!error && data) setHistory(data as Measurement[]);
      } catch (error) {
        console.error('Error fetching history:', error);
      }
    };
    fetchHistory();
  }, [selectedChild?.id]);

  // ─── Fetch LMS (WHZ or BAZ) ────────────────
  useEffect(() => {
    if (!selectedChild || !height || !weight) {
      setWhzLMS(null);
      setBazLMS(null);
      return;
    }

    const fetchLMS = async () => {
      const age = selectedChild.age_months || 0;
      const isUnder5 = age < 60;
      const h = parseFloat(height);

      try {
        if (isUnder5 && h > 0) {
          // Fetch WHZ LMS by height
          const { data, error } = await supabase
            .from('whz_reference')
            .select('l, m, s')
            .eq('sex', selectedChild.sex)
            .gte('height', h)
            .order('height', { ascending: true })
            .limit(1)
            .single();

          if (!error && data) {
            setWhzLMS({ L: data.l, M: data.m, S: data.s });
            setBazLMS(null);
          } else {
            setWhzLMS(null);
          }
        } else {
          // Fetch BMI-for-age LMS (needs bmi_reference table)
          const ageYears = age / 12;
          const { data, error } = await supabase
            .from('bmi_reference')
            .select('l, m, s')
            .eq('sex', selectedChild.sex)
            .gte('age', ageYears)
            .order('age', { ascending: true })
            .limit(1)
            .single();

          if (!error && data) {
            setBazLMS({ L: data.l, M: data.m, S: data.s });
            setWhzLMS(null);
          } else {
            // Fallback – log warning
            console.warn('BMI reference not found; using default values');
            setBazLMS({ L: 0.1, M: 15, S: 0.1 });
          }
        }
      } catch (error) {
        console.error('Error fetching LMS:', error);
        setWhzLMS(null);
        setBazLMS(null);
      }
    };

    fetchLMS();
  }, [selectedChild, height, weight]);

  // ─── Compute Z‑scores ──────────────────────
  const zScores = useMemo(() => {
    const w = parseFloat(weight);
    const h = parseFloat(height);
    const age = selectedChild?.age_months || 0;
    const isUnder5 = age < 60;

    let whz = 0, waz = 0, haz = 0, baz = 0;

    if (isUnder5 && whzLMS && w > 0 && h > 0) {
      whz = calculateZScore(w, whzLMS.L, whzLMS.M, whzLMS.S);
      // Approximate WAZ and HAZ – ideally fetch from separate tables
      waz = calculateZScore(w, 0.1, 10 + age * 0.1, 0.12);
      haz = calculateZScore(h, 0.1, 60 + age * 0.5, 0.1);
    } else if (!isUnder5 && bazLMS && w > 0 && h > 0) {
      const bmi = calculateBMI(w, h);
      baz = calculateZScore(bmi, bazLMS.L, bazLMS.M, bazLMS.S);
    }

    return { whz, waz, haz, baz, isUnder5 };
  }, [weight, height, selectedChild, whzLMS, bazLMS]);

  // ─── Triage Result ─────────────────────────
  const triageResult = useMemo<TriageResult>(() => {
    const age = selectedChild?.age_months || 0;
    const isUnder5 = age < 60;
    const w = parseFloat(weight);
    const h = parseFloat(height);
    const m = parseFloat(muac);

    const defaultResult: TriageResult = {
      status: 'PENDING',
      label: 'Waiting...',
      color: 'text-gray-400',
      bg: 'bg-gray-100 dark:bg-gray-800/50',
      whz: 0,
      waz: 0,
      haz: 0,
      baz: 0,
      ageGroup: '--',
      growthStage: '--',
      isUnderFive: isUnder5
    };

    if (!w || !h || !m || !selectedChild) return defaultResult;

    let status = 'NORMAL';
    let label = 'Normal';
    let color = 'text-green-500';
    let bg = 'bg-green-50 dark:bg-green-900/20';

    if (isUnder5) {
      const whz = zScores.whz;
      const muacMm = m * 10;
      if (whz < -3 || muacMm < 115) {
        status = 'SAM';
        label = 'SAM';
        color = 'text-red-500';
        bg = 'bg-red-50 dark:bg-red-900/20';
      } else if (whz < -2 || muacMm < 125) {
        status = 'MAM';
        label = 'MAM';
        color = 'text-orange-500';
        bg = 'bg-orange-50 dark:bg-orange-900/20';
      } else {
        status = 'NORMAL';
        label = 'Normal';
        color = 'text-green-500';
        bg = 'bg-green-50 dark:bg-green-900/20';
      }
    } else {
      const baz = zScores.baz;
      if (baz < -3) {
        status = 'SEVERE_THINNESS';
        label = 'Severe Thinness';
        color = 'text-red-500';
        bg = 'bg-red-50 dark:bg-red-900/20';
      } else if (baz < -2) {
        status = 'THINNESS';
        label = 'Thinness';
        color = 'text-orange-500';
        bg = 'bg-orange-50 dark:bg-orange-900/20';
      } else if (baz < 1) {
        status = 'NORMAL';
        label = 'Normal';
        color = 'text-green-500';
        bg = 'bg-green-50 dark:bg-green-900/20';
      } else if (baz < 2) {
        status = 'OVERWEIGHT';
        label = 'Overweight';
        color = 'text-yellow-500';
        bg = 'bg-yellow-50 dark:bg-yellow-900/20';
      } else {
        status = 'OBESE';
        label = 'Obese';
        color = 'text-red-500';
        bg = 'bg-red-50 dark:bg-red-900/20';
      }
    }

    return {
      status,
      label,
      color,
      bg,
      whz: zScores.whz,
      waz: zScores.waz,
      haz: zScores.haz,
      baz: zScores.baz,
      ageGroup: getAgeGroup(age),
      growthStage: getGrowthStage(age),
      isUnderFive: isUnder5
    };
  }, [weight, height, muac, selectedChild, zScores]);

  // ─── Alerts ─────────────────────────────────
  const alerts = useMemo(() => {
    const messages: string[] = [];
    const w = parseFloat(weight);
    const h = parseFloat(height);
    const m = parseFloat(muac);
    const age = selectedChild?.age_months || 0;
    const last = history[0];

    if (age >= 60) {
      messages.push(`⚠️ Child is ${age} months old (>5 years). Using BMI-for-age (BAZ) instead of WHZ.`);
    }

    if (last && w) {
      const wChange = ((w - last.weight) / last.weight) * 100;
      if (wChange <= -5) {
        messages.push(`⚠️ Severe Weight Loss: ${Math.abs(wChange).toFixed(1)}% since last measurement`);
      }
      if (w < 2.0) {
        messages.push(`⚠️ Critically Low Weight: ${w}kg`);
      }
    }

    if (h && last && h < last.height) {
      messages.push(`⚠️ Height decreased from ${last.height}cm to ${h}cm`);
    }

    if (m) {
      if (age < 60 && m < 11.5) messages.push(`⚠️ Critical MUAC: ${m}cm (SAM)`);
      else if (age < 60 && m < 12.5) messages.push(`⚠️ Low MUAC: ${m}cm (MAM)`);
      else if (age >= 60 && m < 23) messages.push(`⚠️ Low MUAC for adult: ${m}cm`);
    }

    if (age < 60 && zScores.whz < -3) {
      messages.push(`⚠️ Severe Acute Malnutrition (SAM): WHZ = ${zScores.whz.toFixed(2)}`);
    } else if (age < 60 && zScores.whz < -2) {
      messages.push(`⚠️ Moderate Acute Malnutrition (MAM): WHZ = ${zScores.whz.toFixed(2)}`);
    }

    return messages;
  }, [weight, height, muac, history, selectedChild, zScores]);

  // ─── Handlers ──────────────────────────────
  const handleSelectChild = (child: Child) => {
    setSelectedChild(child);
    setSearchQuery('');
    setChildrenList([]);
    // Reset form fields
    setWeight('');
    setHeight('');
    setMuac('');
    setHeadCircumference('');
    setMidUpperArm('');
    setChestCircumference('');
    setSkinfoldThickness('');
    setNotes('');
    setSymptoms('');
    setDiagnosis('');
    setTreatment('');
    setReferralRequired(false);
    setReferralTo('');
    setHistory([]);
    setWhzLMS(null);
    setBazLMS(null);
  };

  const handleChangeChild = () => {
    setSelectedChild(null);
    setChildrenList([]);
    setSearchQuery('');
    setWeight('');
    setHeight('');
    setMuac('');
    // ... reset other fields
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedChild?.id) {
      toast.error('No child selected');
      return;
    }

    const w = parseFloat(weight);
    const h = parseFloat(height);
    const m = parseFloat(muac);

    if (!w || !h || !m) {
      toast.error('Please fill in all required fields (Weight, Height, MUAC)');
      return;
    }

    if (w <= 0 || h <= 0 || m <= 0) {
      toast.error('Values must be greater than 0');
      return;
    }

    setIsSubmitting(true);
    const loadingToast = toast.loading('Saving measurement...');

    try {
      const ageMonths = selectedChild.age_months || 0;
      const finalBMI = calculateBMI(w, h);
      const { data: { user } } = await supabase.auth.getUser();

      const safeWHZ = isNaN(zScores.whz) ? 0 : zScores.whz;
      const safeWAZ = isNaN(zScores.waz) ? 0 : zScores.waz;
      const safeHAZ = isNaN(zScores.haz) ? 0 : zScores.haz;
      const safeBAZ = isNaN(zScores.baz) ? 0 : zScores.baz;

      const notesText =
        `Age: ${ageMonths} months | Under 5: ${ageMonths < 60 ? 'Yes' : 'No'} | ` +
        `Status: ${triageResult.status} | ` +
        `Z-Scores: WHZ=${safeWHZ.toFixed(2)}, WAZ=${safeWAZ.toFixed(2)}, HAZ=${safeHAZ.toFixed(2)}, BAZ=${safeBAZ.toFixed(2)} | ` +
        `BMI: ${finalBMI.toFixed(1)} | ` +
        `Head Circ: ${headCircumference || 'N/A'}cm | MUAC: ${m}cm`;

      const { data: insertData, error } = await supabase
        .from('measurements')
        .insert({
          child_id: selectedChild.id,
          weight: w,
          height: h,
          muac: m,
          head_circumference: headCircumference ? parseFloat(headCircumference) : null,
          mid_upper_arm_circumference: midUpperArm ? parseFloat(midUpperArm) : null,
          chest_circumference: chestCircumference ? parseFloat(chestCircumference) : null,
          skinfold_thickness: skinfoldThickness ? parseFloat(skinfoldThickness) : null,
          whz_score: safeWHZ,
          waz_score: safeWAZ,
          haz_score: safeHAZ,
          bmi: parseFloat(finalBMI.toFixed(2)),
          bmi_z_score: safeBAZ,
          status: triageResult.status || 'PENDING',
          age_months: ageMonths,
          recorded_at: new Date().toISOString(),
          recorded_by: user?.id || null,
          notes: notesText,
          symptoms: symptoms || null,
          diagnosis: diagnosis || null,
          treatment: treatment || null,
          referral_required: referralRequired,
          referral_to: referralTo || null
        })
        .select();

      if (error) {
        console.error('Supabase insert error:', error);
        throw new Error(error.message);
      }

      console.log('Measurement saved:', insertData);
      toast.success('Assessment saved successfully!', { id: loadingToast });

      sendEmailNotification('measurement_created', selectedChild.id, triageResult.status)
        .catch(err => console.error('Email notification failed:', err));

      navigate('/admin/measurements');

    } catch (error: any) {
      console.error('Error saving measurement:', error);
      toast.error(error.message || 'Failed to save measurement', { id: loadingToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTrendIcon = () => {
    if (history.length < 2) return <BsDash className="text-gray-400" />;
    const current = parseFloat(weight);
    const previous = history[0]?.weight;
    if (!current || !previous) return <BsDash className="text-gray-400" />;
    const diff = current - previous;
    if (diff > 0.2) return <BsArrowUpRight className="text-green-500" />;
    if (diff < -0.2) return <BsArrowDownRight className="text-red-500" />;
    return <BsDash className="text-gray-400" />;
  };

  const getGenderIcon = (sex?: string) => {
    if (sex === 'M') return <BsGenderMale className="text-blue-500" />;
    if (sex === 'F') return <BsGenderFemale className="text-pink-500" />;
    return <BsGenderAmbiguous className="text-gray-400" />;
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl p-4 md:p-6 2xl:p-10">
      {/* Header */}
      <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-black dark:text-white sm:text-3xl">
            New Clinical Assessment
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Record child growth measurements per WHO standards
          </p>
        </div>
        <button
          onClick={() => navigate('/admin/measurements')}
          className="inline-flex items-center gap-2 rounded-lg border border-stroke bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <BsArrowLeft size={16} />
          Back
        </button>
      </div>

      <div className="rounded-2xl border border-stroke bg-white p-4 shadow-md dark:border-strokedark dark:bg-boxdark md:p-6">
        {/* Age Warning */}
        {selectedChild && !triageResult.isUnderFive && (
          <div className="mb-4 rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-800 dark:border-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-300">
            <div className="flex items-start gap-2">
              <BsExclamationTriangleFill className="mt-0.5 shrink-0" size={16} />
              <div>
                <p className="font-bold">Child is over 5 years old</p>
                <p className="text-xs">
                  Using BMI‑for‑age Z‑score (BAZ) instead of WHZ. Refer to WHO 2007 growth references.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Child Selection */}
        {!selectedChild ? (
          <div className="space-y-3">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <BsSearch size={18} />
              </span>
              <input
                type="text"
                autoFocus
                className="w-full rounded-lg border border-stroke bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark"
                placeholder="Search child by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500"
                >
                  <BsXLg size={16} />
                </button>
              )}
            </div>

            {/* Register New Child Button */}
            <div className="flex justify-end">
              <button
                onClick={() => navigate('/admin/children/add')}  // <-- Updated route
                className="inline-flex items-center gap-2 rounded-lg bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition hover:bg-primary hover:text-white"
              >
                <BsPersonPlus size={16} />
                Register New Child
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2 custom-scrollbar">
              {isSearching ? (
                <div className="flex items-center justify-center py-4">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                  <span className="ml-2 text-sm text-gray-500">Searching...</span>
                </div>
              ) : childrenList.length > 0 ? (
                childrenList.map((child) => {
                  const age = child.age_months || 0;
                  const isUnder5 = age < 60;
                  return (
                    <button
                      key={child.id}
                      onClick={() => handleSelectChild(child)}
                      className="flex w-full items-center gap-3 rounded-lg border border-stroke p-3 text-left transition hover:border-primary hover:bg-primary/5 dark:border-strokedark"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-meta-4">
                        <BsPerson size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-black dark:text-white">
                          {child.first_name} {child.last_name}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                          <span className="flex items-center gap-0.5">
                            <BsGeoAlt size={10} />
                            {child.sector || 'N/A'}
                          </span>
                          <span>•</span>
                          <span className={isUnder5 ? 'text-green-500' : 'text-yellow-500'}>
                            {isUnder5 ? 'Under 5' : 'Over 5'}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-primary opacity-0 transition-opacity group-hover:opacity-100">
                        Select →
                      </span>
                    </button>
                  );
                })
              ) : searchQuery.length > 1 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                  <BsInfoCircle className="text-3xl text-gray-300" />
                  <p className="text-sm text-gray-500">No children found</p>
                  <p className="text-xs text-gray-400">Try a different search term</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                  <BsSearch className="text-3xl text-gray-300" />
                  <p className="text-sm text-gray-400">Type at least 2 characters to search</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Active Child Card */
          <div className="mb-6 rounded-xl border-2 border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10 p-4 dark:from-primary/10 dark:to-primary/5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
                  <BsPersonCircle size={32} />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">Active Patient</p>
                  <h4 className="text-xl font-black text-black dark:text-white">
                    {selectedChild.first_name} {selectedChild.last_name}
                  </h4>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                    <span className="flex items-center gap-0.5">
                      <BsGeoAlt size={12} />
                      {selectedChild.sector || 'N/A'}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-0.5">
                      {getGenderIcon(selectedChild.sex)}
                      {selectedChild.sex === 'M' ? 'Male' : 'Female'}
                    </span>
                    <span>•</span>
                    <span className={triageResult.isUnderFive ? 'text-green-500' : 'text-yellow-500'}>
                      {triageResult.isUnderFive ? 'Under 5' : 'Over 5'}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleChangeChild}
                className="self-start text-sm font-bold text-primary hover:underline sm:self-center"
                disabled={isSubmitting}
              >
                Change
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 border-t border-primary/10 pt-3">
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${triageResult.color}`}>
                {triageResult.status || 'PENDING'}
              </span>
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-bold text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                {triageResult.ageGroup}
              </span>
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-bold text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                {triageResult.growthStage}
              </span>
            </div>
          </div>
        )}

        {/* Form */}
        {selectedChild && (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Alerts */}
            {alerts.length > 0 && (
              <div className="space-y-2">
                {alerts.map((msg, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700 dark:border-red-900/30 dark:bg-red-900/20 dark:text-red-400"
                  >
                    <BsExclamationTriangleFill className="mt-0.5 shrink-0" size={14} />
                    <span>{msg}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Triage Summary */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className={`rounded-xl border-2 p-4 ${triageResult.bg} ${triageResult.color}`}>
                <p className="text-xs font-bold uppercase text-gray-500">Status</p>
                <p className={`text-2xl font-black ${triageResult.color}`}>
                  {triageResult.label}
                  <span className="ml-1 text-sm font-normal opacity-70">
                    ({triageResult.isUnderFive ? `WHZ ${triageResult.whz.toFixed(2)}` : `BAZ ${triageResult.baz.toFixed(2)}`})
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-stroke bg-gray-50 p-4 dark:bg-meta-4/50">
                <p className="text-xs font-bold uppercase text-gray-500">MUAC</p>
                <p className="text-2xl font-black text-black dark:text-white">
                  {muac || '--'} <span className="text-sm font-normal text-gray-500">cm</span>
                </p>
                <p className="text-xs text-gray-400">
                  {muac && parseFloat(muac) < 11.5 ? 'SAM' :
                    muac && parseFloat(muac) < 12.5 ? 'MAM' :
                      muac ? 'Normal' : '--'}
                </p>
              </div>
              <div className="rounded-xl border border-stroke bg-gray-50 p-4 dark:bg-meta-4/50">
                <p className="text-xs font-bold uppercase text-gray-500">WAZ</p>
                <p className="text-2xl font-black text-black dark:text-white">
                  {zScores.waz.toFixed(2) || '--'}
                </p>
              </div>
              <div className="rounded-xl border border-stroke bg-gray-50 p-4 dark:bg-meta-4/50">
                <p className="text-xs font-bold uppercase text-gray-500">HAZ</p>
                <p className="text-2xl font-black text-black dark:text-white">
                  {zScores.haz.toFixed(2) || '--'}
                </p>
              </div>
            </div>

            {/* Required Measurements */}
            <div className="rounded-xl border border-stroke bg-gray-50 p-4 dark:bg-meta-4/50">
              <h3 className="text-sm font-bold uppercase text-gray-500">Required Measurements</h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <MeasurementInput
                  id="weight"
                  label="Weight (kg)"
                  icon={<BsFillBagFill size={16} />}
                  value={weight}
                  onChange={setWeight}
                  required
                  step="0.01"
                  min="0.1"
                />
                <MeasurementInput
                  id="height"
                  label="Height (cm)"
                  icon={<BsRulers size={16} />}
                  value={height}
                  onChange={setHeight}
                  required
                  step="0.1"
                  min="0.1"
                />
                <MeasurementInput
                  id="muac"
                  label="MUAC (cm)"
                  icon={<BsHeartPulse size={16} />}
                  value={muac}
                  onChange={setMuac}
                  required
                  step="0.1"
                  min="0.1"
                />
              </div>
            </div>

            {/* Optional Measurements */}
            <div className="rounded-xl border border-stroke bg-gray-50 p-4 dark:bg-meta-4/50">
              <h3 className="text-sm font-bold uppercase text-gray-500">Optional Measurements</h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <MeasurementInput
                  id="head_circ"
                  label="Head Circumference (cm)"
                  icon={<BsPlusCircle size={16} />}
                  value={headCircumference}
                  onChange={setHeadCircumference}
                  step="0.1"
                />
                <MeasurementInput
                  id="mid_upper_arm"
                  label="Mid-Upper Arm Circ. (cm)"
                  icon={<BsPlusCircle size={16} />}
                  value={midUpperArm}
                  onChange={setMidUpperArm}
                  step="0.1"
                />
                <MeasurementInput
                  id="chest_circ"
                  label="Chest Circumference (cm)"
                  icon={<BsPlusCircle size={16} />}
                  value={chestCircumference}
                  onChange={setChestCircumference}
                  step="0.1"
                />
                <MeasurementInput
                  id="skinfold"
                  label="Skinfold Thickness (mm)"
                  icon={<BsPlusCircle size={16} />}
                  value={skinfoldThickness}
                  onChange={setSkinfoldThickness}
                  step="0.1"
                />
              </div>
            </div>

            {/* Clinical Information */}
            <div className="rounded-xl border border-stroke bg-gray-50 p-4 dark:bg-meta-4/50">
              <h3 className="text-sm font-bold uppercase text-gray-500">Clinical Information</h3>
              <div className="mt-4 space-y-4">
                <div>
                  <label htmlFor="symptoms" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Symptoms
                  </label>
                  <input
                    id="symptoms"
                    type="text"
                    placeholder="e.g., Fever, cough, diarrhea..."
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    className="w-full rounded-lg border border-stroke bg-white py-3 px-4 text-gray-700 outline-none focus:border-primary dark:border-strokedark dark:bg-meta-4 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="diagnosis" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Diagnosis
                  </label>
                  <input
                    id="diagnosis"
                    type="text"
                    placeholder="e.g., Severe Acute Malnutrition"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    className="w-full rounded-lg border border-stroke bg-white py-3 px-4 text-gray-700 outline-none focus:border-primary dark:border-strokedark dark:bg-meta-4 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="treatment" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Treatment Given
                  </label>
                  <input
                    id="treatment"
                    type="text"
                    placeholder="e.g., Therapeutic feeding, Antibiotics..."
                    value={treatment}
                    onChange={(e) => setTreatment(e.target.value)}
                    className="w-full rounded-lg border border-stroke bg-white py-3 px-4 text-gray-700 outline-none focus:border-primary dark:border-strokedark dark:bg-meta-4 dark:text-white"
                  />
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div>
                    <span className="block text-sm font-medium text-gray-700 dark:text-gray-300">Referral Required?</span>
                    <div className="mt-1 flex items-center gap-4">
                      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                        <input
                          type="radio"
                          checked={referralRequired === true}
                          onChange={() => setReferralRequired(true)}
                          className="h-4 w-4 text-primary focus:ring-primary"
                        />
                        Yes
                      </label>
                      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                        <input
                          type="radio"
                          checked={referralRequired === false}
                          onChange={() => setReferralRequired(false)}
                          className="h-4 w-4 text-primary focus:ring-primary"
                        />
                        No
                      </label>
                    </div>
                  </div>
                  {referralRequired && (
                    <div className="flex-1">
                      <label htmlFor="referralTo" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Referral To
                      </label>
                      <input
                        id="referralTo"
                        type="text"
                        placeholder="e.g., Hospital, Nutrition Center..."
                        value={referralTo}
                        onChange={(e) => setReferralTo(e.target.value)}
                        className="w-full rounded-lg border border-stroke bg-white py-3 px-4 text-gray-700 outline-none focus:border-primary dark:border-strokedark dark:bg-meta-4 dark:text-white"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label htmlFor="notes" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Additional Notes
              </label>
              <textarea
                id="notes"
                rows={2}
                placeholder="Additional observations or comments..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-stroke bg-white py-3 px-4 text-gray-700 outline-none focus:border-primary dark:border-strokedark dark:bg-meta-4 dark:text-white resize-none"
              />
            </div>

            {/* Previous Measurement */}
            {history.length > 0 && (
              <div className="rounded-xl border border-stroke bg-gray-50 p-4 dark:bg-meta-4/50">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <span className="text-sm font-medium text-gray-500">Previous Measurement</span>
                  <span className="flex items-center gap-1 text-sm text-gray-500">
                    <BsClock size={14} />
                    {new Date(history[0].recorded_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
                  <span><span className="text-gray-500">Weight:</span> <span className="font-medium">{history[0].weight}kg</span></span>
                  <span><span className="text-gray-500">Height:</span> <span className="font-medium">{history[0].height}cm</span></span>
                  <span><span className="text-gray-500">MUAC:</span> <span className="font-medium">{history[0].muac}cm</span></span>
                  <span className="flex items-center gap-1 font-bold">{getTrendIcon()}</span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs">
                  <span className="text-gray-500">Status:</span>
                  <span className={`font-bold ${
                    history[0].status === 'SAM' ? 'text-red-500' :
                    history[0].status === 'MAM' ? 'text-orange-500' :
                    'text-green-500'
                  }`}>
                    {history[0].status || 'N/A'}
                  </span>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting || !triageResult.status || triageResult.status === 'PENDING'}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 font-bold text-white shadow-lg shadow-primary/30 transition-all hover:scale-[1.02] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                  Saving...
                </>
              ) : (
                <>
                  <BsSave size={18} />
                  Save Assessment
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AddMeasurementPage;