/* src/utils/growthLogic.ts */

export interface WHOReference {
  sex: 'Male' | 'Female';
  age_months: number;
  height: number;
  l: number;
  m: number;
  s: number;
}

export interface GrowthStatus {
  whz: number;
  waz: number;
  haz: number;
  bmi: number;
  status: 'SAM' | 'MAM' | 'NORMAL' | 'PENDING';
  muac_status: 'SAM' | 'MAM' | 'NORMAL';
  age_months: number;
}

export interface GrowthTrend {
  deltaZ: number;
  direction: 'improving' | 'declining' | 'stable';
  color: string;
  label: string;
}

/**
 * Calculate Z-score using the LMS method
 * Z = ((value / M)^L - 1) / (L * S)
 */
export const calculateZScore = (
  value: number,
  l: number,
  m: number,
  s: number
): number => {
  if (!value || !m || !l || !s) return 0;

  try {
    if (Math.abs(l) < 0.001) {
      // Box-Cox transformation with L=0 (log transformation)
      return Math.log(value / m) / s;
    }
    return (Math.pow(value / m, l) - 1) / (l * s);
  } catch (error) {
    console.error('Error calculating Z-score:', error);
    return 0;
  }
};

/**
 * Calculate BMI
 * BMI = weight / (height in meters)^2
 */
export const calculateBMI = (weight: number, height: number): number => {
  if (!weight || !height || height <= 0) return 0;
  const heightInMeters = height / 100;
  return weight / (heightInMeters * heightInMeters);
};

/**
 * Calculate age in months from date of birth
 */
export const calculateAgeInMonths = (dob: string): number => {
  if (!dob) return 0;
  const birthDate = new Date(dob);
  const today = new Date();
  const months = (today.getFullYear() - birthDate.getFullYear()) * 12;
  const monthDiff = today.getMonth() - birthDate.getMonth();
  return months + monthDiff;
};

/**
 * Get clinical status based on WHZ and MUAC
 */
export const getClinicalStatus = (
  whz: number,
  muac: number
): { status: 'SAM' | 'MAM' | 'NORMAL'; muac_status: 'SAM' | 'MAM' | 'NORMAL' } => {
  let status: 'SAM' | 'MAM' | 'NORMAL' = 'NORMAL';
  let muac_status: 'SAM' | 'MAM' | 'NORMAL' = 'NORMAL';

  // WHZ-based classification
  if (whz < -3) {
    status = 'SAM';
  } else if (whz < -2) {
    status = 'MAM';
  } else {
    status = 'NORMAL';
  }

  // MUAC-based classification
  if (muac < 115) {
    muac_status = 'SAM';
  } else if (muac < 125) {
    muac_status = 'MAM';
  } else {
    muac_status = 'NORMAL';
  }

  // Overall status: take the more severe classification
  if (status === 'SAM' || muac_status === 'SAM') {
    return { status: 'SAM', muac_status };
  } else if (status === 'MAM' || muac_status === 'MAM') {
    return { status: 'MAM', muac_status };
  }

  return { status: 'NORMAL', muac_status };
};

/**
 * Calculate growth trend between two measurements
 */
export const calculateGrowthTrend = (
  current: any,
  previous: any | null
): GrowthTrend => {
  if (!previous) {
    return {
      deltaZ: 0,
      direction: 'stable',
      color: 'text-gray-400',
      label: 'First measurement'
    };
  }

  const deltaZ = (current.whz_score || 0) - (previous.whz_score || 0);
  const direction = deltaZ > 0.1 ? 'improving' : deltaZ < -0.1 ? 'declining' : 'stable';
  const color = direction === 'improving'
    ? 'text-green-500'
    : direction === 'declining'
      ? 'text-red-500'
      : 'text-gray-400';
  const label = direction === 'improving'
    ? 'Improving'
    : direction === 'declining'
      ? 'Declining'
      : 'Stable';

  return { deltaZ, direction, color, label };
};

/**
 * Check if child is under 5 years (60 months)
 */
export const isUnderFive = (ageMonths: number): boolean => {
  return ageMonths < 60;
};

/**
 * Get WHO classification for age group
 */
export const getAgeGroup = (ageMonths: number): string => {
  if (ageMonths < 6) return '0-5 months';
  if (ageMonths < 12) return '6-11 months';
  if (ageMonths < 24) return '12-23 months';
  if (ageMonths < 36) return '24-35 months';
  if (ageMonths < 48) return '36-47 months';
  if (ageMonths < 60) return '48-59 months';
  return '60+ months';
};

/**
 * Get WHO growth stage
 */
export const getGrowthStage = (ageMonths: number): string => {
  if (ageMonths < 12) return 'Infant';
  if (ageMonths < 24) return 'Toddler';
  if (ageMonths < 36) return 'Early Childhood';
  if (ageMonths < 60) return 'Preschool';
  return 'School Age';
};