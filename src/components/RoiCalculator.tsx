import { useState } from 'react';
import { useCopy } from '@/lib/i18n';
import { queueContactPrefill, scrollToContact } from '@/lib/contact';
import {
  calculateRoi,
  formatHours,
  formatIdInt,
  formatMonths,
  formatRupiah,
  parseIdNumberInput,
  sanitizeRoiInputs,
  WORK_DAYS_PER_MONTH,
  WORK_HOURS_PER_DAY,
} from '@/lib/roi';

type FieldId = 'staff' | 'salary' | 'hours' | 'percent' | 'implementation' | 'operating';

interface FieldDef {
  id: FieldId;
  label: string;
  hint: string;
  prefix?: string;
  suffix?: string;
  kind: 'int' | 'money' | 'decimal';
  inputMode: 'numeric' | 'decimal';
}

const COPY: Record<'id' | 'en', {
  title: string;
  intro: string;
  assumptions: string;
  fields: FieldDef[];
  resultsTitle: string;
  detailsSummary: string;
  hoursSaved: string;
  timeValue: string;
  operatingEcho: string;
  netMonthly: string;
  payback: string;
  paybackNever: string;
  paybackNow: string;
  netYearly: string;
  firstYear: string;
  incomplete: string;
  negativeHint: string;
  context: string;
  waCta: string;
  source: string;
  monthWord: string;
  hourWord: string;
  hoursPerDay: string;
  perMonth: string;
  waMessage: (lines: string[]) => string;
}> = {
  id: {
    title: 'Berapa waktu yang bisa Anda hemat?',
    intro: 'Ubah angka di bawah untuk melihat perkiraan manfaat dan biaya.',
    assumptions: `Kami menghitung nilai per jam dari gaji bulanan, dengan ${WORK_DAYS_PER_MONTH} hari kerja dan ${WORK_HOURS_PER_DAY} jam per hari.`,
    fields: [
      { id: 'staff', label: 'Jumlah staf pada pekerjaan ini (orang)', hint: '', kind: 'int', inputMode: 'numeric' },
      { id: 'salary', label: 'Gaji rata-rata per staf (Rp/bulan)', hint: '', prefix: 'Rp', kind: 'money', inputMode: 'numeric' },
      { id: 'hours', label: 'Jam per orang tiap hari (maks. 8)', hint: '', kind: 'decimal', inputMode: 'decimal' },
      { id: 'percent', label: 'Perkiraan waktu yang dihemat (%)', hint: '', suffix: '%', kind: 'decimal', inputMode: 'decimal' },
      { id: 'implementation', label: 'Biaya implementasi (sekali bayar)', hint: '', prefix: 'Rp', kind: 'money', inputMode: 'numeric' },
      { id: 'operating', label: 'Biaya operasional (Rp/bulan)', hint: '', prefix: 'Rp', kind: 'money', inputMode: 'numeric' },
    ],
    resultsTitle: 'Perkiraan hasil',
    detailsSummary: 'Lihat rincian perhitungan',
    hoursSaved: 'Jam dihemat per bulan',
    timeValue: 'Nilai waktu per bulan',
    operatingEcho: 'Dikurangi biaya operasi',
    netMonthly: 'Produktivitas bersih per bulan',
    payback: 'Balik modal ekonomis',
    paybackNever: 'Belum balik modal pada asumsi ini',
    paybackNow: 'Segera (implementasi Rp0)',
    netYearly: 'Nilai bersih setahun',
    firstYear: 'Tahun pertama, setelah implementasi',
    incomplete: 'Kalkulator menghitung kolom kosong sebagai nol. Lengkapi data untuk melihat perkiraan yang sesuai.',
    negativeHint: 'Nilai waktu yang dihemat belum melebihi biaya operasional. Uji satu alur kerja dulu untuk mengukur manfaatnya.',
    context:
      'Waktu yang dihemat bisa dipakai untuk pekerjaan lain. Pengeluaran perusahaan belum tentu berkurang.',
    waCta: 'Kirim hitungan ini & minta saran awal',
    source: 'Kalkulator ROI',
    monthWord: 'bulan',
    hourWord: 'jam',
    hoursPerDay: 'jam/hari',
    perMonth: '/bulan',
    waMessage: (lines) =>
      [
        'Halo Kuon Studio, saya sudah mencoba kalkulator ROI di situs dan ingin membahas angkanya.',
        '',
        ...lines,
        '',
        'Mohon info langkah pilot pertamanya. Terima kasih.',
      ].join('\n'),
  },
  en: {
    title: 'Estimate the time your team could save',
    intro: 'Change the numbers to estimate the benefits and costs.',
    assumptions: `We estimate hourly pay from monthly salaries using ${WORK_DAYS_PER_MONTH} workdays a month and ${WORK_HOURS_PER_DAY} hours a day.`,
    fields: [
      { id: 'staff', label: 'Staff on this task (people)', hint: '', kind: 'int', inputMode: 'numeric' },
      { id: 'salary', label: 'Average salary per staff member (Rp/month)', hint: '', prefix: 'Rp', kind: 'money', inputMode: 'numeric' },
      { id: 'hours', label: 'Repetitive hours per staff per day (max. 8)', hint: '', kind: 'decimal', inputMode: 'decimal' },
      { id: 'percent', label: 'Time saved by automation (% of repetitive hours)', hint: '', suffix: '%', kind: 'decimal', inputMode: 'decimal' },
      { id: 'implementation', label: 'Implementation cost (one-off)', hint: '', prefix: 'Rp', kind: 'money', inputMode: 'numeric' },
      { id: 'operating', label: 'Operating cost (Rp/month)', hint: '', prefix: 'Rp', kind: 'money', inputMode: 'numeric' },
    ],
    resultsTitle: 'Estimated result',
    detailsSummary: 'See the full calculation',
    hoursSaved: 'Hours saved per month',
    timeValue: 'Time value per month',
    operatingEcho: 'Less operating cost',
    netMonthly: 'Net productivity per month',
    payback: 'Economic payback',
    paybackNever: 'No payback yet under these assumptions',
    paybackNow: 'Immediately (Rp0 implementation)',
    netYearly: 'Net value per year',
    firstYear: 'First year, after implementation',
    incomplete: 'Empty fields count as zero. Fill them in for a more accurate estimate.',
    negativeHint: 'The estimated value of time saved does not exceed operating costs. Test one workflow first to measure the benefits.',
    context:
      'A time-value simulation, not an automatic cash saving. Test it first on one workflow.',
    waCta: 'Send this estimate & get pilot advice',
    source: 'ROI Calculator',
    monthWord: 'months',
    hourWord: 'hours',
    hoursPerDay: 'hours/day',
    perMonth: '/month',
    waMessage: (lines) =>
      [
        'Hi Kuon Studio, I tried the ROI calculator on your site and would like to discuss the numbers.',
        '',
        ...lines,
        '',
        'Please share the first pilot steps. Thank you.',
      ].join('\n'),
  },
};

