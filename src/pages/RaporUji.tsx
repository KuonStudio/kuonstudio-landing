import Navbar from '@/components/Navbar';
import RaporUjiDemo from '@/components/RaporUjiDemo';
import Footer from '@/components/Footer';
import WhatsAppFloat from '@/components/WhatsAppFloat';
import { LangProvider } from '@/lib/i18n';

const RaporUji = () => (
  <LangProvider>
    <div className="relative min-h-screen bg-[#faf9f5] text-[#141413]">
      <Navbar />
      <main>
        <RaporUjiDemo standalone />
      </main>
      <Footer />
      <WhatsAppFloat />
    </div>
  </LangProvider>
);

export default RaporUji;
