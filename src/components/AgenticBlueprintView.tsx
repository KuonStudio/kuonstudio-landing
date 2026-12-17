import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { useCopy, useLang } from '@/lib/i18n';
import {
  getShowcaseItemById,
  showcaseCategoryLabel,
  showcaseHref,
  type BlueprintShowcaseItem,
  type ShowcaseItem,
} from '@/data/agenticShowcase';

const COPY = {
  id: {
    sampleInput: 'Contoh input bisnis',
    sampleOutput: 'Draf keluaran agen',
    waitingApproval: 'Menunggu ACC staf',
    approvalGate: 'Titik ACC staf',
    steps: '3 langkah kerja agen',
    tryKuon: 'Uji skenario ini di Kuon 1',
    contact: 'Minta demo serupa',
    related: 'Alur terkait lainnya',
    badgeLive: 'Simulasi live',
    badgeFile: 'File sendiri',
    badgeBlueprint: 'Blueprint alur',
    note: 'Blueprint ini contoh alur kerja, bukan simulasi yang berjalan. Membukanya tidak memanggil API dan tidak menjalankan tindakan apa pun.',
  },
  en: {
    sampleInput: 'Sample business input',
    sampleOutput: 'Draft agent output',
    waitingApproval: 'Waiting for staff approval',
    approvalGate: 'Staff approval point',
    steps: '3 agent work steps',
    tryKuon: 'Try this scenario in Kuon 1',
    contact: 'Request a similar demo',
    related: 'Related workflows',
    badgeLive: 'Live simulation',
    badgeFile: 'Own file',
    badgeBlueprint: 'Workflow blueprint',
    note: 'This blueprint is an example workflow, not a running simulation. Opening it calls no API and takes no action.',
  },
};

function kindBadge(item: ShowcaseItem, c: (typeof COPY)[keyof typeof COPY]): string {
  if (item.kind === 'live') return c.badgeLive;
  if (item.kind === 'file') return c.badgeFile;
  return c.badgeBlueprint;
}

export default function AgenticBlueprintView({ item }: { item: BlueprintShowcaseItem }) {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const related = item.relatedIds
    .map((id) => getShowcaseItemById(id))
    .filter((entry): entry is ShowcaseItem => Boolean(entry));
  const kuonHref = `/?prompt=${encodeURIComponent(item.kuonPrompt[lang])}&mode=ops#produk`;

  return (
    <div className="mx-auto w-full max-w-6xl" data-testid="blueprint-detail">
      <p className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
        {showcaseCategoryLabel(item.category, lang)}
      </p>
      <h1 className="mt-2 max-w-3xl font-display text-[clamp(1.7rem,3.5vw,2.6rem)] font-bold leading-[1.15]">
        {item.title[lang]}
      </h1>
      <p className="mt-3 max-w-3xl text-[17px] leading-relaxed text-[var(--muted)]">{item.summary[lang]}</p>
      <p className="mt-4 flex flex-wrap gap-1.5 font-mono text-[11px] font-semibold text-[var(--burnt)]">
        {item.tags[lang].split('·').map((tag) => (
          <span key={tag.trim()} className="rounded-full bg-[var(--tint)] px-2.5 py-1">
            {tag.trim()}
          </span>
        ))}
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <section aria-label={c.sampleInput} className="rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-5 shadow-signature sm:p-6">
          <h2 className="font-display text-base font-semibold tracking-[-0.03em] text-[var(--ink)]">{c.sampleInput}</h2>
          <pre className="mt-4 whitespace-pre-line rounded-xl bg-[var(--soft)] p-4 font-mono text-[12.5px] leading-relaxed text-[var(--ink)]">
            {item.sampleInput[lang]}
          </pre>
        </section>

        <section aria-label={c.sampleOutput} className="rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-5 shadow-signature sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold tracking-[-0.03em] text-[var(--ink)]">{c.sampleOutput}</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--warn-soft)] px-2.5 py-1 font-mono text-[10px] font-semibold leading-none text-[var(--warn)]">
              <ShieldCheck size={11} aria-hidden="true" />
              {c.waitingApproval}
            </span>
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-[var(--ink)]">{item.sampleOutput[lang]}</p>
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--tint)] p-4">
            <ShieldCheck size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--burnt)]" />
            <div>
              <p className="font-display text-sm font-semibold text-[var(--ink)]">{c.approvalGate}</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{item.approvalGate[lang]}</p>
            </div>
          </div>
        </section>
      </div>

      <section aria-label={c.steps} className="mt-10">
        <h2 className="font-display text-xl font-semibold tracking-[-0.035em] text-[var(--ink)]">{c.steps}</h2>
        <ol className="mt-4 grid gap-4 md:grid-cols-3">
          {item.steps.map((step, index) => (
            <li key={step.title[lang]} className="rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-5 shadow-signature">
              <span className="grid size-9 place-items-center rounded-full bg-[var(--ink)] font-mono text-sm font-bold text-[var(--card)]">
                {index + 1}
              </span>
              <p className="mt-3.5 font-display text-[15px] font-semibold leading-snug text-[var(--ink)]">{step.title[lang]}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{step.text[lang]}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <a href={kuonHref} className="btn-primary gap-2 !px-6 !py-3 text-sm" data-testid="blueprint-try-kuon">
          <Sparkles size={16} aria-hidden="true" />
          {c.tryKuon}
          <ArrowRight size={16} aria-hidden="true" />
        </a>
        <Link to="/#contact" className="btn-secondary !px-6 !py-3 text-sm" data-testid="blueprint-contact">
          {c.contact}
        </Link>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">{c.note}</p>

      {related.length > 0 && (
        <section aria-label={c.related} className="mt-12">
          <h2 className="font-display text-xl font-semibold tracking-[-0.035em] text-[var(--ink)]">{c.related}</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((entry) => (
              <li key={`${entry.kind}-${entry.id}`} className="flex">
                <Link
                  to={showcaseHref(entry)}
                  data-testid="blueprint-related"
                  className="group flex h-full w-full flex-col rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-5 shadow-signature transition-shadow hover:shadow-[0_1px_3px_rgba(33,22,9,0.07),0_18px_38px_-14px_rgba(33,22,9,0.2)]"
                >
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] uppercase tracking-wide text-[var(--muted)]">
                      {showcaseCategoryLabel(entry.category, lang)}
                    </span>
                    <span className="rounded-full bg-[var(--soft)] px-2.5 py-1 font-mono text-[10px] font-semibold leading-none text-[var(--burnt)]">
                      {kindBadge(entry, c)}
                    </span>
                  </span>
                  <span className="mt-3 font-display text-[1.05rem] font-semibold leading-snug tracking-[-0.035em] text-[var(--ink)] transition-colors group-hover:text-[var(--burnt)]">
                    {entry.title[lang]}
                  </span>
                  <span className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{entry.summary[lang]}</span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-4 font-display text-sm font-semibold text-[var(--burnt)]">
                    <ArrowRight size={15} aria-hidden="true" className="transition-transform duration-150 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
