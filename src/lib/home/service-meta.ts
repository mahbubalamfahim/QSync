import {
  Activity,
  Building2,
  FlaskConical,
  HeartPulse,
  ScanLine,
} from 'lucide-react';
import type { ServiceType } from '@/types/database';

export const SERVICE_TYPE_META: Record<
  ServiceType,
  { label: string; Icon: typeof FlaskConical }
> = {
  blood_test: { label: 'Blood Test', Icon: FlaskConical },
  xray: { label: 'Digital X-Ray', Icon: ScanLine },
  ecg: { label: 'ECG Screening', Icon: HeartPulse },
  ultrasound: { label: 'Ultrasound', Icon: Activity },
  pathology: { label: 'Pathology', Icon: FlaskConical },
  mri_ct: { label: 'MRI / CT', Icon: ScanLine },
  general_diagnostics: { label: 'Diagnostics', Icon: Building2 },
};

/**
 * Great-circle Haversine distance in kilometers.
 * Returns null if either coordinate pair is missing.
 */
export function calculateDistanceKm(
  fromLat: number | null | undefined,
  fromLng: number | null | undefined,
  toLat: number | null | undefined,
  toLng: number | null | undefined
): number | null {
  if (
    typeof fromLat !== 'number' ||
    typeof fromLng !== 'number' ||
    typeof toLat !== 'number' ||
    typeof toLng !== 'number'
  ) {
    return null;
  }

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(toLat - fromLat);
  const dLng = toRad(toLng - fromLng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(fromLat)) *
      Math.cos(toRad(toLat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}
