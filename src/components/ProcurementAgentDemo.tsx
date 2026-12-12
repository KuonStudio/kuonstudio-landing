import { useEffect, useRef, useState } from 'react';
import { useCopy } from '@/lib/i18n';

interface DocRow {
  label: string;
  value: string;
}
interface DocCard {
  title: string;
  vendor: string;
  rows: DocRow[];
}
interface Check {
  status: 'ok' | 'flag';
  text: string;
}

const COPY: Record<'id' | 'en', {
  title: string;
  intro: string;
  cardTitle: string;
  illustrative: string;
  docsSummary: string;
  docs: DocCard[];
  runAgain: string;
  running: string;
  resultLabel: string;
  resultText: string;
  checksTitle: string;
  checks: Check[];
  verdictWaiting: string;
  approve: string;
  escalate: string;
  approvedBanner: string;
  escalatedBanner: string;
  reset: string;
  captionSummary: string;
  caption: string;
}> = {
  id: {
    title: 'Mengapa tagihan ini perlu diperiksa?',
    intro: 'AI membandingkan pesanan, surat jalan, dan tagihan. Coba putuskan cara menangani selisihnya.',
    cardTitle: 'AI Procurement Agent · pencocokan 3 dokumen',
    illustrative: 'Data ilustrasi',
    docsSummary: 'Lihat tiga dokumen sumber',
    docs: [
      {
        title: 'Purchase Order',
        vendor: 'PO-2026-0148 · PT Sumber Pangan',
        rows: [
          { label: 'Barang', value: 'Beras Premium 25 kg' },
          { label: 'Jumlah', value: '100 sak' },
          { label: 'Harga satuan', value: 'Rp385.000' },
          { label: 'Nilai PO', value: 'Rp38.500.000' },
        ],
      },
      {
        title: 'Surat Jalan',
        vendor: 'SJ-7781 · diterima di gudang',
        rows: [
          { label: 'Barang', value: 'Beras Premium 25 kg' },
          { label: 'Jumlah diterima', value: '95 sak' },
          { label: 'Tanggal terima', value: '12 Des 2026' },
          { label: 'Catatan', value: '5 sak belum tiba' },
        ],
      },
      {
        title: 'Invoice Vendor',
        vendor: 'INV/2026/0891 · PT Sumber Pangan',
        rows: [
          { label: 'Barang', value: 'Beras Premium 25 kg' },
          { label: 'Jumlah ditagih', value: '100 sak' },
          { label: 'Harga satuan', value: 'Rp395.000' },
          { label: 'Total tagihan', value: 'Rp39.500.000' },
        ],
      },
    ],
    runAgain: 'Jalankan pencocokan ulang',
    running: 'Mencocokkan…',
    resultLabel: 'Hasilnya',
    resultText: '5 sak belum diterima · harga 2,6% di atas PO · Rp2.925.000 ditahan.',
    checksTitle: 'Pemeriksaan aturan',
    checks: [
      { status: 'ok', text: 'Ketiga dokumen mencantumkan barang yang sama.' },
      { status: 'flag', text: 'Jumlah: 95 sak diterima, 100 sak ditagih.' },
      { status: 'flag', text: 'Harga: Rp395.000 vs Rp385.000/sak — di atas batas 2%.' },
      { status: 'flag', text: 'Nilai: Rp39.500.000 vs Rp36.575.000 — Rp2.925.000 ditahan.' },
    ],
    verdictWaiting: 'Pencatatan menunggu persetujuan staf.',
    approve: 'Setujui koreksi',
    escalate: 'Kembalikan ke vendor',
    approvedBanner: 'Demo: staf menyetujui koreksi — catat 95 sak sesuai surat jalan, minta vendor revisi invoice. Belum ada yang masuk ERP.',
    escalatedBanner: 'Demo: dikembalikan ke vendor untuk konfirmasi 5 sak dan harga. Pencatatan ERP tetap ditahan.',
    reset: 'Atur ulang',
    captionSummary: 'Data ilustrasi, bukan sistem produksi.',
    caption:
      'Data buatan untuk contoh. Pada pilot nyata, format dokumen dan batas toleransi disepakati dari contoh kantor Anda sebelum dipakai harian.',
  },
  en: {
    title: 'Why does this invoice need review?',
    intro: 'AI compares the order, delivery note and invoice. Try deciding how to handle the discrepancy.',
    cardTitle: 'AI Procurement Agent · 3-document matching',
    illustrative: 'Illustrative data',
    docsSummary: 'See the three source documents',
    docs: [
      {
        title: 'Purchase Order',
        vendor: 'PO-2026-0148 · PT Sumber Pangan',
        rows: [
          { label: 'Item', value: 'Premium Rice 25 kg' },
          { label: 'Quantity', value: '100 sacks' },
          { label: 'Unit price', value: 'Rp385,000' },
          { label: 'PO value', value: 'Rp38,500,000' },
        ],
      },
      {
        title: 'Delivery Note',
        vendor: 'SJ-7781 · received at warehouse',
        rows: [
          { label: 'Item', value: 'Premium Rice 25 kg' },
          { label: 'Received', value: '95 sacks' },
          { label: 'Received date', value: '12 Dec 2026' },
          { label: 'Note', value: '5 sacks not yet arrived' },
        ],
      },
      {
        title: 'Vendor Invoice',
        vendor: 'INV/2026/0891 · PT Sumber Pangan',
        rows: [
          { label: 'Item', value: 'Premium Rice 25 kg' },
          { label: 'Billed', value: '100 sacks' },
          { label: 'Unit price', value: 'Rp395,000' },
          { label: 'Invoice total', value: 'Rp39,500,000' },
        ],
      },
    ],
    runAgain: 'Run matching again',
    running: 'Matching…',
    resultLabel: 'Result',
    resultText: '5 sacks not yet received · price 2.6% above PO · Rp2,925,000 held.',
    checksTitle: 'Rule checks',
    checks: [
      { status: 'ok', text: 'All three documents list the same item.' },
      { status: 'flag', text: 'Quantity: 95 sacks received, 100 billed.' },
      { status: 'flag', text: 'Price: Rp395,000 vs Rp385,000/sack — over the 2% limit.' },
      { status: 'flag', text: 'Value: Rp39,500,000 vs Rp36,575,000 — Rp2,925,000 held.' },
    ],
    verdictWaiting: 'Recording waits for staff approval.',
    approve: 'Staff approval: accept correction',
    escalate: 'Return to vendor',
    approvedBanner: 'Demo: staff approved the correction — record 95 sacks per delivery note, ask vendor to revise invoice. Nothing entered ERP yet.',
    escalatedBanner: 'Demo: returned to vendor for confirmation on the 5 sacks and price. ERP recording stays on hold.',
    reset: 'Reset',
    captionSummary: 'Illustrative data, not a production system.',
    caption:
      'Made-up data for this example. In a real pilot, document formats and tolerance limits are agreed from your own samples before daily use.',
  },
};

