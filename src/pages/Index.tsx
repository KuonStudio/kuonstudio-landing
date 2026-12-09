import Navbar from '@/components/Navbar';
import HeroSection from '@/components/HeroSection';
import ServicesSection from '@/components/ServicesSection';
import AgenticSandbox from '@/components/AgenticSandbox';
import PilotSection from '@/components/PilotSection';
import WorkSection from '@/components/WorkSection';
import AccessSection from '@/components/AccessSection';
import Footer from '@/components/Footer';
import WhatsAppFloat from '@/components/WhatsAppFloat';
import { useCopy } from '@/lib/i18n';

const SKIP = { id: 'Langsung ke isi', en: 'Skip to content' };

const Index = () => {
  const skip = useCopy(SKIP);
  return (
    <div id="top" className="relative min-h-screen bg-[#faf9f5] text-[#141413]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[60] focus:bg-[#141413] focus:text-[#faf9f5] focus:px-4 focus:py-2 focus:rounded-full"
      >
        {skip}
      </a>

      <Navbar />

      <main id="main" tabIndex={-1} className="[&>section[id]]:scroll-mt-20">
        <HeroSection />
        <ServicesSection />
        <AgenticSandbox />
        <PilotSection />
        <WorkSection />
        <AccessSection />
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
};

export default Index;
