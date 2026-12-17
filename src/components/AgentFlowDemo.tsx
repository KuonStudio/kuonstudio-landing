import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, ChevronRight, CornerUpRight, FilePenLine, Inbox, RotateCcw, Search, UserRoundCheck } from 'lucide-react';
import { AGENT_FLOWS } from '@/data/agentFlows';
import { SHOWCASE_ITEMS } from '@/data/agenticShowcase';
import { queueContactPrefill, scrollToContact } from '@/lib/contact';
import { useCopy, useLang } from '@/lib/i18n';

const COPY = {
  id: {
    title: 'Cara kerja agen AI',
    intro: 'Pilih satu masalah, ikuti langkah agen, lalu tentukan tindakan berikutnya.',
    problems: 'Pilih masalah bisnis',
    simulation: 'Simulasi',
    documents: 'Lihat tiga dokumen sumber',
    decision: 'Keputusan Anda',
    result: 'Hasil simulasi',
    reset: 'Coba lagi',
    discuss: 'Bahas alur ini dengan kami',
    source: 'Simulasi alur kerja',
    showcaseLink: (count: number) => `Lihat semua ${count} alur di Showcase →`,
    message: (problem: string) => `Halo Kuon Studio, saya ingin membahas contoh “${problem}” untuk bisnis kami.`,
    note: 'Simulasi ini memakai data contoh. Agen tidak mengirim pesan atau mengubah data.',
  },
  en: {
    title: 'How an AI agent works',
    intro: 'Pick a problem, follow the agent’s steps and decide what happens next.',
    problems: 'Select a business problem',
    simulation: 'Simulation',
    documents: 'See all three source documents',
    decision: 'Your decision',
    result: 'Simulation result',
    reset: 'Try again',
    discuss: 'Discuss this workflow',
    source: 'Workflow simulation',
    showcaseLink: (count: number) => `See all ${count} workflows in the Showcase →`,
    message: (problem: string) => `Hi Kuon Studio, I’d like to discuss the “${problem}” example for our business.`,
    note: 'This simulation uses sample data. It doesn’t send messages or change any records.',
  },
};

