import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';

const COPY = {
  id: {
    eyebrow: 'Kenapa bukan AI umum?',
    title: 'AI yang bekerja dengan aturan perusahaanmu',
    body: 'Chat AI umum pintar menjawab, tapi tidak tahu produk, harga, dan SOP perusahaanmu. Kami melatih dan menguji AI dengan bahan milikmu sendiri, lalu memasangnya di sistem yang sudah ada.',
    pillars: [
      {
        accent: '#d97757',
        title: 'AI yang Dilatih Khusus Cara Kerja Perusahaanmu',
        text: 'AI belajar dari katalog, SOP, dan istilah internal perusahaanmu. Jawabannya memakai produk dan aturanmu sendiri, bukan tebakan umum.',
        proof: 'Contoh: diskon Gold 18% dari tabel hargamu, bukan angka karangan.',
      },
      {
        accent: '#6a9bcc',
        title: 'Rapor Uji Akurasi Sebelum Dipakai Tim',
        text: 'Sebelum live, kami uji AI dengan kasus nyata perusahaanmu: pesanan, selisih kas, sampai pertanyaan SOP. Kamu lihat skornya dulu, bukan langsung percaya.',
        proof: 'Bentuk rapornya bisa kamu coba di demo Rapor Uji AI.',
        href: '#rapor-uji',
        hrefLabel: 'Coba demo Rapor Uji AI',
      },
      {
        accent: '#788c5d',
        title: 'AI Privat di Servermu, Tersambung ke Sistem yang Ada',
        text: 'Data perusahaan tetap di server atau akunmu. AI terhubung ke POS, ERP, dan CRM yang sudah dipakai, dan staf menyetujui aksi penting sebelum jalan.',
        proof: 'Tidak perlu ganti software. Mulai dari satu pekerjaan.',
      },
    ],
    technical: 'Untuk tim teknis & CTO: lihat riset, arsitektur, dan uji akurasi kami',
  },
  en: {
    eyebrow: 'Why not generic AI?',
    title: 'AI that works by your company’s rules',
    body: 'General chat AI answers well, but it does not know your products, prices, or SOPs. We train and test AI on your own material, then install it into the systems you already use.',
    pillars: [
      {
        accent: '#d97757',
        title: 'AI Trained on How Your Company Works',
        text: 'AI learns from your catalog, SOPs, and internal terms. Its answers use your own products and rules, not generic guesses.',
        proof: 'For example: a Gold discount of 18% from your price table, not an invented number.',
      },
      {
        accent: '#6a9bcc',
        title: 'An Accuracy Report Card Before Your Team Uses It',
        text: 'Before it goes live, we test the AI on real cases from your company: orders, cash differences, even SOP questions. You see the scores first — no need to just trust us.',
        proof: 'You can try the report card format in the AI Report Card demo.',
        href: '#rapor-uji',
        hrefLabel: 'Try the AI Report Card demo',
      },
      {
        accent: '#788c5d',
        title: 'Private AI on Your Server, Connected to Your Existing Systems',
        text: 'Company data stays on your server or in your accounts. AI connects to the POS, ERP, and CRM you already use, and staff approve important actions before they run.',
        proof: 'No need to replace software. Start with one job.',
      },
    ],
    technical: 'For technical teams & CTOs: see our research, architecture, and accuracy tests',
  },
};

const PillarsSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="pillars" className="py-16 md:py-24">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] text-[#141413] max-w-3xl">{c.title}</h2>
        <p className="mt-4 text-lg text-[#141413]/70">{c.body}</p>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {c.pillars.map((p) => (
            <article key={p.title} className="card-studio">
              <div className="card-accent" style={{ background: p.accent }} aria-hidden="true" />
              <h3 className="font-display font-semibold text-xl text-[#141413]">{p.title}</h3>
              <p className="mt-3 text-[#141413]/70">{p.text}</p>
              <p className="mt-4 text-[15px] text-[#141413]/60 border-t border-[#e8e6dc] pt-3">{p.proof}</p>
              {p.href && (
                <a href={p.href} className="mt-2 inline-flex font-display font-semibold text-[15px] text-[#98482f] hover:text-[#141413] transition-colors">
                  {p.hrefLabel} &rarr;
                </a>
              )}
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
