import { Link, useLocation } from 'react-router-dom';
import { useLang, useCopy } from '@/lib/i18n';

const COPY = {
  id: {
    cta: 'Kontak',
    cases: 'Riset kasus',
    casesShort: 'Kasus',
    demo: 'Case by Case',
    demoShort: 'Case by Case',
    langLabel: 'Bahasa',
    links: [
      { label: 'Cara kerja', href: '#contoh' },
      { label: 'Layanan', href: '#layanan' },
      { label: 'Harga', href: '#paket' },
    ],
  },
  en: {
    cta: 'Contact',
    cases: 'Cases',
    casesShort: 'Cases',
    demo: 'Case by Case',
    demoShort: 'Case by Case',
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
    <div
      className="inline-flex rounded-full border border-[#cbd5e1] p-0.5 font-display text-xs font-semibold"
      role="group"
      aria-label={c.langLabel}
    >
      {(['id', 'en'] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`min-w-[2rem] rounded-full px-2 py-1.5 uppercase transition-colors ${
            lang === l ? 'bg-[#0f172a] text-[#f8fafc]' : 'text-[#0f172a]/70 hover:text-[#0f172a]'
          }`}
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
  const isDemo = location.pathname === '/case-by-case' || location.pathname === '/demo-agentic';
  const contactTo = isHome ? '#contact' : '/#contact';
  const anchor = (href: string) => (isHome ? href : `/${href}`);
  const linkCls =
    'font-display text-sm font-semibold text-[#0f172a]/80 transition-colors hover:text-[#0f766e]';

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-[#e2e8f0] bg-[#f8fafc]/95 backdrop-blur">
      <div className="wrap flex items-center justify-between gap-3 py-3 sm:py-4">
        {isHome ? (
          <a href="#top" className="font-display text-base font-bold tracking-tight text-[#0f172a] sm:text-lg">
            Kuon Studio
          </a>
        ) : (
          <Link to="/" className="font-display text-base font-bold tracking-tight text-[#0f172a] sm:text-lg">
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
            className={`hidden font-display text-sm font-semibold transition-colors sm:inline ${
              isCases ? 'text-[#0f766e]' : 'text-[#0f172a]/80 hover:text-[#0f766e]'
            }`}
          >
            {c.cases}
          </Link>
          <Link
            to="/case-by-case"
            aria-current={isDemo ? 'page' : undefined}
            className={`hidden font-display text-sm font-semibold transition-colors sm:inline ${
              isDemo ? 'text-[#0f766e]' : 'text-[#0f172a]/80 hover:text-[#0f766e]'
            }`}
          >
            {c.demo}
          </Link>
          <LangSwitch />
          <a href={contactTo} className="btn-primary !px-4 !py-2 !text-sm">
            {c.cta}
          </a>
        </nav>
      </div>

      <nav className="border-t border-[#e2e8f0] sm:hidden" aria-label="Primary">
        <div className="wrap flex flex-wrap items-center justify-center gap-x-5 gap-y-1 py-2">
          {c.links.map((link) => (
            <a key={link.href} href={anchor(link.href)} className="font-display text-[13px] font-semibold text-[#0f172a]/80">
              {link.label}
            </a>
          ))}
          <Link
            to="/kasus"
            aria-current={isCases ? 'page' : undefined}
            className={`font-display text-[13px] font-semibold ${isCases ? 'text-[#0f766e]' : 'text-[#0f172a]/80'}`}
          >
            {c.casesShort}
          </Link>
          <Link
            to="/case-by-case"
            aria-current={isDemo ? 'page' : undefined}
            className={`font-display text-[13px] font-semibold ${isDemo ? 'text-[#0f766e]' : 'text-[#0f172a]/80'}`}
          >
            {c.demoShort}
          </Link>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
