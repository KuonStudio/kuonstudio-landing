import { useCopy } from '@/lib/i18n';

const ACCENTS = ['#d97757', '#6a9bcc', '#788c5d'];

const COPY = {
  id: {
    eyebrow: 'Layanan',
    title: 'Tiga tugas yang bisa agen bantu',
    services: [
      {
        title: 'Catat pesanan',
        summary: 'Agen menyiapkan balasan dan rekap harian dari pesanan masuk. Stafmu memeriksa hasilnya.',
      },
      {
        title: 'Cari jawaban di dokumen',
        summary: 'Tanya-jawab dari SOP, katalog, dan kontrak milikmu. Jawaban menunjuk dokumen sumbernya, dan bilang “tidak tahu” kalau jawabannya tidak ada.',
      },
      {
        title: 'Hubungkan aplikasi',
        summary: 'Kami menghubungkan aplikasi yang timmu pakai. Sebelum mulai, kami menghitung perkiraan biaya AI per bulan.',
      },
    ],
    note: 'Setiap proyek selesai dengan kode, dokumentasi, dan sesi serah terima.',
  },
  en: {
    eyebrow: 'Services',
    title: 'Which tasks can we help with?',
    services: [
      {
        title: 'Record incoming orders',
        summary: 'An agent that logs orders, drafts replies, and writes the daily recap, with your staff approving every action.',
      },
      {
        title: 'Find answers in documents',
        summary: 'Questions answered from your own SOPs, catalog, and contracts. Answers point to the source document and say “I don’t know” when the answer is not there.',
      },
      {
        title: 'Connect your apps',
        summary: 'Your system stays. We audit which parts are worth automating, connect through your APIs, and estimate the monthly AI cost before we build.',
      },
    ],
    note: 'Every project ends with code, docs, and a handover session.',
  },
};

const ServicesSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="services" className="py-16 md:py-24">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] text-[#141413]">{c.title}</h2>

        <div className="mt-8 divide-y divide-[#e8e6dc] border-y border-[#e8e6dc]">
          {c.services.map((service, i) => (
            <article key={service.title} className="grid gap-2 py-5 md:grid-cols-[1fr_2fr] md:gap-8">
              <h3 className="border-l-4 pl-3 font-display font-semibold text-lg" style={{ borderColor: ACCENTS[i] }}>{service.title}</h3>
              <p className="text-[#141413]/70">{service.summary}</p>
            </article>
          ))}
        </div>
        <p className="mt-6 text-[15px] text-[#141413]/60">{c.note}</p>
      </div>
    </section>
  );
};

export default ServicesSection;
