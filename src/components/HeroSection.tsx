import {
  ArrowDown, CalendarCheck, ChartNoAxesColumn, ClipboardList, Mail, MessageCircle,
  Send, UserRoundCheck, Workflow,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCopy } from '@/lib/i18n';
import { SHOWCASE_ITEMS } from '@/data/agenticShowcase';

const COPY = {
  id: {
    eyebrow: 'AI privat untuk bisnis',
    title: 'Kurangi kerja manual dengan',
    accent: 'agen AI',
    subline:
      'Kuon Studio merancang agen AI yang mencocokkan faktur, mengaudit data operasional, menyiapkan penawaran, dan menangani keluhan langsung di sistem tim Anda.',
    cta: 'Ceritakan kebutuhan tim',
    example: 'Coba simulasi',
    agentic: 'Showcase',
    diagram: 'Dari permintaan masuk hingga tindakan agen AI',
    form: 'ERP / Faktur',
    agent: 'Agen AI',
    task: 'Cek data dan siapkan tindakan',
    approval: 'Tim Anda menyetujui',
    outputs: ['Audit & Jurnal', 'Klarifikasi', 'Balasan & Jadwal'],
  },
  en: {
    eyebrow: 'Private AI for business',
    title: 'Cut manual work with',
    accent: 'AI agents',
    subline:
      'Kuon Studio builds AI agents that reconcile invoices, audit operational data, prepare quotes and handle customer requests inside the systems your team already uses.',
    cta: 'Tell us your workflow',
    example: 'Try a simulation',
    agentic: 'Showcase',
    diagram: 'From incoming requests to approved actions',
    form: 'ERP / Invoices',
    agent: 'AI agent',
    task: 'Checks data and prepares an action',
    approval: 'Your team approves',
    outputs: ['Audit & Journals', 'Clarifications', 'Replies & Slots'],
  },
};

function Branches({ outgoing = false }: { outgoing?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 36"
      preserveAspectRatio="none"
      fill="none"
      className={`h-7 w-full text-[var(--deep)] sm:h-9 ${outgoing ? 'rotate-180' : ''}`}
    >
      <path
        d="M50 0v7q0 11 11 11h78q11 0 11 11v7M150 0v36M250 0v7q0 11-11 11h-78q-11 0-11 11v7"
        stroke="currentColor"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx="150" cy="18" r="3" fill="currentColor" />
    </svg>
  );
}

const HeroSection = () => {
  const c = useCopy(COPY);
  const inputs = [c.form, 'Email', 'WhatsApp'];
  return (
    <section className="border-b border-[var(--line)] pb-14 pt-[7.5rem] md:pb-20 md:pt-36">
      <div className="wrap grid items-center gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-[8%]">
        <div className="animate-rise">
          <p className="eyebrow">{c.eyebrow}</p>
          <h1 className="mt-4">
            {c.title} <span className="whitespace-nowrap">{c.accent}</span>
          </h1>
          <p className="mt-5 max-w-xl text-[1.125rem] leading-[1.5] tracking-[-0.025em] text-[var(--muted)] sm:mt-6">
            {c.subline}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3 sm:mt-8 sm:gap-x-5">
            <a href="#contact" className="btn-primary max-sm:px-4 max-sm:py-3 max-sm:text-sm">
              {c.cta}
            </a>
            <Link to="/agentic-flow" className="btn-secondary gap-1.5 max-sm:px-4 max-sm:py-3 max-sm:text-sm">
              {c.agentic} · {SHOWCASE_ITEMS.length} <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <a href="#contoh" className="inline-flex items-center gap-1.5 py-2 text-[0.92rem] font-[590] tracking-[-0.022em] text-[var(--burnt)] transition-colors hover:text-[var(--ink)]">
              {c.example} <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </div>

        <figure aria-label={c.diagram} className="agent-map animate-rise animation-delay-100 px-3 py-6 text-center text-[var(--ink)] sm:px-7 sm:py-8">
          <div className="grid grid-cols-3 text-xs font-semibold sm:text-sm">
            {[MessageCircle, Mail, ClipboardList].map((Icon, i) => (
              <div key={inputs[i]} className="flex flex-col items-center gap-1.5 pb-2">
                <Icon size={21} aria-hidden="true" className="text-[var(--burnt)]" />
                {inputs[i]}
              </div>
            ))}
          </div>
          <Branches />
          <div className="mx-auto flex w-fit items-center gap-3 rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] px-4 py-3 text-left text-[var(--ink)] shadow-signature sm:px-5">
            <span className="rounded-xl bg-[var(--tint)] p-2.5 text-[var(--burnt)]">
              <Workflow size={23} aria-hidden="true" />
            </span>
            <div>
              <p className="font-bold">{c.agent}</p>
              <p className="text-xs text-[var(--muted)] sm:text-sm">{c.task}</p>
            </div>
          </div>
          <div className="mx-auto h-4 w-px bg-[var(--deep)] sm:h-5" />
          <div className="mx-auto flex w-fit items-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2 text-xs font-semibold text-[var(--card)] sm:text-sm">
            <UserRoundCheck size={17} aria-hidden="true" className="text-[var(--hot)]" /> {c.approval}
          </div>
          <Branches outgoing />
          <div className="grid grid-cols-3 text-xs font-semibold sm:text-sm">
            {[Send, CalendarCheck, ChartNoAxesColumn].map((Icon, i) => (
              <div key={c.outputs[i]} className="flex flex-col items-center gap-1.5 pt-2">
                <Icon size={21} aria-hidden="true" className="text-[var(--burnt)]" />
                {c.outputs[i]}
              </div>
            ))}
          </div>
        </figure>
      </div>
    </section>
  );
};

export default HeroSection;
