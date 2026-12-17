import Navbar from '@/components/Navbar';
import HeroSection from '@/components/HeroSection';
import { ServicesSection, PackagesSection, ProcessSection } from '@/components/StudioSections';
import AgentFlowDemo from '@/components/AgentFlowDemo';
import RoiCalculator from '@/components/RoiCalculator';
import CasesPreviewSection from '@/components/CasesPreviewSection';
import ProdukSection from '@/components/WorkSection';
import ContactSection from '@/components/ContactSection';
import Footer from '@/components/Footer';
import { useCopy } from '@/lib/i18n';

const SKIP = { id: 'Langsung ke isi', en: 'Skip to content' };

const Index = () => {
  const skip = useCopy(SKIP);
  return (
    <div id="top" className="relative min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[60] focus:bg-[var(--ink)] focus:text-[var(--card)] focus:px-4 focus:py-2 focus:rounded-full"
      >
        {skip}
      </a>

      <Navbar />

      <main id="main" tabIndex={-1}>
        <HeroSection />
        <AgentFlowDemo />
        <ServicesSection />
        <PackagesSection />
        <RoiCalculator />
        <ProcessSection />
        <ProdukSection />
        <CasesPreviewSection />
        <ContactSection />
      </main>

      <Footer />
    </div>
  );
};

export default Index;