const DEFAULTS: Record<FieldId, string> = {
  staff: '5',
  salary: '6.000.000',
  hours: '4',
  percent: '70',
  implementation: '20.000.000',
  operating: '1.500.000',
};

function formatOnBlur(n: number, kind: FieldDef['kind']): string {
  if (kind === 'decimal') {
    return Number.isInteger(n) ? formatIdInt(n) : String(n).replace('.', ',');
  }
  return formatIdInt(n);
}

const RoiCalculator = () => {
  const c = useCopy(COPY);
  const [values, setValues] = useState<Record<FieldId, string>>(DEFAULTS);

  const parsed = sanitizeRoiInputs({
    staffCount: Math.round(parseIdNumberInput(values.staff)),
    salaryPerStaffMonth: Math.round(parseIdNumberInput(values.salary)),
    repetitiveHoursPerDay: parseIdNumberInput(values.hours),
    savedPercent: parseIdNumberInput(values.percent),
    implementationCost: Math.round(parseIdNumberInput(values.implementation)),
    monthlyOperatingCost: Math.round(parseIdNumberInput(values.operating)),
  });
  const result = calculateRoi(parsed);
  const incomplete = Object.values(values).some((value) => !value.trim());
  const negative = !incomplete && result.netPerMonth <= 0;

  const paybackText =
    result.paybackMonths === null
      ? c.paybackNever
      : result.paybackMonths === 0
        ? c.paybackNow
        : `${formatMonths(result.paybackMonths)} ${c.monthWord}`;

  const waText = c.waMessage([
    `• ${c.fields[0].label}: ${formatIdInt(parsed.staffCount)}`,
    `• ${c.fields[1].label}: ${formatRupiah(parsed.salaryPerStaffMonth)}${c.perMonth}`,
    `• ${c.fields[2].label}: ${formatHours(parsed.repetitiveHoursPerDay)} ${c.hoursPerDay}`,
    `• ${c.fields[3].label}: ${formatHours(parsed.savedPercent)}%`,
    `• ${c.fields[4].label}: ${formatRupiah(parsed.implementationCost)}`,
    `• ${c.fields[5].label}: ${formatRupiah(parsed.monthlyOperatingCost)}${c.perMonth}`,
    `• ${c.hoursSaved}: ${formatHours(result.savedHoursPerMonth)} ${c.hourWord}`,
    `• ${c.netMonthly}: ${formatRupiah(result.netPerMonth)}`,
    `• ${c.payback}: ${paybackText}`,
    `• ${c.firstYear}: ${formatRupiah(result.firstYearNet)}`,
  ]);

  const onBlur = (field: FieldDef) => {
    if (!values[field.id].trim()) return;
    const numbers = {
      staff: parsed.staffCount,
      salary: parsed.salaryPerStaffMonth,
      hours: parsed.repetitiveHoursPerDay,
      percent: parsed.savedPercent,
      implementation: parsed.implementationCost,
      operating: parsed.monthlyOperatingCost,
    };
    setValues((prev) => ({ ...prev, [field.id]: formatOnBlur(numbers[field.id], field.kind) }));
  };

  const primaryRows: { label: string; value: string; strong?: boolean }[] = [
    { label: c.hoursSaved, value: `${formatHours(result.savedHoursPerMonth)} ${c.hourWord}` },
    { label: c.netMonthly, value: formatRupiah(result.netPerMonth), strong: true },
    { label: c.payback, value: paybackText, strong: true },
  ];
  const secondaryRows: { label: string; value: string; strong?: boolean }[] = [
    { label: c.timeValue, value: formatRupiah(result.grossTimeValuePerMonth) },
    { label: c.operatingEcho, value: `−${formatRupiah(parsed.monthlyOperatingCost)}` },
    { label: c.netMonthly, value: formatRupiah(result.netPerMonth), strong: true },
    { label: c.netYearly, value: formatRupiah(result.netPerYear) },
    { label: c.firstYear, value: formatRupiah(result.firstYearNet), strong: true },
  ];
  const renderRow = (row: { label: string; value: string; strong?: boolean }) => (
    <div
      key={row.label}
      className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-[var(--line)] py-3 first:border-t-0 first:pt-1"
    >
      <dt className={`text-sm ${row.strong ? 'font-semibold text-[var(--ink)]' : 'text-[var(--muted)]'}`}>{row.label}</dt>
      <dd
        className={`ml-auto max-w-full text-right font-display [overflow-wrap:anywhere] ${
          row.strong ? 'text-base font-bold text-[var(--ink)]' : 'text-[15px] font-semibold text-[var(--muted)]'
        }`}
      >
        {row.value}
      </dd>
    </div>
  );

  return (
    <section id="kalkulator-roi" className="scroll-mt-24 border-t border-[var(--line)] py-14 md:py-[4.5rem]">
      <div className="wrap">
        <h2 className="max-w-2xl font-display text-[clamp(1.9rem,3vw,2.55rem)] font-[590] leading-[1.1] tracking-[-0.055em] text-[var(--ink)]">
          {c.title}
        </h2>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-[var(--muted)]">{c.intro}</p>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">{c.assumptions}</p>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_420px] lg:gap-14">
          <form
            onSubmit={(e) => e.preventDefault()}
            className="grid grid-cols-1 gap-5 sm:grid-cols-2"
            aria-label={c.title}
          >
            {c.fields.map((field) => (
              <div key={field.id}>
                <label htmlFor={`roi-${field.id}`} className="font-display text-sm font-semibold text-[var(--ink)]">
                  {field.label}
                </label>
                <div className="relative mt-1.5">
                  {field.prefix && (
                    <span aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-sm font-semibold text-[var(--muted)]">
                      {field.prefix}
                    </span>
                  )}
                  <input
                    id={`roi-${field.id}`}
                    type="text"
                    inputMode={field.inputMode}
                    autoComplete="off"
                    value={values[field.id]}
                    onChange={(e) => setValues((prev) => ({ ...prev, [field.id]: e.target.value }))}
                    onBlur={() => onBlur(field)}
                    className={`field ${field.prefix ? '!pl-10' : ''} ${field.suffix ? '!pr-10' : ''}`}
                  />
                  {field.suffix && (
                    <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-display text-sm font-semibold text-[var(--muted)]">
                      {field.suffix}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </form>

          <div className="shadow-signature rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-6 md:p-7 lg:sticky lg:top-24 lg:self-start">
            <h3 className="font-display text-base font-semibold text-[var(--ink)]">{c.resultsTitle}</h3>
            <dl aria-live="polite" className="mt-4">
              {primaryRows.map(renderRow)}
            </dl>
            <details className="mt-2">
              <summary className="cursor-pointer py-2 font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]">
                {c.detailsSummary}
              </summary>
              <dl>{secondaryRows.map(renderRow)}</dl>
            </details>
            {incomplete && <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{c.incomplete}</p>}
            {negative && <p className="mt-3 text-sm leading-relaxed text-[var(--danger)]">{c.negativeHint}</p>}
            <p className="mt-4 border-t border-[var(--line)] pt-4 text-sm leading-relaxed text-[var(--muted)]">{c.context}</p>
            <button
              type="button"
              onClick={() => {
                queueContactPrefill({
                  message: waText,
                  source: c.source,
                  page: '/',
                });
                scrollToContact();
              }}
              className="btn-primary mt-5 w-full sm:w-auto"
            >
              {c.waCta}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default RoiCalculator;
