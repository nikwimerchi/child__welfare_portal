/* src/components/Modals/AddMeasurementModal.tsx */
import React, { useState, useMemo, useEffect } from 'react';
import { supabase } from '../../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { sendEmailNotification } from '../../services/EmailNotificationService';
import {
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
  BsFileMedical
} from 'react-icons/bs';
import {
  calculateZScore,
  calculateBMI,
  getClinicalStatus,
  getAgeGroup,
  getGrowthStage
} from '../../../utils/growthLogic';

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

interface AddMeasurementModalProps {
  isOpen: boolean;
  child: Child | null;
  onClose: () => void;
  onSuccess: () => void;
}

interface TriageResult {
  status: string;
  label: string;
  color: string;
  bg: string;
  whz: number;
  waz: number;
  haz: number;
  ageGroup: string;
  growthStage: string;
  isUnderFive: boolean;
}

const AddMeasurementModal: React.FC<AddMeasurementModalProps> = ({
  isOpen,
  child: initialChild,
  onClose,
  onSuccess
}) => {
  // State
  const [selectedChild, setSelectedChild] = useState<Child | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [childrenList, setChildrenList] = useState<Child[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Measurement fields
  const [weight, setWeight] = useState<string>('');
  const [height, setHeight] = useState<string>('');
  const [muac, setMuac] = useState<string>('');
  const [headCircumference, setHeadCircumference] = useState<string>('');
  const [midUpperArm, setMidUpperArm] = useState<string>('');
  const [chestCircumference, setChestCircumference] = useState<string>('');
  const [skinfoldThickness, setSkinfoldThickness] = useState<string>('');

  // Clinical fields
  const [notes, setNotes] = useState<string>('');
  const [symptoms, setSymptoms] = useState<string>('');
  const [diagnosis, setDiagnosis] = useState<string>('');
  const [treatment, setTreatment] = useState<string>('');
  const [referralRequired, setReferralRequired] = useState<boolean>(false);
  const [referralTo, setReferralTo] = useState<string>('');

  const [history, setHistory] = useState<Measurement[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentLMS, setCurrentLMS] = useState<LMS | null>(null);
  const [zScores, setZScores] = useState({
    whz: 0,
    waz: 0,
    haz: 0
  });

  const activeChild = initialChild || selectedChild;

  // =============================================
  // 1. FETCH CHILDREN FROM SUPABASE
  // =============================================
  useEffect(() => {
    if (isOpen && !initialChild && searchQuery.length > 1) {
      const fetchChildren = async () => {
        setIsSearching(true);
        try {
          const { data, error } = await supabase
            .from('children')
            .select('id, first_name, last_name, sector, district, village, age_months, sex, dob')
            .or(`first_name.ilike.%${searchQuery}%,last_name.ilike.%${searchQuery}%`)
            .limit(5);

          if (error) throw error;
          setChildrenList(data || []);
        } catch (error) {
          console.error('Error fetching children:', error);
          toast.error('Failed to search children');
        } finally {
          setIsSearching(false);
        }
      };

      const debounce = setTimeout(fetchChildren, 300);
      return () => clearTimeout(debounce);
    }
  }, [searchQuery, isOpen, initialChild]);

  // =============================================
  // 2. FETCH MEASUREMENT HISTORY & WHO REFERENCE
  // =============================================
  useEffect(() => {
    const fetchData = async () => {
      if (!activeChild?.id) return;

      try {
        // Fetch measurement history for this child
        const { data: hist, error: histError } = await supabase
          .from('measurements')
          .select('*')
          .eq('child_id', activeChild.id)
          .order('recorded_at', { ascending: false })
          .limit(5);

        if (!histError && hist) {
          setHistory(hist as Measurement[]);
        }

        // Fetch WHO reference data for Z-score calculation
        const lookupHeight = parseFloat(height) || 45.0;
        const { data: lms, error: lmsError } = await supabase
          .from('whz_reference')
          .select('l, m, s')
          .eq('sex', activeChild.sex)
          .gte('height', lookupHeight)
          .order('height', { ascending: true })
          .limit(1)
          .single();

        if (lms && !lmsError) {
          setCurrentLMS({ L: lms.l, M: lms.m, S: lms.s });
        } else {
          // Fallback LMS values
          setCurrentLMS({ L: 0.1, M: 10.0, S: 0.1 });
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    if (isOpen && activeChild?.id) {
      fetchData();
    }
  }, [isOpen, activeChild?.id, height]);

  // =============================================
  // 3. CALCULATE Z-SCORES IN REAL-TIME
  // =============================================
  useEffect(() => {
    const w = parseFloat(weight);
    const h = parseFloat(height);
    const age = activeChild?.age_months || 0;

    if (w && h && currentLMS) {
      // WHZ (Weight-for-Height Z-score)
      const whz = calculateZScore(w, currentLMS.L, currentLMS.M, currentLMS.S);
      // WAZ (Weight-for-Age Z-score)
      const waz = calculateZScore(w, 0.1, 10 + age * 0.1, 0.12);
      // HAZ (Height-for-Age Z-score)
      const haz = calculateZScore(h, 0.1, 60 + age * 0.5, 0.1);

      setZScores({
        whz: parseFloat(whz.toFixed(2)),
        waz: parseFloat(waz.toFixed(2)),
        haz: parseFloat(haz.toFixed(2))
      });
    }
  }, [weight, height, currentLMS, activeChild]);

  // =============================================
  // 4. TRIAGE RESULT
  // =============================================
  const triageResult = useMemo<TriageResult>(() => {
    const w = parseFloat(weight);
    const m = parseFloat(muac);
    const ageMonths = activeChild?.age_months || 0;
    const isUnder5 = ageMonths < 60;

    if (!w || isNaN(w) || !currentLMS || !zScores.whz) {
      return {
        status: 'PENDING',
        label: 'Waiting...',
        color: 'text-gray-400',
        bg: 'bg-gray-100 dark:bg-gray-800/50',
        whz: 0,
        waz: 0,
        haz: 0,
        ageGroup: '--',
        growthStage: '--',
        isUnderFive: isUnder5
      };
    }

    const clinicalStatus = getClinicalStatus(zScores.whz, m * 10);

    return {
      ...clinicalStatus,
      whz: zScores.whz,
      waz: zScores.waz,
      haz: zScores.haz,
      label: clinicalStatus.status,
      color: clinicalStatus.status === 'NORMAL'
        ? 'text-green-500'
        : clinicalStatus.status === 'MAM'
          ? 'text-orange-500'
          : 'text-red-500',
      bg: clinicalStatus.status === 'NORMAL'
        ? 'bg-green-50 dark:bg-green-900/20'
        : clinicalStatus.status === 'MAM'
          ? 'bg-orange-50 dark:bg-orange-900/20'
          : 'bg-red-50 dark:bg-red-900/20',
      ageGroup: getAgeGroup(ageMonths),
      growthStage: getGrowthStage(ageMonths),
      isUnderFive: isUnder5
    };
  }, [weight, muac, currentLMS, zScores, activeChild]);

  // =============================================
  // 5. ALERTS
  // =============================================
  const alerts = useMemo(() => {
    const messages: string[] = [];
    const currW = parseFloat(weight);
    const currH = parseFloat(height);
    const lastRecord = history[0];
    const ageMonths = activeChild?.age_months || 0;

    // Age check
    if (ageMonths >= 60) {
      messages.push(`⚠️ Child is ${ageMonths} months old (over 5 years). WHO standards apply to children under 5 years.`);
    }

    // Weight alerts
    if (lastRecord && currW) {
      const wChange = ((currW - lastRecord.weight) / lastRecord.weight) * 100;
      if (wChange <= -5) {
        messages.push(`⚠️ Severe Weight Loss: ${Math.abs(wChange).toFixed(1)}% since last measurement`);
      }
      if (currW < 2.0) {
        messages.push(`⚠️ Critically Low Weight: ${currW}kg`);
      }
    }

    // Height alert
    if (currH && lastRecord && currH < lastRecord.height) {
      messages.push(`⚠️ Height decreased from ${lastRecord.height}cm to ${currH}cm`);
    }

    // MUAC alert
    const m = parseFloat(muac);
    if (m && m > 0) {
      if (m < 115) messages.push(`⚠️ Critical MUAC: ${m}cm (SAM)`);
      else if (m < 125) messages.push(`⚠️ Low MUAC: ${m}cm (MAM)`);
    }

    // WHZ alert
    if (zScores.whz < -3) {
      messages.push(`⚠️ Severe Acute Malnutrition (SAM): WHZ = ${zScores.whz}`);
    } else if (zScores.whz < -2) {
      messages.push(`⚠️ Moderate Acute Malnutrition (MAM): WHZ = ${zScores.whz}`);
    }

    return messages;
  }, [weight, height, muac, history, activeChild, zScores]);

  // =============================================
  // 6. HANDLERS
  // =============================================
  const handleSelectChild = (child: Child) => {
    setSelectedChild(child);
    setSearchQuery('');
    setChildrenList([]);
    resetForm();
  };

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
    setCurrentLMS(null);
    setZScores({ whz: 0, waz: 0, haz: 0 });
  };

  // =============================================
  // 7. SUBMIT TO SUPABASE
  // =============================================
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!activeChild?.id) {
      toast.error('No child selected');
      return;
    }

    const w = parseFloat(weight);
    const h = parseFloat(height);
    const m = parseFloat(muac);

    if (!w || !h || !m) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (w <= 0 || h <= 0 || m <= 0) {
      toast.error('Values must be greater than 0');
      return;
    }

    setIsSubmitting(true);
    const loadingToast = toast.loading('Saving measurement...');

    try {
      const finalBMI = calculateBMI(w, h);
      const ageMonths = activeChild.age_months || 0;
      const { data: { user } } = await supabase.auth.getUser();

      const safeWHZ = isNaN(zScores.whz) ? 0 : zScores.whz;
      const safeWAZ = isNaN(zScores.waz) ? 0 : zScores.waz;
      const safeHAZ = isNaN(zScores.haz) ? 0 : zScores.haz;

      // Build notes with all measurements
      const notesText = `Age: ${ageMonths} months | Under 5: ${ageMonths < 60 ? 'Yes' : 'No'} | ` +
        `Status: ${triageResult.status} | ` +
        `Head Circ: ${headCircumference || 'N/A'}cm | ` +
        `Mid-Upper Arm: ${midUpperArm || 'N/A'}cm | ` +
        `Chest Circ: ${chestCircumference || 'N/A'}cm | ` +
        `Skinfold: ${skinfoldThickness || 'N/A'}mm | ` +
        `Z-Scores: WHZ=${safeWHZ}, WAZ=${safeWAZ}, HAZ=${safeHAZ}`;

      // =============================================
      // INSERT INTO SUPABASE measurements TABLE
      // =============================================
      const { data: insertData, error } = await supabase
        .from('measurements')
        .insert({
          child_id: activeChild.id,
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
          bmi_z_score: 0, // Placeholder - calculate if needed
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

      console.log('Measurement saved successfully:', insertData);

      void sendEmailNotification('measurement_created', activeChild.id, triageResult.status);
      toast.success('Clinical record saved successfully!', { id: loadingToast });

      // Call onSuccess callback to refresh parent component
      onSuccess();

      // Reset form
      resetForm();

    } catch (error: any) {
      console.error('Error saving measurement:', error);
      toast.error(error.message || 'Failed to save measurement', { id: loadingToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      resetForm();
      setSelectedChild(null);
      setSearchQuery('');
      setChildrenList([]);
      onClose();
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-lg max-h-[95vh] overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-boxdark border border-stroke dark:border-strokedark">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stroke bg-[#F9FAFB] px-4 py-4 dark:border-strokedark dark:bg-[#24303F] sm:px-6 sm:py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <BsHeartPulse size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-black dark:text-white sm:text-xl">New Clinical Assessment</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">Record child growth measurements (WHO Standards)</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-all dark:hover:bg-gray-800"
            disabled={isSubmitting}
          >
            <BsXLg size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-5">
          {/* Age Warning */}
          {activeChild && !triageResult.isUnderFive && (
            <div className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-800 dark:border-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-300">
              <div className="flex items-start gap-2">
                <BsExclamationTriangleFill className="mt-0.5 shrink-0" size={16} />
                <div>
                  <p className="font-bold">⚠️ Child is over 5 years old</p>
                  <p className="text-xs">WHO growth standards apply to children under 5 years (0-59 months).</p>
                </div>
              </div>
            </div>
          )}

          {/* Child Selection */}
          {!activeChild ? (
            <div className="space-y-3">
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <BsSearch size={16} />
                </div>
                <input
                  type="text"
                  autoFocus
                  className="w-full rounded-lg border border-stroke bg-gray-50 py-3 pl-10 pr-4 outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark transition-all"
                  placeholder="Search child by name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-danger transition-colors"
                  >
                    <BsXLg size={14} />
                  </button>
                )}
              </div>

              <div className="max-h-48 overflow-y-auto space-y-2 custom-scrollbar">
                {isSearching ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                    <span className="ml-2 text-sm text-gray-500">Searching...</span>
                  </div>
                ) : childrenList.length > 0 ? (
                  childrenList.map((child) => {
                    const ageMonths = child.age_months || 0;
                    return (
                      <button
                        key={child.id}
                        onClick={() => handleSelectChild(child)}
                        className="flex w-full items-center gap-3 rounded-lg border border-stroke p-3 transition-all hover:border-primary hover:bg-primary/5 dark:border-strokedark"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-meta-4">
                          <BsPerson size={20} />
                        </div>
                        <div className="flex-1 min-w-0 text-left">
                          <p className="font-bold text-black dark:text-white">
                            {child.first_name} {child.last_name}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[10px] text-gray-500 dark:text-gray-400">
                            <span className="flex items-center gap-0.5">
                              <BsGeoAlt size={10} />
                              {child.sector || 'N/A'}
                            </span>
                            <span>•</span>
                            <span className={ageMonths >= 60 ? 'text-yellow-500' : 'text-green-500'}>
                              {ageMonths >= 60 ? '⚠️' : '✅'}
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
                    <BsInfoCircle className="text-3xl text-gray-300 dark:text-gray-600" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">No children found</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">Try a different search term</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-8 text-center">
                    <BsSearch className="text-3xl text-gray-300 dark:text-gray-600" />
                    <p className="text-sm text-gray-400 dark:text-gray-500">Type at least 2 characters to search</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Active Child Display */
            <div className="rounded-lg border-2 border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10 p-4 dark:from-primary/10 dark:to-primary/5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
                    <BsPersonCircle size={32} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Active Patient</p>
                    <h4 className="text-xl font-black text-black dark:text-white">
                      {activeChild.first_name} {activeChild.last_name}
                    </h4>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <span className="flex items-center gap-0.5">
                        <BsGeoAlt size={12} />
                        {activeChild.sector || 'N/A'}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-0.5">
                        {getGenderIcon(activeChild.sex)}
                        {activeChild.sex === 'M' ? 'Male' : activeChild.sex === 'F' ? 'Female' : 'Other'}
                      </span>
                      <span>•</span>
                      <span className={triageResult.isUnderFive ? 'text-green-500' : 'text-yellow-500'}>
                        {triageResult.isUnderFive ? 'Under 5 ✅' : 'Over 5 ⚠️'}
                      </span>
                    </div>
                  </div>
                </div>
                {!initialChild && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChild(null);
                      setChildrenList([]);
                      setSearchQuery('');
                      resetForm();
                    }}
                    className="text-xs font-bold text-primary hover:underline transition-colors"
                    disabled={isSubmitting}
                  >
                    Change
                  </button>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-primary/10 pt-3">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${triageResult.color}`}>
                  {triageResult.status || 'PENDING'}
                </span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                  {triageResult.ageGroup}
                </span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                  {triageResult.growthStage}
                </span>
              </div>
            </div>
          )}

          {/* Measurement Form */}
          {activeChild && (
            <form onSubmit={handleSubmit} className="space-y-5 animate-in fade-in slide-in-from-bottom-2">
              {/* Alerts */}
              {alerts.length > 0 && (
                <div className="space-y-2">
                  {alerts.map((msg, i) => (
                    <div key={i} className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700 dark:border-red-900/30 dark:bg-red-900/20 dark:text-red-400">
                      <BsExclamationTriangleFill className="mt-0.5 shrink-0" size={14} />
                      <span>{msg}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Status Display */}
              <div className="grid grid-cols-2 gap-3">
                <div className={`rounded-lg border-2 p-3 transition-colors ${triageResult.bg} ${triageResult.color}`}>
                  <span className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">Status (WHZ)</span>
                  <p className={`text-2xl font-black ${triageResult.color}`}>
                    {triageResult.label}
                    <span className="ml-1 text-sm font-normal opacity-70">
                      ({triageResult.whz || '--'})
                    </span>
                  </p>
                  <p className="text-[10px] text-gray-400">{triageResult.ageGroup}</p>
                </div>
                <div className="rounded-lg border border-stroke bg-gray-50 p-3 dark:bg-meta-4/50">
                  <span className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">MUAC</span>
                  <p className="text-2xl font-black text-black dark:text-white">
                    {muac || '--'} <span className="text-sm font-normal text-gray-500">cm</span>
                  </p>
                  <p className="text-[10px] text-gray-400">
                    {muac && parseFloat(muac) < 115 ? 'SAM ⚠️' :
                      muac && parseFloat(muac) < 125 ? 'MAM ⚠️' :
                        muac ? 'Normal ✅' : '--'}
                  </p>
                </div>
                <div className="rounded-lg border border-stroke bg-gray-50 p-3 dark:bg-meta-4/50">
                  <span className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">WAZ</span>
                  <p className="text-2xl font-black text-black dark:text-white">
                    {zScores.waz || '--'}
                  </p>
                  <p className="text-[10px] text-gray-400">Weight-for-Age</p>
                </div>
                <div className="rounded-lg border border-stroke bg-gray-50 p-3 dark:bg-meta-4/50">
                  <span className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">HAZ</span>
                  <p className="text-2xl font-black text-black dark:text-white">
                    {zScores.haz || '--'}
                  </p>
                  <p className="text-[10px] text-gray-400">Height-for-Age</p>
                </div>
              </div>

              {/* BMI and Age */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-stroke bg-gray-50 p-3 dark:bg-meta-4/50">
                  <span className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">BMI</span>
                  <p className="text-xl font-black text-black dark:text-white">
                    {weight && height ? calculateBMI(parseFloat(weight), parseFloat(height)).toFixed(1) : '--'}
                  </p>
                </div>
                <div className="rounded-lg border border-stroke bg-gray-50 p-3 dark:bg-meta-4/50">
                  <span className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">Growth Stage</span>
                  <p className="text-xl font-black text-black dark:text-white">
                    {triageResult.growthStage || '--'}
                  </p>
                  <p className="text-[10px] text-gray-400">{triageResult.ageGroup}</p>
                </div>
              </div>

              {/* WHO Standard Measurements - Required Fields */}
              <div className="border-b border-stroke pb-3 dark:border-strokedark">
                <h4 className="mb-3 text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                  <BsHeartPulse className="inline mr-1" size={12} />
                  Required Measurements (WHO Standards)
                </h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">
                      Weight (kg) <span className="text-danger">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                        <BsFillBagFill size={14} />
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={weight}
                        onChange={(e) => setWeight(e.target.value)}
                        className="w-full rounded-lg border border-stroke bg-gray-50 py-3 pl-10 pr-4 outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark transition-all"
                        required
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">
                      Height (cm) <span className="text-danger">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                        <BsRulers size={14} />
                      </span>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        placeholder="0.0"
                        value={height}
                        onChange={(e) => setHeight(e.target.value)}
                        className="w-full rounded-lg border border-stroke bg-gray-50 py-3 pl-10 pr-4 outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark transition-all"
                        required
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">
                      MUAC (cm) <span className="text-danger">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="0.0"
                      value={muac}
                      onChange={(e) => setMuac(e.target.value)}
                      className="w-full rounded-lg border border-stroke bg-gray-50 py-3 px-4 outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark transition-all"
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              </div>

              {/* Optional WHO Measurements */}
              <div className="border-b border-stroke pb-3 dark:border-strokedark">
                <h4 className="mb-3 text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                  <BsPlusCircle className="inline mr-1" size={12} />
                  Optional Measurements
                </h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">
                      Head Circumference (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="0.0"
                      value={headCircumference}
                      onChange={(e) => setHeadCircumference(e.target.value)}
                      className="w-full rounded-lg border border-stroke bg-gray-50 py-3 px-4 outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark transition-all"
                      disabled={isSubmitting}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">
                      Mid-Upper Arm Circumference (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="0.0"
                      value={midUpperArm}
                      onChange={(e) => setMidUpperArm(e.target.value)}
                      className="w-full rounded-lg border border-stroke bg-gray-50 py-3 px-4 outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark transition-all"
                      disabled={isSubmitting}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">
                      Chest Circumference (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="0.0"
                      value={chestCircumference}
                      onChange={(e) => setChestCircumference(e.target.value)}
                      className="w-full rounded-lg border border-stroke bg-gray-50 py-3 px-4 outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark transition-all"
                      disabled={isSubmitting}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">
                      Skinfold Thickness (mm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="0.0"
                      value={skinfoldThickness}
                      onChange={(e) => setSkinfoldThickness(e.target.value)}
                      className="w-full rounded-lg border border-stroke bg-gray-50 py-3 px-4 outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark transition-all"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              </div>

              {/* Clinical Notes */}
              <div className="border-b border-stroke pb-3 dark:border-strokedark">
                <h4 className="mb-3 text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                  <BsClipboard className="inline mr-1" size={12} />
                  Clinical Information
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">
                      Symptoms
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Fever, cough, diarrhea..."
                      value={symptoms}
                      onChange={(e) => setSymptoms(e.target.value)}
                      className="w-full rounded-lg border border-stroke bg-gray-50 py-3 px-4 outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark transition-all"
                      disabled={isSubmitting}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">
                      Diagnosis
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Severe Acute Malnutrition"
                      value={diagnosis}
                      onChange={(e) => setDiagnosis(e.target.value)}
                      className="w-full rounded-lg border border-stroke bg-gray-50 py-3 px-4 outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark transition-all"
                      disabled={isSubmitting}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">
                      Treatment Given
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Therapeutic feeding, Antibiotics..."
                      value={treatment}
                      onChange={(e) => setTreatment(e.target.value)}
                      className="w-full rounded-lg border border-stroke bg-gray-50 py-3 px-4 outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark transition-all"
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">
                        <BsHospital className="inline mr-1" size={12} />
                        Referral Required?
                      </label>
                      <div className="flex items-center gap-4">
                        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                          <input
                            type="radio"
                            checked={referralRequired === true}
                            onChange={() => setReferralRequired(true)}
                            className="h-4 w-4 text-primary focus:ring-primary"
                            disabled={isSubmitting}
                          />
                          Yes
                        </label>
                        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                          <input
                            type="radio"
                            checked={referralRequired === false}
                            onChange={() => setReferralRequired(false)}
                            className="h-4 w-4 text-primary focus:ring-primary"
                            disabled={isSubmitting}
                          />
                          No
                        </label>
                      </div>
                    </div>
                    {referralRequired && (
                      <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">
                          Referral To
                        </label>
                        <input
                          type="text"
                          placeholder="e.g., Hospital, Nutrition Center..."
                          value={referralTo}
                          onChange={(e) => setReferralTo(e.target.value)}
                          className="w-full rounded-lg border border-stroke bg-gray-50 py-3 px-4 outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark transition-all"
                          disabled={isSubmitting}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">
                  <BsFileMedical className="inline mr-1" size={12} />
                  Additional Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Additional observations or comments..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-stroke bg-gray-50 py-3 px-4 outline-none focus:border-primary focus:bg-white dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:bg-boxdark transition-all resize-none"
                  disabled={isSubmitting}
                />
              </div>

              {/* Previous Measurement */}
              {history.length > 0 && (
                <div className="rounded-lg border border-stroke bg-gray-50 p-3 dark:bg-meta-4/50">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-500 dark:text-gray-400">Previous Measurement</span>
                    <span className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                      <BsClock size={12} />
                      {new Date(history[0].recorded_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-4 text-sm">
                      <span>
                        <span className="text-gray-500">Weight:</span>
                        <span className="ml-1 font-medium text-black dark:text-white">{history[0].weight}kg</span>
                      </span>
                      <span>
                        <span className="text-gray-500">Height:</span>
                        <span className="ml-1 font-medium text-black dark:text-white">{history[0].height}cm</span>
                      </span>
                      <span>
                        <span className="text-gray-500">MUAC:</span>
                        <span className="ml-1 font-medium text-black dark:text-white">{history[0].muac}cm</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-1 font-bold">
                      {getTrendIcon()}
                    </div>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs">
                    <span className="text-gray-500">Status:</span>
                    <span className={`font-bold ${history[0].status === 'SAM' ? 'text-red-500' : history[0].status === 'MAM' ? 'text-orange-500' : 'text-green-500'}`}>
                      {history[0].status || 'N/A'}
                    </span>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting || !triageResult.whz}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-4 font-bold text-white shadow-lg shadow-primary/30 transition-all hover:shadow-xl hover:shadow-primary/40 hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                    Saving...
                  </>
                ) : (
                  <>
                    <BsCheckCircleFill size={18} />
                    Commit Clinical Record
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddMeasurementModal;