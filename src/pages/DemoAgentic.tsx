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
    otherTitle: 'Pakai file sendiri & kasus lain',
    otherLead: 'Di atas ada lima belas contoh pekerjaan dengan data contoh. Di bagian ini Anda bisa memakai file sendiri (file Excel/CSV, catatan chat, jadwal, atau teks panduan) untuk enam contoh lanjutan — tetap dengan persetujuan Anda sebelum apa pun dipakai.',
    otherShow: 'Lihat kasus lain',
    otherHide: 'Sembunyikan',
  },
  en: {
    skip: 'Skip to the demo workspace',
    title: 'Agentic Flow by Kuon AI',
    cases: 'Case research',
    contact: 'Contact',
    langLabel: 'Language',
    otherTitle: 'Use your own file & other cases',
    otherLead: 'Above are fifteen sample jobs using sample data. Here you can use your own file (Excel/CSV file, chat notes, a schedule, or guide text) for six more examples — always with your approval before anything is used.',
    otherShow: 'See other cases',
    otherHide: 'Hide',
  },
};

function LangSwitch() {
  const { lang, setLang } = useLang();
  const c = useCopy(COPY);
  return (
    <div className="modes inline-flex text-sm" role="group" aria-label={c.langLabel}>
      {(['id', 'en'] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className="inline-flex min-h-[34px] min-w-[2.2rem] items-center justify-center px-2.5 py-1 uppercase sm:min-h-[38px] sm:min-w-[2.4rem]"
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
    <div className="flex min-h-dvh flex-col bg-[var(--paper)] text-[var(--ink)]">
      <a
        href="#demo-workspace"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-[var(--ink)] focus:px-4 focus:py-2 focus:text-[var(--card)]"
      >
        {c.skip}
      </a>

      <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--paper)]">
        <div className="mx-auto flex h-[50px] w-full max-w-[1520px] items-center justify-between gap-2 px-3 sm:h-12 sm:gap-3 sm:px-4">
          <Link to="/" className="flex min-h-[40px] min-w-0 items-center gap-2 font-display text-sm font-bold tracking-tight text-[var(--ink)] sm:text-base">
            <span className="whitespace-nowrap">Kuon Studio</span>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--ink)] px-2 py-0.5 text-sm font-bold leading-none text-[var(--card)]">
              Agentic Flow
            </span>
          </Link>
          <nav className="flex shrink-0 items-center gap-2 sm:gap-5" aria-label="Primary">
            <Link to="/kasus" className="hidden font-display text-sm font-semibold text-[var(--muted)] transition-colors hover:text-[var(--burnt)] sm:inline">
              {c.cases}
            </Link>
            <a href="/#contact" className="hidden font-display text-sm font-semibold text-[var(--muted)] transition-colors hover:text-[var(--burnt)] sm:inline">
              {c.contact}
            </a>
            <button type="button" onClick={showOtherCases} className="hidden items-center gap-1 font-display text-sm font-semibold text-[var(--burnt)] underline-offset-2 hover:underline md:inline-flex">
              <FlaskConical size={15} aria-hidden="true" />
              <span>{c.otherTitle}</span>
            </button>
            <LangSwitch />
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">{c.title}</h1>
        <section id="demo-workspace" aria-label={c.title} className="h-[calc(100dvh-50px)] w-full min-h-0 sm:h-[calc(100dvh-48px)] sm:min-h-[520px]">
          <div className="mx-auto h-full w-full max-w-[1520px] px-0 py-0 sm:px-3 sm:py-2">
            <AgenticChatWorkspace onShowOtherCases={showOtherCases} />
          </div>
        </section>

        <section id="kasus-lain" aria-labelledby="kasus-lain-title" className="scroll-mt-[52px] border-t border-[var(--line)] bg-[var(--paper)] pb-[calc(4rem+env(safe-area-inset-bottom))] pt-8 sm:scroll-mt-14 sm:pt-10">
          <div className="wrap">
            <h2 id="kasus-lain-title" className="mt-2 text-2xl font-bold leading-tight">{c.otherTitle}</h2>
            <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-[var(--muted)]">{c.otherLead}</p>
            <button
              type="button"
              data-testid="toggle-other-cases"
              aria-expanded={showOther}
              onClick={() => setShowOther((v) => !v)}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--burnt)] bg-[var(--card)] px-4 py-2.5 text-sm font-bold text-[var(--burnt)] transition-colors hover:bg-[var(--tint)]"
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
