import { useCopy } from '@/lib/i18n';
import { waLink } from '@/lib/contact';

const COPY = {
  id: {
    eyebrow: 'Kuon Studio · Jakarta',
    title: 'Dari pesan pelanggan ke catatan pesanan',
    body:
      'Kami membuat agen AI yang mencatat pesanan, mencari jawaban, dan menyiapkan balasan di aplikasi timmu. Stafmu memeriksa hasilnya sebelum pesan terkirim.',
    primary: 'Bahas proyek lewat WhatsApp',
    primaryText: 'Halo Kuon Studio, saya mau bahas proyek AI agent untuk bisnis saya.',
    secondary: 'Coba Kuon AI',
    secondaryHref: '#kuon',
    points: [
      { accent: '#d97757', t: 'Uji coba dua minggu', d: 'Kita sepakati pekerjaan dan harganya di awal.' },
      { accent: '#6a9bcc', t: 'Timmu yang memutuskan', d: 'Staf bisa mengubah atau menyetujui usulan agen.' },
      { accent: '#788c5d', t: 'Kode dan data milikmu', d: 'Serah terima lengkap dengan panduan.' },
    ],
  },
  en: {
    eyebrow: 'Kuon Studio · Jakarta',
    title: 'From a customer message to a recorded order.',
    body:
      'We build AI agents that log orders, find answers and draft replies in the apps your team uses. Your staff review each reply before it goes out.',
    primary: 'Discuss a project on WhatsApp',
    primaryText: 'Hi Kuon Studio, I would like to discuss an AI agent project for my business.',
    secondary: 'Try Kuon AI',
    secondaryHref: '#kuon',
    points: [
      { accent: '#d97757', t: '2-week pilot', d: 'Fixed price once the scope is agreed.' },
      { accent: '#6a9bcc', t: 'Your staff approve', d: 'The agent prepares, your team decides.' },
      { accent: '#788c5d', t: 'You own the code and data', d: 'Handover includes code and a guide.' },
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
