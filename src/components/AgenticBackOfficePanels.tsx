import { useState } from 'react';
import {
  AlertTriangle, CheckCircle2, ClipboardCheck, History, ShieldAlert, ShieldCheck, Sparkles,
} from 'lucide-react';
import { AgenticDetailPanel } from '@/components/AgenticSidePanels';
import { AgenticErpSuiteCanvas } from '@/components/AgenticErpSuitePanels';
import type {
  CaseId,
  ChatAuditEntryView,
  ChatContext,
  ChatStateView,
} from '@/lib/agenticChat';
import type { Lang } from '@/lib/i18n';

export type WorkspaceMode = 'back-office' | 'admin-chat';

export const BACK_OFFICE_CASES: CaseId[] = [
  'purchase-request',
  'goods-receipt',
  'pengadaan-restoran',
  'production-order',
  'sales-pos',
  'tutup-buku-gl',
  'budget-control',
  'fixed-assets',
  'food-cost-fnb',
  'evaluasi-rfq',
  'ulasan-kedai-kopi',
  'tanya-sdm',
];

export const ADMIN_CHAT_CASES: CaseId[] = [
  'chat-katering',
  'keluhan-toko-online',
  'reservasi-salon',
];

export function modeForContext(ctx: ChatContext): WorkspaceMode {
  return ADMIN_CHAT_CASES.includes(ctx as CaseId) ? 'admin-chat' : 'back-office';
}

export interface AgenticBackOfficeCanvasProps {
  state: ChatStateView | null;
  context: ChatContext;
  lang: Lang;
  busy: boolean;
  assistantName: string;
  onSendText: (text: string) => void;
}

function fmtTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(11, 19) || '—';
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}

