import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../../utils/supabaseClient';
import { useAuth } from '../../src/hooks/useAuth';
import { toast } from 'react-hot-toast';
import { sendEmailNotification } from '../../src/services/EmailNotificationService';
import {
  BsArrowLeft, BsXLg, BsExclamationTriangleFill, BsSearch, BsPerson, BsRulers, BsHeartPulse, BsClock, BsArrowUpRight, BsArrowDownRight,
  BsDash, BsFillBagFill, BsInfoCircle, BsPersonCircle, BsGeoAlt, BsGenderMale, BsGenderFemale, BsGenderAmbiguous, BsPlusCircle,
  BsSave, BsPersonPlus
} from 'react-icons/bs';
import {
  calculateZScore, calculateBMI, getAgeGroup, getGrowthStage
} from '../../utils/growthLogic';

interface Child {
  id: string;
  first_name: string;
  last_name: string;
  sector: string;
  sex: 'M' | 'F';
  age_months?: number;
  dob?: string;
}

interface Measurement {
  id: string;
  weight: number;
  height: number;
  muac: number;
  status: string;
  recorded_at: string;
}

interface LMS {
  L: number;
  M: number;
  S: number;
}

interface TriageResult {
  status: string;
  label: string;
  note?: string;
  color: string;
  bg: string;
  whz: number;
  baz: number;
  ageGroup: string;
  growthStage: string;
}

const getAgeMonths = (child: Child | null): number => {
  if (!child) return 0;
  if (child.dob) {
    const d = new Date(child.dob);
    if (!isNaN(d.getTime())) {
      const now = new Date();
      let months = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
      if (now.getDate() < d.getDate()) months -= 1;
      return Math.max(0, months);
    }
  }
  return child.age_months || 0;
};

const CHILD_PAGE_SIZE = 20;

const inputClass =
  'w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white';
const labelClass = 'mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300';
const cardClass =
  'rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark';

const MeasurementInput = ({ id, label, icon, value, onChange, required, placeholder, step, min }: any) => (
  <div>
    <label htmlFor={id} className={labelClass}>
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
        className={`${inputClass} pl-10`}
        required={required}
      />
    </div>
  </div>
);

