import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCopy, useLang } from '@/lib/i18n';
import { getCaseDemo, type VerdictTone } from '@/data/caseDemos';

const COPY = {
  id: {
    title: 'Demo Interaktif · Kuon 1',
    replay: 'Jalankan ulang',
    replayLabel: 'Jalankan ulang analisis',
    rawTitle: 'Input Bisnis Mentah',
    analysisTitle: 'Analisis Kuon 1 & ACC Staf',
    verifying: 'Memverifikasi langkah demi langkah…',
    stepOf: (done: number, total: number) => `Langkah ${done} dari ${total}`,
    findingsLabel: 'Temuan terverifikasi',
    draftLabel: 'Draf Aksi',
    approvedBanner: '✓ Disetujui staf · Dicatat di log audit · Menunggu eksekusi ke sistem (demo)',
    escalatedBanner: '↩ Ditolak & dieskalasi · Dikembalikan ke PIC untuk koreksi · Dicatat di log audit (demo)',
    reset: 'Atur ulang demo',
    liveCta: 'Uji dengan datamu live di Kuon 1 →',
    caption: 'Data simulasi (adaptasi skema dataset publik) · Hasil pre-run instan untuk demo tanpa antre server',
  },
  en: {
    title: 'Interactive Demo · Kuon 1',
    replay: 'Replay',
    replayLabel: 'Replay the analysis',
    rawTitle: 'Raw Business Input',
    analysisTitle: 'Kuon 1 Analysis & Staff Approval',
    verifying: 'Verifying step by step…',
    stepOf: (done: number, total: number) => `Step ${done} of ${total}`,
    findingsLabel: 'Verified findings',
    draftLabel: 'Draft Action',
    approvedBanner: '✓ Staff approved · Recorded in the audit log · Waiting for system execution (demo)',
    escalatedBanner: '↩ Rejected & escalated · Returned to the PIC for correction · Recorded in the audit log (demo)',
    reset: 'Reset demo',
    liveCta: 'Test your own data live in Kuon 1 →',
    caption: 'Simulated data (adapted from public dataset schemas) · Instant pre-run output for zero-wait preview',
  },
};

const TONE_CLASSES: Record<VerdictTone, string> = {
  warn: 'border-[var(--warn)] bg-[var(--warn-soft)] text-[var(--warn)]',
  ok: 'border-[var(--success)] bg-[var(--success)] text-[var(--card)]',
  neutral: 'border-[var(--line)] bg-[var(--soft)] text-[var(--muted)]',
};

const STEP_MS = 150;

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * Hybrid sandbox for /kasus/:slug: instant pre-run scenario output with a
 * short step-by-step verification trace, then human-in-the-loop ACC buttons.
 * Switching scenarios replays the trace; the live CTA deep-links the same
 * scenario prompt into the homepage Kuon 1 chat.
 */
