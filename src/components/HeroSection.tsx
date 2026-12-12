import { useCopy } from '@/lib/i18n';
import { waLink } from '@/lib/contact';
import KuonHeroChat from '@/components/KuonHeroChat';

const COPY = {
  id: {
    eyebrow: 'Agentic AI Engineering & Integration Studio · Jakarta',
    title: 'Kami membangun AI yang bekerja, bukan sekadar bisa bicara.',
    subline:
      'Otomatisasi dokumen, back office, dan layanan pelanggan yang terhubung ke ERP/POS-mu — dipasang privat di servermu, diukur dari jam yang dihemat, dan staf tetap memegang persetujuan.',
    trust: 'Tanpa mengganti software lama · Aksi penting menunggu ACC staf · Data & kode tetap milik perusahaan',
    wa: 'Bahas proyekmu lewat WhatsApp',
    waText: 'Halo Kuon Studio, saya ingin membahas satu pekerjaan berulang di perusahaan kami untuk diotomasi dengan AI privat.',
    roi: 'Hitung potensi hemat waktu',
    example: 'Lihat contoh alur Procurement Agent ↓',
    tryKuon: 'atau coba Kuon 1 langsung di bawah',
  },
  en: {
    eyebrow: 'Agentic AI Engineering & Integration Studio · Jakarta',
    title: 'We build AI that works, not just talks.',
    subline:
      'Document, back-office, and customer-service automation connected to your ERP/POS — deployed privately on your server, measured in hours saved, with your staff holding approval.',
    trust: 'No legacy replacement · Important actions wait for staff approval · Your data & code stay yours',
    wa: 'Discuss your project on WhatsApp',
    waText: 'Hi Kuon Studio, I would like to discuss one repetitive job at our company to automate with private AI.',
    roi: 'Estimate your time saving',
    example: 'See the Procurement Agent example flow ↓',
    tryKuon: 'or try Kuon 1 right below',
  },
};

const HeroSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="demo" className="flex min-h-[82vh] items-center border-b border-[#e2e8f0] pt-28 pb-16 md:pt-32 md:pb-20 scroll-mt-20">
      <div className="wrap w-full text-center">
        <p className="eyebrow">{c.eyebrow}</p>
        <h1 className="mx-auto mt-4 max-w-3xl font-display font-bold text-[clamp(2rem,4.5vw,3.4rem)] leading-[1.12] text-[#0f172a]">
          {c.title}
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#0f172a]/70">{c.subline}</p>
        <p className="mx-auto mt-4 max-w-xl text-sm font-medium text-[#0f172a]/55">{c.trust}</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a href={waLink(c.waText)} target="_blank" rel="noopener noreferrer" className="btn-primary">
            {c.wa}
          </a>
          <a href="#kalkulator-roi" className="btn-secondary">
            {c.roi}
          </a>
        </div>
        <p className="mt-4">
          <a
            href="#contoh"
            className="font-display text-sm font-semibold text-[#0f766e] transition-colors hover:text-[#0f172a]"
          >
            {c.example}
          </a>
        </p>
        <p className="mt-10 font-display text-xs font-semibold uppercase tracking-wide text-[#0f172a]/45">{c.tryKuon}</p>
        <div className="mt-3">
          <KuonHeroChat />
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
