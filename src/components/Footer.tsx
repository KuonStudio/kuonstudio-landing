import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';
import { EMAIL, waLink } from '@/lib/contact';

const COPY = {
  id: {
    about: 'Studio AI engineering di Jakarta. Kami membangun, melatih, dan memasang AI khusus untuk operasional perusahaan.',
    wa: 'Halo Kuon Studio, saya mau tanya.',
    base: '© 2026 Kuon Studio. Jakarta, Indonesia.',
    promise: 'Kode, dokumentasi, dan serah terima di setiap proyek.',
    demo: 'Demo agen AI',
    research: 'Riset & Benchmark (CTO)',
    quiz: 'Cek kesiapan AI',
    kuon: 'Kuon 1',
  },
  en: {
    about: 'AI engineering studio in Jakarta. We build, train, and deploy custom AI for company operations.',
    wa: 'Hi Kuon Studio, I have a question.',
    base: '© 2026 Kuon Studio. Jakarta, Indonesia.',
    promise: 'Code, docs, and handover included in every project.',
    demo: 'AI agent demo',
    research: 'Research & Benchmarks (CTO)',
    quiz: 'AI readiness check',
    kuon: 'Kuon 1',
  },
};

const Footer = () => {
  const c = useCopy(COPY);
  const link = 'text-[#faf9f5]/80 hover:text-[#d97757] transition-colors';
  return (
    <footer className="bg-[#141413] text-[#faf9f5] py-12 md:py-14">
      <div className="wrap">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
          <div>
            <p className="font-display font-bold text-xl">Kuon Studio</p>
            <p className="mt-2 text-[#faf9f5]/70 max-w-md text-[15px]">{c.about}</p>
          </div>
          <nav className="grid grid-cols-2 gap-x-8 gap-y-2 text-[15px]" aria-label="Footer">
            <Link to="/rapor-uji" className={link}>{c.demo}</Link>
            <Link to="/research" className={link}>{c.research}</Link>
            <Link to="/cek-kesiapan" className={link}>{c.quiz}</Link>
            <Link to="/kuon" className={link}>{c.kuon}</Link>
            <a href={waLink(c.wa)} target="_blank" rel="noopener noreferrer" className={link}>WhatsApp</a>
            <a href={`mailto:${EMAIL}`} className={link}>Email</a>
            <a href="https://github.com/KuonStudio" target="_blank" rel="noopener noreferrer" className={link}>GitHub</a>
            <a href="https://linkedin.com/company/kuonstudio" target="_blank" rel="noopener noreferrer" className={link}>LinkedIn</a>
          </nav>
        </div>
        <div className="mt-8 pt-6 border-t border-[#faf9f5]/15 flex flex-col sm:flex-row justify-between gap-2 text-sm text-[#faf9f5]/60">
          <p>{c.base}</p>
          <p>{c.promise}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
