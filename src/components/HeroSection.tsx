import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';
import { waLink } from '@/lib/contact';

const COPY = {
  id: {
    eyebrow: 'Kuon Studio · Jakarta · Untuk perusahaan yang sedang bertumbuh',
    title: 'Operasional bisnismu jalan sendiri, biayanya tetap ramping',
    body:
      'Kami memasang AI di pekerjaan harian perusahaan bertumbuh (15–200 orang): F&B multi-outlet, distributor, klinik multi-cabang, logistik. AI membalas pelanggan, mencatat pesanan, merekap POS, dan menjawab dari SOP-mu. Tim yang ada bisa memegang pekerjaan yang biasanya butuh lebih banyak orang.',
    primary: 'Mulai obrolan di WhatsApp',
    primaryText: 'Halo Kuon Studio, saya ingin membahas cara meringankan operasional perusahaan saya dengan AI.',
    secondary: 'Lihat contoh kerjanya',
    secondaryHref: '#agent',
    rapor: 'Coba Rapor Uji AI',
    research: 'Untuk CTO: riset & uji akurasi',
    points: [
      { accent: '#d97757', t: 'Dilatih cara kerja perusahaanmu', d: 'Hafal produk, istilah, dan aturan bisnismu sendiri — bukan jawaban umum.' },
      { accent: '#6a9bcc', t: 'Diuji dulu, baru dipakai tim', d: 'Rapor uji akurasi dari kasus nyata perusahaanmu, sebelum live.' },
      { accent: '#788c5d', t: 'Privat di server-mu', d: 'Data tetap milikmu, staf menyetujui, sistem lama tetap dipakai.' },
    ],
  },
  en: {
    eyebrow: 'Kuon Studio · Jakarta · For growing companies',
    title: 'Daily operations, handled. Costs stay lean as you grow',
    body:
      'We put AI to work on daily jobs at growing companies (15–200 people): multi-outlet F&B, distributors, multi-branch clinics, logistics. AI answers customers, logs orders, reconciles your POS, and answers from your SOPs. Your existing team can carry work that usually takes many more people.',
    primary: 'Start a conversation on WhatsApp',
    primaryText: 'Hi Kuon Studio, I would like to talk about easing my company’s operations with AI.',
    secondary: 'See it at work',
    secondaryHref: '#agent',
    rapor: 'Try the AI Report Card',
    research: 'For CTOs: research & accuracy tests',
    points: [
      { accent: '#d97757', t: 'Trained on how your company works', d: 'It learns your own products, terms, and business rules — not generic answers.' },
      { accent: '#6a9bcc', t: 'Tested first, then used by your team', d: 'An accuracy report card from your company’s real cases, before go-live.' },
      { accent: '#788c5d', t: 'Private, on your server', d: 'Your data stays yours, staff approve actions, existing systems stay.' },
    ],
  },
};

const HeroSection = () => {
  const c = useCopy(COPY);
  return (
    <section className="pt-28 md:pt-36 pb-12 md:pb-20 border-b border-[#e8e6dc]">
      <div className="wrap grid items-center gap-8 lg:grid-cols-[2fr_1fr] lg:gap-16">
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
            <a href={c.secondaryHref} className="btn-secondary">
              {c.secondary} &rarr;
            </a>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            <Link to="/rapor-uji" className="font-display font-semibold text-[15px] text-[#98482f] hover:text-[#141413] transition-colors">
              {c.rapor} &rarr;
            </Link>
            <Link to="/research" className="font-display font-semibold text-[15px] text-[#141413]/70 hover:text-[#141413] transition-colors">
              {c.research} &rarr;
            </Link>
          </div>
        </div>
        <dl className="grid sm:grid-cols-3 lg:grid-cols-1 gap-4 rounded-2xl border border-[#e8e6dc] bg-white p-6 text-[15px]">
          {c.points.map((p) => (
            <div key={p.t} className="border-t-2 pt-3" style={{ borderColor: p.accent }}>
              <dt className="font-display font-semibold text-[#141413]">{p.t}</dt>
              <dd className="text-[#141413]/60">{p.d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};

export default HeroSection;
