// Perhitungan ROI otomasi: murni (pure), tanpa React, agar bisa diuji langsung.
// Asumsi tetap: 22 hari kerja/bulan, 8 jam kerja/hari (176 jam/bulan per staf).

export const WORK_DAYS_PER_MONTH = 22;
export const WORK_HOURS_PER_DAY = 8;
export const WORK_HOURS_PER_MONTH = WORK_DAYS_PER_MONTH * WORK_HOURS_PER_DAY; // 176

export interface RoiInputs {
  staffCount: number;
  salaryPerStaffMonth: number; // Rp per staf per bulan
  repetitiveHoursPerDay: number; // jam repetitif per staf per hari (maks 8)
  savedPercent: number; // 0–100
  implementationCost: number; // Rp, sekali
  monthlyOperatingCost: number; // Rp per bulan
}

export interface RoiResult {
  savedHoursPerMonth: number;
  grossTimeValuePerMonth: number; // dari gaji proporsional
  netPerMonth: number; // gross - biaya operasi
  paybackMonths: number | null; // null = belum balik modal pada asumsi ini
  netPerYear: number; // netPerMonth * 12
  firstYearNet: number; // netPerYear - biaya implementasi
}

const LIMITS = {
  staffCount: 500,
  salaryPerStaffMonth: 1_000_000_000,
  repetitiveHoursPerDay: WORK_HOURS_PER_DAY,
  savedPercent: 100,
  implementationCost: 10_000_000_000,
  monthlyOperatingCost: 1_000_000_000,
} as const;

/** Jadikan angka aman: bukan finite -> 0, negatif -> 0, di atas batas -> batas. */
export function sanitizeRoiInputs(raw: RoiInputs): RoiInputs {
  const clean = (v: number, max: number) => {
    if (!Number.isFinite(v)) return 0;
    return Math.min(Math.max(v, 0), max);
  };
  return {
    staffCount: clean(raw.staffCount, LIMITS.staffCount),
    salaryPerStaffMonth: clean(raw.salaryPerStaffMonth, LIMITS.salaryPerStaffMonth),
    repetitiveHoursPerDay: clean(raw.repetitiveHoursPerDay, LIMITS.repetitiveHoursPerDay),
    savedPercent: clean(raw.savedPercent, LIMITS.savedPercent),
    implementationCost: clean(raw.implementationCost, LIMITS.implementationCost),
    monthlyOperatingCost: clean(raw.monthlyOperatingCost, LIMITS.monthlyOperatingCost),
  };
}

export function calculateRoi(rawInputs: RoiInputs): RoiResult {
  const i = sanitizeRoiInputs(rawInputs);
  const savedHoursPerMonth =
    i.staffCount * i.repetitiveHoursPerDay * WORK_DAYS_PER_MONTH * (i.savedPercent / 100);
  const hourlyRate = i.salaryPerStaffMonth / WORK_HOURS_PER_MONTH;
  const grossTimeValuePerMonth = savedHoursPerMonth * hourlyRate;
  const netPerMonth = grossTimeValuePerMonth - i.monthlyOperatingCost;
  const paybackMonths =
    netPerMonth > 0 ? i.implementationCost / netPerMonth : null;
  const netPerYear = netPerMonth * 12;
  const firstYearNet = netPerYear - i.implementationCost;

  const finite = (v: number) => (Number.isFinite(v) ? v : 0);
  return {
    savedHoursPerMonth: finite(savedHoursPerMonth),
    grossTimeValuePerMonth: finite(grossTimeValuePerMonth),
    netPerMonth: finite(netPerMonth),
    paybackMonths: paybackMonths !== null && Number.isFinite(paybackMonths) ? paybackMonths : null,
    netPerYear: finite(netPerYear),
    firstYearNet: finite(firstYearNet),
  };
}

/**
 * Parse input bebas gaya Indonesia: "6.000.000", "Rp6jt" tidak didukung (huruf dibuang
 * selain pemisah), "1,5" -> 1.5, "2.5" -> 2.5, "70%" -> 70, "" -> 0.
 * Titik ribuan hanya dikenali pada pola 1–3 digit diikuti kelompok 3 digit.
 */
export function parseIdNumberInput(value: string): number {
  let s = value.trim().replace(/\s/g, '').replace(/rp/i, '').replace(/%$/, '');
  if (!s) return 0;
  const hasDot = s.includes('.');
  const hasComma = s.includes(',');
  if (hasDot && hasComma) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (hasComma) {
    s = s.replace(/,/g, '.');
  } else if (hasDot && /^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  const n = Number.parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

const intId = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const oneDecimalId = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** 6000000 -> "6.000.000"; negatif -> "-1.500.000". Selalu finite. */
export function formatIdInt(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return intId.format(Math.round(value));
}

/** Rupiah gaya Indonesia tanpa desimal: 10500000 -> "Rp10.500.000". */
export function formatRupiah(value: number): string {
  if (!Number.isFinite(value)) return 'Rp0';
  const rounded = Math.round(value);
  return `${rounded < 0 ? '-' : ''}Rp${intId.format(Math.abs(rounded))}`;
}

/** Jam: bilangan bulat tampil bulat, pecahan satu desimal koma. 308 -> "308", 12.5 -> "12,5". */
export function formatHours(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Number.isInteger(Math.round(value)) && Math.abs(value - Math.round(value)) < 1e-9
    ? intId.format(Math.round(value))
    : oneDecimalId.format(value);
}

/** Bulan balik modal satu desimal koma: 2.22 -> "2,2". */
export function formatMonths(value: number): string {
  if (!Number.isFinite(value)) return '0,0';
  return oneDecimalId.format(value);
}
