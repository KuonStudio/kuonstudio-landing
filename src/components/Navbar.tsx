import { Link, useLocation } from 'react-router-dom';
import { useLang, useCopy } from '@/lib/i18n';

const COPY = {
  id: {
    cta: 'Kontak',
    cases: 'Use case',
    casesShort: 'Use case',
    demo: 'Showcase',
    demoShort: 'Showcase',
    langLabel: 'Bahasa',
    links: [
      { label: 'Cara kerja', href: '#contoh' },
      { label: 'Layanan', href: '#layanan' },
      { label: 'Harga', href: '#paket' },
    ],
  },
  en: {
    cta: 'Contact',
    cases: 'Use cases',
    casesShort: 'Use cases',
    demo: 'Showcase',
    demoShort: 'Showcase',
    langLabel: 'Language',
    links: [
      { label: 'How it works', href: '#contoh' },
      { label: 'Services', href: '#layanan' },
      { label: 'Pricing', href: '#paket' },
    ],
  },
};

const LangSwitch = () => {
  const { lang, setLang } = useLang();
  const c = useCopy(COPY);
  return (
    <div className="modes inline-flex font-display text-[0.82rem]" role="group" aria-label={c.langLabel}>
      {(['id', 'en'] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className="min-w-[2.1rem] px-2.5 py-1.5 uppercase"
        >
          {l}
        </button>
      ))}
    </div>
  );
};

const Navbar = () => {
  const location = useLocation();
  const c = useCopy(COPY);
  const isHome = location.pathname === '/';
  const isCases = location.pathname === '/kasus' || location.pathname.startsWith('/kasus/');
  const isDemo = location.pathname === '/agentic-flow' || location.pathname === '/case-by-case';
  const contactTo = isHome ? '#contact' : '/#contact';
  const anchor = (href: string) => (isHome ? href : `/${href}`);
  const linkCls =
    'font-display text-[0.92rem] font-[510] tracking-[-0.022em] transition-colors hover:text-[var(--burnt)]';
  const brandCls =
    'font-display text-xl font-bold leading-none tracking-[-0.048em] text-[var(--ink)] sm:text-[1.45rem]';

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-[var(--line)] bg-[var(--paper)]">
      <div className="wrap flex h-14 items-center justify-between gap-3 sm:h-[4.5rem]">
        {isHome ? (
          <a href="#top" className={brandCls}>
            Kuon Studio
          </a>
        ) : (
          <Link to="/" className={brandCls}>
            Kuon Studio
          </Link>
        )}

        <nav className="flex items-center gap-3 sm:gap-5" aria-label="Primary">
          <span className="hidden items-center gap-4 sm:flex lg:gap-5">
            {c.links.map((link) => (
              <a key={link.href} href={anchor(link.href)} className={linkCls}>
                {link.label}
              </a>
            ))}
          </span>
          <Link
            to="/kasus"
            aria-current={isCases ? 'page' : undefined}
            className={`hidden sm:inline ${linkCls} ${isCases ? 'text-[var(--burnt)]' : 'text-[var(--ink)]'}`}
          >
            {c.cases}
          </Link>
          <Link
            to="/agentic-flow"
            aria-current={isDemo ? 'page' : undefined}
            className={`hidden sm:inline ${linkCls} ${isDemo ? 'text-[var(--burnt)]' : 'text-[var(--ink)]'}`}
          >
            {c.demo}
          </Link>
          <LangSwitch />
          <a href={contactTo} className="btn-primary !px-4 !py-2 !text-sm">
            {c.cta}
          </a>
        </nav>
      </div>

      <nav className="border-t border-[var(--line)] bg-[var(--paper)] sm:hidden" aria-label="Primary">
        <div className="wrap flex flex-nowrap items-center justify-center gap-x-3.5 gap-y-1 py-1.5">
          {c.links.map((link) => (
            <a key={link.href} href={anchor(link.href)} className="whitespace-nowrap font-display text-[12.5px] font-[510] tracking-[-0.022em] text-[var(--ink)]">
              {link.label}
            </a>
          ))}
          <Link
            to="/kasus"
            aria-current={isCases ? 'page' : undefined}
            className={`whitespace-nowrap font-display text-[12.5px] font-[510] tracking-[-0.022em] ${isCases ? 'text-[var(--burnt)]' : 'text-[var(--ink)]'}`}
          >
            {c.casesShort}
          </Link>
          <Link
            to="/agentic-flow"
            aria-current={isDemo ? 'page' : undefined}
            className={`whitespace-nowrap font-display text-[12.5px] font-[510] tracking-[-0.022em] ${isDemo ? 'text-[var(--burnt)]' : 'text-[var(--ink)]'}`}
          >
            {c.demoShort}
          </Link>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
