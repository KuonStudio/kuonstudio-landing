import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'id' | 'en';

const KEY = 'kuon_lang';

const META: Record<Lang, { title: string; description: string }> = {
  id: {
    title: 'Kuon Studio — Jasa bangun & latih AI khusus perusahaan',
    description:
      'Studio AI engineering di Jakarta. Kami membangun, melatih, dan memasang agen AI khusus dari SOP dan data kantormu, tersambung ke WhatsApp, POS, dan ERP.',
  },
  en: {
    title: 'Kuon Studio — Custom AI engineering for companies',
    description:
      'AI engineering studio in Jakarta. We build, train, and deploy custom AI agents on your SOPs and data, connected to your WhatsApp, POS, and ERP.',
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
    document.title = META[lang].title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', META[lang].description);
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