const CaseDemoSandbox = ({ slug }: { slug: string }) => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const scenarios = getCaseDemo(slug, lang);
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [runId, setRunId] = useState(0);
  // Full length initially so prerendered HTML carries the complete demo;
  // the mount effect immediately replays the trace on the client.
  const [revealed, setRevealed] = useState(() => scenarios[0]?.steps.length ?? 0);
  const [decision, setDecision] = useState<'approved' | 'escalated' | null>(null);

  const scenario = scenarios[Math.min(scenarioIdx, scenarios.length - 1)];
  const totalSteps = scenario?.steps.length ?? 0;
  const done = totalSteps === 0 ? true : revealed >= totalSteps;

  useEffect(() => {
    setDecision(null);
    if (!scenario) return;
    if (prefersReducedMotion()) {
      setRevealed(scenario.steps.length);
      return;
    }
    setRevealed(0);
    const timers = scenario.steps.map((_, i) =>
      window.setTimeout(() => setRevealed(i + 1), STEP_MS * (i + 1))
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, lang, scenarioIdx, runId]);

  if (!scenario) return null;

  const liveLink = `/?prompt=${encodeURIComponent(scenario.livePrompt)}&mode=${scenario.liveMode}#produk`;
  const replay = () => setRunId((r) => r + 1);

  return (
    <div className="overflow-hidden rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)]">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-[var(--line)] px-5 py-4 md:px-6">
        <p className="flex items-center gap-2.5 font-display text-sm font-semibold text-[var(--ink)]">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--success)]" aria-hidden="true" />
          {c.title}
        </p>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={c.title}>
          {scenarios.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={i === scenarioIdx}
              onClick={() => setScenarioIdx(i)}
              className={`rounded-full border px-3.5 py-1.5 font-display text-[13px] font-semibold transition-colors ${
                i === scenarioIdx
                  ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--card)]'
                  : 'border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={replay}
          aria-label={c.replayLabel}
          className="ml-auto font-display text-[13px] font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]"
        >
          ↺ {c.replay}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2">
        <section aria-label={c.rawTitle} className="border-b border-[var(--line)] px-5 py-5 md:px-6 lg:border-b-0 lg:border-r">
          <p className="font-display text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            {c.rawTitle}
          </p>
          <p className="mt-3 font-display text-[15px] font-semibold leading-snug text-[var(--ink)]">
            {scenario.rawInputTitle}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">{scenario.sourceTag}</p>
          <div
            className="mt-4 max-h-72 overflow-auto rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4 text-[13px] leading-relaxed text-[var(--muted)]"
            style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }}
          >
            {scenario.rawInputLines.map((line, i) => (
              <p key={i} className={i > 0 ? 'mt-2.5 whitespace-pre-wrap break-words' : 'whitespace-pre-wrap break-words'}>
                {line}
              </p>
            ))}
          </div>
        </section>

        <section aria-label={c.analysisTitle} className="px-5 py-5 md:px-6">
          <p className="font-display text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            {c.analysisTitle}
          </p>

          <ol className="mt-3 space-y-1.5" aria-live="polite">
            {scenario.steps.map((step, i) => {
              const isDone = revealed > i;
              const isCurrent = !done && revealed === i;
              return (
                <li
                  key={step}
                  className={`flex items-baseline gap-2.5 text-sm transition-opacity duration-200 ${
                    isDone || isCurrent ? 'text-[var(--muted)]' : 'text-[var(--muted)]'
                  }`}
                >
                  <span className="shrink-0 font-semibold text-[var(--success)]" aria-hidden="true">
                    {isDone ? '✓' : isCurrent ? '·' : '–'}
                  </span>
                  <span>
                    {step}
                    {isCurrent && <span className="sr-only"> — {c.verifying}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          {!done && (
            <p className="mt-2 text-xs font-medium text-[var(--muted)]">
              {c.verifying} {c.stepOf(Math.min(revealed, totalSteps), totalSteps)}
            </p>
          )}

          {done && (
            <div className="mt-4">
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 font-display text-xs font-semibold ${TONE_CLASSES[scenario.verdictTone]}`}
              >
                {scenario.verdictBadge}
              </span>
              <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">{scenario.summary}</p>

              <p className="mt-4 font-display text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                {c.findingsLabel}
              </p>
              <ul className="mt-2 space-y-1.5">
                {scenario.findings.map((finding) => (
                  <li key={finding} className="flex gap-2.5 text-sm leading-relaxed text-[var(--muted)]">
                    <span className="shrink-0 font-semibold text-[var(--burnt)]" aria-hidden="true">
                      —
                    </span>
                    <span>{finding}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-4 font-display text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                {c.draftLabel}
              </p>
              <p className="mt-1.5 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-4 py-3 text-sm leading-relaxed text-[var(--muted)]">
                {scenario.draftAction}
              </p>

              {decision === null ? (
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDecision('approved')}
                    className="btn-primary !px-5 !py-2.5 !text-sm"
                  >
                    ✓ {scenario.approveLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision('escalated')}
                    className="btn-secondary !px-5 !py-2.5 !text-sm"
                  >
                    {scenario.escalateLabel}
                  </button>
                </div>
              ) : (
                <div
                  role="status"
                  className={`mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3 text-sm leading-relaxed ${
                    decision === 'approved'
                      ? 'border-[var(--success)] bg-[var(--success)] text-[var(--card)]'
                      : 'border-[var(--warn)] bg-[var(--warn-soft)] text-[var(--warn)]'
                  }`}
                >
                  <span>{decision === 'approved' ? c.approvedBanner : c.escalatedBanner}</span>
                  <button
                    type="button"
                    onClick={replay}
                    className="font-display text-[13px] font-semibold text-[var(--burnt)] underline-offset-2 transition-colors hover:text-[var(--ink)] hover:underline"
                  >
                    {c.reset}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <div className="flex flex-col gap-3 border-t border-[var(--line)] bg-[var(--paper)] px-5 py-4 md:flex-row md:items-center md:justify-between md:px-6">
        <p className="max-w-md text-xs leading-relaxed text-[var(--muted)]">{c.caption}</p>
        <Link
          to={liveLink}
          className="shrink-0 font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]"
        >
          {c.liveCta}
        </Link>
      </div>
    </div>
  );
};

export default CaseDemoSandbox;
