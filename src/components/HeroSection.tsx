import { useCopy } from '@/lib/i18n';
import { waLink } from '@/lib/contact';

const COPY = {
  id: {
    eyebrow: 'Kuon Studio · Studio AI Engineering · Jakarta',
    title: 'Kami bangun dan latih AI khusus untuk perusahaanmu.',
    body: 'AI yang hafal SOP, harga, dan data kantormu — tersambung ke WhatsApp, POS, dan ERP, dengan staf tetap memegang persetujuan.',
    primary: 'Diskusi lewat WhatsApp',
    primaryText: 'Halo Kuon Studio, saya ingin diskusi soal pasang AI di operasional perusahaan kami.',
    secondary: 'Coba demo',
    cardTitle: 'Yang kami kerjakan',
    items: [
      { n: '01', t: 'Bangun agen AI operasional', d: 'Balas chat, proses order, rekap kas POS, atau cek stok otomatis.' },
      { n: '02', t: 'Latih pakai data & SOP kamu', d: 'AI ikut aturan kantormu sendiri, bukan jawaban umum yang asal nebak.' },
      { n: '03', t: 'Pasang privat di servermu', d: 'Diuji akurasinya dulu sebelum dipakai tim. Data tetap milikmu.' },
    ],
  },
  en: {
    eyebrow: 'Kuon Studio · AI Engineering Studio · Jakarta',
    title: 'We build and train custom AI for your company.',
    body: 'AI that knows your SOPs, pricing, and internal data — wired into your WhatsApp, POS, and ERP, with staff approving key actions.',
    primary: 'Chat on WhatsApp',
    primaryText: 'Hi Kuon Studio, I would like to discuss building AI for our company operations.',
    secondary: 'Try the demo',
    cardTitle: 'What we build for you',
    items: [
      { n: '01', t: 'Operational AI agents', d: 'Handle chats, orders, POS reconciliation, and stock checks.' },
      { n: '02', t: 'Trained on your SOPs & data', d: 'Follows your company rules instead of guessing like generic chat.' },
      { n: '03', t: 'Private on your server', d: 'Tested on your real cases before go-live. Your data stays yours.' },
    ],
  },
};

const ACCENTS = ['#d97757', '#6a9bcc', '#788c5d'];

const HeroSection = () => {
  const c = useCopy(COPY);
  return (
    <section className="pt-28 md:pt-36 pb-12 md:pb-20 border-b border-[#e8e6dc]">
      <div className="wrap grid items-center gap-10 lg:grid-cols-[3fr_2fr] lg:gap-14">
        <div className="max-w-2xl">
          <p className="eyebrow">{c.eyebrow}</p>
          <h1 className="mt-4 font-display font-bold text-[clamp(2.25rem,5vw,3.75rem)] text-[#141413]">
            {c.title}
          </h1>
          <p className="mt-5 text-lg text-[#141413]/75">{c.body}</p>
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
              {c.secondary} &darr;
            </a>
          </div>
        </div>

        <div className="card-studio !p-6">
          <p className="font-display text-xs font-semibold uppercase tracking-wide text-[#141413]/55">
            {c.cardTitle}
          </p>
          <ol className="mt-4 space-y-4">
            {c.items.map((item, i) => (
              <li key={item.n} className="flex gap-3.5 border-b border-[#e8e6dc] pb-4 last:border-b-0 last:pb-0">
                <span
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold text-white mt-0.5"
                  style={{ background: ACCENTS[i] }}
                  aria-hidden="true"
                >
                  {item.n}
                </span>
                <div>
                  <p className="font-display font-semibold text-[15px] text-[#141413]">{item.t}</p>
                  <p className="mt-0.5 text-sm text-[#141413]/65">{item.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
