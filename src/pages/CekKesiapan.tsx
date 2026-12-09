import Navbar from '@/components/Navbar';
import ReadinessQuiz from '@/components/ReadinessQuiz';
import Footer from '@/components/Footer';

const CekKesiapan = () => (
  <div className="relative min-h-screen bg-[#faf9f5] text-[#141413] pt-24">
    <Navbar />
    <main>
      <ReadinessQuiz standalone />
    </main>
    <Footer />
  </div>
);

export default CekKesiapan;