export function AgenticBackOfficeCanvas({
  state,
  context,
  lang,
  busy,
  assistantName,
  onSendText,
}: AgenticBackOfficeCanvasProps) {
  const [foodOutletFilter, setFoodOutletFilter] = useState<string>('all');
  const p = state?.panels;

  if (
    (context === 'production-order' && p?.production)
    || (context === 'sales-pos' && p?.sales)
    || (context === 'budget-control' && p?.budget)
    || (context === 'fixed-assets' && p?.assets)
  ) {
    return (
      <AgenticErpSuiteCanvas
        state={state}
        context={context}
        lang={lang}
        busy={busy}
        assistantName={assistantName}
        onSendText={onSendText}
      />
    );
  }

  const head = (subtitle?: string) => (
    <div className="border-b border-[var(--line)] bg-[var(--card)] px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold text-[var(--ink)] sm:text-lg">
            {state?.contextMeta?.title[lang] ?? assistantName}
          </h2>
          <p className="mt-0.5 break-words text-[15px] text-[var(--muted)]">
            {subtitle ?? state?.contextMeta?.greeting[lang]}
          </p>
        </div>
      </div>
    </div>
  );

  const scrollCls = 'min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5';

  if (context === 'pengadaan-restoran' && p?.pengadaan) {
    const g = p.pengadaan;
    const missingQty = Math.max(0, g.orderedQty - g.receivedQty);
    return (
      <>
        {head()}
        <div className={scrollCls} data-testid="panel-pengadaan">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3">
              <p className="text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
                {lang === 'id' ? 'Pesanan ke pemasok' : 'Order to the supplier'}
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-[var(--ink)]">{g.poId}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">{g.orderedQty} sak · {g.supplier}</p>
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3">
              <p className="text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
                {lang === 'id' ? 'Bukti barang diterima' : 'Proof of delivery'}
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-[var(--ink)]">{g.sjId}</p>
              <p className="mt-1 text-sm font-semibold text-[var(--warn)]">
                {lang === 'id' ? `Diterima ${g.receivedQty} / ${g.orderedQty}` : `Received ${g.receivedQty} / ${g.orderedQty}`}
                {missingQty > 0 ? (lang === 'id' ? ` (−${missingQty})` : ` (−${missingQty})`) : ''}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3">
              <p className="text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
                {lang === 'id' ? 'Tagihan pemasok' : 'Supplier bill'}
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-[var(--ink)]">{g.invoiceId}</p>
              <p className="mt-1 text-sm font-semibold text-[var(--danger)]">{g.billedLabel}</p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)]">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead className="border-b border-[var(--line)] bg-[var(--soft)] text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-3.5 py-2.5">{lang === 'id' ? 'Yang dicek' : 'What we check'}</th>
                  <th className="px-3.5 py-2.5">{lang === 'id' ? 'Seharusnya' : 'Should be'}</th>
                  <th className="px-3.5 py-2.5">{lang === 'id' ? 'Yang ditagih' : 'Billed'}</th>
                  <th className="px-3.5 py-2.5">{lang === 'id' ? 'Selisih' : 'Difference'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                <tr>
                  <td className="px-3.5 py-3 font-semibold text-[var(--ink)]">{lang === 'id' ? 'Kuantitas diterima' : 'Quantity received'}</td>
                  <td className="px-3.5 py-3 text-[var(--muted)]">{g.receivedQty} sak ({g.sjId})</td>
                  <td className="px-3.5 py-3 text-[var(--muted)]">{g.orderedQty} sak</td>
                  <td className="px-3.5 py-3 font-bold text-[var(--warn)]">{missingQty > 0 ? `−${missingQty} sak` : 'Rp0'}</td>
                </tr>
                <tr>
                  <td className="px-3.5 py-3 font-semibold text-[var(--ink)]">{lang === 'id' ? 'Harga & total tagihan' : 'Price & bill total'}</td>
                  <td className="px-3.5 py-3 font-semibold text-[var(--burnt)]">{g.correctLabel}</td>
                  <td className="px-3.5 py-3 font-semibold text-[var(--ink)]">{g.billedLabel}</td>
                  <td className="px-3.5 py-3 font-bold text-[var(--danger)]">+{g.gapLabel} (+{g.priceVariancePct}%)</td>
                </tr>
              </tbody>
            </table>
          </div>

          {g.hasGap ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-[1.32rem] border border-[var(--hot)] bg-[var(--warn-soft)] px-3.5 py-3 text-sm font-semibold text-[var(--warn)]" data-testid="pengadaan-gap">
              <ShieldAlert size={18} className="mt-0.5 shrink-0 text-[var(--warn)]" aria-hidden="true" />
              <div>
                <p className="font-bold text-[var(--warn)]">
                  {lang === 'id'
                    ? `Tagihan ini ditahan: lebih ${g.gapLabel} (+${g.priceVariancePct}% dari harga pesanan, batas wajar 2%)`
                    : `This bill is on hold: ${g.gapLabel} over (+${g.priceVariancePct}% above the order price, normal limit 2%)`}
                </p>
                <p className="mt-0.5 text-sm font-medium text-[var(--warn)]">
                  {lang === 'id'
                    ? 'Pembayaran ditahan dulu. Artinya tagihan ini belum boleh dibayar sebelum pemasok memperbaikinya, atau Anda menyetujui selisihnya dengan sadar.'
                    : 'Payment is on hold. This bill cannot be paid until the supplier fixes it, or you knowingly accept the difference.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex items-center gap-2 rounded-[1.32rem] border border-[var(--line)] bg-[var(--tint)] px-3.5 py-3 text-sm font-semibold text-[var(--ink)]">
              <CheckCircle2 size={18} className="shrink-0 text-[var(--burnt)]" aria-hidden="true" />
              <span>{lang === 'id' ? 'Pesanan, bukti terima barang, dan tagihan cocok. Beres.' : 'Order, delivery proof, and bill all match. All good.'}</span>
            </div>
          )}

          <p className="mt-2.5 text-sm text-[var(--muted)]">{g.item} · {g.supplier}</p>

          <button
            type="button"
            data-testid="pengadaan-quick-action"
            disabled={busy}
            onClick={() => onSendText(g.hasGap
              ? (lang === 'id' ? 'Cek tagihan pemasok: bandingkan pesanan, bukti terima barang, dan tagihan' : 'Check the supplier bill: compare the order, delivery proof, and bill')
              : (lang === 'id' ? 'Cek ringkasan tagihan pemasok ini' : 'Check the summary of this supplier bill'))}
            className="mt-3 min-h-[44px] w-full rounded-xl bg-[var(--ink)] px-4 py-2.5 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-50"
          >
            {g.hasGap
              ? (lang === 'id' ? 'Cek tagihan & siapkan pesan ke pemasok' : 'Check the bill & prepare a message to the supplier')
              : (lang === 'id' ? 'Cek ringkasan tagihan' : 'Check the bill summary')}
          </button>

          <section
            className="mt-3 rounded-[1.32rem] border border-[var(--line)] bg-[var(--soft)] p-3.5"
            data-testid="pengadaan-research-tools"
            aria-labelledby="pengadaan-research-title"
          >
            <div className="flex items-start gap-2">
              <Sparkles size={16} className="mt-0.5 shrink-0 text-[var(--burnt)]" aria-hidden="true" />
              <div className="min-w-0">
                <h3 id="pengadaan-research-title" className="text-sm font-bold text-[var(--ink)]">
                  {lang === 'id' ? 'Alat riset eksternal (pendukung ACC)' : 'External research tools (pre-approval)'}
                </h3>
                <p className="mt-0.5 text-sm leading-snug text-[var(--muted)]">
                  {lang === 'id'
                    ? 'Opsional sebelum ACC — hasilnya masuk ke percakapan, bukan persetujuan otomatis.'
                    : 'Optional before ACC — results go into the conversation, not an automatic approval.'}
                </p>
              </div>
            </div>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                data-testid="pengadaan-research-price"
                disabled={busy}
                onClick={() => onSendText(lang === 'id' ? 'Bandingkan harga pasar' : 'Compare market price')}
                className="inline-flex min-h-[44px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2.5 text-center text-sm font-bold text-[var(--ink)] transition-colors hover:border-[var(--burnt)] hover:bg-[var(--tint)] disabled:opacity-50"
              >
                <span className="min-w-0 break-words">{lang === 'id' ? 'Bandingkan harga pasar' : 'Compare market price'}</span>
              </button>
              <button
                type="button"
                data-testid="pengadaan-research-reputation"
                disabled={busy}
                onClick={() => onSendText(lang === 'id' ? 'Cek reputasi pemasok' : 'Check supplier reputation')}
                className="inline-flex min-h-[44px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2.5 text-center text-sm font-bold text-[var(--ink)] transition-colors hover:border-[var(--burnt)] hover:bg-[var(--tint)] disabled:opacity-50"
              >
                <span className="min-w-0 break-words">{lang === 'id' ? 'Cek reputasi pemasok' : 'Check supplier reputation'}</span>
              </button>
            </div>
            <p className="mt-2.5 text-sm leading-snug text-[var(--muted)]" data-testid="pengadaan-research-note">
              {lang === 'id'
                ? 'Di produksi Kuon 1, alat pendukung ini terhubung ke data riset eksternal ber-cache dengan batas biaya; di demo ini berjalan pada snapshot contoh (Rp 0).'
                : 'In production, Kuon 1 connects these supporting tools to cached external research data with cost limits; in this demo they run on a sample snapshot (Rp 0).'}
            </p>
          </section>
        </div>
      </>
    );
  }

  if (context === 'tutup-buku-gl' && p?.gl) {
    const gl = p.gl;
    return (
      <>
        {head(`${gl.periodLabel} · ${gl.hppCompareLabel}`)}
        <div className={scrollCls} data-testid="panel-gl">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3">
              <p className="text-sm font-bold uppercase text-[var(--muted)]">{lang === 'id' ? 'Total catatan' : 'Total records'}</p>
              <p className="mt-1 text-lg font-bold text-[var(--ink)]">{gl.total}</p>
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-[var(--danger-soft)] p-3">
              <p className="text-sm font-bold uppercase text-[var(--danger)]">{lang === 'id' ? 'Perlu dicek segera' : 'Needs urgent check'}</p>
              <p className="mt-1 text-lg font-bold text-[var(--danger)]">{gl.anomalyCount}</p>
            </div>
            <div className="rounded-xl border border-[var(--hot)] bg-[var(--warn-soft)] p-3">
              <p className="text-sm font-bold uppercase text-[var(--warn)]">{lang === 'id' ? 'Bukti kurang' : 'Missing proof'}</p>
              <p className="mt-1 text-lg font-bold text-[var(--warn)]">{gl.missingEvidenceCount}</p>
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-[var(--tint)] p-3">
              <p className="text-sm font-bold uppercase text-[var(--burnt)]">{lang === 'id' ? 'Sudah dicek / Beres' : 'Checked / OK'}</p>
              <p className="mt-1 text-lg font-bold text-[var(--burnt)]">{gl.reviewedCount} / {gl.cleanCount}</p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)]">
            <table className="w-full min-w-[540px] text-left text-[15px]">
              <thead className="border-b border-[var(--line)] bg-[var(--soft)] text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Catatan & jam' : 'Record & time'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Isinya' : 'Details'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Jumlah' : 'Amount'}</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {gl.rows.map((r) => (
                  <tr
                    key={r.journalId}
                    data-testid="gl-journal-row"
                    onClick={() => !busy && onSendText(lang === 'id' ? `Cek catatan ${r.journalId}` : `Check record ${r.journalId}`)}
                    className="cursor-pointer transition-colors hover:bg-[var(--tint)]"
                  >
                    <td className="px-3 py-2.5 align-top">
                      <span className="font-mono font-bold text-[var(--ink)]">{r.journalId}</span>
                      <span className="mt-0.5 block text-sm text-[var(--muted)]">{r.outlet} · {r.postingTime}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <span className="font-semibold text-[var(--ink)]">{r.accountName}</span>
                      <span className="mt-0.5 block text-sm leading-snug text-[var(--muted)]">{r.flagReason}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top font-bold whitespace-nowrap text-[var(--ink)]">{r.amountLabel}</td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap">
                      {r.reviewed ? (
                        <span className="inline-flex rounded-full bg-[var(--tint)] px-2 py-0.5 text-sm font-bold text-[var(--burnt)]">
                          {lang === 'id' ? 'Sudah dicek' : 'Checked'}
                        </span>
                      ) : r.status === 'anomaly' ? (
                        <span className="inline-flex rounded-full bg-[var(--danger-soft)] px-2 py-0.5 text-sm font-bold text-[var(--danger)]">
                          {lang === 'id' ? 'Perlu dicek' : 'Check this'}
                        </span>
                      ) : r.status === 'missing_evidence' ? (
                        <span className="inline-flex rounded-full bg-[var(--warn-soft)] px-2 py-0.5 text-sm font-bold text-[var(--warn)]">
                          {lang === 'id' ? 'Bukti kurang' : 'Missing proof'}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-[var(--soft)] px-2 py-0.5 text-sm font-bold text-[var(--muted)]">
                          {lang === 'id' ? 'Beres' : 'OK'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            data-testid="gl-quick-action"
            disabled={busy}
            onClick={() => onSendText(lang === 'id' ? 'Cek pembukuan akhir bulan & siapkan daftar yang perlu dicek' : 'Check the month-end books & prepare the list to check')}
            className="mt-4 min-h-[44px] w-full rounded-xl bg-[var(--ink)] px-4 py-2.5 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-50"
          >
            {lang === 'id' ? 'Cek pembukuan & buat daftar periksa' : 'Check the books & make the list to check'}
          </button>
        </div>
      </>
    );
  }

  if (context === 'food-cost-fnb' && p?.foodCost) {
    const fc = p.foodCost;
    const rows = foodOutletFilter === 'all' ? fc.rows : fc.rows.filter((r) => r.outlet === foodOutletFilter);
    return (
      <>
        {head(`${fc.periodLabel} · ${lang === 'id' ? `Batas toleransi ${fc.tolerancePct}%` : `${fc.tolerancePct}% tolerance limit`}`)}
        <div className={scrollCls} data-testid="panel-food-cost">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--line)] bg-[var(--danger-soft)] p-3">
              <p className="text-sm font-bold uppercase text-[var(--danger)]">{lang === 'id' ? 'Total selisih' : 'Total difference'}</p>
              <p className="mt-1 text-lg font-bold text-[var(--danger)]">{fc.totalVarianceLabel}</p>
            </div>
            <div className="rounded-xl border border-[var(--hot)] bg-[var(--warn-soft)] p-3">
              <p className="text-sm font-bold uppercase text-[var(--warn)]">{lang === 'id' ? `Lewat batas ${fc.tolerancePct}%` : `Over the ${fc.tolerancePct}% limit`}</p>
              <p className="mt-1 text-lg font-bold text-[var(--warn)]">{fc.overCount} {lang === 'id' ? 'bahan' : 'items'}</p>
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3">
              <p className="text-sm font-bold uppercase text-[var(--muted)]">{lang === 'id' ? 'Outlet paling boros' : 'Most wasteful outlet'}</p>
              <p className="mt-1 truncate text-base font-bold text-[var(--ink)]">{fc.topOutlet}</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5" aria-label={lang === 'id' ? 'Filter outlet' : 'Filter by outlet'}>
            <button
              type="button"
              onClick={() => setFoodOutletFilter('all')}
              className={`min-h-[44px] rounded-full px-3 py-1 text-sm font-bold transition-colors ${foodOutletFilter === 'all' ? 'bg-[var(--ink)] text-[var(--card)]' : 'border border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--burnt)]'}`}
            >
              {lang === 'id' ? 'Semua outlet' : 'All outlets'}
            </button>
            {fc.outlets.map((outlet) => (
              <button
                key={outlet}
                type="button"
                onClick={() => setFoodOutletFilter(outlet)}
                className={`min-h-[44px] rounded-full px-3 py-1 text-sm font-bold transition-colors ${foodOutletFilter === outlet ? 'bg-[var(--ink)] text-[var(--card)]' : 'border border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--burnt)]'}`}
              >
                {outlet}
              </button>
            ))}
          </div>

          <div className="mt-3 overflow-x-auto rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)]">
            <table className="w-full min-w-[540px] text-left text-[15px]">
              <thead className="border-b border-[var(--line)] bg-[var(--soft)] text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Outlet & Bahan' : 'Outlet & Ingredient'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Seharusnya → Terpakai' : 'Should use → Used'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Selisih' : 'Difference'}</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {rows.map((r) => (
                  <tr
                    key={r.rowId}
                    data-testid="food-cost-row"
                    onClick={() => !busy && onSendText(lang === 'id' ? `Cek bahan boros di ${r.outlet}` : `Check wasted ingredients at ${r.outlet}`)}
                    className="cursor-pointer transition-colors hover:bg-[var(--tint)]"
                  >
                    <td className="px-3 py-2.5 align-top">
                      <span className="font-bold text-[var(--ink)]">{r.ingredient}</span>
                      <span className="mt-0.5 block text-sm text-[var(--muted)]">{r.outlet} · {r.portionsSold} {lang === 'id' ? 'porsi' : 'portions'} · {lang === 'id' ? 'terbuang' : 'wasted'} {r.recordedWaste} {r.unit}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap font-medium text-[var(--muted)]">
                      {r.theoreticalQty} {r.unit} → <span className="font-bold text-[var(--ink)]">{r.actualQty} {r.unit}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap">
                      <span className={`font-bold ${r.status === 'over' ? 'text-[var(--danger)]' : 'text-[var(--burnt)]'}`}>
                        +{r.varianceQty} {r.unit} (+{r.variancePct}%)
                      </span>
                      <span className="mt-0.5 block text-sm text-[var(--muted)]">{r.varianceIdrLabel}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap">
                      {r.reviewed ? (
                        <span className="inline-flex rounded-full bg-[var(--tint)] px-2 py-0.5 text-sm font-bold text-[var(--burnt)]">
                          {lang === 'id' ? 'Sudah dicek' : 'Checked'}
                        </span>
                      ) : r.status === 'over' ? (
                        <span className="inline-flex rounded-full bg-[var(--danger-soft)] px-2 py-0.5 text-sm font-bold text-[var(--danger)]">
                          {lang === 'id' ? 'Lewat batas' : 'Over limit'}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-[var(--tint)] px-2 py-0.5 text-sm font-bold text-[var(--burnt)]">
                          {lang === 'id' ? 'Normal' : 'Normal'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            data-testid="food-cost-quick-action"
            disabled={busy}
            onClick={() => onSendText(foodOutletFilter === 'all'
              ? (lang === 'id' ? 'Cek bahan baku yang boros di semua outlet & siapkan cara pakai ulang takaran' : 'Check wasted ingredients at all outlets & prepare how to measure portions again')
              : (lang === 'id' ? `Cek bahan boros di ${foodOutletFilter}` : `Check wasted ingredients at ${foodOutletFilter}`))}
            className="mt-4 min-h-[44px] w-full rounded-xl bg-[var(--ink)] px-4 py-2.5 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-50"
          >
            {foodOutletFilter === 'all'
              ? (lang === 'id' ? 'Cek bahan boros & buat cara pakai yang benar' : 'Check wasted ingredients & prepare correct measuring')
              : (lang === 'id' ? `Cek & buat cara pakai untuk ${foodOutletFilter}` : `Check & prepare instructions for ${foodOutletFilter}`)}
          </button>
        </div>
      </>
    );
  }

  if (context === 'evaluasi-rfq' && p?.rfq) {
    const rfq = p.rfq;
    return (
      <>
        {head(`${rfq.qtyLabel} ${rfq.itemLabel}`)}
        <div className={scrollCls} data-testid="panel-rfq">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[1.32rem] border border-[var(--line)] bg-[var(--tint)] px-3.5 py-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
              <ShieldCheck size={18} className="shrink-0 text-[var(--burnt)]" aria-hidden="true" />
              <span>
                {lang === 'id'
                  ? `Paling murah yang aman dipakai: ${rfq.recommendedVendor}`
                  : `Cheapest safe choice: ${rfq.recommendedVendor}`}
              </span>
            </div>
            <span className="rounded-full bg-[var(--ink)] px-2.5 py-1 text-sm font-bold text-[var(--card)]">
              {lang === 'id' ? `Hemat ${rfq.savingsLabel}` : `Saves ${rfq.savingsLabel}`}
            </span>
          </div>

          <div className="mt-3 overflow-x-auto rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)]">
            <table className="w-full min-w-[560px] text-left text-[15px]">
              <thead className="border-b border-[var(--line)] bg-[var(--soft)] text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Pemasok' : 'Supplier'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Harga satuan + pajak / ongkir' : 'Unit price + tax / shipping'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Total sampai tempat Anda' : 'Total delivered'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Aman dipakai?' : 'Safe to use?'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {rfq.rows.map((r) => (
                  <tr
                    key={r.quoteId}
                    data-testid="rfq-quote-row"
                    onClick={() => !busy && onSendText(lang === 'id' ? `Cek penawaran ${r.vendor}` : `Check the offer from ${r.vendor}`)}
                    className={`cursor-pointer transition-colors hover:bg-[var(--tint)] ${r.recommended ? 'bg-[var(--tint)]' : ''}`}
                  >
                    <td className="px-3 py-2.5 align-top">
                      <span className="font-bold text-[var(--ink)]">{r.vendor}</span>
                      <span className="mt-0.5 block text-sm text-[var(--muted)]">{r.leadTimeDays} {lang === 'id' ? 'hari' : 'days'} · {r.paymentTerms}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top text-sm text-[var(--muted)]">
                      <span className="font-semibold text-[var(--ink)]">{r.unitPriceLabel}/u</span>{' '}
                      <span>({r.taxIncluded ? (lang === 'id' ? 'sudah termasuk pajak' : 'tax included') : (lang === 'id' ? '+ pajak 11%' : '+11% tax')})</span>
                      <span className="mt-0.5 block text-[var(--muted)]">{lang === 'id' ? 'Ongkir:' : 'Shipping:'} {r.shippingLabel}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top font-bold whitespace-nowrap text-[var(--ink)]">{r.landedLabel}</td>
                    <td className="px-3 py-2.5 align-top">
                      {r.selected ? (
                        <span className="inline-flex rounded-full bg-[var(--ink)] px-2 py-0.5 text-sm font-bold text-[var(--card)]">
                          {lang === 'id' ? 'Dipilih' : 'Selected'}
                        </span>
                      ) : !r.certCompliant ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--danger-soft)] px-2 py-0.5 text-sm font-bold text-[var(--danger)]">
                          <AlertTriangle size={11} aria-hidden="true" /> {lang === 'id' ? 'Jangan dipakai' : 'Do not use'}
                        </span>
                      ) : r.recommended ? (
                        <span className="inline-flex rounded-full bg-[var(--tint)] px-2 py-0.5 text-sm font-bold text-[var(--burnt)]">
                          {lang === 'id' ? 'Pilihan terbaik' : 'Best choice'}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-[var(--soft)] px-2 py-0.5 text-sm font-bold text-[var(--muted)]">
                          {lang === 'id' ? 'Aman dipakai' : 'Safe to use'}
                        </span>
                      )}
                      <span className="mt-0.5 block max-w-[190px] text-sm leading-snug text-[var(--muted)]">{r.complianceNote}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            data-testid="rfq-quick-action"
            disabled={busy}
            onClick={() => onSendText(lang === 'id' ? 'Bandingkan harga 4 penawaran pemasok & siapkan pilihan' : 'Compare prices of 4 supplier offers & prepare a choice')}
            className="mt-4 min-h-[44px] w-full rounded-xl bg-[var(--ink)] px-4 py-2.5 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-50"
          >
            {lang === 'id' ? 'Bandingkan harga & siapkan pilihan pemasok' : 'Compare prices & prepare a supplier choice'}
          </button>
        </div>
      </>
    );
  }

  if (context === 'purchase-request' && p?.pr) {
    const pr = p.pr;
    const newBadge = lang === 'id' ? 'Baru dicatat Kuon' : 'Just recorded by Kuon';
    const statusPill = (status: string) => {
      if (status === 'Disetujui' || status.startsWith('Tercatat')) return 'bg-[var(--tint)] text-[var(--burnt)]';
      if (status === 'Menunggu ACC') return 'bg-[var(--warn-soft)] text-[var(--warn)]';
      return 'bg-[var(--soft)] text-[var(--muted)]';
    };
    return (
      <div className={scrollCls} data-testid="panel-pr">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[var(--ink)]">
              {lang === 'id' ? 'Permintaan Beli (PR)' : 'Purchase Requests (PR)'}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
              <span className="inline-flex items-center rounded-full bg-[var(--danger-soft)] px-2.5 py-0.5 font-bold text-[var(--danger)]">
                {pr.lowStockCount} {lang === 'id' ? 'bahan menipis' : 'low-stock items'}
              </span>
              <span className="inline-flex items-center rounded-full bg-[var(--soft)] px-2.5 py-0.5 font-semibold text-[var(--ink)]">
                {pr.requests.length} PR · {pr.totalBudgetLabel}
              </span>
              <span className="text-sm text-[var(--muted)]">
                {lang === 'id' ? 'Batas ACC Manajer Rp15 jt' : 'Manager limit Rp15M'}
              </span>
            </div>
          </div>
          <button
            type="button"
            data-testid="pr-bulk-action"
            disabled={busy}
            onClick={() => onSendText(lang === 'id' ? 'Buatkan PR untuk semua bahan yang stoknya menipis' : 'Create a PR for all low-stock items')}
            className="inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--ink)] px-3.5 py-2 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-50 sm:w-auto"
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>{lang === 'id' ? 'Buat PR stok menipis' : 'Draft low-stock PR'}</span>
          </button>
        </div>

        <h3 className="mt-3 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">{lang === 'id' ? 'Daftar PR di ERP' : 'ERP Purchase Requests'}</h3>
        {/* Mobile card list (<md) */}
        <div className="mt-2 space-y-2 md:hidden">
          {pr.requests.map((r) => (
            <div key={r.prId} className={`rounded-xl border border-[var(--line)] p-3 ${r.isNew ? 'bg-[var(--tint)]' : 'bg-[var(--card)]'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-[var(--ink)]">{r.prId}</span>
                <span className={`inline-flex rounded-full px-2 py-0.5 text-sm font-bold ${statusPill(r.status)}`}>{r.status}</span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className="font-bold text-[15px] text-[var(--ink)]">{r.itemName}</span>
                <span className="shrink-0 font-bold text-[15px] text-[var(--burnt)]">{r.estTotalLabel}</span>
              </div>
              <p className="mt-1 text-sm text-[var(--muted)]">{r.qtyLabel} · {r.outlet} · {r.vendor}</p>
              {r.isNew && (
                <span className="mt-1.5 inline-flex rounded-full bg-[var(--ink)] px-2 py-0.5 text-sm font-bold text-[var(--card)]">{newBadge}</span>
              )}
            </div>
          ))}
        </div>

        {/* Desktop table (md+) */}
        <div className="mt-1.5 hidden overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--card)] md:block">
          <table className="w-full min-w-[520px] text-left text-[15px]">
            <thead className="border-b border-[var(--line)] bg-[var(--soft)] text-sm font-bold text-[var(--muted)]">
              <tr>
                <th className="px-3 py-2">No. PR</th>
                <th className="px-3 py-2">{lang === 'id' ? 'Bahan & tujuan' : 'Item & destination'}</th>
                <th className="px-3 py-2">{lang === 'id' ? 'Jumlah' : 'Qty'}</th>
                <th className="px-3 py-2">{lang === 'id' ? 'Perkiraan' : 'Estimated'}</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {pr.requests.map((r) => (
                <tr key={r.prId} data-testid="pr-row" className={r.isNew ? 'bg-[var(--tint)]' : ''}>
                  <td className="px-3 py-2.5 align-top whitespace-nowrap">
                    <span className="font-mono text-sm font-bold text-[var(--ink)]">{r.prId}</span>
                    {r.isNew && (
                      <span className="mt-1 block w-fit rounded-full bg-[var(--ink)] px-2 py-0.5 text-sm font-bold text-[var(--card)]">{newBadge}</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 align-top">
                    <span className="font-semibold text-[var(--ink)]">{r.itemName}</span>
                    <span className="mt-0.5 block text-sm text-[var(--muted)]">{r.outlet} · {r.vendor}</span>
                  </td>
                  <td className="px-3 py-2.5 align-top whitespace-nowrap font-semibold text-[var(--ink)]">{r.qtyLabel}</td>
                  <td className="px-3 py-2.5 align-top whitespace-nowrap font-bold text-[var(--ink)]">{r.estTotalLabel}</td>
                  <td className="px-3 py-2.5 align-top whitespace-nowrap">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-sm font-bold ${statusPill(r.status)}`}>{r.status}</span>
                    <span className="mt-0.5 block text-sm text-[var(--muted)]">{r.approvalLevel}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="mt-4 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">{lang === 'id' ? 'Stok Gudang Pusat' : 'Central Warehouse Stock'}</h3>
        {/* Mobile inventory cards (<md) */}
        <div className="mt-2 space-y-2 md:hidden">
          {pr.inventory.map((r) => {
            const suggested = r.lowStock ? r.minStock - r.stockQty : r.minStock;
            return (
              <div key={r.sku} className={`flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] p-3 ${r.lowStock ? 'bg-[var(--danger-soft)]' : 'bg-[var(--card)]'}`}>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-[15px] text-[var(--ink)]">{r.itemName}</span>
                    {r.lowStock && <span className="rounded-full bg-[var(--danger-soft)] px-2 py-0.5 text-sm font-bold text-[var(--danger)]">{lang === 'id' ? 'Menipis' : 'Low'}</span>}
                  </div>
                  <p className="mt-0.5 text-sm text-[var(--muted)]">
                    {lang === 'id' ? `Stok ${r.stockLabel} (batas ${r.minStock} ${r.unit}) · ${r.unitPriceLabel}` : `Stock ${r.stockLabel} (min ${r.minStock} ${r.unit}) · ${r.unitPriceLabel}`}
                  </p>
                </div>
                <button type="button" disabled={busy}
                  onClick={() => onSendText(lang === 'id' ? `Buat PR ${r.itemName} ${suggested} ${r.unit}` : `Create a PR for ${r.itemName} ${suggested} ${r.unit}`)}
                  className="inline-flex min-h-[38px] shrink-0 items-center rounded-lg bg-[var(--ink)] px-3 py-1 text-sm font-bold text-[var(--card)] hover:bg-[var(--ink-hover)] disabled:opacity-50">
                  {lang === 'id' ? 'Buat PR' : 'PR'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Desktop inventory table (md+) */}
        <div className="mt-1.5 hidden overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--card)] md:block">
          <table className="w-full min-w-[520px] text-left text-[15px]">
            <thead className="border-b border-[var(--line)] bg-[var(--soft)] text-sm font-bold text-[var(--muted)]">
              <tr>
                <th className="px-3 py-2">{lang === 'id' ? 'Bahan' : 'Item'}</th>
                <th className="px-3 py-2">{lang === 'id' ? 'Stok' : 'Stock'}</th>
                <th className="px-3 py-2">{lang === 'id' ? 'Batas aman' : 'Safe min'}</th>
                <th className="px-3 py-2">{lang === 'id' ? 'Harga' : 'Price'}</th>
                <th className="px-3 py-2">{lang === 'id' ? 'Aksi' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {pr.inventory.map((r) => {
                const suggested = r.lowStock ? r.minStock - r.stockQty : r.minStock;
                return (
                  <tr key={r.sku} data-testid="pr-inventory-row" className={r.lowStock ? 'bg-[var(--danger-soft)]' : ''}>
                    <td className="px-3 py-2 align-top">
                      <span className="font-semibold text-[var(--ink)]">{r.itemName}</span>
                      <span className="mt-0.5 block text-sm text-[var(--muted)]">{r.preferredVendor}</span>
                    </td>
                    <td className="px-3 py-2 align-top whitespace-nowrap font-bold text-[var(--ink)]">{r.stockLabel}</td>
                    <td className="px-3 py-2 align-top whitespace-nowrap text-[var(--muted)]">{r.minStock} {r.unit}{r.lowStock ? <span className="ml-1.5 inline-flex rounded-full bg-[var(--danger-soft)] px-2 py-0.5 text-sm font-bold text-[var(--danger)]">{lang === 'id' ? 'Menipis' : 'Low'}</span> : null}</td>
                    <td className="px-3 py-2 align-top whitespace-nowrap text-[var(--muted)]">{r.unitPriceLabel}</td>
                    <td className="px-3 py-2 align-top">
                      <button type="button" data-testid="pr-row-action" disabled={busy}
                        onClick={() => onSendText(lang === 'id' ? `Buat PR ${r.itemName} ${suggested} ${r.unit}` : `Create a PR for ${r.itemName} ${suggested} ${r.unit}`)}
                        className="inline-flex min-h-[36px] items-center whitespace-nowrap rounded-lg bg-[var(--ink)] px-3 py-1 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-50">
                        {lang === 'id' ? 'Buat PR' : 'Create PR'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (context === 'goods-receipt' && p?.gr) {
    const gr = p.gr;
    const newBadge = lang === 'id' ? 'Baru dicatat Kuon' : 'Just recorded by Kuon';
    const statusPill = (status: string) => {
      if (status === 'Diterima penuh' || status.startsWith('Diterima penuh')) return 'bg-[var(--tint)] text-[var(--burnt)]';
      if (status.startsWith('Diterima sebagian')) return 'bg-[var(--warn-soft)] text-[var(--warn)]';
      if (status === 'Terkirim ke outlet') return 'bg-[var(--tint)] text-[var(--burnt)]';
      if (status.startsWith('Menunggu')) return 'bg-[var(--warn-soft)] text-[var(--warn)]';
      return 'bg-[var(--soft)] text-[var(--muted)]';
    };
    const po118 = gr.rows.find((r) => r.docId === 'PO-2026-118');
    const po120 = gr.rows.find((r) => r.docId === 'PO-2026-120');
    const show118Action = po118?.docType === 'PO_OPEN' && po118.receivedQty === 0;
    const show120Action = po120?.docType === 'PO_OPEN' && po120.receivedQty === 0;
    const docTypeLabel = (t: string) => t === 'PO_OPEN' ? (lang === 'id' ? 'PO terbuka' : 'Open PO') : t === 'GR' ? (lang === 'id' ? 'Terima barang' : 'Goods receipt') : (lang === 'id' ? 'Kirim outlet' : 'Dispatch');
    return (
      <div className={scrollCls} data-testid="panel-gr">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[var(--ink)]">
              {lang === 'id' ? 'Terima & Kirim Barang (GR/GD)' : 'Goods Receipt & Dispatch (GR/GD)'}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
              <span className="inline-flex items-center rounded-full bg-[var(--warn-soft)] px-2.5 py-0.5 font-bold text-[var(--warn)]">
                {gr.openPoCount} {lang === 'id' ? 'PO belum datang' : 'open POs'}
              </span>
              <span className="inline-flex items-center rounded-full bg-[var(--soft)] px-2.5 py-0.5 font-semibold text-[var(--ink)]">
                {gr.grCount} GR · {gr.gdCount} GD
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5" data-testid="gr-insight-banner">
            {show118Action && (
              <button type="button" data-testid="gr-quick-partial" disabled={busy}
                onClick={() => onSendText(lang === 'id' ? 'Barang PO-2026-118 datang 92 sak dari 100 sak, catat terima barang' : 'Goods for PO-2026-118 arrived 92 sacks of 100 sacks, record the receipt')}
                className="min-h-[38px] rounded-xl bg-[var(--deep)] px-3 py-1.5 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--burnt)] disabled:opacity-50">
                {lang === 'id' ? 'Terima sebagian PO-118 (92/100)' : 'Partial GR PO-118 (92/100)'}
              </button>
            )}
            {show120Action && (
              <button type="button" data-testid="gr-quick-full" disabled={busy}
                onClick={() => onSendText(lang === 'id' ? 'Catat terima penuh PO-2026-120' : 'Record full receipt PO-2026-120')}
                className="min-h-[38px] rounded-xl bg-[var(--ink)] px-3 py-1.5 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-50">
                {lang === 'id' ? 'Terima penuh PO-120' : 'Full GR PO-120'}
              </button>
            )}
            <button type="button" data-testid="gr-quick-gd" disabled={busy}
              onClick={() => onSendText(lang === 'id' ? 'Catat kirim 5 sak beras ke Outlet Bintaro' : 'Record dispatch of 5 sacks of rice to Outlet Bintaro')}
              className="min-h-[38px] rounded-xl border border-[var(--burnt)] bg-[var(--card)] px-3 py-1.5 text-sm font-bold text-[var(--burnt)] transition-colors hover:bg-[var(--tint)] disabled:opacity-50">
              {lang === 'id' ? 'Kirim outlet (GD)' : 'Dispatch (GD)'}
            </button>
          </div>
        </div>

        {/* Mobile GR/GD cards (<md) */}
        <div className="mt-3 space-y-2 md:hidden">
          {gr.rows.map((r) => {
            const shortfall = r.orderedQty - r.receivedQty;
            const isPartialDoc = r.docType === 'GR' && shortfall > 0;
            return (
              <div key={r.docId} className={`rounded-xl border border-[var(--line)] p-3 ${r.isNew ? 'bg-[var(--tint)]' : 'bg-[var(--card)]'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-[var(--ink)]">{r.docId} · {docTypeLabel(r.docType)}</span>
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-sm font-bold ${statusPill(r.status)}`}>{r.status}</span>
                </div>
                <p className="mt-1.5 font-bold text-[15px] text-[var(--ink)]">{r.itemName}</p>
                <p className="mt-0.5 text-sm text-[var(--muted)]">{r.counterparty} · {r.qtyLabel}{isPartialDoc ? ` (−${shortfall} ${r.unit})` : ''}</p>
                {r.docType === 'PO_OPEN' && r.receivedQty === 0 && (
                  <button type="button" disabled={busy}
                    onClick={() => onSendText(r.docId === 'PO-2026-118'
                      ? (lang === 'id' ? 'Barang PO-2026-118 datang 92 sak dari 100 sak, catat terima barang' : 'Goods for PO-2026-118 arrived 92 sacks of 100 sacks, record the receipt')
                      : (lang === 'id' ? `Catat terima penuh ${r.docId}` : `Record full receipt ${r.docId}`))}
                    className="mt-2 inline-flex min-h-[38px] items-center rounded-lg bg-[var(--ink)] px-3 py-1 text-sm font-bold text-[var(--card)] hover:bg-[var(--ink-hover)] disabled:opacity-50">
                    {lang === 'id' ? 'Catat terima barang (GR)' : 'Record GR'}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-3 hidden overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--card)] md:block">
          <table className="w-full min-w-[540px] text-left text-[15px]">
            <thead className="border-b border-[var(--line)] bg-[var(--soft)] text-sm font-bold text-[var(--muted)]">
              <tr>
                <th className="px-3 py-2">{lang === 'id' ? 'Dokumen' : 'Document'}</th>
                <th className="px-3 py-2">{lang === 'id' ? 'Barang & pihak' : 'Item & party'}</th>
                <th className="px-3 py-2">{lang === 'id' ? 'Jumlah' : 'Qty'}</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">{lang === 'id' ? 'Aksi' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {gr.rows.map((r) => {
                const shortfall = r.orderedQty - r.receivedQty;
                const isPartialDoc = r.docType === 'GR' && shortfall > 0;
                return (
                  <tr key={r.docId} data-testid="gr-row" className={r.isNew ? 'bg-[var(--tint)]' : ''}>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap">
                      <span className="font-mono text-sm font-bold text-[var(--ink)]">{r.docId}</span>
                      <span className="mt-0.5 block text-sm text-[var(--muted)]">{docTypeLabel(r.docType)}</span>
                      {r.isNew && (
                        <span className="mt-1 inline-flex rounded-full bg-[var(--ink)] px-2 py-0.5 text-sm font-bold text-[var(--card)]">{newBadge}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <span className="font-semibold text-[var(--ink)]">{r.itemName}</span>
                      <span className="mt-0.5 block text-sm text-[var(--muted)]">{r.counterparty}</span>
                      {r.note && <span className="mt-0.5 block text-sm text-[var(--muted)]">{r.note}</span>}
                    </td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap">
                      <span className="font-bold text-[var(--ink)]">{r.qtyLabel}</span>
                      {isPartialDoc && (
                        <span className="mt-0.5 block font-bold text-[var(--warn)]">−{shortfall} {r.unit}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-sm font-bold ${statusPill(r.status)}`}>{r.status}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      {r.docType === 'PO_OPEN' && r.receivedQty === 0 ? (
                        <button type="button" data-testid="gr-row-action" disabled={busy}
                          onClick={() => onSendText(r.docId === 'PO-2026-118'
                            ? (lang === 'id' ? 'Barang PO-2026-118 datang 92 sak dari 100 sak, catat terima barang' : 'Goods for PO-2026-118 arrived 92 sacks of 100 sacks, record the receipt')
                            : (lang === 'id' ? `Catat terima penuh ${r.docId}` : `Record full receipt ${r.docId}`))}
                          className="inline-flex min-h-[36px] items-center whitespace-nowrap rounded-lg bg-[var(--ink)] px-3 py-1 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-50">
                          {lang === 'id' ? 'Catat GR' : 'Record GR'}
                        </button>
                      ) : (
                        <span className="text-sm text-[var(--muted)]">{lang === 'id' ? 'Sudah tercatat' : 'Recorded'}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <AgenticDetailPanel
      state={state}
      context={context}
      lang={lang}
      busy={busy}
      assistantName={assistantName}
      onSendText={onSendText}
    />
  );
}

const CONTEXT_PLAIN_LABELS: Record<string, { id: string; en: string }> = {
  'purchase-request': { id: 'Permintaan Beli (PR)', en: 'Purchase Request (PR)' },
  'goods-receipt': { id: 'Terima & Kirim Barang (GR/GD)', en: 'Goods Receipt & Dispatch (GR/GD)' },
  'production-order': { id: 'Produksi Dapur', en: 'Kitchen Production' },
  'sales-pos': { id: 'Penjualan & Kasir', en: 'Sales & Cashier' },
  'budget-control': { id: 'Anggaran Bulanan', en: 'Monthly Budget' },
  'fixed-assets': { id: 'Aset & Peralatan', en: 'Assets & Equipment' },
  'chat-katering': { id: 'Katering', en: 'Catering' },
  'keluhan-toko-online': { id: 'Toko online', en: 'Online store' },
  'reservasi-salon': { id: 'Salon', en: 'Salon' },
  'pengadaan-restoran': { id: 'Cek tagihan pemasok', en: 'Check supplier bill' },
  'tutup-buku-gl': { id: 'Rapikan pembukuan', en: 'Tidy the books' },
  'food-cost-fnb': { id: 'Cek bahan boros', en: 'Check wasted ingredients' },
  'evaluasi-rfq': { id: 'Bandingkan penawaran', en: 'Compare offers' },
  'ulasan-kedai-kopi': { id: 'Baca ulasan', en: 'Read reviews' },
  'tanya-sdm': { id: 'Tanya aturan kerja', en: 'Ask work rules' },
};

function contextPlainLabel(ctx: string, lang: Lang): string {
  return CONTEXT_PLAIN_LABELS[ctx]?.[lang] ?? ctx;
}

export function AgenticAuditLogPanel({
  auditLog,
  lang,
  onBack,
}: {
  auditLog: ChatAuditEntryView[];
  lang: Lang;
  onBack?: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col" data-testid="panel-audit-log">
      <div className="border-b border-[var(--line)] bg-[var(--card)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History size={17} className="text-[var(--burnt)]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[var(--ink)]">
              {lang === 'id' ? 'Riwayat keputusan' : 'Decision history'}
            </h2>
            <span className="rounded-full bg-[var(--soft)] px-2.5 py-0.5 text-sm font-bold text-[var(--muted)]">
              {auditLog.length} {lang === 'id' ? 'catatan' : 'entries'}
            </span>
          </div>
          {onBack && (
            <button type="button" onClick={onBack} className="inline-flex min-h-[36px] items-center rounded-full border border-[var(--line)] bg-[var(--card)] px-3 py-1 text-sm font-bold text-[var(--ink)] hover:border-[var(--burnt)] hover:text-[var(--burnt)]">
              {lang === 'id' ? 'Kembali ke data' : 'Back to data'}
            </button>
          )}
        </div>
        <p className="mt-0.5 text-[15px] text-[var(--muted)]">
          {lang === 'id'
            ? 'Setiap usulan yang Anda setujui tercatat di sini, hanya untuk sesi ini.'
            : 'Every proposal you approve is saved here, for this session only.'}
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
        {auditLog.length === 0 ? (
          <div className="rounded-[1.32rem] border border-dashed border-[var(--line)] bg-[var(--soft)] p-6 text-center">
            <ClipboardCheck size={24} className="mx-auto text-[var(--burnt)]" aria-hidden="true" />
            <p className="mt-2 text-sm font-bold text-[var(--ink)]">
              {lang === 'id' ? 'Belum ada aksi yang disetujui di sesi ini' : 'No approved actions in this session yet'}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
              {lang === 'id'
                ? 'Lakukan pengecekan dulu, lalu tekan tombol Setujui pada kartunya. Tidak ada yang ditulis atau terkirim sebelum Anda setuju.'
                : 'Do a check first, then press Approve on its card. Nothing is written or sent before you approve.'}
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {auditLog.map((entry, idx) => (
              <li key={`${entry.id}-${idx}`} data-testid="audit-log-entry" className="rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-3.5 shadow-[0_1px_2px_rgba(33, 22, 9,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[var(--tint)] px-2 py-0.5 font-bold text-[var(--burnt)]">
                      {entry.actor === 'manusia' ? (lang === 'id' ? 'Sudah Anda setujui' : 'Approved by you') : entry.actor}
                    </span>
                    <code className="hidden rounded bg-[var(--ink)] px-1.5 py-0.5 font-mono text-sm font-bold text-[var(--card)]">{entry.tool}</code>
                    <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 font-semibold text-[var(--muted)]">{contextPlainLabel(entry.context, lang)}</span>
                  </div>
                  <span className="font-mono text-sm text-[var(--muted)]">{fmtTime(entry.createdAt)}</span>
                </div>
                <p className="mt-2 text-sm font-medium leading-relaxed text-[var(--ink)]">{entry.summary}</p>
                {entry.sql && (
                  <pre className="hidden mt-2 overflow-x-auto rounded-lg bg-[var(--soft)] p-2 font-mono text-sm text-[var(--muted)]">{entry.sql}</pre>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
