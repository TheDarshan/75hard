import { formatInTimeZone } from 'date-fns-tz';
import { UnitSystem } from '../types';

export const KG_PER_LB = 0.45359237;
export const CM_PER_INCH = 2.54;
export const LITERS_PER_FL_OZ = 0.0295735296;
export const LITERS_PER_US_GALLON = 3.785411784;

export const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Dublin',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Madrid',
  'Europe/Amsterdam',
  'Europe/Stockholm',
  'Africa/Johannesburg',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Bangkok',
  'Asia/Singapore',
  'Asia/Hong_Kong',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Australia/Sydney',
  'Australia/Melbourne',
  'Pacific/Auckland'
];

export function detectBrowserTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && isValidTimezone(tz)) return tz;
  } catch {
    // ignore
  }
  return 'UTC';
}

export function isValidTimezone(tz: string): boolean {
  if (!tz || typeof tz !== 'string') return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function getTimezoneOptions(currentTz?: string): string[] {
  const detected = detectBrowserTimezone();
  const set = new Set<string>([detected]);
  if (currentTz && isValidTimezone(currentTz)) set.add(currentTz);
  COMMON_TIMEZONES.forEach((tz) => set.add(tz));
  return Array.from(set);
}

export function getLocalDateTime(timezone?: string): { date: string; time: string; timezone: string } {
  const now = new Date();
  const safeTz = timezone && isValidTimezone(timezone) ? timezone : detectBrowserTimezone();
  try {
    return {
      date: formatInTimeZone(now, safeTz, 'yyyy-MM-dd'),
      time: formatInTimeZone(now, safeTz, 'HH:mm'),
      timezone: safeTz
    };
  } catch {
    return {
      date: now.toISOString().split('T')[0],
      time: now.toISOString().slice(11, 16),
      timezone: 'UTC'
    };
  }
}

export function detectDefaultUnitSystem(): UnitSystem {
  try {
    const locale = navigator.language || '';
    if (locale.toUpperCase().endsWith('-US') || locale.toUpperCase().endsWith('-LR') || locale.toUpperCase().endsWith('-MM')) {
      return 'imperial';
    }
  } catch {
    // ignore
  }
  return 'metric';
}

// Weight helpers (canonical storage: kg)
export function kgToLbs(kg: number): number {
  return Math.round((kg / KG_PER_LB) * 10) / 10;
}

export function lbsToKg(lbs: number): number {
  return Math.round((lbs * KG_PER_LB) * 10) / 10;
}

export function formatWeight(kg: number, unit: UnitSystem = 'metric'): string {
  if (!Number.isFinite(kg)) return '—';
  if (unit === 'imperial') return `${kgToLbs(kg)} lbs`;
  return `${Math.round(kg * 10) / 10} kg`;
}

export function formatWeightDelta(deltaKg: number, unit: UnitSystem = 'metric'): string {
  if (!Number.isFinite(deltaKg)) return '—';
  const val = unit === 'imperial' ? Math.round((deltaKg / KG_PER_LB) * 10) / 10 : Math.round(deltaKg * 10) / 10;
  const suffix = unit === 'imperial' ? 'lbs' : 'kg';
  if (val > 0) return `+${val} ${suffix}`;
  return `${val} ${suffix}`;
}

// Height helpers (canonical storage: cm)
export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = cm / CM_PER_INCH;
  let feet = Math.floor(totalInches / 12);
  let inches = Math.round(totalInches - feet * 12);
  if (inches === 12) {
    feet += 1;
    inches = 0;
  }
  return { feet, inches };
}

export function feetInchesToCm(feet: number, inches: number): number {
  return Math.round(((feet * 12 + inches) * CM_PER_INCH) * 10) / 10;
}

export function formatHeight(cm: number, unit: UnitSystem = 'metric'): string {
  if (!Number.isFinite(cm)) return '—';
  if (unit === 'imperial') {
    const { feet, inches } = cmToFeetInches(cm);
    return `${feet}'${inches}"`;
  }
  return `${Math.round(cm * 10) / 10} cm`;
}

// Hydration helpers (canonical storage: liters)
export function litersToFlOz(liters: number): number {
  return Math.round(liters / LITERS_PER_FL_OZ);
}

export function flOzToLiters(oz: number): number {
  return Math.round(oz * LITERS_PER_FL_OZ * 100) / 100;
}

export function formatWater(liters: number, unit: UnitSystem = 'metric'): string {
  if (!Number.isFinite(liters)) return '—';
  if (unit === 'imperial') return `${litersToFlOz(liters)} fl oz`;
  return `${Math.round(liters * 100) / 100} L`;
}

// Password validation helper (shared between AuthScreen strength bar & submission gate)
export interface PasswordCheckResult {
  hasMinLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  score: number;
  label: 'None' | 'Weak' | 'Fair' | 'Strong';
  isValid: boolean;
}

export function evaluatePassword(password: string): PasswordCheckResult {
  if (!password) {
    return {
      hasMinLength: false,
      hasUpper: false,
      hasLower: false,
      hasNumber: false,
      hasSymbol: false,
      score: 0,
      label: 'None',
      isValid: false
    };
  }

  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  const score = [hasMinLength, hasUpper, hasLower, hasNumber, hasSymbol].filter(Boolean).length;
  const isValid = hasMinLength && hasUpper && hasLower && hasNumber && hasSymbol;

  let label: 'None' | 'Weak' | 'Fair' | 'Strong' = 'Weak';
  if (isValid) label = 'Strong';
  else if (score >= 3) label = 'Fair';

  return { hasMinLength, hasUpper, hasLower, hasNumber, hasSymbol, score, label, isValid };
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.slice(0, maxLength);
}
