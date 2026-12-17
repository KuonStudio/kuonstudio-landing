import { Link, useLocation } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';
import { EMAIL } from '@/lib/contact';

const COPY = {
  id: {
    base: '© 2026 Kuon Studio · Jakarta',
    services: 'Layanan',
    pricing: 'Harga',
    cases: 'Riset Kasus',
    start: 'Panduan Mulai',
    roi: 'Kalkulator ROI',
    demo: 'Agentic Flow by Kuon AI',
  },
  en: {
    base: '© 2026 Kuon Studio · Jakarta',
    services: 'Services',
    pricing: 'Pricing',
    cases: 'Cases',
    start: 'Get Started',
    roi: 'ROI Calculator',
    demo: 'Agentic Flow by Kuon AI',
  },
};

const Footer = () => {
  const c = useCopy(COPY);
  const isHome = useLocation().pathname === '/';
  const link = 'text-[var(--muted)] transition-colors hover:text-[var(--burnt)]';
  const anchor = (hash: string) => (isHome ? hash : `/${hash}`);
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--paper)]">
      <div className="wrap flex flex-col items-center justify-between gap-3 py-6 text-[0.92rem] tracking-[-0.022em] sm:flex-row">
        <p className="text-[var(--muted)]">
          <span className="font-display text-[1.05rem] font-bold leading-none tracking-[-0.048em] text-[var(--ink)]">
            Kuon Studio
          </span>{' '}
          <span aria-hidden="true"> ·</span> {c.base.replace('Kuon Studio · ', '')}
        </p>
        <nav className="flex flex-wrap justify-center gap-x-5 gap-y-1" aria-label="Footer">
          <a href={anchor('#layanan')} className={link}>{c.services}</a>
          <a href={anchor('#paket')} className={link}>{c.pricing}</a>
          <a href={anchor('#produk')} className={link}>Kuon 1</a>
          <a href={anchor('#kalkulator-roi')} className={link}>{c.roi}</a>
          <Link to="/agentic-flow" className={link}>{c.demo}</Link>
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