const AddMeasurementPage = () => {
  const navigate = useNavigate();
  const { role, profile, user } = useAuth();
  const [searchParams] = useSearchParams();
  const childIdParam = searchParams.get('child');

  const [loading, setLoading] = useState(true);
  const [selectedChild, setSelectedChild] = useState<Child | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [childrenList, setChildrenList] = useState<Child[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [childrenLimit, setChildrenLimit] = useState(CHILD_PAGE_SIZE);
  const [hasMoreChildren, setHasMoreChildren] = useState(false);

  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [muac, setMuac] = useState('');
  const [headCircumference, setHeadCircumference] = useState('');
  const [midUpperArm, setMidUpperArm] = useState('');
  const [chestCircumference, setChestCircumference] = useState('');
  const [skinfoldThickness, setSkinfoldThickness] = useState('');

  const [notes, setNotes] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [treatment, setTreatment] = useState('');
  const [referralRequired, setReferralRequired] = useState(false);
  const [referralTo, setReferralTo] = useState('');

  const [history, setHistory] = useState<Measurement[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [whzLMS, setWhzLMS] = useState<LMS | null>(null);
  const [bazLMS, setBazLMS] = useState<LMS | null>(null);

  const ageMonths = useMemo(() => getAgeMonths(selectedChild), [selectedChild]);
  const isUnderFive = ageMonths < 60;

  const resetForm = () => {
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

  useEffect(() => {
    const loadChild = async () => {
      if (childIdParam) {
        try {
          const { data, error } = await supabase
            .from('children')
            .select('id, first_name, last_name, sector, sex, age_months, dob')
            .eq('id', childIdParam)
            .single();
          if (error) throw error;
          if (data) setSelectedChild(data);
        } catch (error) {
          console.error('Error loading child:', error);
          toast.error('Failed to load child details');
        }
      }
      setLoading(false);
    };
    loadChild();
  }, [childIdParam]);

  useEffect(() => { setChildrenLimit(CHILD_PAGE_SIZE); }, [searchQuery]);

  useEffect(() => {
    if (selectedChild) return;
    const term = searchQuery.trim().replace(/[%,()]/g, ' ').trim();

    const controller = new AbortController();
    const fetchChildren = async () => {
      setIsSearching(true);
      try {
        let query = supabase
          .from('children')
          .select('id, first_name, last_name, sector, sex, age_months, dob');

        if (role === 'advisor') {
          if (profile?.village) query = query.eq('village', profile.village);
          else if (profile?.sector) query = query.eq('sector', profile.sector);
        }

        if (term.length >= 2) {
          const tokens = term.split(/\s+/).filter(Boolean);
          const orFilter = tokens
            .flatMap(t => [`first_name.ilike.%${t}%`, `last_name.ilike.%${t}%`])
            .join(',');
          query = query.or(orFilter);
        }

        const { data, error } = await query
          .order('first_name', { ascending: true })
          .order('last_name', { ascending: true })
          .range(0, childrenLimit)
          .abortSignal(controller.signal);
        if (error) throw error;

        const rows = data || [];
        setHasMoreChildren(rows.length > childrenLimit);
        setChildrenList(rows.slice(0, childrenLimit));
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          console.error('Error fetching children:', error);
          toast.error('Failed to load children');
        }
      } finally {
        setIsSearching(false);
      }
    };
    const timer = setTimeout(fetchChildren, term ? 300 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [searchQuery, selectedChild, childrenLimit, role, profile?.village, profile?.sector]);

  useEffect(() => {
    if (!selectedChild?.id) return;
    let cancelled = false;
    const fetchHistory = async () => {
      try {
        const { data, error } = await supabase
          .from('measurements')
          .select('*')
          .eq('child_id', selectedChild.id)
          .order('recorded_at', { ascending: false })
          .limit(5);
        if (!error && data && !cancelled) setHistory(data as Measurement[]);
      } catch (error) {
        console.error('Error fetching history:', error);
      }
    };
    fetchHistory();
    return () => { cancelled = true; };
  }, [selectedChild?.id]);

  useEffect(() => {
    setWhzLMS(null);
    setBazLMS(null);

    const h = parseFloat(height);
    if (!selectedChild || !(h > 0)) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        if (isUnderFive) {
          const { data, error } = await supabase
            .from('whz_reference')
            .select('l, m, s')
            .eq('sex', selectedChild.sex)
            .gte('height', h)
            .order('height', { ascending: true })
            .limit(1)
            .single();
          if (!cancelled && !error && data) setWhzLMS({ L: data.l, M: data.m, S: data.s });
        } else {
          const { data, error } = await supabase
            .from('bmi_reference')
            .select('l, m, s')
            .eq('sex', selectedChild.sex)
            .gte('age', ageMonths / 12)
            .order('age', { ascending: true })
            .limit(1)
            .single();
          if (!cancelled && !error && data) setBazLMS({ L: data.l, M: data.m, S: data.s });
        }
      } catch (error) {
        console.error('Error fetching LMS:', error);
      }
    }, 400);

    return () => { cancelled = true; clearTimeout(timer); };
  }, [selectedChild, ageMonths, isUnderFive, height]);

  const zScores = useMemo(() => {
    const w = parseFloat(weight);
    const h = parseFloat(height);
    let whz = 0, waz = 0, haz = 0, baz = 0;

    if (isUnderFive && whzLMS && w > 0 && h > 0) {
      whz = calculateZScore(w, whzLMS.L, whzLMS.M, whzLMS.S);
      waz = calculateZScore(w, 0.1, 10 + ageMonths * 0.1, 0.12);
      haz = calculateZScore(h, 0.1, 60 + ageMonths * 0.5, 0.1);
    } else if (!isUnderFive && bazLMS && w > 0 && h > 0) {
      baz = calculateZScore(calculateBMI(w, h), bazLMS.L, bazLMS.M, bazLMS.S);
    }

    return { whz, waz, haz, baz };
  }, [weight, height, ageMonths, isUnderFive, whzLMS, bazLMS]);

  const triageResult = useMemo<TriageResult>(() => {
    const w = parseFloat(weight);
    const h = parseFloat(height);
    const m = parseFloat(muac);

    const base = {
      whz: zScores.whz,
      baz: zScores.baz,
      ageGroup: getAgeGroup(ageMonths),
      growthStage: getGrowthStage(ageMonths),
    };

    if (!w || !h || !m || !selectedChild) {
      return {
        ...base, status: 'PENDING', label: 'Waiting...',
        color: 'text-gray-400', bg: 'bg-gray-100 dark:bg-gray-800/50',
        ageGroup: '--', growthStage: '--',
      };
    }

    const red = { color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20' };
    const orange = { color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20' };
    const green = { color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20' };
    const yellow = { color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-900/20' };

    if (isUnderFive) {
      const muacMm = m * 10;

      if (muacMm < 115) return { ...base, status: 'SAM', label: 'SAM', ...red };

      if (!whzLMS) {
        return {
          ...base, status: 'PENDING', label: 'No reference',
          note: 'WHZ reference not found for this height and sex. Check the height value.',
          color: 'text-gray-400', bg: 'bg-gray-100 dark:bg-gray-800/50',
        };
      }

      if (zScores.whz < -3) return { ...base, status: 'SAM', label: 'SAM', ...red };
      if (zScores.whz < -2 || muacMm < 125) return { ...base, status: 'MAM', label: 'MAM', ...orange };
      return { ...base, status: 'NORMAL', label: 'Normal', ...green };
    }

    if (!bazLMS) {
      return {
        ...base, status: 'PENDING', label: 'No reference',
        note: 'BMI-for-age reference not found for this age and sex.',
        color: 'text-gray-400', bg: 'bg-gray-100 dark:bg-gray-800/50',
      };
    }

    const baz = zScores.baz;
    if (baz < -3) return { ...base, status: 'SEVERE_THINNESS', label: 'Severe Thinness', ...red };
    if (baz < -2) return { ...base, status: 'THINNESS', label: 'Thinness', ...orange };
    if (baz < 1) return { ...base, status: 'NORMAL', label: 'Normal', ...green };
    if (baz < 2) return { ...base, status: 'OVERWEIGHT', label: 'Overweight', ...yellow };
    return { ...base, status: 'OBESE', label: 'Obese', ...red };
  }, [weight, height, muac, selectedChild, ageMonths, isUnderFive, zScores, whzLMS, bazLMS]);

  const alerts = useMemo(() => {
    const messages: string[] = [];
    const w = parseFloat(weight);
    const h = parseFloat(height);
    const m = parseFloat(muac);
    const last = history[0];

    if (!isUnderFive) {
      messages.push(`Child is ${ageMonths} months old (over 5 years). Using BMI-for-age (BAZ) instead of WHZ.`);
    }

    if (w > 0 && w < 2.0) messages.push(`Critically low weight: ${w}kg`);

    if (last && w) {
      const wChange = ((w - last.weight) / last.weight) * 100;
      if (wChange <= -5) {
        messages.push(`Severe weight loss: ${Math.abs(wChange).toFixed(1)}% since last measurement`);
      }
    }

    if (h && last && h < last.height) {
      messages.push(`Height decreased from ${last.height}cm to ${h}cm`);
    }

    if (m) {
      if (isUnderFive && m < 11.5) messages.push(`Critical MUAC: ${m}cm (SAM)`);
      else if (isUnderFive && m < 12.5) messages.push(`Low MUAC: ${m}cm (MAM)`);
      else if (!isUnderFive && m < 23) messages.push(`Low MUAC: ${m}cm`);
    }

    if (isUnderFive && whzLMS) {
      if (zScores.whz < -3) messages.push(`Severe Acute Malnutrition (SAM): WHZ = ${zScores.whz.toFixed(2)}`);
      else if (zScores.whz < -2) messages.push(`Moderate Acute Malnutrition (MAM): WHZ = ${zScores.whz.toFixed(2)}`);
    }

    return messages;
  }, [weight, height, muac, history, ageMonths, isUnderFive, zScores, whzLMS]);

  const handleSelectChild = (child: Child) => {
    resetForm();
    setSelectedChild(child);
    setSearchQuery('');
    setChildrenList([]);
  };

  const handleChangeChild = () => {
    resetForm();
    setSelectedChild(null);
    setChildrenList([]);
    setSearchQuery('');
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
    if (w > 150 || h > 250 || m > 50) {
      toast.error('Please check the units: weight in kg, height and MUAC in cm');
      return;
    }
    if (triageResult.status === 'PENDING') {
      toast.error(triageResult.note || 'Assessment cannot be classified yet');
      return;
    }

    setIsSubmitting(true);
    const loadingToast = toast.loading('Saving measurement...');

    try {
      const finalBMI = calculateBMI(w, h);

      const safe = (n: number) => (isNaN(n) ? 0 : n);
      const safeWHZ = safe(zScores.whz);
      const safeWAZ = safe(zScores.waz);
      const safeHAZ = safe(zScores.haz);
      const safeBAZ = safe(zScores.baz);

      const summary =
        `Age: ${ageMonths} months | Under 5: ${isUnderFive ? 'Yes' : 'No'} | ` +
        `Status: ${triageResult.status} | ` +
        `Z-Scores: WHZ=${safeWHZ.toFixed(2)}, WAZ=${safeWAZ.toFixed(2)}, HAZ=${safeHAZ.toFixed(2)}, BAZ=${safeBAZ.toFixed(2)} | ` +
        `BMI: ${finalBMI.toFixed(1)} | ` +
        `Head Circ: ${headCircumference || 'N/A'}cm | MUAC: ${m}cm`;
      const notesText = notes.trim() ? `${summary}\nNotes: ${notes.trim()}` : summary;

      const { error } = await supabase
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
          status: triageResult.status,
          age_months: ageMonths,
          recorded_at: new Date().toISOString(),
          recorded_by: user?.id || null,
          notes: notesText,
          symptoms: symptoms.trim() || null,
          diagnosis: diagnosis.trim() || null,
          treatment: treatment.trim() || null,
          referral_required: referralRequired,
          referral_to: referralRequired ? (referralTo.trim() || null) : null,
        });

      if (error) {
        console.error('Supabase insert error:', error);
        throw new Error(error.message);
      }

      toast.success('Assessment saved successfully!', { id: loadingToast });

      sendEmailNotification('measurement_created', selectedChild.id, triageResult.status)
        .catch(err => console.error('Email notification failed:', err));

      navigate(`/${role}/measurements`);
    } catch (error: any) {
      console.error('Error saving measurement:', error);
      toast.error(error.message || 'Failed to save measurement', { id: loadingToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTrendIcon = () => {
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

  const fmtZ = (z: number) => (z !== 0 ? z.toFixed(2) : '--');

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl p-4 md:p-6 2xl:p-10">
      <div className="mb-6 flex items-center gap-4">
        <button
          onClick={() => navigate(`/${role}/measurements`)}
          className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
        >
          <BsArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-black dark:text-white">New Assessment</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Record child growth measurements per WHO standards</p>
        </div>
      </div>

      <div className="space-y-6">
        <div className={cardClass}>
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Child</h3>

          {!selectedChild ? (
            <div className="space-y-3">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <BsSearch size={16} />
                </span>
                <input
                  type="text"
                  autoFocus
                  className={`${inputClass} pl-10 pr-10`}
                  placeholder="Search child by name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500"
                  >
                    <BsXLg size={14} />
                  </button>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => navigate(`/${role}/children/add`)}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-white"
                >
                  <BsPersonPlus size={16} />
                  Register New Child
                </button>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {searchQuery.trim().length > 1 ? 'Search results' : 'Registered children'}
                </p>
                <div className="max-h-80 space-y-2 overflow-y-auto custom-scrollbar">
                  {isSearching && childrenList.length === 0 ? (
                    <div className="flex items-center justify-center py-4">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                      <span className="ml-2 text-sm text-gray-500">Loading children...</span>
                    </div>
                  ) : childrenList.length > 0 ? (
                    <>
                      {childrenList.map((child) => {
                        const childAge = getAgeMonths(child);
                        const childUnder5 = childAge < 60;
                        return (
                          <button
                            type="button"
                            key={child.id}
                            onClick={() => handleSelectChild(child)}
                            className="group flex w-full items-center gap-3 rounded-lg border border-stroke p-3 text-left transition-colors hover:border-primary hover:bg-primary/5 dark:border-strokedark"
                          >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                              <BsPerson size={20} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-bold text-black dark:text-white">
                                {child.first_name} {child.last_name}
                              </p>
                              <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                <span className="flex items-center gap-0.5">
                                  {getGenderIcon(child.sex)}
                                  {child.sex === 'M' ? 'Male' : child.sex === 'F' ? 'Female' : 'N/A'}
                                </span>
                                <span>•</span>
                                <span>{childAge} months</span>
                                <span>•</span>
                                <span className="flex items-center gap-0.5">
                                  <BsGeoAlt size={10} />
                                  {child.sector || 'N/A'}
                                </span>
                                <span>•</span>
                                <span className={childUnder5 ? 'text-green-500' : 'text-yellow-500'}>
                                  {childUnder5 ? 'Under 5' : 'Over 5'}
                                </span>
                              </div>
                            </div>
                            <span className="text-xs font-bold text-primary opacity-0 transition-opacity group-hover:opacity-100">
                              Select →
                            </span>
                          </button>
                        );
                      })}
                      {hasMoreChildren && (
                        <button
                          type="button"
                          onClick={() => setChildrenLimit(l => l + CHILD_PAGE_SIZE)}
                          disabled={isSearching}
                          className="w-full rounded-lg border border-stroke py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-strokedark dark:text-gray-300 dark:hover:bg-gray-800"
                        >
                          {isSearching ? 'Loading...' : 'Load more'}
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-2 py-8 text-center">
                      <BsInfoCircle className="text-3xl text-gray-300 dark:text-gray-600" />
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {searchQuery.trim().length > 1 ? 'No children found' : 'No children registered yet'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                    <BsPersonCircle size={26} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="truncate text-lg font-bold text-black dark:text-white">
                      {selectedChild.first_name} {selectedChild.last_name}
                    </h4>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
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
                      <span>{ageMonths} months</span>
                      <span>•</span>
                      <span className={isUnderFive ? 'text-green-500' : 'text-yellow-500'}>
                        {isUnderFive ? 'Under 5' : 'Over 5'}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleChangeChild}
                  disabled={isSubmitting}
                  className="self-start text-sm font-bold text-primary hover:underline disabled:opacity-50 sm:self-center"
                >
                  Change
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-primary/10 pt-3">
                <span className={`rounded-full bg-white px-2 py-0.5 text-xs font-bold dark:bg-boxdark ${triageResult.color}`}>
                  {triageResult.status}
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
        </div>

        {selectedChild && (
          <form onSubmit={handleSubmit} className="space-y-6">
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

            <div className={cardClass}>
              <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Required Measurements</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <MeasurementInput
                  id="weight" label="Weight (kg)" icon={<BsFillBagFill size={16} />}
                  value={weight} onChange={setWeight} required step="0.01" min="0.1"
                />
                <MeasurementInput
                  id="height" label="Height (cm)" icon={<BsRulers size={16} />}
                  value={height} onChange={setHeight} required step="0.1" min="0.1"
                />
                <MeasurementInput
                  id="muac" label="MUAC (cm)" icon={<BsHeartPulse size={16} />}
                  value={muac} onChange={setMuac} required step="0.1" min="0.1"
                />
              </div>
            </div>

            <div className={cardClass}>
              <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Assessment Result</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className={`rounded-xl border border-stroke p-4 dark:border-strokedark ${triageResult.bg}`}>
                  <p className="text-xs font-bold uppercase text-gray-500">Status</p>
                  <p className={`text-xl font-black ${triageResult.color}`}>{triageResult.label}</p>
                  {triageResult.status !== 'PENDING' && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {isUnderFive ? `WHZ ${triageResult.whz.toFixed(2)}` : `BAZ ${triageResult.baz.toFixed(2)}`}
                    </p>
                  )}
                </div>
                <div className="rounded-xl border border-stroke bg-gray-50 p-4 dark:border-strokedark dark:bg-boxdark-2">
                  <p className="text-xs font-bold uppercase text-gray-500">MUAC</p>
                  <p className="text-xl font-black text-black dark:text-white">
                    {muac || '--'} <span className="text-sm font-normal text-gray-500">cm</span>
                  </p>
                  <p className="text-xs text-gray-400">
                    {!muac ? '--' : parseFloat(muac) < 11.5 ? 'SAM' : parseFloat(muac) < 12.5 ? 'MAM' : 'Normal'}
                  </p>
                </div>
                <div className="rounded-xl border border-stroke bg-gray-50 p-4 dark:border-strokedark dark:bg-boxdark-2">
                  <p className="text-xs font-bold uppercase text-gray-500">WAZ (est.)</p>
                  <p className="text-xl font-black text-black dark:text-white">{fmtZ(zScores.waz)}</p>
                </div>
                <div className="rounded-xl border border-stroke bg-gray-50 p-4 dark:border-strokedark dark:bg-boxdark-2">
                  <p className="text-xs font-bold uppercase text-gray-500">HAZ (est.)</p>
                  <p className="text-xl font-black text-black dark:text-white">{fmtZ(zScores.haz)}</p>
                </div>
              </div>
              {triageResult.note && (
                <p className="mt-3 flex items-start gap-2 text-sm text-amber-600 dark:text-amber-400">
                  <BsInfoCircle className="mt-0.5 shrink-0" size={14} />
                  {triageResult.note}
                </p>
              )}
            </div>

            <div className={cardClass}>
              <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Optional Measurements</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <MeasurementInput
                  id="head_circ" label="Head Circumference (cm)" icon={<BsPlusCircle size={16} />}
                  value={headCircumference} onChange={setHeadCircumference} step="0.1"
                />
                <MeasurementInput
                  id="mid_upper_arm" label="Mid-Upper Arm Circ. (cm)" icon={<BsPlusCircle size={16} />}
                  value={midUpperArm} onChange={setMidUpperArm} step="0.1"
                />
                <MeasurementInput
                  id="chest_circ" label="Chest Circumference (cm)" icon={<BsPlusCircle size={16} />}
                  value={chestCircumference} onChange={setChestCircumference} step="0.1"
                />
                <MeasurementInput
                  id="skinfold" label="Skinfold Thickness (mm)" icon={<BsPlusCircle size={16} />}
                  value={skinfoldThickness} onChange={setSkinfoldThickness} step="0.1"
                />
              </div>
            </div>

            <div className={cardClass}>
              <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Clinical Information</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="symptoms" className={labelClass}>Symptoms</label>
                  <input
                    id="symptoms" type="text" value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    placeholder="e.g. Fever, cough, diarrhea"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="diagnosis" className={labelClass}>Diagnosis</label>
                  <input
                    id="diagnosis" type="text" value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="e.g. Severe Acute Malnutrition"
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="treatment" className={labelClass}>Treatment Given</label>
                  <input
                    id="treatment" type="text" value={treatment}
                    onChange={(e) => setTreatment(e.target.value)}
                    placeholder="e.g. Therapeutic feeding, antibiotics"
                    className={inputClass}
                  />
                </div>
                <div>
                  <span className={labelClass}>Referral Required?</span>
                  <div className="mt-2 flex items-center gap-4">
                    <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <input
                        type="radio" name="referral" checked={referralRequired}
                        onChange={() => setReferralRequired(true)}
                        className="h-4 w-4 text-primary focus:ring-primary"
                      />
                      Yes
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <input
                        type="radio" name="referral" checked={!referralRequired}
                        onChange={() => setReferralRequired(false)}
                        className="h-4 w-4 text-primary focus:ring-primary"
                      />
                      No
                    </label>
                  </div>
                </div>
                {referralRequired && (
                  <div>
                    <label htmlFor="referralTo" className={labelClass}>Referral To</label>
                    <input
                      id="referralTo" type="text" value={referralTo}
                      onChange={(e) => setReferralTo(e.target.value)}
                      placeholder="e.g. Hospital, nutrition center"
                      className={inputClass}
                    />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label htmlFor="notes" className={labelClass}>Additional Notes</label>
                  <textarea
                    id="notes" rows={2} value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Additional observations or comments..."
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>
            </div>

            {history.length > 0 && (
              <div className={cardClass}>
                <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <h3 className="text-lg font-semibold text-black dark:text-white">Previous Measurement</h3>
                  <span className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                    <BsClock size={14} />
                    {new Date(history[0].recorded_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <span><span className="text-gray-500">Weight:</span> <span className="font-medium text-black dark:text-white">{history[0].weight}kg</span></span>
                  <span><span className="text-gray-500">Height:</span> <span className="font-medium text-black dark:text-white">{history[0].height}cm</span></span>
                  <span><span className="text-gray-500">MUAC:</span> <span className="font-medium text-black dark:text-white">{history[0].muac}cm</span></span>
                  <span className="flex items-center gap-1">{getTrendIcon()}</span>
                  <span className="text-gray-500">Status:</span>
                  <span className={`font-bold ${history[0].status === 'SAM' ? 'text-red-500' :
                    history[0].status === 'MAM' ? 'text-orange-500' :
                      'text-green-500'
                    }`}>
                    {history[0].status || 'N/A'}
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => navigate(`/${role}/measurements`)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-stroke bg-white px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <BsXLg size={14} /> Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || triageResult.status === 'PENDING'}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <BsSave size={18} /> {isSubmitting ? 'Saving...' : 'Save Assessment'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AddMeasurementPage;