import Navbar from "@/components/Navbar";
import KuonShowcaseSection from "@/components/KuonShowcaseSection";
import Footer from "@/components/Footer";
import WhatsAppFloat from "@/components/WhatsAppFloat";

const KuonPage = () => (
  <div className="relative min-h-screen bg-[#faf9f5] text-[#141413]">
    <Navbar />
    <main>
      <KuonShowcaseSection standalone />
    </main>
    <Footer />
    <WhatsAppFloat />
  </div>
);

export default KuonPage;
