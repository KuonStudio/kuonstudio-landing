import { AlertTriangle, CheckCircle2, Sparkles, Wrench } from 'lucide-react';
import type { ChatContext, ChatStateView } from '@/lib/agenticChat';
import type { Lang } from '@/lib/i18n';

export interface AgenticErpSuiteCanvasProps {
  state: ChatStateView | null;
  context: ChatContext;
  lang: Lang;
  busy: boolean;
  assistantName: string;
  onSendText: (text: string) => void;
}

export function AgenticErpSuiteCanvas({
  state,
  context,
  lang,
  busy,
  assistantName,
  onSendText,
}: AgenticErpSuiteCanvasProps) {
  const p = state?.panels;
  const head = (subtitle?: string) => (
    <div className="border-b border-[#e7e2d9] bg-white px-4 py-3 sm:px-5">
      <div className="min-w-0">
        <h2 className="truncate text-base font-bold text-[#0f172a] sm:text-lg">
          {state?.contextMeta?.title[lang] ?? assistantName}
        </h2>
        <p className="mt-0.5 break-words text-[15px] text-[#0f172a]/80">
          {subtitle ?? state?.contextMeta?.greeting[lang]}
        </p>
      </div>
    </div>
  );
  const scrollCls = 'min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5';
  const quickBtn = 'min-h-[44px] rounded-xl px-4 py-2 text-sm font-bold transition-colors disabled:opacity-50';
  const thCls = 'px-3 py-2.5';
  const tdCls = 'px-3 py-2.5 align-top';
  const theadCls = 'border-b border-[#e7e2d9] bg-[#fbfaf7] text-sm font-bold uppercase tracking-wide text-[#0f172a]/80';

  if (context === 'production-order' && p?.production) {
    const prod = p.production;
    const newBadge = lang === 'id' ? 'Baru dicatat Kuon' : 'Just recorded by Kuon';
    const statusPill = (status: string) => {
      if (status === 'Selesai diproduksi' || status === 'Tercatat & bahan dipotong') return 'bg-teal-100 text-[#0f766e]';
      if (status === 'Menunggu bahan') return 'bg-red-100 text-red-800';
      if (status === 'Terjadwal') return 'bg-amber-100 text-amber-900';
      return 'bg-slate-100 text-slate-700';
    };
    const scheduled = prod.rows.find((r) => r.status === 'Terjadwal');
    return (
      <>
        {head(lang === 'id' ? 'Jadwal masak dapur pusat · stok bahan gudang baru dipotong setelah Anda setuju' : 'Central kitchen cooking schedule · warehouse stock is only deducted after you approve')}
        <div className={scrollCls} data-testid="panel-production">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase text-[#0f172a]/80">{lang === 'id' ? 'Total jadwal' : 'Total orders'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{prod.total} {lang === 'id' ? 'jadwal' : 'orders'}</p>
            </div>
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3">
              <p className="text-sm font-bold uppercase text-[#0f766e]">{lang === 'id' ? 'Selesai dimasak' : 'Produced'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{prod.completedCount} {lang === 'id' ? 'jadwal' : 'orders'}</p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-3">
              <p className="text-sm font-bold uppercase text-red-800">{lang === 'id' ? 'Menunggu bahan' : 'Waiting for stock'}</p>
              <p className="mt-1 text-lg font-bold text-red-900">{prod.waitingCount} {lang === 'id' ? 'jadwal' : 'orders'}</p>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3">
              <p className="text-sm font-bold uppercase text-amber-900">{lang === 'id' ? 'Terjadwal' : 'Scheduled'}</p>
              <p className="mt-1 text-lg font-bold text-amber-950">{prod.scheduledCount} {lang === 'id' ? 'jadwal' : 'orders'}</p>
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-teal-300 bg-teal-50 px-3.5 py-3" data-testid="production-insight-banner">
            <div className="flex items-start gap-2 text-sm text-teal-950">
              <Sparkles size={18} className="mt-0.5 shrink-0 text-[#0f766e]" aria-hidden="true" />
              <p className="font-semibold">
                {lang === 'id'
                  ? scheduled
                    ? `Kuon melihat ${scheduled.woId} (${scheduled.productName}) masih terjadwal — catat hasilnya selesai, atau buat perintah produksi 150 porsi Nasi Liwet baru.`
                    : 'Kuon siap membuatkan perintah produksi baru — stok bahan utama akan dicek dulu sebelum dibuatkan usulan.'
                  : scheduled
                    ? `Kuon sees ${scheduled.woId} (${scheduled.productName}) is still scheduled — record its result as done, or create a new 150-portion Nasi Liwet production order.`
                    : 'Kuon can create a new production order — main ingredient stock will be checked before a proposal is prepared.'}
              </p>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button type="button" data-testid="production-quick-create" disabled={busy}
                onClick={() => onSendText(lang === 'id' ? 'Buat perintah produksi 150 porsi Nasi Liwet untuk Dapur Pusat' : 'Create a production order for 150 portions of Nasi Liwet for the central kitchen')}
                className={`${quickBtn} bg-[#0f766e] text-white hover:bg-[#115e59]`}>
                {lang === 'id' ? 'Buat jadwal masak 150 porsi Nasi Liwet' : 'Create 150-portion Nasi Liwet order'}
              </button>
              {scheduled && (
                <button type="button" data-testid="production-quick-complete" disabled={busy}
                  onClick={() => onSendText(lang === 'id' ? `Catat hasil produksi ${scheduled.woId} selesai` : `Record production result ${scheduled.woId} as done`)}
                  className={`${quickBtn} border border-[#0f766e] bg-white text-[#0f766e] hover:bg-teal-50`}>
                  {lang === 'id' ? `Catat ${scheduled.woId} selesai` : `Record ${scheduled.woId} as done`}
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-[#e7e2d9] bg-white">
            <table className="w-full min-w-[560px] text-left text-[15px]">
              <thead className={theadCls}>
                <tr>
                  <th className={thCls}>{lang === 'id' ? 'Jadwal produksi' : 'Production order'}</th>
                  <th className={thCls}>Target</th>
                  <th className={thCls}>{lang === 'id' ? 'Bahan utama' : 'Main ingredient'}</th>
                  <th className={thCls}>{lang === 'id' ? 'Perkiraan biaya bahan' : 'Est. ingredient cost'}</th>
                  <th className={thCls}>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f7]">
                {prod.rows.map((r) => (
                  <tr
                    key={r.woId}
                    data-testid="production-row"
                    onClick={() => !busy && onSendText(r.status === 'Terjadwal'
                      ? (lang === 'id' ? `Catat hasil produksi ${r.woId} selesai` : `Record production result ${r.woId} as done`)
                      : (lang === 'id' ? `Cek perintah produksi ${r.woId}` : `Check production order ${r.woId}`))}
                    className={`cursor-pointer transition-colors hover:bg-teal-50/60 ${r.isNew ? 'bg-teal-100/70' : ''}`}
                  >
                    <td className={tdCls}>
                      <span className="font-mono font-bold text-[#0f172a]">{r.woId}</span>
                      <span className="mt-0.5 block font-semibold text-[#0f172a]">{r.productName}</span>
                      <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.outlet}</span>
                      {r.isNew && (
                        <span className="mt-1 inline-flex rounded-full bg-[#0f766e] px-2 py-0.5 text-sm font-bold text-white">{newBadge}</span>
                      )}
                    </td>
                    <td className={`${tdCls} whitespace-nowrap font-semibold text-[#0f172a]`}>{r.targetLabel}</td>
                    <td className={tdCls}>
                      <span className="font-semibold text-[#0f172a]">{r.requiredLabel}</span>
                      <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.ingredientName} ({r.ingredientSku})</span>
                    </td>
                    <td className={`${tdCls} whitespace-nowrap font-bold text-[#0f172a]`}>{r.estCogsLabel}</td>
                    <td className={`${tdCls} whitespace-nowrap`}>
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-sm font-bold ${statusPill(r.status)}`}>{r.status}</span>
                      {r.note && <span className="mt-0.5 block max-w-[180px] text-sm leading-snug text-[#0f172a]/80">{r.note}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-[#0f172a]/80">
            {lang === 'id' ? 'Setelah jadwal produksi disetujui, stok bahan utama otomatis berkurang di modul Permintaan Beli (PR) — silakan cek perubahannya.' : 'After a production order is approved, its main ingredient drops right away in the Purchase Request (PR) stock table — try switching modules.'}
          </p>
        </div>
      </>
    );
  }

  if (context === 'sales-pos' && p?.sales) {
    const sales = p.sales;
    const recordedBadge = lang === 'id' ? 'Sudah dicatat' : 'Recorded';
    const statusLabel = (status: string) => {
      if (status === 'selisih') return lang === 'id' ? 'Selisih' : 'Variance';
      if (status === 'cocok') return lang === 'id' ? 'Cocok' : 'Matches';
      if (status === 'tutup_shift') return lang === 'id' ? 'Tutup shift' : 'Shift closed';
      if (status === 'ditahan_cek_kasir') return lang === 'id' ? 'Ditahan cek kasir' : 'Held for cashier check';
      return status;
    };
    const statusPill = (status: string) => {
      if (status === 'selisih' || status === 'ditahan_cek_kasir') return 'bg-red-100 text-red-800';
      if (status === 'cocok' || status === 'tutup_shift') return 'bg-teal-100 text-[#0f766e]';
      return 'bg-slate-100 text-slate-700';
    };
    const worst = [...sales.rows].filter((r) => !r.reconciled).sort((a, b) => Math.abs(b.varianceIdr) - Math.abs(a.varianceIdr))[0]
      ?? [...sales.rows].sort((a, b) => Math.abs(b.varianceIdr) - Math.abs(a.varianceIdr))[0];
    return (
      <>
        {head(lang === 'id' ? 'Penjualan harian dan setoran kas tiap shift cabang · shift ditandai beres setelah Anda setuju' : 'Daily sales and cash deposits for each branch shift · a shift is marked done after you approve')}
        <div className={scrollCls} data-testid="panel-sales">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase text-[#0f172a]/80">{lang === 'id' ? 'Total penjualan kasir' : 'Total cashier sales'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{sales.totalPosLabel}</p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-3">
              <p className="text-sm font-bold uppercase text-red-800">{lang === 'id' ? 'Shift ada selisih' : 'Shifts with variance'}</p>
              <p className="mt-1 text-lg font-bold text-red-900">{sales.selisihCount} shift</p>
            </div>
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3">
              <p className="text-sm font-bold uppercase text-[#0f766e]">{lang === 'id' ? 'Sudah beres dicek' : 'Checked & settled'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{sales.reconciledCount} / {sales.rows.length}</p>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3">
              <p className="text-sm font-bold uppercase text-amber-900">{lang === 'id' ? 'Belum beres' : 'Not done yet'}</p>
              <p className="mt-1 text-lg font-bold text-amber-950">{sales.openCount} shift</p>
            </div>
          </div>

          {worst && (
            <div className="mt-3 rounded-2xl border border-red-200 bg-red-50/70 px-3.5 py-3" data-testid="sales-insight-banner">
              <div className="flex items-start gap-2 text-sm text-red-950">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
                <p className="font-semibold">
                  {lang === 'id'
                    ? `Kuon melihat selisih kas ${worst.varianceLabel} di ${worst.outlet} (${worst.shiftId}) dengan ${worst.voidLabel.split(' · ')[0]} — audit shift itu sebelum dinyatakan beres.`
                    : `Kuon sees a cash variance of ${worst.varianceLabel} at ${worst.outlet} (${worst.shiftId}) with ${worst.voidLabel.split(' · ')[0]} — audit that shift before marking it done.`}
                </p>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button type="button" data-testid="sales-quick-audit" disabled={busy}
                  onClick={() => onSendText(lang === 'id' ? `Audit shift ${worst.shiftId} ${worst.outlet}` : `Audit shift ${worst.shiftId} ${worst.outlet}`)}
                  className={`${quickBtn} bg-red-700 text-white hover:bg-red-800`}>
                  {lang === 'id' ? `Periksa shift ${worst.shiftId}` : `Check shift ${worst.shiftId}`}
                </button>
                <button type="button" data-testid="sales-quick-all" disabled={busy}
                  onClick={() => onSendText(lang === 'id' ? 'Cek selisih penjualan & kasir semua cabang' : 'Check sales and cashier variances at all branches')}
                  className={`${quickBtn} border border-red-700 bg-white text-red-800 hover:bg-red-50`}>
                  {lang === 'id' ? 'Cek semua cabang' : 'Check all branches'}
                </button>
              </div>
            </div>
          )}

          <div className="mt-4 overflow-x-auto rounded-2xl border border-[#e7e2d9] bg-white">
            <table className="w-full min-w-[580px] text-left text-[15px]">
              <thead className={theadCls}>
                <tr>
                  <th className={thCls}>Shift</th>
                  <th className={thCls}>{lang === 'id' ? 'Omzet & QRIS' : 'Sales & QRIS'}</th>
                  <th className={thCls}>{lang === 'id' ? 'Kas seharusnya → diterima' : 'Cash expected → received'}</th>
                  <th className={thCls}>{lang === 'id' ? 'Selisih kas & batal' : 'Cash gap & voids'}</th>
                  <th className={thCls}>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f7]">
                {sales.rows.map((r) => (
                  <tr
                    key={r.shiftId}
                    data-testid="sales-row"
                    onClick={() => !busy && onSendText(lang === 'id' ? `Audit shift ${r.shiftId} ${r.outlet}` : `Audit shift ${r.shiftId} ${r.outlet}`)}
                    className={`cursor-pointer transition-colors hover:bg-teal-50/60 ${r.reconciled ? 'bg-teal-50/60' : ''}`}
                  >
                    <td className={tdCls}>
                      <span className="font-mono font-bold text-[#0f172a]">{r.shiftId}</span>
                      <span className="mt-0.5 block font-semibold text-[#0f172a]">{r.outlet}</span>
                      <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.shiftDate}</span>
                      {r.reconciled && (
                        <span className="mt-1 inline-flex rounded-full bg-[#0f766e] px-2 py-0.5 text-sm font-bold text-white">{recordedBadge}</span>
                      )}
                    </td>
                    <td className={tdCls}>
                      <span className="font-bold whitespace-nowrap text-[#0f172a]">{r.posLabel}</span>
                      <span className="mt-0.5 block whitespace-nowrap text-sm text-[#0f172a]/80">QRIS {r.qrisLabel}</span>
                    </td>
                    <td className={`${tdCls} whitespace-nowrap text-[#0f172a]/85`}>
                      {r.cashExpectedLabel} → <span className="font-bold text-[#0f172a]">{r.cashActualLabel}</span>
                    </td>
                    <td className={tdCls}>
                      <span className={`font-bold whitespace-nowrap ${r.varianceIdr < 0 ? 'text-red-700' : 'text-[#0f766e]'}`}>{r.varianceLabel}</span>
                      <span className="mt-0.5 block whitespace-nowrap text-sm text-[#0f172a]/80">{r.voidLabel}</span>
                      {r.note && <span className="mt-0.5 block max-w-[220px] text-sm leading-snug text-[#0f172a]/80">{r.note}</span>}
                    </td>
                    <td className={`${tdCls} whitespace-nowrap`}>
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-sm font-bold ${statusPill(r.status)}`}>{statusLabel(r.status)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  if (context === 'budget-control' && p?.budget) {
    const budget = p.budget;
    const statusPill = (status: string) => {
      if (status === 'melebihi') return 'bg-red-100 text-red-800';
      if (status === 'hampir_habis') return 'bg-amber-100 text-amber-900';
      return 'bg-teal-100 text-[#0f766e]';
    };
    const statusLabel = (status: string) => {
      if (status === 'melebihi') return lang === 'id' ? 'Melebihi batas' : 'Over the limit';
      if (status === 'hampir_habis') return lang === 'id' ? 'Hampir habis' : 'Almost out';
      return lang === 'id' ? 'Aman' : 'Safe';
    };
    const barColor = (status: string) => (status === 'melebihi' ? 'bg-red-600' : status === 'hampir_habis' ? 'bg-amber-500' : 'bg-[#0f766e]');
    const alerts = budget.rows.filter((r) => r.status !== 'aman');
    return (
      <>
        {head(`${budget.periodLabel} · ${lang === 'id' ? 'alokasi tiap pos dibandingkan realisasi terpakainya' : 'each line\'s allocation compared with what was spent'}`)}
        <div className={scrollCls} data-testid="panel-budget">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase text-[#0f172a]/80">{lang === 'id' ? 'Total alokasi' : 'Total allocated'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{budget.totalAllocatedLabel}</p>
            </div>
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase text-[#0f172a]/80">{lang === 'id' ? 'Sudah terpakai' : 'Already spent'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{budget.totalSpentLabel}</p>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3">
              <p className="text-sm font-bold uppercase text-amber-900">{lang === 'id' ? 'Perlu diperhatikan' : 'Needs attention'}</p>
              <p className="mt-1 text-lg font-bold text-amber-950">{budget.alertCount} pos</p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-3">
              <p className="text-sm font-bold uppercase text-red-800">{lang === 'id' ? 'Melebihi batas' : 'Over the limit'}</p>
              <p className="mt-1 text-lg font-bold text-red-900">{budget.overCount} pos</p>
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-3" data-testid="budget-insight-banner">
            <div className="flex items-start gap-2 text-sm text-amber-950">
              <Sparkles size={18} className="mt-0.5 shrink-0 text-amber-800" aria-hidden="true" />
              <p className="font-semibold">
                {lang === 'id'
                  ? alerts.length > 0
                    ? `Kuon melihat ${alerts.map((r) => `${r.category} ${r.utilizationLabel}`).join(' dan ')} — geser Rp5.000.000 dari Promosi & Iklan yang masih punya sisa untuk menutup kekurangan itu.`
                    : 'Semua pos anggaran aman — tidak ada geser anggaran yang perlu disiapkan sekarang.'
                  : alerts.length > 0
                    ? `Kuon sees ${alerts.map((r) => `${r.category} ${r.utilizationLabel}`).join(' and ')} — move Rp5,000,000 from Promotion & Ads, which still has room left, to cover the shortfall.`
                    : 'All budget lines are safe — no budget move needs preparing right now.'}
              </p>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button type="button" data-testid="budget-quick-transfer" disabled={busy}
                onClick={() => onSendText(lang === 'id' ? 'Geser anggaran Rp5.000.000 dari Promosi & Iklan ke Pemeliharaan & Servis Dapur' : 'Move Rp5,000,000 from Promotion & Ads to Kitchen Maintenance & Service')}
                className={`${quickBtn} bg-[#0f766e] text-white hover:bg-[#115e59]`}>
                {lang === 'id' ? 'Geser Rp5.000.000 ke Servis Dapur' : 'Move Rp5,000,000 to Kitchen Service'}
              </button>
              <button type="button" data-testid="budget-quick-alerts" disabled={busy}
                onClick={() => onSendText(lang === 'id' ? 'Pos anggaran mana yang hampir habis atau melebihi batas?' : 'Which budget lines are almost out or over the limit?')}
                className={`${quickBtn} border border-amber-800 bg-white text-amber-900 hover:bg-amber-100`}>
                {lang === 'id' ? 'Cek pos yang perlu perhatian' : 'Check lines needing attention'}
              </button>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-[#e7e2d9] bg-white">
            <table className="w-full min-w-[580px] text-left text-[15px]">
              <thead className={theadCls}>
                <tr>
                  <th className={thCls}>{lang === 'id' ? 'Pos anggaran' : 'Budget line'}</th>
                  <th className={thCls}>{lang === 'id' ? 'Alokasi' : 'Allocated'}</th>
                  <th className={thCls}>{lang === 'id' ? 'Terpakai' : 'Spent'}</th>
                  <th className={thCls}>{lang === 'id' ? 'Sisa' : 'Remaining'}</th>
                  <th className={thCls}>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f7]">
                {budget.rows.map((r) => (
                  <tr
                    key={r.budgetId}
                    data-testid="budget-row"
                    onClick={() => !busy && onSendText(lang === 'id' ? `Cek anggaran ${r.budgetId} ${r.category}` : `Check budget ${r.budgetId} ${r.category}`)}
                    className="cursor-pointer transition-colors hover:bg-teal-50/60"
                  >
                    <td className={tdCls}>
                      <span className="font-mono font-bold text-[#0f172a]">{r.budgetId}</span>
                      <span className="mt-0.5 block font-semibold text-[#0f172a]">{r.category}</span>
                      <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.department} · {r.periodLabel}</span>
                    </td>
                    <td className={`${tdCls} whitespace-nowrap font-bold text-[#0f172a]`}>{r.allocatedLabel}</td>
                    <td className={tdCls}>
                      <span className="font-semibold whitespace-nowrap text-[#0f172a]">{r.spentLabel}</span>
                      <span className="mt-0.5 block whitespace-nowrap text-sm text-[#0f172a]/80">{r.utilizationLabel}</span>
                      <span className="mt-1 block h-2.5 w-32 rounded-full bg-slate-200" aria-hidden="true">
                        <span className={`block h-2.5 rounded-full ${barColor(r.status)}`} style={{ width: `${Math.min(r.utilizationPct, 100)}%` }} />
                      </span>
                    </td>
                    <td className={`${tdCls} whitespace-nowrap font-semibold ${r.remainingIdr < 0 ? 'text-red-700' : 'text-[#0f172a]'}`}>{r.remainingLabel}</td>
                    <td className={`${tdCls} whitespace-nowrap`}>
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-sm font-bold ${statusPill(r.status)}`}>{statusLabel(r.status)}</span>
                      {r.lastTransferNote && <span className="mt-0.5 block max-w-[200px] text-sm leading-snug text-[#0f172a]/80">{r.lastTransferNote}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  if (context === 'fixed-assets' && p?.assets) {
    const assets = p.assets;
    const recordedBadge = lang === 'id' ? 'Sudah dicatat' : 'Recorded';
    const serviceRows = assets.rows.filter((r) => r.maintenanceDue);
    return (
      <>
        {head(lang === 'id' ? 'Daftar peralatan & aset perusahaan beserta penyusutan bulanannya · sisa nilai aset diperbarui setelah Anda setuju' : 'Company equipment & fixed assets with monthly depreciation · remaining values update after you approve')}
        <div className={scrollCls} data-testid="panel-assets">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase text-[#0f172a]/80">{lang === 'id' ? 'Total peralatan' : 'Total assets'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{assets.total} aset</p>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3">
              <p className="text-sm font-bold uppercase text-amber-900">{lang === 'id' ? 'Perlu servis' : 'Needs servicing'}</p>
              <p className="mt-1 text-lg font-bold text-amber-950">{assets.serviceCount} aset</p>
            </div>
            <div className="rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] p-3">
              <p className="text-sm font-bold uppercase text-[#0f172a]/80">{lang === 'id' ? 'Belum dicatat bulan ini' : 'Unrecorded this month'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{assets.unpostedCount} aset</p>
              <p className="mt-0.5 text-sm text-[#0f172a]/80">{assets.totalMonthlyDeprLabel} / {lang === 'id' ? 'bulan' : 'month'}</p>
            </div>
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3">
              <p className="text-sm font-bold uppercase text-[#0f766e]">{lang === 'id' ? 'Total sisa nilai aset' : 'Total remaining value'}</p>
              <p className="mt-1 text-lg font-bold text-[#0f172a]">{assets.totalBookValueLabel}</p>
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-teal-300 bg-teal-50 px-3.5 py-3" data-testid="asset-insight-banner">
            <div className="flex items-start gap-2 text-sm text-teal-950">
              <Sparkles size={18} className="mt-0.5 shrink-0 text-[#0f766e]" aria-hidden="true" />
              <p className="font-semibold">
                {lang === 'id'
                  ? assets.unpostedCount > 0
                    ? `Kuon menghitung penyusutan bulan Mei 2026 untuk ${assets.unpostedCount} peralatan sebesar ${assets.totalMonthlyDeprLabel} — dan ${serviceRows.map((r) => `${r.assetId} ${r.assetName}`).join(' dan ')} sudah waktunya servis.`
                    : 'Penyusutan bulan Mei 2026 sudah dicatat ke pembukuan untuk semua peralatan — tidak akan tercatat ganda.'
                  : assets.unpostedCount > 0
                    ? `Kuon calculated May 2026 depreciation for ${assets.unpostedCount} assets totalling ${assets.totalMonthlyDeprLabel} — and ${serviceRows.map((r) => `${r.assetId} ${r.assetName}`).join(' and ')} need servicing.`
                    : 'May 2026 depreciation is already recorded for all assets — it will not be recorded twice.'}
              </p>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button type="button" data-testid="asset-quick-depr" disabled={busy}
                onClick={() => onSendText(lang === 'id' ? 'Hitung & siapkan jurnal penyusutan aset bulan Mei 2026' : 'Calculate & prepare the May 2026 asset depreciation journal')}
                className={`${quickBtn} bg-[#0f766e] text-white hover:bg-[#115e59]`}>
                {lang === 'id' ? 'Hitung & catat penyusutan Mei 2026' : 'Calculate & record May 2026 depreciation'}
              </button>
              <button type="button" data-testid="asset-quick-service" disabled={busy}
                onClick={() => onSendText(lang === 'id' ? 'Aset mana yang perlu servis?' : 'Which assets need servicing?')}
                className={`${quickBtn} border border-[#0f766e] bg-white text-[#0f766e] hover:bg-teal-50`}>
                <Wrench size={15} aria-hidden="true" className="mr-1.5 inline" />
                {lang === 'id' ? 'Lihat peralatan yang perlu servis' : 'See equipment needing servicing'}
              </button>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-[#e7e2d9] bg-white">
            <table className="w-full min-w-[580px] text-left text-[15px]">
              <thead className={theadCls}>
                <tr>
                  <th className={thCls}>{lang === 'id' ? 'Peralatan & aset' : 'Equipment & asset'}</th>
                  <th className={thCls}>{lang === 'id' ? 'Harga beli' : 'Purchase price'}</th>
                  <th className={thCls}>{lang === 'id' ? 'Penyusutan / bulan' : 'Depreciation / month'}</th>
                  <th className={thCls}>{lang === 'id' ? 'Sisa nilai aset' : 'Remaining value'}</th>
                  <th className={thCls}>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f7]">
                {assets.rows.map((r) => (
                  <tr
                    key={r.assetId}
                    data-testid="asset-row"
                    onClick={() => !busy && onSendText(lang === 'id' ? `Cek aset ${r.assetId} ${r.assetName}` : `Check asset ${r.assetId} ${r.assetName}`)}
                    className={`cursor-pointer transition-colors hover:bg-teal-50/60 ${r.deprPosted ? 'bg-teal-50/60' : ''}`}
                  >
                    <td className={tdCls}>
                      <span className="font-mono font-bold text-[#0f172a]">{r.assetId}</span>
                      <span className="mt-0.5 block font-semibold text-[#0f172a]">{r.assetName}</span>
                      <span className="mt-0.5 block text-sm text-[#0f172a]/80">{r.location} · {r.acquireDate} · {r.usefulLifeMonths} {lang === 'id' ? 'bulan' : 'months'}</span>
                      {r.deprPosted && (
                        <span className="mt-1 inline-flex rounded-full bg-[#0f766e] px-2 py-0.5 text-sm font-bold text-white">{recordedBadge}</span>
                      )}
                    </td>
                    <td className={`${tdCls} whitespace-nowrap text-[#0f172a]/85`}>{r.costLabel}</td>
                    <td className={`${tdCls} whitespace-nowrap font-semibold text-[#0f172a]`}>{r.monthlyDeprLabel}</td>
                    <td className={`${tdCls} whitespace-nowrap font-bold text-[#0f172a]`}>{r.bookValueLabel}</td>
                    <td className={`${tdCls} whitespace-nowrap`}>
                      {r.maintenanceDue ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-sm font-bold text-amber-900">
                          <Wrench size={14} aria-hidden="true" /> {lang === 'id' ? 'Perlu servis' : 'Needs servicing'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2 py-0.5 text-sm font-bold text-[#0f766e]">
                          <CheckCircle2 size={14} aria-hidden="true" /> {lang === 'id' ? 'Aktif' : 'Active'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {head()}
      <div className={scrollCls}>
        <p className="text-[15px] text-[#0f172a]/80">
          {lang === 'id' ? 'Data modul ini belum tersedia di sesi ini.' : 'Data for this module is not available in this session yet.'}
        </p>
      </div>
    </>
  );
}
