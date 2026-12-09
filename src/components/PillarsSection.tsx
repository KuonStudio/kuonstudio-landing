import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';

const COPY = {
  id: {
    eyebrow: 'Controlled Agentic AI',
    title: 'Cepat bekerja multi-langkah. Tetap berhenti di persetujuanmu.',
    pillars: [
      {
        accent: '#d97757',
        title: 'Dilatih aturan perusahaanmu',
        text: 'Agen belajar dari SOP, katalog, harga, dan data milikmu — terhubung ke POS, ERP, dan WhatsApp yang sudah dipakai.',
        proof: 'Jawaban memakai aturanmu sendiri, bukan tebakan umum.',
      },
      {
        accent: '#6a9bcc',
        title: 'Teruji akurasinya sebelum live',
        text: 'Diuji dengan kasus nyata perusahaanmu lewat rapor uji. Kamu lihat skornya dulu sebelum tim memakainya.',
        proof: 'Bentuk rapornya bisa kamu coba di demo di atas.',
      },
      {
        accent: '#788c5d',
        title: 'Privat & terkendali',
        text: 'Berjalan privat di servermu. Setiap aksi sensitif berhenti di persetujuan staf dan tercatat di audit log.',
        proof: 'Produksi read-only sampai ada ACC eksplisit.',
      },
    ],
    technical: 'Untuk CTO & Tim IT: lihat riset & benchmark',
  },
  en: {
    eyebrow: 'Controlled Agentic AI',
    title: 'Fast multi-step execution. Always stops for your approval.',
    pillars: [
      {
        accent: '#d97757',
        title: 'Trained on your company’s rules',
        text: 'Agents learn from your SOPs, catalog, pricing, and data — connected to the POS, ERP, and WhatsApp you already use.',
        proof: 'Answers use your own rules, not generic guesses.',
      },
      {
        accent: '#6a9bcc',
        title: 'Accuracy-tested before go-live',
        text: 'Tested on your real cases through an accuracy report card. You see the scores before your team uses it.',
        proof: 'Try the report-card format in the demo above.',
      },
      {
        accent: '#788c5d',
        title: 'Private & under your control',
        text: 'Runs privately on your server. Every sensitive action pauses for staff approval and lands in the audit log.',
        proof: 'Production stays read-only until an explicit approval.',
      },
    ],
    technical: 'For CTOs & IT teams: see research & benchmarks',
  },
};

const PillarsSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="pillars" className="py-16 md:py-24">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] text-[#141413] max-w-3xl">{c.title}</h2>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {c.pillars.map((p) => (
            <article key={p.title} className="card-studio">
              <div className="card-accent" style={{ background: p.accent }} aria-hidden="true" />
              <h3 className="font-display font-semibold text-xl text-[#141413]">{p.title}</h3>
              <p className="mt-3 text-[#141413]/70">{p.text}</p>
              <p className="mt-4 text-[15px] text-[#141413]/60 border-t border-[#e8e6dc] pt-3">{p.proof}</p>
            </article>
          ))}
        </div>

        <p className="mt-8">
          <Link to="/research" className="font-display font-semibold text-[#141413] hover:text-[#98482f] transition-colors">
            {c.technical} &rarr;
          </Link>
        </p>
      </div>
    </section>
  );
};

export default PillarsSection;
