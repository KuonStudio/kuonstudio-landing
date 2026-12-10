import { useCopy } from '@/lib/i18n';
import KuonHeroChat from '@/components/KuonHeroChat';

const COPY = {
  id: {
    eyebrow: 'Studio AI Engineering · Jakarta',
    title: 'Kami membangun sistem AI privat untuk operasional perusahaan.',
    subline:
      'Dari audit dokumen, keuangan, sampai integrasi ERP & POS — dipasang di servermu sendiri tanpa mengganti software lama. Uji salah satu mesin kami, Kuon 1, langsung di bawah.',
    trust: 'Server privat milikmu · Aksi penting menunggu ACC staf · Data & kode tetap milik perusahaan',
  },
  en: {
    eyebrow: 'AI Engineering Studio · Jakarta',
    title: 'We build private AI systems for company operations.',
    subline:
      'From document audits and finance to ERP & POS integration — deployed on your own servers without replacing legacy software. Try our flagship engine, Kuon 1, right below.',
    trust: 'Your private server · Critical actions wait for staff approval · Your data & code stay yours',
  },
};

const HeroSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="demo" className="flex min-h-[82vh] items-center border-b border-[#e8e6dc] pt-28 pb-16 md:pt-32 md:pb-20 scroll-mt-20">
      <div className="wrap w-full text-center">
        <p className="eyebrow">{c.eyebrow}</p>
        <h1 className="mx-auto mt-4 max-w-2xl font-display font-bold text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.12] text-[#141413]">
          {c.title}
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-[#141413]/70">{c.subline}</p>
        <p className="mx-auto mt-4 max-w-xl text-sm font-medium text-[#141413]/55">{c.trust}</p>
        <div className="mt-10">
          <KuonHeroChat />
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
