import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, FlaskConical } from 'lucide-react';
import Footer from '@/components/Footer';
import AgenticWorkbench from '@/components/AgenticWorkbench';
import AgenticChatWorkspace from '@/components/AgenticChatWorkspace';
import { DEMO_META, HOME_META, useCopy, useLang } from '@/lib/i18n';

const COPY = {
  id: {
    skip: 'Langsung ke ruang kerja demo',
    title: 'Agentic Flow by Kuon AI',
    cases: 'Riset kasus',
    contact: 'Kontak',
    langLabel: 'Bahasa',
    otherTitle: 'Pakai data sendiri & kasus lanjutan',
    otherLead: 'Sembilan ruang kerja di atas (Back-Office & Admin Chat) memakai data contoh SQLite. Di sini Anda bisa memakai berkas CSV/TXT/ICS/JSON sendiri lewat enam skenario simulasi lanjutan — dengan persetujuan dan unduhan yang sama.',
    otherShow: 'Buka enam skenario',
    otherHide: 'Sembunyikan',
  },
  en: {
    skip: 'Skip to the demo workspace',
    title: 'Agentic Flow by Kuon AI',
    cases: 'Case research',
    contact: 'Contact',
    langLabel: 'Language',
    otherTitle: 'Use your own data & advanced cases',
    otherLead: 'The nine workspaces above (Back-Office & Customer Chat) use SQLite sample data. Here you can bring your own CSV/TXT/ICS/JSON files into the six advanced simulation scenarios — with the same approvals and downloads.',
    otherShow: 'Open the six scenarios',
    otherHide: 'Hide',
  },
};

function LangSwitch() {
  const { lang, setLang } = useLang();
  const c = useCopy(COPY);
  return (
    <div className="inline-flex rounded-full border border-[#cbd5e1] bg-white p-0.5 text-xs font-bold" role="group" aria-label={c.langLabel}>
      {(['id', 'en'] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`inline-flex min-h-[40px] min-w-[2.5rem] items-center justify-center rounded-full px-2.5 py-1.5 uppercase transition-colors ${lang === l ? 'bg-[#0f172a] text-[#f8fafc]' : 'text-[#0f172a]/70 hover:text-[#0f766e]'}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

const DemoAgentic = () => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const [showOther, setShowOther] = useState(false);

  useEffect(() => {
    document.title = DEMO_META[lang].title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', DEMO_META[lang].description);
    return () => {
      document.title = HOME_META[lang].title;
      document.querySelector('meta[name="description"]')?.setAttribute('content', HOME_META[lang].description);
    };
  }, [lang]);

  const showOtherCases = () => {
    setShowOther(true);
    window.setTimeout(() => {
      document.getElementById('kasus-lain')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#f6f4ef] text-[#0f172a]">
      <a
        href="#demo-workspace"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-[#0f172a] focus:px-4 focus:py-2 focus:text-[#f8fafc]"
      >
        {c.skip}
      </a>

      <header className="sticky top-0 z-50 border-b border-[#e7e2d9] bg-[#f8fafc]/95 backdrop-blur">
        <div className="mx-auto flex h-[52px] w-full max-w-[1440px] items-center justify-between gap-2 px-3 sm:h-14 sm:gap-3 sm:px-5">
          <Link to="/" className="flex min-h-[40px] min-w-0 items-center gap-2 font-display text-sm font-bold tracking-tight text-[#0f172a] sm:text-base">
            <span className="truncate">Kuon Studio</span>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#0f766e] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white sm:px-2 sm:text-[11px]">
              Agentic Flow
            </span>
          </Link>
          <nav className="flex shrink-0 items-center gap-2 sm:gap-5" aria-label="Primary">
            <Link to="/kasus" className="hidden font-display text-sm font-semibold text-[#0f172a]/80 transition-colors hover:text-[#0f766e] sm:inline">
              {c.cases}
            </Link>
            <a href="/#contact" className="hidden font-display text-sm font-semibold text-[#0f172a]/80 transition-colors hover:text-[#0f766e] sm:inline">
              {c.contact}
            </a>
            <button type="button" onClick={showOtherCases} className="inline-flex min-h-[40px] items-center gap-1 font-display text-[11px] font-semibold text-[#0f766e] underline-offset-2 hover:underline sm:min-h-0 sm:text-sm">
              <FlaskConical size={15} aria-hidden="true" className="hidden md:inline" />
              <span className="hidden md:inline">{c.otherTitle}</span>
              <span className="md:hidden">{lang === 'id' ? 'Kasus lain' : 'More cases'}</span>
            </button>
            <LangSwitch />
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">{c.title}</h1>
        <section id="demo-workspace" aria-label={c.title} className="h-[calc(100dvh-52px)] w-full min-h-0 sm:h-[calc(100dvh-56px)] sm:min-h-[480px]">
          <div className="mx-auto h-full w-full max-w-[1440px] px-0 py-0 sm:px-5 sm:py-4">
            <AgenticChatWorkspace onShowOtherCases={showOtherCases} />
          </div>
        </section>

        <section id="kasus-lain" aria-labelledby="kasus-lain-title" className="scroll-mt-[52px] border-t border-[#e7e2d9] bg-[#f8fafc] pb-[calc(4rem+env(safe-area-inset-bottom))] pt-8 sm:scroll-mt-14 sm:pt-10">
          <div className="wrap">
            <h2 id="kasus-lain-title" className="mt-2 text-2xl font-bold leading-tight">{c.otherTitle}</h2>
            <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-[#0f172a]/75">{c.otherLead}</p>
            <button
              type="button"
              data-testid="toggle-other-cases"
              aria-expanded={showOther}
              onClick={() => setShowOther((v) => !v)}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#0f766e] bg-white px-4 py-2.5 text-sm font-bold text-[#0f766e] transition-colors hover:bg-teal-50"
            >
              {showOther ? c.otherHide : c.otherShow}
              <ChevronDown size={16} aria-hidden="true" className={showOther ? 'rotate-180' : ''} />
            </button>
            {showOther && (
              <div className="mt-6">
                <AgenticWorkbench />
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default DemoAgentic;
