import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { HOME_META, START_META, useLang, useCopy } from '@/lib/i18n';
import { EMAIL, queueContactPrefill } from '@/lib/contact';

type DeployId = 'onpremise' | 'vps' | 'hybrid' | 'unsure';

interface ChecklistItem {
  title: string;
  desc: string;
}

interface TierRow {
  tier: string;
  needs: string;
  fit: string;
}

const COPY = {
  id: {
    eyebrow: 'Panduan Mulai',
    title: 'Cara mulai & apa yang perlu disiapkan bisnis kamu.',
    lead: 'Mulai dari satu pekerjaan nyata di server privatmu sendiri — tanpa mengganti software lama, dan setiap aksi penting tetap menunggu ACC stafmu.',
    s1: 'Alur Implementasi (Hari 1 sampai Uji 2 Minggu)',
    steps: [
      {
        title: 'Pilih 1 pekerjaan & sepakati batasnya',
        desc: 'Pilih satu pekerjaan yang paling makan waktu. Siapkan 20–50 contoh nyata, aturan abstain (kapan AI harus berhenti), dan titik ACC staf.',
      },
      {
        title: 'Pasang di server privat & sambungkan read-only',
        desc: 'Kami memasang Kuon 1 di server privat. Untuk uji coba, agen hanya bisa membaca sumber pilihanmu, seperti kalender, email, atau folder dokumen.',
      },
      {
        title: 'Uji harian 2 minggu dengan ACC staf',
        desc: 'Dipakai pada pekerjaan nyata setiap hari. Catat waktu yang dihemat, kasus yang meleset, dan kapan AI abstain dengan benar.',
      },
      {
        title: 'Putuskan lanjut atau berhenti',
        desc: 'Berdasarkan laporan akurasi, penghematan jam kerja, dan biaya bulanan tetap — kamu yang memutuskan lanjut atau berhenti.',
      },
    ],
    s2: 'Checklist Persiapan Bisnis (Interaktif)',
    checklist: [
      {
        title: '20–50 contoh data nyata & SOP',
        desc: 'Dokumen, faktur, chat, atau rekap 1 bulan terakhir — tidak perlu merapikan seluruh database dulu.',
      },
      {
        title: 'Akses read-only atau export berkala',
        desc: 'Siapkan data contoh dari kalender, daftar pelanggan, atau aplikasi kasir dalam bentuk CSV, Excel, atau akses baca saja.',
      },
      {
        title: '1 PIC operasional senior',
        desc: 'Staf yang paham jawaban benar vs salah untuk memberi ACC selama uji 2 minggu — bukan harus tim IT besar.',
      },
      {
        title: 'Preferensi lokasi server',
        desc: 'On-premise di kantor/klinik/pabrik · Private VPS wilayah Indonesia · Hybrid pusat–cabang.',
      },
    ] satisfies ChecklistItem[],
    readyOf: (n: number) => `${n} dari 4 siap`,
    deployQuestion: 'Lokasi server yang kamu pertimbangkan',
    deployOptions: [
      { id: 'onpremise', label: 'On-premise kantor' },
      { id: 'vps', label: 'Private VPS Indonesia' },
      { id: 'hybrid', label: 'Hybrid' },
      { id: 'unsure', label: 'Belum yakin — bantu rekomendasikan' },
    ] as { id: DeployId; label: string }[],
    waCta: 'Kirim ringkasan persiapan & minta saran awal →',
    source: 'Panduan mulai (/mulai)',
    emailCta: 'Kirim via Email',
    emailSubject: (n: number) => `Ringkasan persiapan Kuon 1 — ${n} dari 4 siap`,
    waMessage: (ready: string[], missing: string[], deploy: string, n: number) =>
      [
        'Halo Kuon Studio, saya mau mulai memakai Kuon 1.',
        '',
        `Kesiapan saya (${n} dari 4):`,
        ...(ready.length ? ready.map((s) => `✓ ${s}`) : ['– Belum ada yang siap']),
        ...(missing.length ? ['', 'Yang masih perlu dibantu:', ...missing.map((s) => `– ${s}`)] : []),
        '',
        `Preferensi lokasi server: ${deploy}`,
        '',
        'Mohon info langkah berikutnya. Terima kasih.',
      ].join('\n'),
    s3: 'Opsi Lokasi Server & Kebutuhan Perangkat',
    tierHead: { tier: 'Tingkat', needs: 'Kebutuhan perangkat', fit: 'Cocok untuk' },
    tiers: [
      {
        tier: 'Pilot / Tim Kecil',
        needs: 'Private VPS 8–16 GB RAM (CPU) atau PC server kantor',
        fit: 'Uji 1 alur kerja dengan volume harian ringan.',
      },
      {
        tier: 'Operasional Harian Cepat',
        needs: '1 server GPU lokal kantor atau Private GPU wilayah Indonesia',
        fit: 'Tim aktif multi-user dengan respons cepat.',
      },
      {
        tier: 'Multi-Divisi / Kepatuhan Ketat (UU PDP)',
        needs: 'On-premise penuh di ruang server kantor/klinik/pabrik',
        fit: 'Data tidak pernah keluar dari jaringan lokal.',
      },
    ] satisfies TierRow[],
    s4: 'Yang TIDAK Perlu Kamu Siapkan',
    notNeeded: [
      'Kamu bisa tetap memakai aplikasi yang ada, termasuk kalender, aplikasi kasir, atau ERP.',
      'Tidak perlu merekrut tim data scientist — 1 PIC operasional senior saja cukup selama uji 2 minggu.',
      'Tidak perlu mengirim data rahasia ke layanan AI publik luar negeri — semua diproses di server privatmu.',
    ],
    casesLink: 'Lihat 12 riset kasus bisnis →',
  },
  en: {
    eyebrow: 'Getting Started',
    title: 'How to get started & what your company needs to prepare.',
    lead: 'Start with one real job on your own private server — without replacing legacy software, and every important action still waits for your staff approval.',
    s1: 'Implementation Flow (Day 1 to a 2-Week Pilot)',
    steps: [
      {
        title: 'Pick 1 job & agree its limits',
        desc: 'Choose the most time-consuming job. Prepare 20–50 real examples, abstain rules (when the AI must stop), and staff approval points.',
      },
      {
        title: 'Deploy on your private server & connect read-only',
        desc: 'We install Kuon 1 on a private server. During the pilot the agent has read-only access to sources you choose, such as calendars, email or document folders.',
      },
      {
        title: 'Run a daily 2-week pilot with staff approval',
        desc: 'Used on real work every day. Track time saved, missed cases, and when the AI correctly abstains.',
      },
      {
        title: 'Decide to continue or stop',
        desc: 'Based on the accuracy report, hours saved, and the fixed monthly cost — you decide whether to continue or stop.',
      },
    ],
    s2: 'Business Readiness Checklist (Interactive)',
    checklist: [
      {
        title: '20–50 real data examples & SOPs',
        desc: 'Documents, invoices, chats, or recaps from the last month — no need to tidy the whole database first.',
      },
      {
        title: 'Read-only access or periodic exports',
        desc: 'Provide sample data from your calendar, customer list or point of sale as CSV, Excel or read-only access.',
      },
      {
        title: '1 senior operations PIC',
        desc: 'A staffer who knows right from wrong answers to give approval during the 2-week pilot — no large IT team needed.',
      },
      {
        title: 'Server location preference',
        desc: 'On-premise at your office/clinic/factory · Private VPS in Indonesia · Hybrid head-office–branch.',
      },
    ] satisfies ChecklistItem[],
    readyOf: (n: number) => `${n} of 4 ready`,
    deployQuestion: 'Server location you are considering',
    deployOptions: [
      { id: 'onpremise', label: 'Office on-premise' },
      { id: 'vps', label: 'Private VPS Indonesia' },
      { id: 'hybrid', label: 'Hybrid' },
      { id: 'unsure', label: 'Not sure — please recommend' },
    ] as { id: DeployId; label: string }[],
    waCta: 'Send my readiness summary & get pilot advice →',
    source: 'Start guide (/mulai)',
    emailCta: 'Send via Email',
    emailSubject: (n: number) => `Kuon 1 readiness summary — ${n} of 4 ready`,
    waMessage: (ready: string[], missing: string[], deploy: string, n: number) =>
      [
        'Hello Kuon Studio, I would like to start using Kuon 1.',
        '',
        `My readiness (${n} of 4):`,
        ...(ready.length ? ready.map((s) => `✓ ${s}`) : ['– Nothing ready yet']),
        ...(missing.length ? ['', 'Still needs help:', ...missing.map((s) => `– ${s}`)] : []),
        '',
        `Preferred server location: ${deploy}`,
        '',
        'Please share the next steps. Thank you.',
      ].join('\n'),
    s3: 'Server Location Options & Hardware Needs',
    tierHead: { tier: 'Tier', needs: 'Hardware needs', fit: 'Best for' },
    tiers: [
      {
        tier: 'Pilot / Small Team',
        needs: 'Private VPS with 8–16 GB RAM (CPU) or an office server PC',
        fit: 'Piloting 1 workflow at light daily volume.',
      },
      {
        tier: 'Fast Daily Operations',
        needs: '1 local office GPU server or a Private GPU in Indonesia',
        fit: 'Active multi-user teams needing fast responses.',
      },
      {
        tier: 'Multi-Division / Strict Compliance (PDP Law)',
        needs: 'Fully on-premise in your office/clinic/factory server room',
        fit: 'Data never leaves the local network.',
      },
    ] satisfies TierRow[],
    s4: 'What You Do NOT Need to Prepare',
    notNeeded: [
      'Keep the apps you use today, including your calendar, point of sale or ERP.',
      'No need to hire a data-scientist team — one senior operations PIC is enough for the 2-week pilot.',
      'No need to send confidential data to overseas public AI services — everything processes on your private server.',
    ],
    casesLink: 'See the 12 business case dossiers →',
  },
};