const AgentFlowDemo = () => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const [selected, setSelected] = useState(0);
  const [decision, setDecision] = useState<'approved' | 'referred' | null>(null);
  const flow = AGENT_FLOWS[selected][lang];
  const steps = [
    { icon: Inbox, title: flow.source, text: flow.input, documents: flow.documents },
    { icon: Search, title: flow.check, text: flow.finding },
    { icon: FilePenLine, title: flow.proposal, text: flow.draft },
  ];

  return (
    <section id="contoh" aria-labelledby="flow-heading" className="scroll-mt-24 border-b border-[var(--line)] bg-[var(--paper)] py-14 md:py-[4.5rem]">
      <div className="wrap">
        <h2 id="flow-heading" className="text-[clamp(1.9rem,3vw,2.55rem)] font-[590] leading-[1.1] tracking-[-0.055em] text-[var(--ink)]">{c.title}</h2>
        <p className="mt-3 text-[17px] leading-relaxed text-[var(--muted)]">{c.intro}</p>
        <div className="mt-7 grid items-start gap-5 md:grid-cols-[0.82fr_1.18fr] lg:gap-10">
          <div role="group" aria-label={c.problems} className="grid grid-cols-2 gap-2 md:grid-cols-1">
            {AGENT_FLOWS.map((scenario, index) => {
              const active = selected === index;
              const Icon = scenario.icon;
              const copy = scenario[lang];
              return (
                <button
                  key={index}
                  type="button"
                  aria-pressed={active}
                  aria-controls="agent-flow"
                  onClick={() => {
                    if (active) return;
                    setSelected(index);
                    setDecision(null);
                  }}
                  className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors sm:flex-row sm:items-center sm:gap-3 lg:px-4 ${
                    active ? 'border-[var(--burnt)] bg-[var(--tint)] text-[var(--ink)]' : 'border-[var(--line)] hover:border-[var(--burnt)] hover:bg-[var(--paper)]'
                  }`}
                >
                  <Icon size={20} className={`shrink-0 ${active ? 'text-[var(--deep)]' : 'text-[var(--muted)]'}`} aria-hidden="true" />
                  <span className="flex-1">
                    <span className="block text-sm font-bold leading-snug lg:text-[15px]">{copy.problem}</span>
                    <span className="mt-1 hidden text-[13px] leading-snug text-[var(--muted)] sm:block">{copy.solution}</span>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" className={`hidden shrink-0 md:block ${active ? 'text-[var(--burnt)]' : 'text-[var(--muted)]'}`} />
                </button>
              );
            })}
          </div>

          <div id="agent-flow" role="region" aria-labelledby="flow-team" className="shadow-signature overflow-hidden rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--card)] px-4 py-4 text-[var(--ink)] sm:px-6">
              <h3 id="flow-team" aria-live="polite" className="text-base font-semibold">{flow.team}</h3>
              <span className="mono-badge text-xs">{c.simulation}</span>
              <p className="basis-full text-sm text-[var(--muted)] sm:hidden">{flow.solution}</p>
            </div>
            <ol key={selected} className="agent-steps dot-grid px-4 py-5 sm:p-6">
              {steps.map(({ icon: Icon, title, text, documents }, i) => (
                <li key={i} className="relative flex gap-3 pb-5 sm:gap-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[var(--line)] bg-[var(--card)] text-[var(--burnt)]">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <div className="pt-1">
                    <p className="text-[15px] font-bold">{title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{text}</p>
                    {documents && (
                      <details className="mt-2 text-sm">
                        <summary className="cursor-pointer font-semibold text-[var(--burnt)]">{c.documents}</summary>
                        <dl className="mt-2 space-y-3 rounded-lg border border-[var(--line)] bg-[var(--card)] p-3">
                          {documents.map((doc) => (
                            <div key={doc.title}>
                              <dt className="font-semibold">{doc.title}</dt>
                              <dd className="mt-1 text-[var(--muted)]">{doc.detail}</dd>
                            </div>
                          ))}
                        </dl>
                      </details>
                    )}
                  </div>
                </li>
              ))}
              <li className="flex gap-3 sm:gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--ink)] text-[var(--card)]">
                  <UserRoundCheck size={18} aria-hidden="true" />
                </span>
                <div className="flex-1 pt-1">
                  <p className="text-[15px] font-bold">{decision ? c.result : c.decision}</p>
                  <div role="status">
                    {decision && <p className="mt-1 text-sm font-medium leading-relaxed text-[var(--ink)]">{flow[decision]}</p>}
                  </div>
                  {decision ? (
                    <div className="mt-2 flex flex-wrap gap-x-5 text-sm font-bold text-[var(--burnt)]">
                      <button type="button" onClick={() => setDecision(null)} className="inline-flex items-center gap-2 py-2 hover:text-[var(--ink)]">
                        <RotateCcw size={15} aria-hidden="true" /> {c.reset}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          queueContactPrefill({
                            message: c.message(flow.problem),
                            source: `${c.source} (${flow.team})`,
                            page: '/',
                          });
                          scrollToContact();
                        }}
                        className="inline-flex items-center gap-1 py-2 hover:text-[var(--ink)]"
                      >
                        {c.discuss} <ArrowUpRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" onClick={() => setDecision('approved')} className="btn-primary gap-2 !px-4 !py-2.5 !text-sm">
                        <Check size={16} aria-hidden="true" /> {flow.approve}
                      </button>
                      <button type="button" onClick={() => setDecision('referred')} className="btn-secondary gap-2 !px-4 !py-2.5 !text-sm">
                        <CornerUpRight size={16} aria-hidden="true" /> {flow.refer}
                      </button>
                    </div>
                  )}
                </div>
              </li>
            </ol>
            <p className="max-w-none border-t border-[var(--line)] px-4 py-3 text-xs leading-relaxed text-[var(--muted)] sm:px-6">{c.note}</p>
          </div>
        </div>
        <p className="mt-6">
          <Link
            to="/agentic-flow"
            className="font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]"
          >
            {c.showcaseLink(SHOWCASE_ITEMS.length)}
          </Link>
        </p>
      </div>
    </section>
  );
};

export default AgentFlowDemo;
