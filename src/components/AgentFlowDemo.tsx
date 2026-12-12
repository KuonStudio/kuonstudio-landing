import { useState } from 'react';
import { ArrowUpRight, Check, ChevronRight, CornerUpRight, FilePenLine, Inbox, RotateCcw, Search, UserRoundCheck } from 'lucide-react';
import { AGENT_FLOWS } from '@/data/agentFlows';
import { waLink } from '@/lib/contact';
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
    discuss: 'Bahas alur ini di WhatsApp',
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
    discuss: 'Discuss on WhatsApp',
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
    <section id="contoh" aria-labelledby="flow-heading" className="scroll-mt-24 border-b border-stone bg-white py-12 md:py-16">
      <div className="wrap">
        <h2 id="flow-heading" className="text-2xl font-bold leading-tight md:text-[2rem]">{c.title}</h2>
        <p className="mt-3 text-[17px] leading-relaxed text-ink/75">{c.intro}</p>
        <div className="mt-7 grid items-start gap-5 md:grid-cols-[2fr_3fr] lg:gap-10">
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
                    active ? 'border-clay bg-teal-50 text-teal-900' : 'border-stone hover:border-teal-600/60 hover:bg-paper'
                  }`}
                >
                  <Icon size={20} className={`shrink-0 ${active ? 'text-clay' : 'text-slate-500'}`} aria-hidden="true" />
                  <span className="flex-1">
                    <span className="block text-sm font-bold leading-snug lg:text-[15px]">{copy.problem}</span>
                    <span className="mt-1 hidden text-[13px] leading-snug text-slate-600 sm:block">{copy.solution}</span>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" className={`hidden shrink-0 md:block ${active ? 'text-clay' : 'text-slate-400'}`} />
                </button>
              );
            })}
          </div>

          <div id="agent-flow" role="region" aria-labelledby="flow-team" className="overflow-hidden rounded-2xl border border-stone bg-paper">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b3536] px-4 py-4 text-white sm:px-6">
              <h3 id="flow-team" aria-live="polite" className="text-base font-semibold">{flow.team}</h3>
              <span className="rounded-full border border-teal-200/40 px-2.5 py-1 text-xs font-medium text-teal-100">{c.simulation}</span>
              <p className="basis-full text-sm text-teal-50 sm:hidden">{flow.solution}</p>
            </div>
            <ol key={selected} className="agent-steps px-4 py-5 sm:p-6">
              {steps.map(({ icon: Icon, title, text, documents }, i) => (
                <li key={i} className="relative flex gap-3 pb-5 sm:gap-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full border border-teal-700/20 bg-white text-clay">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <div className="pt-1">
                    <p className="text-[15px] font-bold">{title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">{text}</p>
                    {documents && (
                      <details className="mt-2 text-sm">
                        <summary className="cursor-pointer font-semibold text-clay">{c.documents}</summary>
                        <dl className="mt-2 space-y-3 rounded-lg border border-stone bg-white p-3">
                          {documents.map((doc) => (
                            <div key={doc.title}>
                              <dt className="font-semibold">{doc.title}</dt>
                              <dd className="mt-1 text-slate-700">{doc.detail}</dd>
                            </div>
                          ))}
                        </dl>
                      </details>
                    )}
                  </div>
                </li>
              ))}
              <li className="flex gap-3 sm:gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-clay text-white">
                  <UserRoundCheck size={18} aria-hidden="true" />
                </span>
                <div className="flex-1 pt-1">
                  <p className="text-[15px] font-bold">{decision ? c.result : c.decision}</p>
                  <div role="status">
                    {decision && <p className="mt-1 text-sm font-medium leading-relaxed text-teal-900">{flow[decision]}</p>}
                  </div>
                  {decision ? (
                    <div className="mt-2 flex flex-wrap gap-x-5 text-sm font-bold text-clay">
                      <button type="button" onClick={() => setDecision(null)} className="inline-flex items-center gap-2 py-2 hover:text-ink">
                        <RotateCcw size={15} aria-hidden="true" /> {c.reset}
                      </button>
                      <a
                        href={waLink(c.message(flow.problem))}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 py-2 hover:text-ink"
                      >
                        {c.discuss} <ArrowUpRight size={16} aria-hidden="true" />
                      </a>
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
            <p className="max-w-none border-t border-stone px-4 py-3 text-xs leading-relaxed text-slate-600 sm:px-6">{c.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AgentFlowDemo;
