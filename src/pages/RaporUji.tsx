import Navbar from '@/components/Navbar';
import AgenticSandbox from '@/components/AgenticSandbox';
import Footer from '@/components/Footer';
import WhatsAppFloat from '@/components/WhatsAppFloat';

const RaporUji = () => (
  <div className="relative min-h-screen bg-[#faf9f5] text-[#141413]">
    <Navbar />
    <main>
      <AgenticSandbox standalone />
    </main>
    <Footer />
    <WhatsAppFloat />
  </div>
);

export default RaporUji;
