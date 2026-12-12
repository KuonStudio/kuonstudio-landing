import { Link, useLocation } from 'react-router-dom';
import { useLang, useCopy } from '@/lib/i18n';

const COPY = {
  id: {
    cta: 'Kontak',
    cases: 'Riset Kasus',
    casesShort: 'Kasus',
    langLabel: 'Bahasa',
    links: [
      { label: 'Layanan', href: '#layanan' },
      { label: 'Contoh alur', href: '#contoh' },
      { label: 'Kalkulator', href: '#kalkulator-roi' },
      { label: 'Paket', href: '#paket' },
      { label: 'Karya', href: '#work' },
    ],
  },
  en: {
    cta: 'Contact',
    cases: 'Cases',
    casesShort: 'Cases',
    langLabel: 'Language',
    links: [
      { label: 'Services', href: '#layanan' },
      { label: 'Example flow', href: '#contoh' },
      { label: 'Calculator', href: '#kalkulator-roi' },
      { label: 'Packages', href: '#paket' },
      { label: 'Work', href: '#work' },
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
  const contactTo = isHome ? '#contact' : '/#contact';

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-[#e2e8f0] bg-[#f8fafc]/95 backdrop-blur">
      <div className="wrap flex items-center justify-between gap-3 py-4">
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
          <span className="hidden items-center gap-4 xl:gap-5 lg:flex">
            {c.links.map((link) => (
              <a
                key={link.href}
                href={isHome ? link.href : `/${link.href}`}
                className="font-display text-sm font-semibold text-[#0f172a]/70 transition-colors hover:text-[#0f766e]"
              >
                {link.label}
              </a>
            ))}
          </span>
          <Link
            to="/kasus"
            aria-current={isCases ? 'page' : undefined}
            className={`font-display text-[13px] font-semibold transition-colors sm:text-sm ${
              isCases ? 'text-[#0f766e]' : 'text-[#0f172a]/70 hover:text-[#0f766e]'
            }`}
          >
            <span className="hidden sm:inline">{c.cases}</span>
            <span className="sm:hidden">{c.casesShort}</span>
          </Link>
          <LangSwitch />
          <a href={contactTo} className="btn-primary !px-4 !py-2 !text-sm">
            {c.cta}
          </a>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
