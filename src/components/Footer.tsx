import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';
import { EMAIL } from '@/lib/contact';

const COPY = {
  id: {
    base: '© 2026 Kuon Studio · Jakarta',
    research: 'Research',
    demo: 'Demo agen AI',
    quiz: 'Cek kesiapan AI',
  },
  en: {
    base: '© 2026 Kuon Studio · Jakarta',
    research: 'Research',
    demo: 'AI agent demo',
    quiz: 'AI readiness check',
  },
};

const Footer = () => {
  const c = useCopy(COPY);
  const link = 'text-[#141413]/60 transition-colors hover:text-[#98482f]';
  return (
    <footer className="border-t border-[#e8e6dc] bg-[#faf9f5]">
      <div className="wrap flex flex-col items-center justify-between gap-3 py-6 text-sm sm:flex-row">
        <p className="text-[#141413]/60">{c.base}</p>
        <nav className="flex flex-wrap justify-center gap-x-5 gap-y-1" aria-label="Footer">
          <Link to="/kuon" className={link}>Kuon 1</Link>
          <Link to="/research" className={link}>{c.research}</Link>
          <Link to="/rapor-uji" className={link}>{c.demo}</Link>
          <Link to="/cek-kesiapan" className={link}>{c.quiz}</Link>
          <a href={`mailto:${EMAIL}`} className={link}>Email</a>
          <a href="https://github.com/KuonStudio" target="_blank" rel="noopener noreferrer" className={link}>GitHub</a>
        </nav>
      </div>
    </footer>
  );
};

export default Footer;
