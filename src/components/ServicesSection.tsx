import { useCopy } from '@/lib/i18n';

const ACCENTS = ['#d97757', '#6a9bcc', '#788c5d'];

const COPY = {
  id: {
    eyebrow: 'Layanan',
    title: 'Pekerjaan yang bisa kami ambil alih',
    services: [
      { title: 'Chat dan pesanan', summary: 'Membalas pertanyaan, mencatat pesanan, dan mengirim konfirmasi dari WhatsApp, Instagram, atau formulir — untuk satu outlet sampai puluhan cabang.' },
      { title: 'Administrasi dan keuangan', summary: 'Input data, rekonsiliasi POS antar-outlet, tagihan, dan laporan bulanan tersusun tanpa diketik ulang.' },
      { title: 'Stok dan operasional', summary: 'Memantau stok dan jadwal antar-cabang, pengingat retur, dan batas kredit. Timmu langsung tahu apa yang perlu ditindak hari ini.' },
      { title: 'Penjualan', summary: 'Merapikan daftar calon pelanggan dan mitra, memakai tier harga distributor yang benar, lalu menyiapkan pesan tindak lanjut untuk diperiksa.' },
      { title: 'Dokumen dan pengetahuan', summary: 'Menjawab dari SOP, katalog, dan kontrak milikmu, lengkap dengan dokumen sumbernya. Di luar dokumen, AI mengaku tidak tahu.' },
      { title: 'Hubungan antar aplikasi', summary: 'AI masuk ke POS, ERP, atau CRM yang sudah kamu pakai. Kamu tidak perlu mengganti sistem.' },
    ],
    note: 'Pekerjaanmu tidak ada di daftar? Ceritakan, lalu kita cek bersama apakah bisa dibantu. Setiap proyek selesai dengan kode, dokumentasi, dan sesi serah terima.',
  },
  en: {
    eyebrow: 'Services',
    title: 'Work we can take off your plate',
    services: [
      { title: 'Chats and orders', summary: 'Answer questions, log orders, and send confirmations from WhatsApp, Instagram, or web forms — from one outlet to dozens of branches.' },
      { title: 'Admin and finance', summary: 'Data entry, cross-outlet POS reconciliation, invoices, and monthly reports put together without retyping.' },
      { title: 'Stock and operations', summary: 'Track stock and schedules across branches, return reminders, and credit limits. Your team sees what needs action today.' },
      { title: 'Sales', summary: 'Tidy the lead and partner list using the correct distributor price tiers, then draft follow-up messages for review.' },
      { title: 'Documents and knowledge', summary: 'Answer from your own SOPs, catalog, and contracts, with the source document attached. Beyond the documents, the AI says it does not know.' },
      { title: 'Connecting your apps', summary: 'AI works inside the POS, ERP, or CRM you already use. You do not need to replace your systems.' },
    ],
    note: 'Not on the list? Tell us about it and we will check together whether it can be helped. Every project ends with code, docs, and a handover session.',
  },
};

const ServicesSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="services" className="py-16 md:py-24">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] text-[#141413]">{c.title}</h2>

        <div className="mt-8 grid gap-x-12 border-t border-[#e8e6dc] md:grid-cols-2">
          {c.services.map((service, i) => (
            <article key={service.title} className="border-b border-[#e8e6dc] py-5">
              <h3 className="border-l-4 pl-3 font-display font-semibold text-lg" style={{ borderColor: ACCENTS[i % ACCENTS.length] }}>{service.title}</h3>
              <p className="mt-2 pl-4 text-[#141413]/70">{service.summary}</p>
            </article>
          ))}
        </div>
        <p className="mt-6 text-[15px] text-[#141413]/60">{c.note}</p>
      </div>
    </section>
  );
};

export default ServicesSection;
