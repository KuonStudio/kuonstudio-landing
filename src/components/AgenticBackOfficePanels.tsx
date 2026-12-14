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
    <div className="border-b border-[#e7e2d9] bg-white px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold text-[#0f172a] sm:text-lg">
            {state?.contextMeta?.title[lang] ?? assistantName}
          </h2>
          <p className="mt-0.5 break-words text-[15px] text-[#0f172a]/80">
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
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase tracking-wide text-[#0f172a]/80">
                {lang === 'id' ? 'Pesanan ke pemasok' : 'Order to the supplier'}
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-[#0f172a]">{g.poId}</p>
              <p className="mt-1 text-sm text-[#0f172a]/80">{g.orderedQty} sak · {g.supplier}</p>
            </div>
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase tracking-wide text-[#0f172a]/80">
                {lang === 'id' ? 'Bukti barang diterima' : 'Proof of delivery'}
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-[#0f172a]">{g.sjId}</p>
              <p className="mt-1 text-sm font-semibold text-amber-800">
                {lang === 'id' ? `Diterima ${g.receivedQty} / ${g.orderedQty}` : `Received ${g.receivedQty} / ${g.orderedQty}`}
                {missingQty > 0 ? (lang === 'id' ? ` (−${missingQty})` : ` (−${missingQty})`) : ''}
              </p>
            </div>
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase tracking-wide text-[#0f172a]/80">
                {lang === 'id' ? 'Tagihan pemasok' : 'Supplier bill'}
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-[#0f172a]">{g.invoiceId}</p>
              <p className="mt-1 text-sm font-semibold text-red-700">{g.billedLabel}</p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-[#e7e2d9] bg-white">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead className="border-b border-[#e7e2d9] bg-[#fbfaf7] text-sm font-bold uppercase tracking-wide text-[#0f172a]/80">
                <tr>
                  <th className="px-3.5 py-2.5">{lang === 'id' ? 'Yang dicek' : 'What we check'}</th>
                  <th className="px-3.5 py-2.5">{lang === 'id' ? 'Seharusnya' : 'Should be'}</th>
                  <th className="px-3.5 py-2.5">{lang === 'id' ? 'Yang ditagih' : 'Billed'}</th>
                  <th className="px-3.5 py-2.5">{lang === 'id' ? 'Selisih' : 'Difference'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f7]">
                <tr>
                  <td className="px-3.5 py-3 font-semibold text-[#0f172a]">{lang === 'id' ? 'Kuantitas diterima' : 'Quantity received'}</td>
                  <td className="px-3.5 py-3 text-[#0f172a]/80">{g.receivedQty} sak ({g.sjId})</td>
                  <td className="px-3.5 py-3 text-[#0f172a]/80">{g.orderedQty} sak</td>
                  <td className="px-3.5 py-3 font-bold text-amber-800">{missingQty > 0 ? `−${missingQty} sak` : 'Rp0'}</td>
                </tr>
                <tr>
                  <td className="px-3.5 py-3 font-semibold text-[#0f172a]">{lang === 'id' ? 'Harga & total tagihan' : 'Price & bill total'}</td>
                  <td className="px-3.5 py-3 font-semibold text-[#0f766e]">{g.correctLabel}</td>
                  <td className="px-3.5 py-3 font-semibold text-[#0f172a]">{g.billedLabel}</td>
                  <td className="px-3.5 py-3 font-bold text-red-700">+{g.gapLabel} (+{g.priceVariancePct}%)</td>
                </tr>
              </tbody>
            </table>
          </div>

          {g.hasGap ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-sm font-semibold text-amber-950" data-testid="pengadaan-gap">
              <ShieldAlert size={18} className="mt-0.5 shrink-0 text-amber-800" aria-hidden="true" />
              <div>
                <p className="font-bold text-amber-950">
                  {lang === 'id'
                    ? `Tagihan ini ditahan: lebih ${g.gapLabel} (+${g.priceVariancePct}% dari harga pesanan, batas wajar 2%)`
                    : `This bill is on hold: ${g.gapLabel} over (+${g.priceVariancePct}% above the order price, normal limit 2%)`}
                </p>
                <p className="mt-0.5 text-sm font-medium text-amber-900/90">
                  {lang === 'id'
                    ? 'Pembayaran ditahan dulu. Artinya tagihan ini belum boleh dibayar sebelum pemasok memperbaikinya, atau Anda menyetujui selisihnya dengan sadar.'
                    : 'Payment is on hold. This bill cannot be paid until the supplier fixes it, or you knowingly accept the difference.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-3.5 py-3 text-sm font-semibold text-teal-950">
              <CheckCircle2 size={18} className="shrink-0 text-[#0f766e]" aria-hidden="true" />
              <span>{lang === 'id' ? 'Pesanan, bukti terima barang, dan tagihan cocok. Beres.' : 'Order, delivery proof, and bill all match. All good.'}</span>
            </div>
          )}

          <p className="mt-2.5 text-sm text-[#0f172a]/80">{g.item} · {g.supplier}</p>

          <button
            type="button"
            data-testid="pengadaan-quick-action"
            disabled={busy}
            onClick={() => onSendText(g.hasGap
              ? (lang === 'id' ? 'Cek tagihan pemasok: bandingkan pesanan, bukti terima barang, dan tagihan' : 'Check the supplier bill: compare the order, delivery proof, and bill')
              : (lang === 'id' ? 'Cek ringkasan tagihan pemasok ini' : 'Check the summary of this supplier bill'))}
            className="mt-3 min-h-[44px] w-full rounded-xl bg-[#0f766e] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#115e59] disabled:opacity-50"
          >
            {g.hasGap
              ? (lang === 'id' ? 'Cek tagihan & siapkan pesan ke pemasok' : 'Check the bill & prepare a message to the supplier')
              : (lang === 'id' ? 'Cek ringkasan tagihan' : 'Check the bill summary')}
          </button>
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
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase text-[#0f172a]/80">{lang === 'id' ? 'Total catatan' : 'Total records'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{gl.total}</p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-3">
              <p className="text-sm font-bold uppercase text-red-800">{lang === 'id' ? 'Perlu dicek segera' : 'Needs urgent check'}</p>
              <p className="mt-1 text-lg font-bold text-red-900">{gl.anomalyCount}</p>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3">
              <p className="text-sm font-bold uppercase text-amber-900">{lang === 'id' ? 'Bukti kurang' : 'Missing proof'}</p>
              <p className="mt-1 text-lg font-bold text-amber-950">{gl.missingEvidenceCount}</p>
            </div>
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3">
              <p className="text-sm font-bold uppercase text-[#0f766e]">{lang === 'id' ? 'Sudah dicek / Beres' : 'Checked / OK'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f766e]">{gl.reviewedCount} / {gl.cleanCount}</p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-[#e7e2d9] bg-white">
            <table className="w-full min-w-[540px] text-left text-[15px]">
              <thead className="border-b border-[#e7e2d9] bg-[#fbfaf7] text-sm font-bold uppercase tracking-wide text-[#0f172a]/80">
                <tr>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Catatan & jam' : 'Record & time'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Isinya' : 'Details'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Jumlah' : 'Amount'}</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f7]">
                {gl.rows.map((r) => (
                  <tr
                    key={r.journalId}
                    data-testid="gl-journal-row"
                    onClick={() => !busy && onSendText(lang === 'id' ? `Cek catatan ${r.journalId}` : `Check record ${r.journalId}`)}
                    className="cursor-pointer transition-colors hover:bg-teal-50/60"
                  >
                    <td className="px-3 py-2.5 align-top">
                      <span className="font-mono font-bold text-[#0f172a]">{r.journalId}</span>
                      <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.outlet} · {r.postingTime}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <span className="font-semibold text-[#0f172a]">{r.accountName}</span>
                      <span className="mt-0.5 block text-sm leading-snug text-[#0f172a]/80">{r.flagReason}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top font-bold whitespace-nowrap text-[#0f172a]">{r.amountLabel}</td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap">
                      {r.reviewed ? (
                        <span className="inline-flex rounded-full bg-teal-100 px-2 py-0.5 text-sm font-bold text-[#0f766e]">
                          {lang === 'id' ? 'Sudah dicek' : 'Checked'}
                        </span>
                      ) : r.status === 'anomaly' ? (
                        <span className="inline-flex rounded-full bg-red-100 px-2 py-0.5 text-sm font-bold text-red-800">
                          {lang === 'id' ? 'Perlu dicek' : 'Check this'}
                        </span>
                      ) : r.status === 'missing_evidence' ? (
                        <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-sm font-bold text-amber-900">
                          {lang === 'id' ? 'Bukti kurang' : 'Missing proof'}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-sm font-bold text-slate-700">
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
            className="mt-4 min-h-[44px] w-full rounded-xl bg-[#0f766e] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#115e59] disabled:opacity-50"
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
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-3">
              <p className="text-sm font-bold uppercase text-red-800">{lang === 'id' ? 'Total selisih' : 'Total difference'}</p>
              <p className="mt-1 text-lg font-bold text-red-900">{fc.totalVarianceLabel}</p>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3">
              <p className="text-sm font-bold uppercase text-amber-900">{lang === 'id' ? `Lewat batas ${fc.tolerancePct}%` : `Over the ${fc.tolerancePct}% limit`}</p>
              <p className="mt-1 text-lg font-bold text-amber-950">{fc.overCount} {lang === 'id' ? 'bahan' : 'items'}</p>
            </div>
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase text-[#0f172a]/80">{lang === 'id' ? 'Outlet paling boros' : 'Most wasteful outlet'}</p>
              <p className="mt-1 truncate text-base font-bold text-[#0f172a]">{fc.topOutlet}</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5" aria-label={lang === 'id' ? 'Filter outlet' : 'Filter by outlet'}>
            <button
              type="button"
              onClick={() => setFoodOutletFilter('all')}
              className={`min-h-[44px] rounded-full px-3 py-1 text-sm font-bold transition-colors ${foodOutletFilter === 'all' ? 'bg-[#0f172a] text-white' : 'border border-[#e7e2d9] bg-white text-[#0f172a]/80 hover:border-[#0f766e]'}`}
            >
              {lang === 'id' ? 'Semua outlet' : 'All outlets'}
            </button>
            {fc.outlets.map((outlet) => (
              <button
                key={outlet}
                type="button"
                onClick={() => setFoodOutletFilter(outlet)}
                className={`min-h-[44px] rounded-full px-3 py-1 text-sm font-bold transition-colors ${foodOutletFilter === outlet ? 'bg-[#0f172a] text-white' : 'border border-[#e7e2d9] bg-white text-[#0f172a]/80 hover:border-[#0f766e]'}`}
              >
                {outlet}
              </button>
            ))}
          </div>

          <div className="mt-3 overflow-x-auto rounded-2xl border border-[#e7e2d9] bg-white">
            <table className="w-full min-w-[540px] text-left text-[15px]">
              <thead className="border-b border-[#e7e2d9] bg-[#fbfaf7] text-sm font-bold uppercase tracking-wide text-[#0f172a]/80">
                <tr>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Outlet & Bahan' : 'Outlet & Ingredient'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Seharusnya → Terpakai' : 'Should use → Used'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Selisih' : 'Difference'}</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f7]">
                {rows.map((r) => (
                  <tr
                    key={r.rowId}
                    data-testid="food-cost-row"
                    onClick={() => !busy && onSendText(lang === 'id' ? `Cek bahan boros di ${r.outlet}` : `Check wasted ingredients at ${r.outlet}`)}
                    className="cursor-pointer transition-colors hover:bg-teal-50/60"
                  >
                    <td className="px-3 py-2.5 align-top">
                      <span className="font-bold text-[#0f172a]">{r.ingredient}</span>
                      <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.outlet} · {r.portionsSold} {lang === 'id' ? 'porsi' : 'portions'} · {lang === 'id' ? 'terbuang' : 'wasted'} {r.recordedWaste} {r.unit}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap font-medium text-[#0f172a]/85">
                      {r.theoreticalQty} {r.unit} → <span className="font-bold text-[#0f172a]">{r.actualQty} {r.unit}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap">
                      <span className={`font-bold ${r.status === 'over' ? 'text-red-700' : 'text-[#0f766e]'}`}>
                        +{r.varianceQty} {r.unit} (+{r.variancePct}%)
                      </span>
                      <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.varianceIdrLabel}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap">
                      {r.reviewed ? (
                        <span className="inline-flex rounded-full bg-teal-100 px-2 py-0.5 text-sm font-bold text-[#0f766e]">
                          {lang === 'id' ? 'Sudah dicek' : 'Checked'}
                        </span>
                      ) : r.status === 'over' ? (
                        <span className="inline-flex rounded-full bg-red-100 px-2 py-0.5 text-sm font-bold text-red-800">
                          {lang === 'id' ? 'Lewat batas' : 'Over limit'}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-teal-50 px-2 py-0.5 text-sm font-bold text-[#0f766e]">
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
            className="mt-4 min-h-[44px] w-full rounded-xl bg-[#0f766e] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#115e59] disabled:opacity-50"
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
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-3.5 py-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0f172a]">
              <ShieldCheck size={18} className="shrink-0 text-[#0f766e]" aria-hidden="true" />
              <span>
                {lang === 'id'
                  ? `Paling murah yang aman dipakai: ${rfq.recommendedVendor}`
                  : `Cheapest safe choice: ${rfq.recommendedVendor}`}
              </span>
            </div>
            <span className="rounded-full bg-[#0f766e] px-2.5 py-1 text-sm font-bold text-white">
              {lang === 'id' ? `Hemat ${rfq.savingsLabel}` : `Saves ${rfq.savingsLabel}`}
            </span>
          </div>

          <div className="mt-3 overflow-x-auto rounded-2xl border border-[#e7e2d9] bg-white">
            <table className="w-full min-w-[560px] text-left text-[15px]">
              <thead className="border-b border-[#e7e2d9] bg-[#fbfaf7] text-sm font-bold uppercase tracking-wide text-[#0f172a]/80">
                <tr>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Pemasok' : 'Supplier'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Harga satuan + pajak / ongkir' : 'Unit price + tax / shipping'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Total sampai tempat Anda' : 'Total delivered'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Aman dipakai?' : 'Safe to use?'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f7]">
                {rfq.rows.map((r) => (
                  <tr
                    key={r.quoteId}
                    data-testid="rfq-quote-row"
                    onClick={() => !busy && onSendText(lang === 'id' ? `Cek penawaran ${r.vendor}` : `Check the offer from ${r.vendor}`)}
                    className={`cursor-pointer transition-colors hover:bg-teal-50/60 ${r.recommended ? 'bg-teal-50/35' : ''}`}
                  >
                    <td className="px-3 py-2.5 align-top">
                      <span className="font-bold text-[#0f172a]">{r.vendor}</span>
                      <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.leadTimeDays} {lang === 'id' ? 'hari' : 'days'} · {r.paymentTerms}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top text-sm text-[#0f172a]/80">
                      <span className="font-semibold text-[#0f172a]">{r.unitPriceLabel}/u</span>{' '}
                      <span>({r.taxIncluded ? (lang === 'id' ? 'sudah termasuk pajak' : 'tax included') : (lang === 'id' ? '+ pajak 11%' : '+11% tax')})</span>
                      <span className="mt-0.5 block text-[#0f172a]/80">{lang === 'id' ? 'Ongkir:' : 'Shipping:'} {r.shippingLabel}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top font-bold whitespace-nowrap text-[#0f172a]">{r.landedLabel}</td>
                    <td className="px-3 py-2.5 align-top">
                      {r.selected ? (
                        <span className="inline-flex rounded-full bg-[#0f766e] px-2 py-0.5 text-sm font-bold text-white">
                          {lang === 'id' ? 'Dipilih' : 'Selected'}
                        </span>
                      ) : !r.certCompliant ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-sm font-bold text-red-800">
                          <AlertTriangle size={11} aria-hidden="true" /> {lang === 'id' ? 'Jangan dipakai' : 'Do not use'}
                        </span>
                      ) : r.recommended ? (
                        <span className="inline-flex rounded-full bg-teal-100 px-2 py-0.5 text-sm font-bold text-[#0f766e]">
                          {lang === 'id' ? 'Pilihan terbaik' : 'Best choice'}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-sm font-bold text-slate-700">
                          {lang === 'id' ? 'Aman dipakai' : 'Safe to use'}
                        </span>
                      )}
                      <span className="mt-0.5 block max-w-[190px] text-sm leading-snug text-[#0f172a]/80">{r.complianceNote}</span>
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
            className="mt-4 min-h-[44px] w-full rounded-xl bg-[#0f766e] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#115e59] disabled:opacity-50"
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
      if (status === 'Disetujui' || status.startsWith('Tercatat')) return 'bg-teal-100 text-[#0f766e]';
      if (status === 'Menunggu ACC') return 'bg-amber-100 text-amber-900';
      return 'bg-slate-100 text-slate-700';
    };
    return (
      <>
        {head(lang === 'id' ? 'Stok Gudang Pusat · daftar PR langsung dari ERP perusahaan' : 'Central warehouse stock · PR list straight from the company ERP')}
        <div className={scrollCls} data-testid="panel-pr">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-3">
              <p className="text-sm font-bold uppercase text-red-800">{lang === 'id' ? 'Bahan stok menipis' : 'Low-stock items'}</p>
              <p className="mt-1 text-lg font-bold text-red-900">{pr.lowStockCount} {lang === 'id' ? 'bahan' : 'items'}</p>
            </div>
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase text-[#0f172a]/80">{lang === 'id' ? 'Total PR tercatat' : 'Recorded PRs'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{pr.requests.length} <span className="text-sm font-semibold text-[#0f172a]/80">· {pr.openPrCount} {lang === 'id' ? 'menunggu' : 'waiting'}</span></p>
            </div>
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase text-[#0f172a]/80">{lang === 'id' ? 'Batas ACC Manajer (Rp15 jt)' : 'Manager limit (Rp15M)'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{pr.totalBudgetLabel}</p>
              <p className="mt-0.5 text-sm text-[#0f172a]/80">{lang === 'id' ? 'Total semua PR di tabel' : 'Total of all PRs in the table'}</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-300 bg-teal-50 px-3.5 py-3" data-testid="pr-insight-banner">
            <div className="flex min-w-0 items-start gap-2 text-sm text-teal-950">
              <Sparkles size={18} className="mt-0.5 shrink-0 text-[#0f766e]" aria-hidden="true" />
              <p className="font-semibold">
                {lang === 'id'
                  ? `Kuon mendeteksi ${pr.lowStockCount} bahan di bawah batas aman — siapkan draf PR sekarang.`
                  : `Kuon detected ${pr.lowStockCount} items below the safe limit — prepare a PR draft now.`}
              </p>
            </div>
            <button type="button" data-testid="pr-bulk-action" disabled={busy}
              onClick={() => onSendText(lang === 'id' ? 'Buatkan PR untuk semua bahan yang stoknya menipis' : 'Create a PR for all low-stock items')}
              className="min-h-[44px] rounded-xl bg-[#0f766e] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#115e59] disabled:opacity-50">
              {lang === 'id' ? 'Siapkan draf PR stok menipis' : 'Prepare low-stock PR draft'}
            </button>
          </div>

          <h3 className="mt-4 text-base font-bold text-[#0f172a]">{lang === 'id' ? 'Daftar Permintaan Beli (PR) di ERP' : 'Purchase Requests (PR) in the ERP'}</h3>
          <div className="mt-2 overflow-x-auto rounded-2xl border border-[#e7e2d9] bg-white">
            <table className="w-full min-w-[560px] text-left text-[15px]">
              <thead className="border-b border-[#e7e2d9] bg-[#fbfaf7] text-sm font-bold uppercase tracking-wide text-[#0f172a]/80">
                <tr>
                  <th className="px-3 py-2.5">PR</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Bahan & tujuan' : 'Item & destination'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Jumlah' : 'Qty'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Perkiraan' : 'Estimated'}</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f7]">
                {pr.requests.map((r) => (
                  <tr key={r.prId} data-testid="pr-row" className={r.isNew ? 'bg-teal-100/70' : ''}>
                    <td className="px-3 py-2.5 align-top">
                      <span className="font-mono font-bold text-[#0f172a]">{r.prId}</span>
                      {r.isNew && (
                        <span className="mt-1 inline-flex rounded-full bg-[#0f766e] px-2 py-0.5 text-sm font-bold text-white">{newBadge}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <span className="font-semibold text-[#0f172a]">{r.itemName}</span>
                      <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.outlet} · {r.requester} · {r.vendor}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap font-semibold text-[#0f172a]">{r.qtyLabel}</td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap font-bold text-[#0f172a]">{r.estTotalLabel}</td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-sm font-bold ${statusPill(r.status)}`}>{r.status}</span>
                      <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.approvalLevel}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mt-4 text-base font-bold text-[#0f172a]">{lang === 'id' ? 'Stok Gudang Menipis' : 'Running-low warehouse stock'}</h3>
          <div className="mt-2 overflow-x-auto rounded-2xl border border-[#e7e2d9] bg-white">
            <table className="w-full min-w-[560px] text-left text-[15px]">
              <thead className="border-b border-[#e7e2d9] bg-[#fbfaf7] text-sm font-bold uppercase tracking-wide text-[#0f172a]/80">
                <tr>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Bahan' : 'Item'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Stok sekarang' : 'Stock now'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Batas aman' : 'Safe limit'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Harga satuan' : 'Unit price'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Aksi Kuon' : 'Kuon action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f7]">
                {pr.inventory.map((r) => {
                  const suggested = r.lowStock ? r.minStock - r.stockQty : r.minStock;
                  return (
                    <tr key={r.sku} data-testid="pr-inventory-row" className={r.lowStock ? 'bg-red-50/60' : ''}>
                      <td className="px-3 py-2.5 align-top">
                        <span className="font-semibold text-[#0f172a]">{r.itemName}</span>
                        <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.preferredVendor} · {r.warehouse}</span>
                      </td>
                      <td className="px-3 py-2.5 align-top whitespace-nowrap font-bold text-[#0f172a]">{r.stockLabel}</td>
                      <td className="px-3 py-2.5 align-top whitespace-nowrap text-[#0f172a]/80">{r.minStock} {r.unit}{r.lowStock ? <span className="ml-1.5 inline-flex rounded-full bg-red-100 px-2 py-0.5 text-sm font-bold text-red-800">{lang === 'id' ? 'Menipis' : 'Low'}</span> : null}</td>
                      <td className="px-3 py-2.5 align-top whitespace-nowrap text-[#0f172a]/80">{r.unitPriceLabel}</td>
                      <td className="px-3 py-2.5 align-top">
                        <button type="button" data-testid="pr-row-action" disabled={busy}
                          onClick={() => onSendText(lang === 'id' ? `Buat PR ${r.itemName} ${suggested} ${r.unit}` : `Create a PR for ${r.itemName} ${suggested} ${r.unit}`)}
                          className="inline-flex min-h-[44px] items-center rounded-full bg-[#0f766e] px-3 py-1.5 text-sm font-bold text-white transition-colors hover:bg-[#115e59] disabled:opacity-50">
                          {lang === 'id' ? 'Buat PR' : 'Create PR'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-[#0f172a]/80">
            {lang === 'id' ? 'Stok di tabel ini berubah langsung setelah terima barang atau kirim ke outlet dicatat Kuon di tabel GR/GD.' : 'Stock in this table changes right after Kuon records a goods receipt or outlet dispatch in the GR/GD table.'}
          </p>
        </div>
      </>
    );
  }

  if (context === 'goods-receipt' && p?.gr) {
    const gr = p.gr;
    const newBadge = lang === 'id' ? 'Baru dicatat Kuon' : 'Just recorded by Kuon';
    const statusPill = (status: string) => {
      if (status === 'Diterima penuh' || status.startsWith('Diterima penuh')) return 'bg-teal-100 text-[#0f766e]';
      if (status.startsWith('Diterima sebagian')) return 'bg-amber-100 text-amber-900';
      if (status === 'Terkirim ke outlet') return 'bg-teal-100 text-[#0f766e]';
      if (status.startsWith('Menunggu')) return 'bg-amber-100 text-amber-900';
      return 'bg-slate-100 text-slate-700';
    };
    const po118 = gr.rows.find((r) => r.docId === 'PO-2026-118');
    const po120 = gr.rows.find((r) => r.docId === 'PO-2026-120');
    const show118Action = po118?.docType === 'PO_OPEN' && po118.receivedQty === 0;
    const show120Action = po120?.docType === 'PO_OPEN' && po120.receivedQty === 0;
    const docTypeLabel = (t: string) => t === 'PO_OPEN' ? (lang === 'id' ? 'PO terbuka' : 'Open PO') : t === 'GR' ? (lang === 'id' ? 'Terima barang' : 'Goods receipt') : (lang === 'id' ? 'Kirim outlet' : 'Dispatch');
    return (
      <>
        {head(lang === 'id' ? 'PO terbuka, terima barang (GR), dan kirim ke outlet (GD) langsung dari ERP' : 'Open POs, goods receipts (GR), and outlet dispatches (GD) straight from the ERP')}
        <div className={scrollCls} data-testid="panel-gr">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3">
              <p className="text-sm font-bold uppercase text-amber-900">{lang === 'id' ? 'Pesanan belum datang' : 'Orders awaiting goods'}</p>
              <p className="mt-1 text-lg font-bold text-amber-950">{gr.openPoCount} PO</p>
            </div>
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase text-[#0f172a]/80">{lang === 'id' ? 'Barang diterima (GR)' : 'Goods received (GR)'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{gr.grCount} {lang === 'id' ? 'catatan' : 'records'}</p>
            </div>
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase text-[#0f172a]/80">{lang === 'id' ? 'Kirim ke outlet (GD)' : 'Outlet dispatches (GD)'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{gr.gdCount} {lang === 'id' ? 'catatan' : 'records'}</p>
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-3" data-testid="gr-insight-banner">
            <div className="flex items-start gap-2 text-sm text-amber-950">
              <Sparkles size={18} className="mt-0.5 shrink-0 text-amber-800" aria-hidden="true" />
              <p className="font-semibold">
                {lang === 'id'
                  ? `${gr.openPoCount} PO sedang menunggu pencatatan terima barang (GR) di gudang${gr.discrepancyCount > 0 ? ` — ada ${gr.discrepancyCount} penerimaan yang kurang dari pesanan` : ''}.`
                  : `${gr.openPoCount} PO(s) are waiting to be recorded as goods receipts (GR) at the warehouse${gr.discrepancyCount > 0 ? ` — ${gr.discrepancyCount} receipt(s) arrived short of the order` : ''}.`}
              </p>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {show118Action && (
                <button type="button" data-testid="gr-quick-partial" disabled={busy}
                  onClick={() => onSendText(lang === 'id' ? 'Barang PO-2026-118 datang 92 sak dari 100 sak, catat terima barang' : 'Goods for PO-2026-118 arrived 92 sacks of 100 sacks, record the receipt')}
                  className="min-h-[44px] rounded-xl bg-amber-800 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-amber-900 disabled:opacity-50">
                  {lang === 'id' ? 'Catat terima sebagian PO-2026-118 (92/100)' : 'Record partial receipt PO-2026-118 (92/100)'}
                </button>
              )}
              {show120Action && (
                <button type="button" data-testid="gr-quick-full" disabled={busy}
                  onClick={() => onSendText(lang === 'id' ? 'Catat terima penuh PO-2026-120' : 'Record full receipt PO-2026-120')}
                  className="min-h-[44px] rounded-xl bg-[#0f766e] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#115e59] disabled:opacity-50">
                  {lang === 'id' ? 'Catat terima penuh PO-2026-120' : 'Record full receipt PO-2026-120'}
                </button>
              )}
              <button type="button" data-testid="gr-quick-gd" disabled={busy}
                onClick={() => onSendText(lang === 'id' ? 'Catat kirim 5 sak beras ke Outlet Bintaro' : 'Record dispatch of 5 sacks of rice to Outlet Bintaro')}
                className="min-h-[44px] rounded-xl border border-[#0f766e] bg-white px-4 py-2 text-sm font-bold text-[#0f766e] transition-colors hover:bg-teal-50 disabled:opacity-50">
                {lang === 'id' ? 'Catat kirim ke outlet (GD)' : 'Record outlet dispatch (GD)'}
              </button>
            </div>
          </div>

          <h3 className="mt-4 text-base font-bold text-[#0f172a]">{lang === 'id' ? 'Daftar PO Terbuka, Terima Barang (GR), & Kirim Outlet (GD)' : 'Open POs, Goods Receipts (GR), & Outlet Dispatches (GD)'}</h3>
          <div className="mt-2 overflow-x-auto rounded-2xl border border-[#e7e2d9] bg-white">
            <table className="w-full min-w-[580px] text-left text-[15px]">
              <thead className="border-b border-[#e7e2d9] bg-[#fbfaf7] text-sm font-bold uppercase tracking-wide text-[#0f172a]/80">
                <tr>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Dokumen' : 'Document'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Barang & pihak' : 'Item & party'}</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Jumlah' : 'Quantity'}</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">{lang === 'id' ? 'Aksi Kuon' : 'Kuon action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f7]">
                {gr.rows.map((r) => {
                  const shortfall = r.orderedQty - r.receivedQty;
                  const isPartialDoc = r.docType === 'GR' && shortfall > 0;
                  return (
                    <tr key={r.docId} data-testid="gr-row" className={r.isNew ? 'bg-teal-100/70' : ''}>
                      <td className="px-3 py-2.5 align-top">
                        <span className="font-mono font-bold text-[#0f172a]">{r.docId}</span>
                        <span className="mt-0.5 block text-sm text-[#0f172a]/80">{docTypeLabel(r.docType)}{r.docType !== 'PO_OPEN' ? ` · ${r.refPo}` : ''}</span>
                        {r.isNew && (
                          <span className="mt-1 inline-flex rounded-full bg-[#0f766e] px-2 py-0.5 text-sm font-bold text-white">{newBadge}</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <span className="font-semibold text-[#0f172a]">{r.itemName}</span>
                        <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.counterparty}</span>
                        {r.note && <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.note}</span>}
                      </td>
                      <td className="px-3 py-2.5 align-top whitespace-nowrap">
                        <span className="font-bold text-[#0f172a]">{r.qtyLabel}</span>
                        {isPartialDoc && (
                          <span className="mt-0.5 block font-bold text-amber-800">−{shortfall} {r.unit}</span>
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
                            className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full bg-[#0f766e] px-3 py-1.5 text-sm font-bold text-white transition-colors hover:bg-[#115e59] disabled:opacity-50">
                            {lang === 'id' ? 'Catat GR' : 'Record GR'}
                          </button>
                        ) : (
                          <span className="text-sm text-[#0f172a]/80">{lang === 'id' ? 'Sudah tercatat' : 'Recorded'}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-[#0f172a]/80">
            {lang === 'id' ? 'Setelah GR/GD disetujui, stok gudang di tabel Permintaan Beli (PR) berubah langsung — coba pindah modulnya.' : 'After a GR/GD is approved, warehouse stock in the Purchase Request (PR) table changes right away — try switching modules.'}
          </p>
        </div>
      </>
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
}: {
  auditLog: ChatAuditEntryView[];
  lang: Lang;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col" data-testid="panel-audit-log">
      <div className="border-b border-[#e7e2d9] bg-white px-4 py-3 sm:px-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History size={17} className="text-[#0f766e]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0f172a]">
              {lang === 'id' ? 'Riwayat keputusan' : 'Decision history'}
            </h2>
          </div>
          <span className="rounded-full bg-[#f4f1ea] px-2.5 py-0.5 text-sm font-bold text-[#0f172a]/80">
            {auditLog.length} {lang === 'id' ? 'catatan' : 'entries'}
          </span>
        </div>
        <p className="mt-0.5 text-[15px] text-[#0f172a]/80">
          {lang === 'id'
            ? 'Setiap usulan yang Anda setujui tercatat di sini, hanya untuk sesi ini.'
            : 'Every proposal you approve is saved here, for this session only.'}
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
        {auditLog.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#cbd5e1] bg-[#fbfaf7] p-6 text-center">
            <ClipboardCheck size={24} className="mx-auto text-[#0f766e]/70" aria-hidden="true" />
            <p className="mt-2 text-sm font-bold text-[#0f172a]">
              {lang === 'id' ? 'Belum ada aksi yang disetujui di sesi ini' : 'No approved actions in this session yet'}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#0f172a]/80">
              {lang === 'id'
                ? 'Lakukan pengecekan dulu, lalu tekan tombol Setujui pada kartunya. Tidak ada yang ditulis atau terkirim sebelum Anda setuju.'
                : 'Do a check first, then press Approve on its card. Nothing is written or sent before you approve.'}
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {auditLog.map((entry, idx) => (
              <li key={`${entry.id}-${idx}`} data-testid="audit-log-entry" className="rounded-2xl border border-[#e7e2d9] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 font-bold text-[#0f766e]">
                      {entry.actor === 'manusia' ? (lang === 'id' ? 'Sudah Anda setujui' : 'Approved by you') : entry.actor}
                    </span>
                    <code className="hidden rounded bg-[#0f172a] px-1.5 py-0.5 font-mono text-sm font-bold text-white">{entry.tool}</code>
                    <span className="rounded-full bg-[#f4f1ea] px-2 py-0.5 font-semibold text-[#0f172a]/80">{contextPlainLabel(entry.context, lang)}</span>
                  </div>
                  <span className="font-mono text-sm text-[#0f172a]/80">{fmtTime(entry.createdAt)}</span>
                </div>
                <p className="mt-2 text-sm font-medium leading-relaxed text-[#0f172a]">{entry.summary}</p>
                {entry.sql && (
                  <pre className="hidden mt-2 overflow-x-auto rounded-lg bg-slate-100 p-2 font-mono text-sm text-[#0f172a]/80">{entry.sql}</pre>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
