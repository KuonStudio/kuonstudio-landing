import { useState } from 'react';
import {
  AlertTriangle, CheckCircle2, ClipboardCheck, History, ShieldAlert, ShieldCheck,
} from 'lucide-react';
import { AgenticDetailPanel } from '@/components/AgenticSidePanels';
import type {
  CaseId,
  ChatAuditEntryView,
  ChatContext,
  ChatStateView,
} from '@/lib/agenticChat';
import type { Lang } from '@/lib/i18n';

export type WorkspaceMode = 'back-office' | 'admin-chat';

export const BACK_OFFICE_CASES: CaseId[] = [
  'pengadaan-restoran',
  'tutup-buku-gl',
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
