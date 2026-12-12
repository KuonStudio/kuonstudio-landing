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
  eyebrow: string;
  intro: string;
  cardTitle: string;
  illustrative: string;
  docs: DocCard[];
  runAgain: string;
  running: string;
  checksTitle: string;
  checks: Check[];
  verdictWaiting: string;
  approve: string;
  escalate: string;
  approvedBanner: string;
  escalatedBanner: string;
  reset: string;
  caption: string;
}> = {
  id: {
    eyebrow: 'Contoh alur',
    intro:
      'AI Procurement Agent mencocokkan invoice, PO, dan surat jalan, menandai selisih dengan aturan yang disepakati — lalu berhenti. Staf memeriksa dan menyetujui sebelum dicatat ke ERP.',
    cardTitle: 'AI Procurement Agent · pencocokan 3 dokumen',
    illustrative: 'Data ilustrasi',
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
    checksTitle: 'Hasil pencocokan & validasi aturan',
    checks: [
      { status: 'ok', text: 'Nama barang sama di ketiga dokumen. Pemasok di PO dan invoice juga sama.' },
      { status: 'flag', text: 'Jumlah: surat jalan 95 sak, invoice menagih 100 sak — selisih 5 sak belum diterima.' },
      { status: 'flag', text: 'Harga: invoice Rp395.000/sak vs PO Rp385.000/sak (+2,6%, batas aturan 2%).' },
      { status: 'flag', text: 'Nilai: tagihan Rp39.500.000 vs nilai diterima Rp36.575.000 — selisih Rp2.925.000 ditahan.' },
    ],
    verdictWaiting: 'Pencatatan di ERP menunggu persetujuan staf.',
    approve: 'Setujui koreksi',
    escalate: 'Kembalikan ke vendor',
    approvedBanner: 'Demo: staf menyetujui koreksi — catat 95 sak sesuai surat jalan, minta vendor revisi invoice. Belum ada yang masuk ERP.',
    escalatedBanner: 'Demo: dikembalikan ke vendor untuk konfirmasi 5 sak dan harga. Pencatatan ERP tetap ditahan.',
    reset: 'Atur ulang',
    caption:
      'Contoh ilustrasi dengan data buatan, bukan sistem produksi atau janji fitur. Pada pilot nyata, format dokumen, aturan toleransi, dan titik ACC disepakati dari contoh kantormu sebelum dipakai harian.',
  },
  en: {
    eyebrow: 'Example flow',
    intro:
      'An AI Procurement Agent matches the invoice, PO, and delivery note, flags discrepancies with agreed rules — then stops. Staff review and approve before anything is recorded in ERP.',
    cardTitle: 'AI Procurement Agent · 3-document matching',
    illustrative: 'Illustrative data',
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
    checksTitle: 'Matching result & rule validation',
    checks: [
      { status: 'ok', text: 'All three documents list the same item. The PO and invoice name the same vendor.' },
      { status: 'flag', text: 'Quantity: delivery note 95 sacks, invoice bills 100 — 5 sacks not yet received.' },
      { status: 'flag', text: 'Price: invoice Rp395,000/sack vs PO Rp385,000 (+2.6%, rule limit 2%).' },
      { status: 'flag', text: 'Value: billed Rp39,500,000 vs received value Rp36,575,000 — Rp2,925,000 held back.' },
    ],
    verdictWaiting: 'Held — waiting for staff review & approval before ERP recording.',
    approve: 'Staff approval: accept correction',
    escalate: 'Return to vendor',
    approvedBanner: 'Demo: staff approved the correction — record 95 sacks per delivery note, ask vendor to revise invoice. Nothing entered ERP yet.',
    escalatedBanner: 'Demo: returned to vendor for confirmation on the 5 sacks and price. ERP recording stays on hold.',
    reset: 'Reset',
    caption:
      'Illustrative example with made-up data, not a production system or feature promise. In a real pilot, document formats, tolerance rules, and approval points are agreed from your own samples before daily use.',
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
 * memutar ulang tampilannya. Keputusan ACC bersifat lokal untuk demo.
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
    <section id="contoh" className="scroll-mt-20 border-t border-[#e2e8f0] py-16 md:py-20">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <p className="mt-4 max-w-2xl font-display text-xl font-medium leading-relaxed text-[#0f172a] md:text-2xl">
          {c.intro}
        </p>

        <div className="mt-10 overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#e2e8f0] px-5 py-4 md:px-6">
            <p className="font-display text-sm font-semibold text-[#0f172a]">{c.cardTitle}</p>
            <span className="inline-flex items-center rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1 font-display text-[11px] font-semibold text-[#0f172a]/60">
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

          <div className="grid grid-cols-1 gap-px bg-[#e2e8f0] md:grid-cols-3">
            {c.docs.map((doc) => (
              <section key={doc.title} aria-label={doc.title} className="bg-white px-5 py-5 md:px-6">
                <p className="font-display text-[11px] font-semibold uppercase tracking-wide text-[#0f766e]">{doc.title}</p>
                <p className="mt-1 font-mono text-xs text-[#0f172a]/50">{doc.vendor}</p>
                <dl className="mt-4">
                  {doc.rows.map((row) => (
                    <div key={row.label} className="flex items-baseline justify-between gap-3 border-t border-[#e2e8f0] py-2 first:border-t-0">
                      <dt className="text-sm text-[#0f172a]/55">{row.label}</dt>
                      <dd className="text-right font-display text-sm font-semibold text-[#0f172a]">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>

          <section aria-label={c.checksTitle} className="border-t border-[#e2e8f0] px-5 py-5 md:px-6">
            <p className="font-display text-[11px] font-semibold uppercase tracking-wide text-[#0f172a]/50">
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
                      isShown || isCurrent ? 'text-[#0f172a]/80' : 'text-[#0f172a]/35'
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

          <p className="border-t border-[#e2e8f0] bg-[#f8fafc] px-5 py-4 text-xs leading-relaxed text-[#0f172a]/55 md:px-6">
            {c.caption}
          </p>
        </div>
      </div>
    </section>
  );
};

export default ProcurementAgentDemo;
