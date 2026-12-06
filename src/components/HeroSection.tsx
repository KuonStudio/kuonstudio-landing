import { useCopy } from '@/lib/i18n';
import { waLink } from '@/lib/contact';

const COPY = {
  id: {
    eyebrow: 'Kuon Studio · Jakarta',
    title: 'Operasional bisnismu jalan sendiri, biayanya tetap ramping',
    body:
      'Kami memasang AI di pekerjaan harian bisnismu: membalas pelanggan, mencatat pesanan, merekap laporan, mengurus dokumen. Tim kecil bisa memegang pekerjaan yang biasanya butuh lebih banyak orang.',
    primary: 'Mulai obrolan di WhatsApp',
    primaryText: 'Halo Kuon Studio, saya ingin membahas cara meringankan operasional bisnis saya dengan AI.',
    secondary: 'Lihat contoh kerjanya',
    secondaryHref: '#agent',
    points: [
      { accent: '#d97757', t: 'Mulai dari satu pekerjaan', d: 'Uji dua minggu dengan harga tetap. Hasilnya bisa kamu ukur.' },
      { accent: '#6a9bcc', t: 'Stafmu tetap memutuskan', d: 'AI menyiapkan, orangmu menyetujui.' },
      { accent: '#788c5d', t: 'Sistemnya milikmu', d: 'Kode dan data diserahkan lengkap dengan panduan.' },
    ],
  },
  en: {
    eyebrow: 'Kuon Studio · Jakarta',
    title: 'Daily operations, handled. Costs stay lean as you grow',
    body:
      'We put AI to work on the routine jobs in your business: answering customers, logging orders, compiling reports, handling paperwork. A small team can carry work that usually takes many more people.',
    primary: 'Start a conversation on WhatsApp',
    primaryText: 'Hi Kuon Studio, I would like to talk about easing my business operations with AI.',
    secondary: 'See it at work',
    secondaryHref: '#agent',
    points: [
      { accent: '#d97757', t: 'Start with one job', d: 'A two-week trial at a fixed price. You can measure the result.' },
      { accent: '#6a9bcc', t: 'Your staff still decide', d: 'AI prepares the work, your people approve it.' },
      { accent: '#788c5d', t: 'The system is yours', d: 'Code and data handed over with a guide.' },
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
