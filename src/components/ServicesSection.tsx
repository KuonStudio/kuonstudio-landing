import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';

const ACCENTS = ['#d97757', '#6a9bcc', '#788c5d'];

const COPY = {
  id: {
    eyebrow: 'Layanan kami',
    title: 'Jasa bangun, latih, dan pasang AI di kantormu',
    body: 'Kami bukan aplikasi SaaS siap pakai. Kami membantu perusahaan yang punya tim, SOP, dan sistem sendiri agar pekerjaan rutin ditangani agen AI dengan aman.',
    core: [
      {
        title: '1. Agen AI untuk kerja harian',
        text: 'Kami buatkan agen yang membaca pesan, mengecek data di POS/ERP/spreadsheet, lalu menyiapkan draf aksi untuk disetujui staf.',
      },
      {
        title: '2. Pelatihan model dari data perusahaan',
        text: 'Kami latih AI menggunakan SOP, katalog, dan tabel harga milikmu — supaya jawabannya akurat dan berani bilang tidak tahu bila di luar dokumen.',
      },
      {
        title: '3. Pemasangan privat & uji akurasi',
        text: 'Dipasang di server atau akunmu tanpa ganti software lama. Sebelum dipakai tim, kami uji dulu akurasinya pakai kasus nyata kantormu.',
      },
    ],
    examplesTitle: 'Contoh pekerjaan yang sering kami kerjakan',
    examples: [
      { title: 'Order & CS WhatsApp', desc: 'Baca pesanan, cek stok & batas kredit, siapkan draf konfirmasi.', tag: 'WhatsApp · POS' },
      { title: 'Rekonsiliasi & keuangan', desc: 'Cocokkan penjualan antar-outlet, tandai promo tidak sah atau selisih kas.', tag: 'POS · ERP' },
      { title: 'Tanya SOP & katalog', desc: 'Jawab aturan retur, garansi, dan harga lengkap dengan pasal sumbernya.', tag: 'SOP · PDF' },
      { title: 'Tindak lanjut sales B2B', desc: 'Rapikan daftar mitra, pakai tier diskon yang benar, buat draf follow-up.', tag: 'CRM · Sheets' },
    ],
    ctoLink: 'Untuk CTO & tim IT: lihat riset, model, dan hasil benchmark',
  },
  en: {
    eyebrow: 'Services',
    title: 'We build, train, and deploy AI inside your company',
    body: 'We are not an off-the-shelf SaaS. We help companies with existing teams, SOPs, and software hand off repetitive work to AI safely.',
    core: [
      {
        title: '1. AI agents for daily operations',
        text: 'We build agents that read messages, check your POS/ERP/spreadsheets, and prepare drafts for your staff to approve.',
      },
      {
        title: '2. Custom training on your data',
        text: 'We train AI on your SOPs, product catalog, and price tables — so answers follow your rules and admit when something is not documented.',
      },
      {
        title: '3. Private deployment & accuracy check',
        text: 'Installed on your own server or cloud account without replacing existing tools. Tested on your real cases before your team uses it.',
      },
    ],
    examplesTitle: 'Common jobs we build for',
    examples: [
      { title: 'WhatsApp orders & CS', desc: 'Read orders, check stock & credit limits, draft replies for approval.', tag: 'WhatsApp · POS' },
      { title: 'POS & finance checks', desc: 'Match sales across outlets, flag invalid promos or cash differences.', tag: 'POS · ERP' },
      { title: 'SOP & catalog lookup', desc: 'Answer return, warranty, and pricing rules with source citations.', tag: 'SOP · PDF' },
      { title: 'B2B sales follow-up', desc: 'Clean partner lists, apply price tiers, draft follow-up messages.', tag: 'CRM · Sheets' },
    ],
    ctoLink: 'For CTOs & IT teams: see our research, model, and benchmarks',
  },
};

const ServicesSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="services" className="py-16 md:py-24">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.6rem)] text-[#141413] max-w-3xl">
          {c.title}
        </h2>
        <p className="mt-3 text-lg text-[#141413]/70">{c.body}</p>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-5">
          {c.core.map((item, i) => (
            <article key={item.title} className="card-studio !p-6">
              <div className="card-accent" style={{ background: ACCENTS[i] }} aria-hidden="true" />
              <h3 className="font-display font-semibold text-lg text-[#141413]">{item.title}</h3>
              <p className="mt-2.5 text-[15px] text-[#141413]/70">{item.text}</p>
            </article>
          ))}
        </div>

        <h3 className="mt-12 font-display font-semibold text-base text-[#141413]/65">{c.examplesTitle}</h3>
        <div className="mt-4 grid gap-x-10 border-t border-[#e8e6dc] md:grid-cols-2">
          {c.examples.map((ex) => (
            <div key={ex.title} className="flex items-start justify-between gap-4 border-b border-[#e8e6dc] py-4">
              <div>
                <p className="font-display font-semibold text-[15px] text-[#141413]">{ex.title}</p>
                <p className="mt-1 text-sm text-[#141413]/70">{ex.desc}</p>
              </div>
              <span className="shrink-0 rounded-full bg-white border border-[#e8e6dc] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#141413]/65">
                {ex.tag}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-7">
          <Link to="/research" className="font-display font-semibold text-[15px] text-[#141413] hover:text-[#98482f] transition-colors">
            {c.ctoLink} &rarr;
          </Link>
        </p>
      </div>
    </section>
  );
};

export default ServicesSection;
