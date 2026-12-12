import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'id' | 'en';

const KEY = 'kuon_lang';

export const HOME_META: Record<Lang, { title: string; description: string }> = {
  id: {
    title: 'Kuon Studio — Agentic AI Engineering & Integration Studio',
    description:
      'Studio AI engineering di Jakarta: Document Intelligence, Business Agents, dan Private AI terintegrasi ERP/POS. Staf tetap menyetujui, hasil diukur dari jam yang dihemat.',
  },
  en: {
    title: 'Kuon Studio — Agentic AI Engineering & Integration Studio',
    description:
      'AI engineering studio in Jakarta: Document Intelligence, Business Agents, and Private AI integrated with your ERP/POS. Staff hold approval; results are measured in hours saved.',
  },
};

/** Per-route meta for /mulai (same pattern as HOME_META; LangProvider only owns '/'). */
export const START_META: Record<Lang, { title: string; description: string }> = {
  id: {
    title: 'Panduan Mulai — Kuon Studio',
    description:
      'Cara mulai memakai Kuon 1: alur implementasi hari pertama sampai uji 2 minggu, checklist persiapan bisnis, dan opsi lokasi server privat.',
  },
  en: {
    title: 'Getting Started — Kuon Studio',
    description:
      'How to start with Kuon 1: implementation flow from day one to a 2-week pilot, business readiness checklist, and private server options.',
  },
};

/** ?lang=en wins, then the saved choice; Indonesian by default. */
function initialLang(): Lang {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'en' || q === 'id') return q;
    const saved = localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'id') return saved;
  } catch {
    /* storage can be blocked; fall through */
  }
  return 'id';
}

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'id', setLang: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    // Per-route pages (/kasus, /kasus/:slug) set their own title/meta; the
    // provider only owns the homepage title so it never overwrites them.
    const onHome = typeof window === 'undefined' || window.location.pathname === '/';
    if (onHome) {
      document.title = HOME_META[lang].title;
      document.querySelector('meta[name="description"]')?.setAttribute('content', HOME_META[lang].description);
    }
    try {
      localStorage.setItem(KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}

/** Pick the copy for the current language: const c = useCopy(COPY). */
export function useCopy<T>(copy: Record<Lang, T>): T {
  return copy[useLang().lang];
}