function SectionHeading({ number, children }: { number: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className="font-display text-sm font-semibold text-[var(--burnt)]">{number}</span>
      <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">{children}</h2>
    </div>
  );
}

const StartGuide = () => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const navigate = useNavigate();
  const [checked, setChecked] = useState<boolean[]>([false, false, false, false]);
  const [deploy, setDeploy] = useState<DeployId>('unsure');

  useEffect(() => {
    document.title = START_META[lang].title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', START_META[lang].description);
    return () => {
      document.title = HOME_META[lang].title;
      document.querySelector('meta[name="description"]')?.setAttribute('content', HOME_META[lang].description);
    };
  }, [lang]);

  const readyCount = checked.filter(Boolean).length;
  const readyItems = c.checklist.filter((_, i) => checked[i]).map((item) => item.title);
  const missingItems = c.checklist.filter((_, i) => !checked[i]).map((item) => item.title);
  const deployLabel = c.deployOptions.find((o) => o.id === deploy)?.label ?? deploy;
  const message = c.waMessage(readyItems, missingItems, deployLabel, readyCount);
  const mailtoLink = `mailto:${EMAIL}?subject=${encodeURIComponent(c.emailSubject(readyCount))}&body=${encodeURIComponent(message)}`;

  const toggle = (i: number) =>
    setChecked((prev) => prev.map((v, idx) => (idx === i ? !v : v)));

  return (
    <div className="relative min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      <Navbar />
      <main className="pt-40 pb-20 sm:pt-28 md:pt-36">
        <div className="wrap">
          <p className="eyebrow">{c.eyebrow}</p>
          <h1 className="mt-3 max-w-3xl font-display text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.12]">
            {c.title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">{c.lead}</p>

          <div className="mt-16 space-y-16">
            <section aria-label={c.s1}>
              <SectionHeading number="01">
                <span id="mulai-01">{c.s1}</span>
              </SectionHeading>
              <ol className="mt-6">
                {c.steps.map((step, i) => (
                  <li
                    key={step.title}
                    className="grid grid-cols-[2.75rem_1fr] items-baseline gap-x-4 border-t border-[var(--line)] py-5 last:border-b sm:grid-cols-[3.5rem_280px_1fr] sm:gap-x-6"
                  >
                    <span className="font-display text-sm font-semibold text-[var(--burnt)]">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="font-display text-lg font-semibold text-[var(--ink)]">{step.title}</span>
                    <span className="col-span-2 text-[15px] leading-relaxed text-[var(--muted)] sm:col-span-1">
                      {step.desc}
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-label={c.s2}>
              <SectionHeading number="02">
                <span id="mulai-02">{c.s2}</span>
              </SectionHeading>

              <ul className="mt-2">
                {c.checklist.map((item, i) => (
                  <li key={item.title}>
                    <label className="flex cursor-pointer items-baseline gap-3.5 border-t border-[var(--line)] py-4 last:border-b">
                      <input
                        type="checkbox"
                        checked={checked[i]}
                        onChange={() => toggle(i)}
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`flex h-5 w-5 shrink-0 translate-y-0.5 items-center justify-center rounded border font-display text-xs font-bold transition-colors ${
                          checked[i]
                            ? 'border-[var(--success)] bg-[var(--success)] text-[var(--card)]'
                            : 'border-[var(--line)] bg-[var(--card)] text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                      <span>
                        <span
                          className={`block font-display text-[17px] font-semibold transition-colors ${
                            checked[i] ? 'text-[var(--muted)]' : 'text-[var(--ink)]'
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="mt-0.5 block max-w-2xl text-[15px] leading-relaxed text-[var(--muted)]">
                          {item.desc}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>

              <div className="mt-6">
                <div
                  className="h-1.5 overflow-hidden rounded-full bg-[var(--soft)]"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={4}
                  aria-valuenow={readyCount}
                  aria-label={c.readyOf(readyCount)}
                >
                  <div
                    className="h-full rounded-full bg-[var(--success)] transition-all duration-300"
                    style={{ width: `${(readyCount / 4) * 100}%` }}
                  />
                </div>
                <p className="mt-2 font-display text-sm font-semibold text-[var(--ink)]" aria-live="polite">
                  {c.readyOf(readyCount)}
                </p>
              </div>

              <p className="mt-8 font-display text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                {c.deployQuestion}
              </p>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={c.deployQuestion}>
                {c.deployOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={deploy === option.id}
                    onClick={() => setDeploy(option.id)}
                    className={`rounded-full border px-3.5 py-1.5 font-display text-[13px] font-semibold transition-colors ${
                      deploy === option.id
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--card)]'
                        : 'border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    queueContactPrefill({
                      message,
                      source: c.source,
                      page: '/mulai',
                    });
                    navigate('/#contact');
                  }}
                  className="btn-primary"
                >
                  {c.waCta}
                </button>
                <a href={mailtoLink} className="btn-secondary">
                  {c.emailCta}
                </a>
              </div>
            </section>

            <section aria-label={c.s3}>
              <SectionHeading number="03">
                <span id="mulai-03">{c.s3}</span>
              </SectionHeading>
              <div className="mt-6 hidden grid-cols-[220px_1fr_220px] gap-x-6 border-b border-[var(--line)] pb-3 font-display text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)] sm:grid">
                <span>{c.tierHead.tier}</span>
                <span>{c.tierHead.needs}</span>
                <span>{c.tierHead.fit}</span>
              </div>
              <ul>
                {c.tiers.map((tier) => (
                  <li
                    key={tier.tier}
                    className="grid grid-cols-1 gap-y-1 border-b border-[var(--line)] py-5 last:border-b-0 sm:grid-cols-[220px_1fr_220px] sm:items-baseline sm:gap-x-6"
                  >
                    <span className="font-display text-[17px] font-semibold text-[var(--ink)]">{tier.tier}</span>
                    <span className="text-[15px] leading-relaxed text-[var(--muted)]">{tier.needs}</span>
                    <span className="text-[15px] leading-relaxed text-[var(--muted)]">{tier.fit}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-label={c.s4}>
              <SectionHeading number="04">
                <span id="mulai-04">{c.s4}</span>
              </SectionHeading>
              <ul className="mt-6">
                {c.notNeeded.map((item) => (
                  <li
                    key={item}
                    className="flex gap-3 border-t border-[var(--line)] py-3.5 text-[15px] leading-relaxed text-[var(--muted)] last:border-b"
                  >
                    <span className="shrink-0 font-semibold text-[var(--success)]" aria-hidden="true">
                      ✓
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <p className="mt-16 border-t border-[var(--line)] pt-8">
            <Link
              to="/kasus"
              className="font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]"
            >
              {c.casesLink}
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default StartGuide;
