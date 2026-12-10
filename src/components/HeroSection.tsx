import { useCopy } from '@/lib/i18n';
import KuonHeroChat from '@/components/KuonHeroChat';

const COPY = {
  id: {
    title: 'Asisten AI privat untuk operasional bisnis.',
    subline: 'Coba Kuon 1 langsung di bawah — asisten AI ringkas dengan verifikasi jawaban dan pencarian web.',
    trust: 'Privat di servermu · Aksi penting menunggu ACC staf · Data dan kode milikmu',
  },
  en: {
    title: 'Private AI assistants for business operations.',
    subline: 'Try Kuon 1 right below — a compact AI assistant with answer verification and web search.',
    trust: 'Private on your server · Important actions wait for staff approval · Your data and code stay yours',
  },
};

const HeroSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="demo" className="flex min-h-[82vh] items-center border-b border-[#e8e6dc] pt-28 pb-16 md:pt-32 md:pb-20 scroll-mt-20">
      <div className="wrap w-full text-center">
        <h1 className="mx-auto max-w-2xl font-display font-bold text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.12] text-[#141413]">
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
