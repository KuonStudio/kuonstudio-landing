import {
  ArrowDown, CalendarCheck, ChartNoAxesColumn, ClipboardList, Mail, MessageCircle,
  Send, UserRoundCheck, Workflow,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCopy } from '@/lib/i18n';
import { waLink } from '@/lib/contact';

const COPY = {
  id: {
    eyebrow: 'AI privat untuk bisnis',
    title: 'Kurangi kerja manual dengan',
    accent: 'agen AI',
    subline:
      'Kuon Studio merancang agen AI yang mencocokkan faktur, mengaudit data operasional, menyiapkan penawaran, dan menangani keluhan langsung di sistem tim Anda.',
    wa: 'Diskusi di WhatsApp',
    waText: 'Halo Kuon Studio, saya ingin membahas pekerjaan rutin yang bisa dibantu agen AI.',
    example: 'Coba simulasi',
    agentic: 'Agentic Flow',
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
    wa: 'Chat on WhatsApp',
    waText: 'Hi Kuon Studio, I’d like to discuss a routine task an AI agent could help my team with.',
    example: 'Try a simulation',
    agentic: 'Agentic Flow',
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
      className={`h-7 w-full text-teal-300/60 sm:h-9 ${outgoing ? 'rotate-180' : ''}`}
    >
      <path
        d="M50 0v7q0 11 11 11h78q11 0 11 11v7M150 0v36M250 0v7q0 11-11 11h-78q-11 0-11 11v7"
        stroke="currentColor"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx="150" cy="18" r="3" fill="#99f6e4" />
    </svg>
  );
}

const HeroSection = () => {
  const c = useCopy(COPY);
  const inputs = [c.form, 'Email', 'WhatsApp'];
  return (
    <section className="border-b border-stone pb-12 pt-32 md:pb-16 md:pt-36">
      <div className="wrap grid items-center gap-7 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="animate-rise">
          <p className="eyebrow">{c.eyebrow}</p>
          <h1 className="mt-3 text-[clamp(1.8rem,9vw,3.4rem)] font-bold leading-[1.12] sm:mt-4 lg:text-[min(4.5vw,3.4rem)]">
            {c.title} <span className="whitespace-nowrap text-clay">{c.accent}</span>
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink/75 sm:mt-5 sm:text-[17px]">{c.subline}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 sm:mt-7 sm:gap-x-5">
            <a href={waLink(c.waText)} target="_blank" rel="noopener noreferrer" className="btn-primary max-sm:px-4 max-sm:py-3 max-sm:text-sm">
              {c.wa}
            </a>
            <Link to="/agentic-flow" className="btn-secondary gap-1.5 max-sm:px-4 max-sm:py-3 max-sm:text-sm">
              {c.agentic} <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <a href="#contoh" className="inline-flex items-center gap-1.5 py-2 text-sm font-semibold text-clay transition-colors hover:text-ink sm:text-[15px]">
              {c.example} <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </div>

        <figure aria-label={c.diagram} className="agent-map animate-rise animation-delay-100 rounded-3xl px-3 py-6 text-center text-white shadow-xl shadow-teal-950/10 sm:px-7 sm:py-8">
          <div className="grid grid-cols-3 text-xs font-semibold sm:text-sm">
            {[MessageCircle, Mail, ClipboardList].map((Icon, i) => (
              <div key={inputs[i]} className="flex flex-col items-center gap-1.5 pb-2">
                <Icon size={21} aria-hidden="true" className="text-teal-200" />
                {inputs[i]}
              </div>
            ))}
          </div>
          <Branches />
          <div className="mx-auto flex w-fit items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left text-ink shadow-lg sm:px-5">
            <span className="rounded-xl bg-teal-100 p-2.5 text-clay">
              <Workflow size={23} aria-hidden="true" />
            </span>
            <div>
              <p className="font-bold">{c.agent}</p>
              <p className="text-xs text-slate-600 sm:text-sm">{c.task}</p>
            </div>
          </div>
          <div className="mx-auto h-4 w-px bg-teal-300/60 sm:h-5" />
          <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-teal-200/35 bg-teal-900 px-4 py-2 text-xs font-semibold text-teal-50 sm:text-sm">
            <UserRoundCheck size={17} aria-hidden="true" className="text-teal-200" /> {c.approval}
          </div>
          <Branches outgoing />
          <div className="grid grid-cols-3 text-xs font-semibold sm:text-sm">
            {[Send, CalendarCheck, ChartNoAxesColumn].map((Icon, i) => (
              <div key={c.outputs[i]} className="flex flex-col items-center gap-1.5 pt-2">
                <Icon size={21} aria-hidden="true" className="text-teal-200" />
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
