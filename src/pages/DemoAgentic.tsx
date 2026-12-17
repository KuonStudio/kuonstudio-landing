import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import AgenticShowcaseGallery from '@/components/AgenticShowcase';
import AgenticChatWorkspace from '@/components/AgenticChatWorkspace';
import AgenticWorkbench from '@/components/AgenticWorkbench';
import AgenticBlueprintView from '@/components/AgenticBlueprintView';
import { DEMO_META, HOME_META, useCopy, useLang } from '@/lib/i18n';
import { getBlueprintShowcase, getFileShowcase, getLiveShowcase } from '@/data/agenticShowcase';
import type { CaseId } from '@/lib/agenticChat';
import type { FileShowcaseId } from '@/data/agenticShowcase';

const COPY = {
  id: {
    skip: 'Langsung ke isi',
    backAll: '← Semua alur',
    backAllLabel: 'Kembali ke semua alur showcase',
    langLabel: 'Bahasa',
    liveBadge: 'Simulasi live',
    fileBadge: 'Pakai file sendiri',
    blueprintBadge: 'Blueprint alur',
  },
  en: {
    skip: 'Skip to content',
    backAll: '← All workflows',
    backAllLabel: 'Back to all showcase workflows',
    langLabel: 'Language',
    liveBadge: 'Live simulation',
    fileBadge: 'Use your own file',
    blueprintBadge: 'Workflow blueprint',
  },
};

function LangSwitch() {
  const { lang, setLang } = useLang();
  const c = useCopy(COPY);
  return (
    <div className="modes inline-flex shrink-0 font-display text-[0.82rem]" role="group" aria-label={c.langLabel}>
      {(['id', 'en'] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className="min-h-[34px] min-w-[2.1rem] px-2.5 py-1.5 uppercase"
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
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const caseParam = searchParams.get('case');
  const workbenchParam = searchParams.get('workbench');
  const blueprintParam = searchParams.get('blueprint');
  const liveItem = caseParam ? getLiveShowcase(caseParam) : undefined;
  const fileItem = !liveItem && workbenchParam ? getFileShowcase(workbenchParam) : undefined;
  const blueprintItem = !liveItem && !fileItem && blueprintParam ? getBlueprintShowcase(blueprintParam) : undefined;
  const focusItem = liveItem ?? fileItem ?? blueprintItem;

  useEffect(() => {
    const galleryTitle = DEMO_META[lang].title;
    document.title = focusItem ? `${focusItem.title[lang]} — ${galleryTitle}` : galleryTitle;
    document.querySelector('meta[name="description"]')?.setAttribute('content', DEMO_META[lang].description);
    return () => {
      document.title = HOME_META[lang].title;
      document.querySelector('meta[name="description"]')?.setAttribute('content', HOME_META[lang].description);
    };
  }, [focusItem, lang]);

  const syncLiveCase = (nextCase: CaseId) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('workbench');
        next.delete('blueprint');
        next.set('case', nextCase);
        return next;
      },
      { replace: true },
    );
  };

  const syncWorkbench = (nextWorkbench: FileShowcaseId | string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('case');
        next.delete('blueprint');
        next.set('workbench', nextWorkbench);
        return next;
      },
      { replace: true },
    );
  };

  if (!focusItem) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--paper)] text-[var(--ink)]">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-[var(--ink)] focus:px-4 focus:py-2 focus:text-[var(--card)]"
        >
          {c.skip}
        </a>
        <Navbar />
        <main id="main" tabIndex={-1} className="flex-1 pb-12 pt-[7.5rem] sm:pt-28 md:pt-32">
          <AgenticShowcaseGallery />
        </main>
        <Footer />
      </div>
    );
  }

  const focusTitle = focusItem.title[lang];
  const focusBadge = liveItem ? c.liveBadge : blueprintItem ? c.blueprintBadge : c.fileBadge;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[var(--paper)] text-[var(--ink)]">
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-[var(--ink)] focus:px-4 focus:py-2 focus:text-[var(--card)]"
      >
        {c.skip}
      </a>

      <header className="z-50 shrink-0 border-b border-[var(--line)] bg-[var(--paper)]">
        <div className="mx-auto flex h-14 w-full max-w-[1520px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Link
              to="/agentic-flow"
              data-testid="showcase-back"
              aria-label={c.backAllLabel}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--card)] px-3 py-1.5 font-display text-[13px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--burnt)] hover:text-[var(--burnt)]"
            >
              {c.backAll}
            </Link>
            <span className="hidden h-4 w-px shrink-0 bg-[var(--line)] sm:block" aria-hidden="true" />
            <p
              data-testid="showcase-active-title"
              className="min-w-0 truncate font-display text-[14px] font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-[15px]"
            >
              {focusTitle}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <span
              className={`hidden items-center rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold leading-none sm:inline-flex ${
                liveItem
                  ? 'bg-[var(--success-soft)] text-[var(--success)]'
                  : blueprintItem
                    ? 'border border-[var(--line)] bg-[var(--tint)] text-[var(--burnt)]'
                    : 'bg-[var(--warn-soft)] text-[var(--warn)]'
              }`}
            >
              {focusBadge}
            </span>
            <LangSwitch />
          </div>
        </div>
      </header>

      <main id="workspace-main" tabIndex={-1} className="flex min-h-0 flex-1 flex-col">
        {liveItem ? (
          <section aria-label={focusTitle} className="min-h-0 flex-1">
            <div className="mx-auto h-full w-full max-w-[1520px] px-0 py-0 sm:px-3 sm:py-2">
              <AgenticChatWorkspace
                focused
                initialCaseId={liveItem.id}
                onCaseChange={syncLiveCase}
                onShowOtherCases={() => navigate('/agentic-flow')}
              />
            </div>
          </section>
        ) : blueprintItem ? (
          <section aria-label={focusTitle} className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-7">
            <AgenticBlueprintView item={blueprintItem} />
          </section>
        ) : (
          <section aria-label={focusTitle} className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-7">
            <div className="mx-auto w-full max-w-5xl">
              <AgenticWorkbench
                focused
                initialScenarioId={fileItem!.id}
                onScenarioChange={syncWorkbench}
              />
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default DemoAgentic;
