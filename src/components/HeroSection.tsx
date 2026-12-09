import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useCopy } from '@/lib/i18n';
import { waLink } from '@/lib/contact';

const COPY = {
  id: {
    eyebrow: 'Kuon Studio · Applied Agentic AI · Jakarta',
    title: 'Agentic AI untuk operasionalmu. Cepat bekerja, tetap kamu kendalikan.',
    body: 'Kami melatih agen AI dari SOP, harga, dan data perusahaanmu — terhubung ke POS, ERP, dan WhatsApp. Aksi penting selalu berhenti menunggu persetujuan stafmu.',
    primary: 'Jadwalkan Pilot 2 Minggu',
    primaryText:
      'Halo Kuon Studio, saya ingin menjadwalkan pilot 2 minggu Controlled Agentic AI untuk perusahaan saya.',
    secondary: 'Coba Demo Agen ↓',
    risk: 'Harga tetap · Diuji akurasinya sebelum live · Data privat di servermu',
    research: 'Untuk CTO & Tim IT: lihat riset & benchmark',
    previewTitle: 'Live Agentic Flow',
    previewSteps: [
      { n: '01', t: 'Trigger masuk', d: 'Chat WA, order POS, atau jadwal ERP' },
      { n: '02', t: 'Cek SOP & POS', d: 'Baca aturanmu, hitung ulang angkanya' },
      { n: '03', t: 'Guardrail Hold', d: 'Aksi sensitif ditahan otomatis' },
      { n: '04', t: 'Menunggu ACC Staf', d: 'Staf setujui, ubah, atau tolak — tercatat' },
    ],
    badges: ['Dilatih Aturanmu', 'Rapor Uji Akurasi', 'Privat di Servermu'],
  },
  en: {
    eyebrow: 'Kuon Studio · Applied Agentic AI · Jakarta',
    title: 'Agentic AI for your operations. Fast execution, always under your control.',
    body: 'We train AI agents on your SOPs, pricing, and company data — connected to your POS, ERP, and WhatsApp. Every sensitive action pauses for your team’s approval.',
    primary: 'Book a 2-Week Pilot',
    primaryText:
      'Hi Kuon Studio, I would like to book a 2-week Controlled Agentic AI pilot for my company.',
    secondary: 'Try the Agent Demo ↓',
    risk: 'Fixed price · Accuracy-tested before go-live · Private on your server',
    research: 'For CTOs & IT teams: see research & benchmarks',
    previewTitle: 'Live Agentic Flow',
    previewSteps: [
      { n: '01', t: 'Trigger arrives', d: 'WhatsApp chat, POS order, or ERP schedule' },
      { n: '02', t: 'Checks SOP & POS', d: 'Reads your rules, re-does the numbers' },
      { n: '03', t: 'Guardrail Hold', d: 'Sensitive actions are held automatically' },
      { n: '04', t: 'Waiting for staff approval', d: 'Staff approve, edit, or reject — all logged' },
    ],
    badges: ['Trained on Your Rules', 'Accuracy Report Card', 'Private on Your Server'],
  },
};

const STEP_ACCENTS = ['#6a9bcc', '#788c5d', '#d97757', '#141413'];

const HeroSection = () => {
  const c = useCopy(COPY);
  return (
    <section className="pt-28 md:pt-36 pb-12 md:pb-20 border-b border-[#e8e6dc]">
      <div className="wrap grid items-center gap-10 lg:grid-cols-[3fr_2fr] lg:gap-14">
        <div className="max-w-3xl">
          <p className="eyebrow">{c.eyebrow}</p>
          <h1 className="mt-4 font-display font-bold text-[clamp(2.25rem,5vw,4rem)] text-[#141413]">
            {c.title}
          </h1>
          <p className="mt-6 text-lg text-[#141413]/70">{c.body}</p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <a
              href={waLink(c.primaryText)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              {c.primary}
            </a>
            <a href="#demo" className="btn-secondary">
              {c.secondary}
            </a>
          </div>
          <p className="mt-4 text-sm font-display text-[#141413]/60">{c.risk}</p>
          <p className="mt-3">
            <Link
              to="/research"
              className="font-display font-semibold text-[15px] text-[#141413]/70 hover:text-[#141413] transition-colors"
            >
              {c.research} &rarr;
            </Link>
          </p>
        </div>

        {/* Live Agentic Flow preview */}
        <div className="card-studio !p-5 sm:!p-6" aria-label={c.previewTitle}>
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-sm font-bold text-[#141413]">{c.previewTitle}</p>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#788c5d]/10 border border-[#788c5d]/40 px-2.5 py-0.5 font-display text-[11px] font-semibold text-[#5f7148]">
              <span className="h-2 w-2 rounded-full bg-[#788c5d] animate-pulse-dot" aria-hidden="true" />
              Live
            </span>
          </div>
          <ol className="mt-4 space-y-2">
            {c.previewSteps.map((step, i) => (
              <li
                key={step.n}
                className="flex items-center gap-3 rounded-xl border border-[#e8e6dc] bg-[#faf9f5] px-3.5 py-2.5"
              >
                <span
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold text-white"
                  style={{ background: STEP_ACCENTS[i] }}
                  aria-hidden="true"
                >
                  {step.n}
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-sm font-semibold text-[#141413]">{step.t}</span>
                  <span className="block truncate text-[13px] text-[#141413]/60">{step.d}</span>
                </span>
                {i === 2 && <ShieldCheck className="ml-auto h-4 w-4 shrink-0 text-[#b4532f]" aria-hidden="true" />}
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {c.badges.map((badge) => (
              <span
                key={badge}
                className="rounded-full border border-[#e8e6dc] bg-white px-3 py-1 font-display text-xs font-semibold text-[#141413]/80"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
