/**
 * Growth Logic Utility for CFWPortal
 * Implements WHO 2006 Standards & Rwandan 'Ifishi' Triage.
 */

export interface LMS {
  L: number;
  M: number;
  S: number;
}

export interface Measurement {
  whz_score: number;
  recorded_at: string;
  status?: string;
}

// FIX: Added the missing interface export for the dashboard
export interface GrowthTrend {
  deltaZ: number;
  status: 'improving' | 'deteriorating' | 'stable';
  color: string;
  icon: string;
}

/**
 * Calculates the WHO Z-score with linear correction for extreme values (<-3 or >3).
 */
export const calculateZScore = (value: number, lms: LMS): number => {
  const { L, M, S } = lms;
  const zScore = (Math.pow(value / M, L) - 1) / (L * S);

  if (Math.abs(zScore) <= 3) return Number(zScore.toFixed(2));

  const zBoundary = zScore > 0 ? 3 : -3;
  const zNearBoundary = zScore > 0 ? 2 : -2;
  const valBoundary = M * Math.pow(1 + L * S * zBoundary, 1 / L);
  const valNearBoundary = M * Math.pow(1 + L * S * zNearBoundary, 1 / L);

  const sdDistance = Math.abs(valBoundary - valNearBoundary);
  const adjustedZ = zBoundary + (value - valBoundary) / sdDistance;

  return Number(adjustedZ.toFixed(2));
};

/**
 * Calculates BMI: weight (kg) / height (m)^2
 */
export const calculateBMI = (weight: number, heightInCm: number): number => {
  if (!weight || !heightInCm) return 0;
  const bmi = weight / (Math.pow(heightInCm / 100, 2));
  return Number(bmi.toFixed(2));
};

/**
 * Triage Helper based on Rwandan 'Ifishi' standards.
 */
export const getClinicalStatus = (whz: number, muac: number) => {
  if (whz < -3 || muac < 115) return { label: 'SAM', color: 'text-red-500' };
  if (whz < -2 || (muac >= 115 && muac <= 125)) return { label: 'MAM', color: 'text-yellow-500' };
  return { label: 'Normal', color: 'text-green-500' };
};

/**
 * Compares current vs previous visit to track recovery direction.
 * Updated to accept Measurement objects for consistency with MeasurementsPage.
 */
export const calculateTrend = (
  current: Measurement,
  previous?: Measurement
): GrowthTrend => {
  if (!previous) {
    return { deltaZ: 0, status: 'stable', color: 'text-gray-400', icon: '—' };
  }

  const deltaZ = Number((current.whz_score - previous.whz_score).toFixed(2));

  if (deltaZ > 0.1) {
    return { deltaZ, status: 'improving', color: 'text-green-500', icon: '↑' };
  }
  if (deltaZ < -0.1) {
    return { deltaZ, status: 'deteriorating', color: 'text-red-500', icon: '↓' };
  }

  return { deltaZ, status: 'stable', color: 'text-yellow-500', icon: '→' };
};