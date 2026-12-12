import { Link, useLocation } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';
import { EMAIL } from '@/lib/contact';

const COPY = {
  id: { base: '© 2026 Kuon Studio · Jakarta', cases: 'Riset Kasus', start: 'Panduan Mulai', roi: 'Kalkulator ROI' },
  en: { base: '© 2026 Kuon Studio · Jakarta', cases: 'Cases', start: 'Get Started', roi: 'ROI Calculator' },
};

const Footer = () => {
  const c = useCopy(COPY);
  const isHome = useLocation().pathname === '/';
  const link = 'text-[#0f172a]/60 transition-colors hover:text-[#0f766e]';
  return (
    <footer className="border-t border-[#e2e8f0] bg-[#f8fafc]">
      <div className="wrap flex flex-col items-center justify-between gap-3 py-6 text-sm sm:flex-row">
        <p className="text-[#0f172a]/60">{c.base}</p>
        <nav className="flex flex-wrap justify-center gap-x-5 gap-y-1" aria-label="Footer">
          <a href={isHome ? '#top' : '/#top'} className={link}>Kuon 1</a>
          <a href={isHome ? '#kalkulator-roi' : '/#kalkulator-roi'} className={link}>{c.roi}</a>
          <Link to="/kasus" className={link}>{c.cases}</Link>
          <Link to="/mulai" className={link}>{c.start}</Link>
          <a href="https://selisik.kuonstudio.com" target="_blank" rel="noopener noreferrer" className={link}>Selisik</a>
          <a href={`mailto:${EMAIL}`} className={link}>Email</a>
          <a href="https://github.com/KuonStudio" target="_blank" rel="noopener noreferrer" className={link}>GitHub</a>
        </nav>
      </div>
    </footer>
  );
};

export default Footer;