const STEP_MS = 450;

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * Contoh alur Procurement Agent dengan data ilustrasi (lokal, tanpa API).
 * Prerender menampilkan hasil lengkap; tombol menjalankan ulang hanya
 * memutar ulang tampilannya. Keputusan persetujuan bersifat lokal untuk demo.
 */
const ProcurementAgentDemo = () => {
  const c = useCopy(COPY);
  // Mulai lengkap supaya HTML prerender membawa isi demo; replay berjalan manual.
  const [revealed, setRevealed] = useState(c.checks.length);
  const [decision, setDecision] = useState<'approved' | 'escalated' | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => () => timersRef.current.forEach((t) => window.clearTimeout(t)), []);

  const done = revealed >= c.checks.length;

  const replay = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    setDecision(null);
    if (prefersReducedMotion()) {
      setRevealed(c.checks.length);
      return;
    }
    setRevealed(0);
    c.checks.forEach((_, i) => {
      timersRef.current.push(window.setTimeout(() => setRevealed(i + 1), STEP_MS * (i + 1)));
    });
  };

  return (
    <section id="contoh" className="scroll-mt-24 border-t border-[#e2e8f0] py-16 md:py-20">
      <div className="wrap">
        <h2 className="max-w-2xl font-display text-2xl font-bold leading-tight text-[#0f172a] md:text-[2rem]">
          {c.title}
        </h2>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-[#0f172a]/75">{c.intro}</p>

        <div className="mt-8 overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#e2e8f0] px-5 py-4 md:px-6">
            <p className="font-display text-sm font-semibold text-[#0f172a]">{c.cardTitle}</p>
            <span className="inline-flex items-center rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1 font-display text-[11px] font-semibold text-[#0f172a]/65">
              {c.illustrative}
            </span>
            <button
              type="button"
              onClick={replay}
              className="ml-auto font-display text-[13px] font-semibold text-[#0f766e] transition-colors hover:text-[#0f172a]"
            >
              ↺ {c.runAgain}
            </button>
          </div>

          <p className="border-b border-amber-600/25 bg-amber-50 px-5 py-3.5 text-sm leading-relaxed text-amber-900 md:px-6" role="status">
            <span className="font-display font-bold">{c.resultLabel}: </span>
            {c.resultText}
          </p>

          <details>
            <summary className="cursor-pointer px-5 py-3.5 font-display text-sm font-semibold text-[#0f766e] transition-colors hover:text-[#0f172a] md:px-6">
              {c.docsSummary}
            </summary>
            <div className="grid grid-cols-1 gap-px border-t border-[#e2e8f0] bg-[#e2e8f0] md:grid-cols-3">
              {c.docs.map((doc) => (
                <section key={doc.title} aria-label={doc.title} className="bg-white px-5 py-5 md:px-6">
                  <p className="font-display text-[11px] font-semibold uppercase tracking-wide text-[#0f766e]">{doc.title}</p>
                  <p className="mt-1 font-mono text-xs text-[#0f172a]/60">{doc.vendor}</p>
                  <dl className="mt-4">
                    {doc.rows.map((row) => (
                      <div key={row.label} className="flex items-baseline justify-between gap-3 border-t border-[#e2e8f0] py-2 first:border-t-0">
                        <dt className="text-sm text-[#0f172a]/65">{row.label}</dt>
                        <dd className="text-right font-display text-sm font-semibold text-[#0f172a]">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
          </details>

          <section aria-label={c.checksTitle} className="border-t border-[#e2e8f0] px-5 py-5 md:px-6">
            <p className="font-display text-[11px] font-semibold uppercase tracking-wide text-[#0f172a]/60">
              {c.checksTitle}
            </p>
            <ol className="mt-3 space-y-2" aria-live="polite">
              {c.checks.map((check, i) => {
                const isShown = revealed > i;
                const isCurrent = !done && revealed === i;
                return (
                  <li
                    key={check.text}
                    className={`flex items-baseline gap-2.5 text-sm leading-relaxed transition-opacity duration-200 ${
                      isShown || isCurrent ? 'text-[#0f172a]/85' : 'text-[#0f172a]/35'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`shrink-0 font-semibold ${check.status === 'ok' ? 'text-[#10b981]' : 'text-[#d97706]'}`}
                    >
                      {check.status === 'ok' ? '✓' : '⚠'}
                    </span>
                    <span>
                      {check.text}
                      {isCurrent && <span className="sr-only"> — {c.running}</span>}
                    </span>
                  </li>
                );
              })}
            </ol>

            {done && (
              <div className="mt-5">
                {decision === null ? (
                  <>
                    <p
                      role="status"
                      className="inline-flex items-center rounded-full border border-amber-600/35 bg-amber-50 px-3 py-1.5 font-display text-xs font-semibold text-amber-900"
                    >
                      {c.verdictWaiting}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      <button type="button" onClick={() => setDecision('approved')} className="btn-primary !px-5 !py-2.5 !text-sm">
                        ✓ {c.approve}
                      </button>
                      <button type="button" onClick={() => setDecision('escalated')} className="btn-secondary !px-5 !py-2.5 !text-sm">
                        {c.escalate}
                      </button>
                    </div>
                  </>
                ) : (
                  <div
                    role="status"
                    className={`mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3 text-sm leading-relaxed ${
                      decision === 'approved'
                        ? 'border-[#10b981]/50 bg-[#10b981]/10 text-[#065f46]'
                        : 'border-amber-600/35 bg-amber-50 text-amber-900'
                    }`}
                  >
                    <span>{decision === 'approved' ? c.approvedBanner : c.escalatedBanner}</span>
                    <button
                      type="button"
                      onClick={() => setDecision(null)}
                      className="font-display text-[13px] font-semibold text-[#0f766e] underline-offset-2 transition-colors hover:text-[#0f172a] hover:underline"
                    >
                      {c.reset}
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          <details className="border-t border-[#e2e8f0] bg-[#f8fafc]">
            <summary className="cursor-pointer px-5 py-3.5 text-xs font-semibold text-[#0f172a]/70 transition-colors hover:text-[#0f766e] md:px-6">
              {c.captionSummary}
            </summary>
            <p className="px-5 pb-4 text-xs leading-relaxed text-[#0f172a]/65 md:px-6">{c.caption}</p>
          </details>
        </div>
      </div>
    </section>
  );
};

export default ProcurementAgentDemo;
