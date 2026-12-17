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
    <div className="border-b border-[var(--line)] bg-[var(--card)] px-4 py-3 sm:px-5">
      <div className="min-w-0">
        <h2 className="truncate text-base font-bold text-[var(--ink)] sm:text-lg">
          {state?.contextMeta?.title[lang] ?? assistantName}
        </h2>
        <p className="mt-0.5 break-words text-[15px] text-[var(--muted)]">
          {subtitle ?? state?.contextMeta?.greeting[lang]}
        </p>
      </div>
    </div>
  );
  const scrollCls = 'min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5';
  const quickBtn = 'min-h-[44px] rounded-xl px-4 py-2 text-sm font-bold transition-colors disabled:opacity-50';
  const thCls = 'px-3 py-2.5';
  const tdCls = 'px-3 py-2.5 align-top';
  const theadCls = 'border-b border-[var(--line)] bg-[var(--soft)] text-sm font-bold uppercase tracking-wide text-[var(--muted)]';

  if (context === 'production-order' && p?.production) {
    const prod = p.production;
    const newBadge = lang === 'id' ? 'Baru dicatat Kuon' : 'Just recorded by Kuon';
    const statusPill = (status: string) => {
      if (status === 'Selesai diproduksi' || status === 'Tercatat & bahan dipotong') return 'bg-[var(--tint)] text-[var(--burnt)]';
      if (status === 'Menunggu bahan') return 'bg-[var(--danger-soft)] text-[var(--danger)]';
      if (status === 'Terjadwal') return 'bg-[var(--warn-soft)] text-[var(--warn)]';
      return 'bg-[var(--soft)] text-[var(--muted)]';
    };
    const scheduled = prod.rows.find((r) => r.status === 'Terjadwal');
    return (
      <div className={scrollCls} data-testid="panel-production">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[var(--ink)]">{lang === 'id' ? 'Produksi Dapur' : 'Kitchen Production'}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
              <span className="inline-flex rounded-full bg-[var(--soft)] px-2.5 py-0.5 font-semibold text-[var(--ink)]">{prod.total} {lang === 'id' ? 'jadwal' : 'orders'}</span>
              <span className="inline-flex rounded-full bg-[var(--danger-soft)] px-2.5 py-0.5 font-bold text-[var(--danger)]">{prod.waitingCount} {lang === 'id' ? 'menunggu bahan' : 'waiting stock'}</span>
              <span className="inline-flex rounded-full bg-[var(--warn-soft)] px-2.5 py-0.5 font-bold text-[var(--warn)]">{prod.scheduledCount} {lang === 'id' ? 'terjadwal' : 'scheduled'}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5" data-testid="production-insight-banner">
            <button type="button" data-testid="production-quick-create" disabled={busy}
              onClick={() => onSendText(lang === 'id' ? 'Buat perintah produksi 150 porsi Nasi Liwet untuk Dapur Pusat' : 'Create a production order for 150 portions of Nasi Liwet for the central kitchen')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--ink)] px-3 py-1.5 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-50">
              <Sparkles size={14} aria-hidden="true" />
              <span>{lang === 'id' ? 'Buat jadwal 150 porsi Nasi Liwet' : 'Create 150-portion Nasi Liwet'}</span>
            </button>
            {scheduled && (
              <button type="button" data-testid="production-quick-complete" disabled={busy}
                onClick={() => onSendText(lang === 'id' ? `Catat hasil produksi ${scheduled.woId} selesai` : `Record production result ${scheduled.woId} as done`)}
                className="min-h-[38px] rounded-xl border border-[var(--burnt)] bg-[var(--card)] px-3 py-1.5 text-sm font-bold text-[var(--burnt)] transition-colors hover:bg-[var(--tint)] disabled:opacity-50">
                {lang === 'id' ? `Catat ${scheduled.woId} selesai` : `Mark ${scheduled.woId} done`}
              </button>
            )}
          </div>
        </div>

        {/* Mobile production cards (<md) */}
        <div className="mt-3 space-y-2 md:hidden">
          {prod.rows.map((r) => (
            <button
              key={r.woId}
              type="button"
              disabled={busy}
              onClick={() => onSendText(r.status === 'Terjadwal'
                ? (lang === 'id' ? `Catat hasil produksi ${r.woId} selesai` : `Record production result ${r.woId} as done`)
                : (lang === 'id' ? `Cek perintah produksi ${r.woId}` : `Check production order ${r.woId}`))}
              className={`block w-full rounded-xl border border-[var(--line)] p-3 text-left transition-colors hover:border-[var(--burnt)] ${r.isNew ? 'bg-[var(--tint)]' : 'bg-[var(--card)]'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-[var(--ink)]">{r.woId}</span>
                <span className={`inline-flex rounded-full px-2 py-0.5 text-sm font-bold ${statusPill(r.status)}`}>{r.status}</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="font-bold text-[15px] text-[var(--ink)]">{r.productName}</span>
                <span className="shrink-0 font-bold text-[15px] text-[var(--burnt)]">{r.estCogsLabel}</span>
              </div>
              <p className="mt-0.5 text-sm text-[var(--muted)]">{r.targetLabel} · {r.requiredLabel} {r.ingredientName}</p>
            </button>
          ))}
        </div>

        <div className="mt-3 hidden overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--card)] md:block">
          <table className="w-full min-w-[540px] text-left text-[15px]">
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>{lang === 'id' ? 'Jadwal produksi' : 'Production order'}</th>
                <th className={thCls}>Target</th>
                <th className={thCls}>{lang === 'id' ? 'Bahan utama' : 'Main ingredient'}</th>
                <th className={thCls}>{lang === 'id' ? 'Biaya bahan' : 'Est. cost'}</th>
                <th className={thCls}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {prod.rows.map((r) => (
                <tr
                  key={r.woId}
                  data-testid="production-row"
                  onClick={() => !busy && onSendText(r.status === 'Terjadwal'
                    ? (lang === 'id' ? `Catat hasil produksi ${r.woId} selesai` : `Record production result ${r.woId} as done`)
                    : (lang === 'id' ? `Cek perintah produksi ${r.woId}` : `Check production order ${r.woId}`))}
                  className={`cursor-pointer transition-colors hover:bg-[var(--tint)] ${r.isNew ? 'bg-[var(--tint)]' : ''}`}
                >
                  <td className={tdCls}>
                    <span className="whitespace-nowrap font-mono text-sm font-bold text-[var(--ink)]">{r.woId}</span>
                    <span className="mt-0.5 block font-semibold text-[var(--ink)]">{r.productName}</span>
                    {r.isNew && (
                      <span className="mt-1 inline-flex rounded-full bg-[var(--ink)] px-2 py-0.5 text-sm font-bold text-[var(--card)]">{newBadge}</span>
                    )}
                  </td>
                  <td className={`${tdCls} whitespace-nowrap font-semibold text-[var(--ink)]`}>{r.targetLabel}</td>
                  <td className={tdCls}>
                    <span className="font-semibold text-[var(--ink)]">{r.requiredLabel}</span>
                    <span className="mt-0.5 block text-sm text-[var(--muted)]">{r.ingredientName}</span>
                  </td>
                  <td className={`${tdCls} whitespace-nowrap font-bold text-[var(--ink)]`}>{r.estCogsLabel}</td>
                  <td className={`${tdCls} whitespace-nowrap`}>
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-sm font-bold ${statusPill(r.status)}`}>{r.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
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
      if (status === 'selisih' || status === 'ditahan_cek_kasir') return 'bg-[var(--danger-soft)] text-[var(--danger)]';
      if (status === 'cocok' || status === 'tutup_shift') return 'bg-[var(--tint)] text-[var(--burnt)]';
      return 'bg-[var(--soft)] text-[var(--muted)]';
    };
    const worst = [...sales.rows].filter((r) => !r.reconciled).sort((a, b) => Math.abs(b.varianceIdr) - Math.abs(a.varianceIdr))[0]
      ?? [...sales.rows].sort((a, b) => Math.abs(b.varianceIdr) - Math.abs(a.varianceIdr))[0];
    return (
      <div className={scrollCls} data-testid="panel-sales">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[var(--ink)]">{lang === 'id' ? 'Penjualan & Kasir' : 'Sales & Cashier'}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
              <span className="inline-flex rounded-full bg-[var(--soft)] px-2.5 py-0.5 font-bold text-[var(--ink)]">{sales.totalPosLabel}</span>
              <span className="inline-flex rounded-full bg-[var(--danger-soft)] px-2.5 py-0.5 font-bold text-[var(--danger)]">{sales.selisihCount} {lang === 'id' ? 'shift ada selisih' : 'shifts with gap'}</span>
              <span className="inline-flex rounded-full bg-[var(--tint)] px-2.5 py-0.5 font-bold text-[var(--burnt)]">{sales.reconciledCount}/{sales.rows.length} {lang === 'id' ? 'beres' : 'settled'}</span>
            </div>
          </div>
          {worst && (
            <div className="flex flex-wrap gap-1.5" data-testid="sales-insight-banner">
              <button type="button" data-testid="sales-quick-audit" disabled={busy}
                onClick={() => onSendText(lang === 'id' ? `Audit shift ${worst.shiftId} ${worst.outlet}` : `Audit shift ${worst.shiftId} ${worst.outlet}`)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--danger)] px-3 py-1.5 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--danger-hover)] disabled:opacity-50">
                <AlertTriangle size={14} aria-hidden="true" />
                <span>{lang === 'id' ? `Periksa ${worst.shiftId}` : `Check ${worst.shiftId}`}</span>
              </button>
              <button type="button" data-testid="sales-quick-all" disabled={busy}
                onClick={() => onSendText(lang === 'id' ? 'Cek selisih penjualan & kasir semua cabang' : 'Check sales and cashier variances at all branches')}
                className="min-h-[38px] rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-1.5 text-sm font-bold text-[var(--ink)] hover:border-[var(--burnt)] hover:text-[var(--burnt)] disabled:opacity-50">
                {lang === 'id' ? 'Semua cabang' : 'All branches'}
              </button>
            </div>
          )}
        </div>

        {/* Mobile sales shift cards (<md) */}
        <div className="mt-3 space-y-2 md:hidden">
          {sales.rows.map((r) => (
            <button
              key={r.shiftId}
              type="button"
              disabled={busy}
              onClick={() => onSendText(lang === 'id' ? `Audit shift ${r.shiftId} ${r.outlet}` : `Audit shift ${r.shiftId} ${r.outlet}`)}
              className={`block w-full rounded-xl border border-[var(--line)] p-3 text-left transition-colors hover:border-[var(--burnt)] ${r.reconciled ? 'bg-[var(--tint)]' : 'bg-[var(--card)]'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-[var(--ink)]">{r.shiftId} · {r.outlet}</span>
                <span className={`inline-flex rounded-full px-2 py-0.5 text-sm font-bold ${statusPill(r.status)}`}>{statusLabel(r.status)}</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="font-bold text-[15px] text-[var(--ink)]">{r.posLabel}</span>
                <span className={`shrink-0 font-bold text-sm ${r.varianceIdr < 0 ? 'text-[var(--danger)]' : 'text-[var(--burnt)]'}`}>{r.varianceLabel}</span>
              </div>
              <p className="mt-0.5 text-sm text-[var(--muted)]">{lang === 'id' ? 'Kas' : 'Cash'} {r.cashExpectedLabel} → {r.cashActualLabel} · {r.voidLabel}</p>
            </button>
          ))}
        </div>

        <div className="mt-3 hidden overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--card)] md:block">
          <table className="w-full min-w-[540px] text-left text-[15px]">
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>Shift</th>
                <th className={thCls}>{lang === 'id' ? 'Omzet & QRIS' : 'Sales & QRIS'}</th>
                <th className={thCls}>{lang === 'id' ? 'Kas seharusnya → diterima' : 'Cash expected → received'}</th>
                <th className={thCls}>{lang === 'id' ? 'Selisih kas & batal' : 'Cash gap & voids'}</th>
                <th className={thCls}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {sales.rows.map((r) => (
                <tr
                  key={r.shiftId}
                  data-testid="sales-row"
                  onClick={() => !busy && onSendText(lang === 'id' ? `Audit shift ${r.shiftId} ${r.outlet}` : `Audit shift ${r.shiftId} ${r.outlet}`)}
                  className={`cursor-pointer transition-colors hover:bg-[var(--tint)] ${r.reconciled ? 'bg-[var(--tint)]' : ''}`}
                >
                  <td className={tdCls}>
                    <span className="whitespace-nowrap font-mono text-sm font-bold text-[var(--ink)]">{r.shiftId}</span>
                    <span className="mt-0.5 block font-semibold text-[var(--ink)]">{r.outlet}</span>
                    {r.reconciled && (
                      <span className="mt-1 inline-flex rounded-full bg-[var(--ink)] px-2 py-0.5 text-sm font-bold text-[var(--card)]">{recordedBadge}</span>
                    )}
                  </td>
                  <td className={tdCls}>
                    <span className="font-bold whitespace-nowrap text-[var(--ink)]">{r.posLabel}</span>
                    <span className="mt-0.5 block whitespace-nowrap text-sm text-[var(--muted)]">QRIS {r.qrisLabel}</span>
                  </td>
                  <td className={`${tdCls} whitespace-nowrap text-[var(--muted)]`}>
                    {r.cashExpectedLabel} → <span className="font-bold text-[var(--ink)]">{r.cashActualLabel}</span>
                  </td>
                  <td className={tdCls}>
                    <span className={`font-bold whitespace-nowrap ${r.varianceIdr < 0 ? 'text-[var(--danger)]' : 'text-[var(--burnt)]'}`}>{r.varianceLabel}</span>
                    <span className="mt-0.5 block whitespace-nowrap text-sm text-[var(--muted)]">{r.voidLabel}</span>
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
    );
  }

  if (context === 'budget-control' && p?.budget) {
    const budget = p.budget;
    const statusPill = (status: string) => {
      if (status === 'melebihi') return 'bg-[var(--danger-soft)] text-[var(--danger)]';
      if (status === 'hampir_habis') return 'bg-[var(--warn-soft)] text-[var(--warn)]';
      return 'bg-[var(--tint)] text-[var(--burnt)]';
    };
    const statusLabel = (status: string) => {
      if (status === 'melebihi') return lang === 'id' ? 'Melebihi batas' : 'Over the limit';
      if (status === 'hampir_habis') return lang === 'id' ? 'Hampir habis' : 'Almost out';
      return lang === 'id' ? 'Aman' : 'Safe';
    };
    const barColor = (status: string) => (status === 'melebihi' ? 'bg-[var(--danger)]' : status === 'hampir_habis' ? 'bg-[var(--hot)]' : 'bg-[var(--ink)]');
    const alerts = budget.rows.filter((r) => r.status !== 'aman');
    return (
      <div className={scrollCls} data-testid="panel-budget">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[var(--ink)]">{lang === 'id' ? `Anggaran Bulanan · ${budget.periodLabel}` : `Monthly Budget · ${budget.periodLabel}`}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
              <span className="inline-flex rounded-full bg-[var(--soft)] px-2.5 py-0.5 font-semibold text-[var(--ink)]">{budget.totalSpentLabel} / {budget.totalAllocatedLabel}</span>
              <span className="inline-flex rounded-full bg-[var(--danger-soft)] px-2.5 py-0.5 font-bold text-[var(--danger)]">{budget.overCount} {lang === 'id' ? 'melebihi batas' : 'over limit'}</span>
              <span className="inline-flex rounded-full bg-[var(--warn-soft)] px-2.5 py-0.5 font-bold text-[var(--warn)]">{budget.alertCount} {lang === 'id' ? 'perlu perhatian' : 'alerts'}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5" data-testid="budget-insight-banner">
            <button type="button" data-testid="budget-quick-transfer" disabled={busy}
              onClick={() => onSendText(lang === 'id' ? 'Geser anggaran Rp5.000.000 dari Promosi & Iklan ke Pemeliharaan & Servis Dapur' : 'Move Rp5,000,000 from Promotion & Ads to Kitchen Maintenance & Service')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--ink)] px-3 py-1.5 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-50">
              <Sparkles size={14} aria-hidden="true" />
              <span>{lang === 'id' ? 'Geser Rp5 jt ke Servis Dapur' : 'Move Rp5M to Kitchen Service'}</span>
            </button>
          </div>
        </div>

        {/* Mobile budget cards (<md) */}
        <div className="mt-3 space-y-2 md:hidden">
          {budget.rows.map((r) => (
            <button
              key={r.budgetId}
              type="button"
              disabled={busy}
              onClick={() => onSendText(lang === 'id' ? `Cek anggaran ${r.budgetId} ${r.category}` : `Check budget ${r.budgetId} ${r.category}`)}
              className="block w-full rounded-xl border border-[var(--line)] bg-[var(--card)] p-3 text-left transition-colors hover:border-[var(--burnt)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[15px] text-[var(--ink)]">{r.category}</span>
                <span className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-sm font-bold ${statusPill(r.status)}`}>{statusLabel(r.status)}</span>
              </div>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {r.spentLabel} / {r.allocatedLabel} ({r.utilizationLabel}) · {lang === 'id' ? 'Sisa' : 'Left'} <strong className={r.remainingIdr < 0 ? 'text-[var(--danger)]' : ''}>{r.remainingLabel}</strong>
              </p>
              <span className="mt-1.5 block h-2 w-full rounded-full bg-[var(--soft)]" aria-hidden="true">
                <span className={`block h-2 rounded-full ${barColor(r.status)}`} style={{ width: `${Math.min(r.utilizationPct, 100)}%` }} />
              </span>
            </button>
          ))}
        </div>

        <div className="mt-3 hidden overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--card)] md:block">
          <table className="w-full min-w-[540px] text-left text-[15px]">
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>{lang === 'id' ? 'Pos anggaran' : 'Budget line'}</th>
                <th className={thCls}>{lang === 'id' ? 'Alokasi' : 'Allocated'}</th>
                <th className={thCls}>{lang === 'id' ? 'Terpakai' : 'Spent'}</th>
                <th className={thCls}>{lang === 'id' ? 'Sisa' : 'Remaining'}</th>
                <th className={thCls}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {budget.rows.map((r) => (
                <tr
                  key={r.budgetId}
                  data-testid="budget-row"
                  onClick={() => !busy && onSendText(lang === 'id' ? `Cek anggaran ${r.budgetId} ${r.category}` : `Check budget ${r.budgetId} ${r.category}`)}
                  className="cursor-pointer transition-colors hover:bg-[var(--tint)]"
                >
                  <td className={tdCls}>
                    <span className="whitespace-nowrap font-mono text-sm font-bold text-[var(--ink)]">{r.budgetId}</span>
                    <span className="mt-0.5 block font-semibold text-[var(--ink)]">{r.category}</span>
                    <span className="mt-0.5 block text-sm text-[var(--muted)]">{r.department}</span>
                  </td>
                  <td className={`${tdCls} whitespace-nowrap font-bold text-[var(--ink)]`}>{r.allocatedLabel}</td>
                  <td className={tdCls}>
                    <span className="font-semibold whitespace-nowrap text-[var(--ink)]">{r.spentLabel} ({r.utilizationLabel})</span>
                    <span className="mt-1 block h-2 w-28 rounded-full bg-[var(--soft)]" aria-hidden="true">
                      <span className={`block h-2 rounded-full ${barColor(r.status)}`} style={{ width: `${Math.min(r.utilizationPct, 100)}%` }} />
                    </span>
                  </td>
                  <td className={`${tdCls} whitespace-nowrap font-semibold ${r.remainingIdr < 0 ? 'text-[var(--danger)]' : 'text-[var(--ink)]'}`}>{r.remainingLabel}</td>
                  <td className={`${tdCls} whitespace-nowrap`}>
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-sm font-bold ${statusPill(r.status)}`}>{statusLabel(r.status)}</span>
                    {r.lastTransferNote && <span className="mt-0.5 block max-w-[190px] whitespace-normal text-sm leading-snug text-[var(--muted)]">{r.lastTransferNote}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (context === 'fixed-assets' && p?.assets) {
    const assets = p.assets;
    const recordedBadge = lang === 'id' ? 'Sudah dicatat' : 'Recorded';
    const serviceRows = assets.rows.filter((r) => r.maintenanceDue);
    return (
      <div className={scrollCls} data-testid="panel-assets">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[var(--ink)]">{lang === 'id' ? 'Aset & Peralatan' : 'Assets & Equipment'}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
              <span className="inline-flex rounded-full bg-[var(--soft)] px-2.5 py-0.5 font-semibold text-[var(--ink)]">{assets.total} {lang === 'id' ? 'aset' : 'assets'} · {assets.totalBookValueLabel}</span>
              <span className="inline-flex rounded-full bg-[var(--warn-soft)] px-2.5 py-0.5 font-bold text-[var(--warn)]">{assets.serviceCount} {lang === 'id' ? 'perlu servis' : 'need service'}</span>
              <span className="inline-flex rounded-full bg-[var(--tint)] px-2.5 py-0.5 font-bold text-[var(--burnt)]">{assets.unpostedCount} {lang === 'id' ? 'belum dicatat' : 'unrecorded'} ({assets.totalMonthlyDeprLabel}/bln)</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5" data-testid="asset-insight-banner">
            <button type="button" data-testid="asset-quick-depr" disabled={busy}
              onClick={() => onSendText(lang === 'id' ? 'Hitung & siapkan jurnal penyusutan aset bulan Mei 2026' : 'Calculate & prepare the May 2026 asset depreciation journal')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--ink)] px-3 py-1.5 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-50">
              <Sparkles size={14} aria-hidden="true" />
              <span>{lang === 'id' ? 'Catat penyusutan Mei' : 'Record May depreciation'}</span>
            </button>
            <button type="button" data-testid="asset-quick-service" disabled={busy}
              onClick={() => onSendText(lang === 'id' ? 'Aset mana yang perlu servis?' : 'Which assets need servicing?')}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-1.5 text-sm font-bold text-[var(--ink)] hover:border-[var(--burnt)] hover:text-[var(--burnt)] disabled:opacity-50">
              <Wrench size={14} aria-hidden="true" />
              <span>{lang === 'id' ? 'Perlu servis' : 'Needs service'}</span>
            </button>
          </div>
        </div>

        {/* Mobile asset cards (<md) */}
        <div className="mt-3 space-y-2 md:hidden">
          {assets.rows.map((r) => (
            <button
              key={r.assetId}
              type="button"
              disabled={busy}
              onClick={() => onSendText(lang === 'id' ? `Cek aset ${r.assetId} ${r.assetName}` : `Check asset ${r.assetId} ${r.assetName}`)}
              className={`block w-full rounded-xl border border-[var(--line)] p-3 text-left transition-colors hover:border-[var(--burnt)] ${r.deprPosted ? 'bg-[var(--tint)]' : 'bg-[var(--card)]'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-[var(--ink)]">{r.assetId} · {r.location}</span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-bold ${r.maintenanceDue ? 'bg-[var(--warn-soft)] text-[var(--warn)]' : 'bg-[var(--tint)] text-[var(--burnt)]'}`}>
                  {r.maintenanceDue ? (lang === 'id' ? 'Perlu servis' : 'Needs service') : (lang === 'id' ? 'Aktif' : 'Active')}
                </span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="font-bold text-[15px] text-[var(--ink)]">{r.assetName}</span>
                <span className="shrink-0 font-bold text-[15px] text-[var(--burnt)]">{r.bookValueLabel}</span>
              </div>
              <p className="mt-0.5 text-sm text-[var(--muted)]">{lang === 'id' ? 'Susut' : 'Depr'} {r.monthlyDeprLabel}/bln · {lang === 'id' ? 'Beli' : 'Cost'} {r.costLabel}</p>
            </button>
          ))}
        </div>

        <div className="mt-3 hidden overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--card)] md:block">
          <table className="w-full min-w-[540px] text-left text-[15px]">
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>{lang === 'id' ? 'Peralatan & aset' : 'Equipment & asset'}</th>
                <th className={thCls}>{lang === 'id' ? 'Harga beli' : 'Purchase price'}</th>
                <th className={thCls}>{lang === 'id' ? 'Susut / bln' : 'Depr / mo'}</th>
                <th className={thCls}>{lang === 'id' ? 'Sisa nilai aset' : 'Remaining value'}</th>
                <th className={thCls}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {assets.rows.map((r) => (
                <tr
                  key={r.assetId}
                  data-testid="asset-row"
                  onClick={() => !busy && onSendText(lang === 'id' ? `Cek aset ${r.assetId} ${r.assetName}` : `Check asset ${r.assetId} ${r.assetName}`)}
                  className={`cursor-pointer transition-colors hover:bg-[var(--tint)] ${r.deprPosted ? 'bg-[var(--tint)]' : ''}`}
                >
                  <td className={tdCls}>
                    <span className="whitespace-nowrap font-mono text-sm font-bold text-[var(--ink)]">{r.assetId}</span>
                    <span className="mt-0.5 block font-semibold text-[var(--ink)]">{r.assetName}</span>
                    <span className="mt-0.5 block text-sm text-[var(--muted)]">{r.location} · {r.usefulLifeMonths} {lang === 'id' ? 'bln' : 'mo'}</span>
                    {r.deprPosted && (
                      <span className="mt-1 inline-flex rounded-full bg-[var(--ink)] px-2 py-0.5 text-sm font-bold text-[var(--card)]">{recordedBadge}</span>
                    )}
                  </td>
                  <td className={`${tdCls} whitespace-nowrap text-[var(--muted)]`}>{r.costLabel}</td>
                  <td className={`${tdCls} whitespace-nowrap font-semibold text-[var(--ink)]`}>{r.monthlyDeprLabel}</td>
                  <td className={`${tdCls} whitespace-nowrap font-bold text-[var(--ink)]`}>{r.bookValueLabel}</td>
                  <td className={`${tdCls} whitespace-nowrap`}>
                    {r.maintenanceDue ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--warn-soft)] px-2 py-0.5 text-sm font-bold text-[var(--warn)]">
                        <Wrench size={14} aria-hidden="true" /> {lang === 'id' ? 'Perlu servis' : 'Needs service'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-2 py-0.5 text-sm font-bold text-[var(--burnt)]">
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
    );
  }

  return (
    <>
      {head()}
      <div className={scrollCls}>
        <p className="text-[15px] text-[var(--muted)]">
          {lang === 'id' ? 'Data modul ini belum tersedia di sesi ini.' : 'Data for this module is not available in this session yet.'}
        </p>
      </div>
    </>
  );
}
