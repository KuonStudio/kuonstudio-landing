import { useState } from 'react';
import { useCopy } from '@/lib/i18n';
import { waLink } from '@/lib/contact';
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
  eyebrow: string;
  intro: string;
  assumptions: string;
  fields: FieldDef[];
  resultsTitle: string;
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
  monthWord: string;
  hourWord: string;
  hoursPerDay: string;
  perMonth: string;
  waMessage: (lines: string[]) => string;
}> = {
  id: {
    eyebrow: 'Kalkulator ROI',
    intro:
      'Perkirakan jam kerja berulang yang bisa dihemat otomasi, lalu bandingkan dengan biayanya. Ubah angkanya — hasilnya langsung mengikuti.',
    assumptions: `Asumsi tetap: ${WORK_DAYS_PER_MONTH} hari kerja/bulan, ${WORK_HOURS_PER_DAY} jam/hari. Nilai waktu dihitung proporsional dari gaji, bukan potongan gaji otomatis.`,
    fields: [
      { id: 'staff', label: 'Jumlah staf pada pekerjaan ini', hint: 'Orang', kind: 'int', inputMode: 'numeric' },
      { id: 'salary', label: 'Gaji rata-rata per staf', hint: 'Rp / bulan', prefix: 'Rp', kind: 'money', inputMode: 'numeric' },
      { id: 'hours', label: 'Jam repetitif per staf per hari', hint: 'Maks. 8 jam/hari', kind: 'decimal', inputMode: 'decimal' },
      { id: 'percent', label: 'Perkiraan waktu yang dihemat otomasi', hint: '% dari jam repetitif', suffix: '%', kind: 'decimal', inputMode: 'decimal' },
      { id: 'implementation', label: 'Biaya implementasi', hint: 'Sekali bayar, di awal', prefix: 'Rp', kind: 'money', inputMode: 'numeric' },
      { id: 'operating', label: 'Biaya operasional', hint: 'Rp / bulan, setelah jalan', prefix: 'Rp', kind: 'money', inputMode: 'numeric' },
    ],
    resultsTitle: 'Perkiraan hasil',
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
      'Waktu yang dihemat bisa dipakai untuk pekerjaan lain. Pengeluaran kas baru berkurang jika biaya seperti lembur ikut turun. Uji perkiraan ini pada satu alur kerja dulu.',
    waCta: 'Bahas angka ini lewat WhatsApp',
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
    eyebrow: 'ROI Calculator',
    intro:
      'Estimate the repetitive work hours automation could save, then compare it with the cost. Change the numbers — the result follows immediately.',
    assumptions: `Fixed assumptions: ${WORK_DAYS_PER_MONTH} workdays/month, ${WORK_HOURS_PER_DAY} hours/day. Time value is calculated proportionally from salary; it is not an automatic salary cut.`,
    fields: [
      { id: 'staff', label: 'Staff on this task', hint: 'People', kind: 'int', inputMode: 'numeric' },
      { id: 'salary', label: 'Average salary per staff member', hint: 'Rp / month', prefix: 'Rp', kind: 'money', inputMode: 'numeric' },
      { id: 'hours', label: 'Repetitive hours per staff per day', hint: 'Max. 8 hours/day', kind: 'decimal', inputMode: 'decimal' },
      { id: 'percent', label: 'Estimated time saved by automation', hint: '% of repetitive hours', suffix: '%', kind: 'decimal', inputMode: 'decimal' },
      { id: 'implementation', label: 'Implementation cost', hint: 'One-off, upfront', prefix: 'Rp', kind: 'money', inputMode: 'numeric' },
      { id: 'operating', label: 'Operating cost', hint: 'Rp / month, once running', prefix: 'Rp', kind: 'money', inputMode: 'numeric' },
    ],
    resultsTitle: 'Estimated result',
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
      'Time value is not automatic cash saving: it becomes real when freed hours go to other work, overtime drops, or volume grows without extra headcount. Test these numbers with a 1-flow pilot before committing the full budget.',
    waCta: 'Discuss these numbers on WhatsApp',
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

  const resultRows: { label: string; value: string; strong?: boolean }[] = [
    { label: c.hoursSaved, value: `${formatHours(result.savedHoursPerMonth)} ${c.hourWord}` },
    { label: c.timeValue, value: formatRupiah(result.grossTimeValuePerMonth) },
    { label: c.operatingEcho, value: `−${formatRupiah(parsed.monthlyOperatingCost)}` },
    { label: c.netMonthly, value: formatRupiah(result.netPerMonth), strong: true },
    { label: c.payback, value: paybackText, strong: true },
    { label: c.netYearly, value: formatRupiah(result.netPerYear) },
    { label: c.firstYear, value: formatRupiah(result.firstYearNet), strong: true },
  ];

  return (
    <section id="kalkulator-roi" className="scroll-mt-20 border-t border-[#e2e8f0] py-16 md:py-20">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <p className="mt-4 max-w-2xl font-display text-xl font-medium leading-relaxed text-[#0f172a] md:text-2xl">
          {c.intro}
        </p>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#0f172a]/60">{c.assumptions}</p>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_420px] lg:gap-14">
          <form
            onSubmit={(e) => e.preventDefault()}
            className="grid grid-cols-1 gap-5 sm:grid-cols-2"
            aria-label={c.eyebrow}
          >
            {c.fields.map((field) => (
              <div key={field.id}>
                <label htmlFor={`roi-${field.id}`} className="font-display text-sm font-semibold text-[#0f172a]">
                  {field.label}
                </label>
                <div className="relative mt-1.5">
                  {field.prefix && (
                    <span aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-sm font-semibold text-[#0f172a]/45">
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
                    aria-describedby={`roi-hint-${field.id}`}
                    className={`field ${field.prefix ? '!pl-10' : ''} ${field.suffix ? '!pr-10' : ''}`}
                  />
                  {field.suffix && (
                    <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-display text-sm font-semibold text-[#0f172a]/45">
                      {field.suffix}
                    </span>
                  )}
                </div>
                <p id={`roi-hint-${field.id}`} className="mt-1.5 text-xs text-[#0f172a]/50">
                  {field.hint}
                </p>
              </div>
            ))}
          </form>

          <div className="rounded-2xl border border-[#e2e8f0] bg-white p-6 md:p-7 lg:sticky lg:top-24 lg:self-start">
            <h3 className="font-display text-base font-semibold text-[#0f172a]">{c.resultsTitle}</h3>
            <dl aria-live="polite" className="mt-4">
              {resultRows.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-[#e2e8f0] py-3 first:border-t-0 first:pt-1"
                >
                  <dt className={`text-sm ${row.strong ? 'font-semibold text-[#0f172a]' : 'text-[#0f172a]/65'}`}>{row.label}</dt>
                  <dd
                    className={`ml-auto max-w-full text-right font-display [overflow-wrap:anywhere] ${
                      row.strong ? 'text-base font-bold text-[#0f172a]' : 'text-[15px] font-semibold text-[#0f172a]/80'
                    }`}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
            {incomplete && <p className="mt-3 text-sm leading-relaxed text-[#0f172a]/60">{c.incomplete}</p>}
            {negative && <p className="mt-3 text-sm leading-relaxed text-[#9a3412]">{c.negativeHint}</p>}
            <p className="mt-4 border-t border-[#e2e8f0] pt-4 text-sm leading-relaxed text-[#0f172a]/65">{c.context}</p>
            <a href={waLink(waText)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5 w-full sm:w-auto">
              {c.waCta}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default RoiCalculator;
