import { useCopy } from '@/lib/i18n';

const ACCENTS = ['#d97757', '#6a9bcc', '#788c5d'];

const COPY = {
  id: {
    eyebrow: 'Layanan',
    title: 'Enam alur kerja agentic',
    services: [
      { title: 'Chat & pesanan', summary: 'Membalas pelanggan, mencatat pesanan, mengirim konfirmasi — agen menyiapkan, staf menyetujui.', tag: 'WhatsApp · POS' },
      { title: 'Administrasi & keuangan', summary: 'Rekonsiliasi POS antar-outlet, tagihan, dan laporan tersusun tanpa diketik ulang.', tag: 'POS · ERP' },
      { title: 'Stok & operasional', summary: 'Memantau stok, jadwal cabang, retur, dan batas kredit — agen menandai yang perlu ditindak.', tag: 'ERP · POS' },
      { title: 'Penjualan B2B', summary: 'Merapikan daftar mitra dengan tier harga yang benar, lalu menyiapkan pesan tindak lanjut.', tag: 'CRM · WhatsApp' },
      { title: 'Dokumen & pengetahuan', summary: 'Menjawab dari SOP & katalogmu dengan sumbernya. Di luar dokumen, agen bilang tidak tahu.', tag: 'SOP · Katalog' },
      { title: 'Hubungan antar aplikasi', summary: 'Agen masuk ke POS, ERP, atau CRM yang sudah kamu pakai — tanpa mengganti sistem.', tag: 'POS · ERP · CRM' },
    ],
    note: 'Pekerjaanmu tidak ada di daftar? Ceritakan — kita cek bersama apakah bisa dibantu.',
  },
  en: {
    eyebrow: 'Services',
    title: 'Six agentic workflows',
    services: [
      { title: 'Chats & orders', summary: 'Answer customers, log orders, send confirmations — the agent prepares, staff approve.', tag: 'WhatsApp · POS' },
      { title: 'Admin & finance', summary: 'Cross-outlet POS reconciliation, invoices, and tidy reports — no retyping.', tag: 'POS · ERP' },
      { title: 'Stock & operations', summary: 'Track stock, branch schedules, returns, and credit limits — the agent flags what needs action.', tag: 'ERP · POS' },
      { title: 'B2B sales', summary: 'Tidy partner lists at the correct price tiers, then draft follow-up messages for review.', tag: 'CRM · WhatsApp' },
      { title: 'Documents & knowledge', summary: 'Answers from your SOPs & catalog with sources. Beyond the documents, the agent says it doesn’t know.', tag: 'SOPs · Catalog' },
      { title: 'Connecting your apps', summary: 'Agents work inside the POS, ERP, or CRM you already use — no system replacement.', tag: 'POS · ERP · CRM' },
    ],
    note: 'Your job isn’t listed? Tell us — we’ll check together whether it can be helped.',
  },
};

const ServicesSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="services" className="py-16 md:py-24 bg-white border-y border-[#e8e6dc]">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] text-[#141413]">{c.title}</h2>

        <div className="mt-8 grid gap-x-12 border-t border-[#e8e6dc] md:grid-cols-2">
          {c.services.map((service, i) => (
            <article key={service.title} className="border-b border-[#e8e6dc] py-5">
              <h3 className="border-l-4 pl-3 font-display font-semibold text-lg" style={{ borderColor: ACCENTS[i % ACCENTS.length] }}>{service.title}</h3>
              <p className="mt-2 pl-4 text-[#141413]/70">{service.summary}</p>
              <p className="mt-2 pl-4">
                <span className="inline-block rounded-full bg-[#faf9f5] border border-[#e8e6dc] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#141413]/70">
                  {service.tag}
                </span>
              </p>
            </article>
          ))}
        </div>
        <p className="mt-6 text-[15px] text-[#141413]/60">{c.note}</p>
      </div>
    </section>
  );
};

export default ServicesSection;
