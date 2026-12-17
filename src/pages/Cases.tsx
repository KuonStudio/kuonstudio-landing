import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { HOME_META, useLang, useCopy } from '@/lib/i18n';
import { BUSINESS_CASES, SECTORS, sectorLabelFor, type SectorId } from '@/data/businessCases';
import { agenticFlowCasePath, sandboxCaseForSlug } from '@/lib/caseLinks';

const COPY = {
  id: {
    eyebrow: 'Use case',
    title: '12 use case agen AI untuk bisnis',
    lead: 'Pilih bidang atau cari tugas yang menyita waktu tim. Setiap use case memuat demo singkat, data yang dicek, dan batas ACC staf.',
    searchLabel: 'Cari berdasarkan masalah atau kata kunci',
    searchPlaceholder: 'Cari masalah, kata kunci, atau sektor…',
    allLabel: 'Semua',
    localAiBadge: 'AI Lokal · ACC',
    openCase: 'Buka use case →',
    simulate: 'Simulasi →',
    emptyTitle: 'Tidak ada use case yang cocok',
    emptyBody: 'Coba kata kunci lain, atau tampilkan semua sektor.',
    clearFilters: 'Tampilkan semua',
    ctaTitle: 'Bahas kebutuhan tim Anda',
    ctaBody: 'Coba satu alur dengan data contoh di showcase atau ceritakan pekerjaan rutin tim Anda kepada kami.',
    ctaShowcase: 'Coba showcase Agentic Flow →',
    ctaContact: 'Diskusikan kebutuhan tim',
    pageTitle: 'Use Case — Kuon Studio',
    pageDescription:
      'Pelajari 12 use case agen AI untuk layanan pelanggan, ritel, SDM, klinik, logistik, keuangan, dan pemeriksaan kontrak.',
  },
  en: {
    eyebrow: 'Use cases',
    title: '12 AI agent use cases for business',
    lead: 'Choose an industry or search for a task that takes up your team’s time. Every use case includes a short demo, the data checked, and the staff approval limit.',
    searchLabel: 'Search by problem or keyword',
    searchPlaceholder: 'Search a problem, keyword, or sector…',
    allLabel: 'All',
    localAiBadge: 'Local AI · ACC',
    openCase: 'Open use case →',
    simulate: 'Simulation →',
    emptyTitle: 'No matching use cases',
    emptyBody: 'Try another keyword, or show every sector.',
    clearFilters: 'Show all',
    ctaTitle: 'Talk about your team’s needs',
    ctaBody: 'Try a workflow with sample data in the showcase or tell us about your team’s daily work.',
    ctaShowcase: 'Try the Agentic Flow showcase →',
    ctaContact: 'Discuss your needs',
    pageTitle: 'Use Cases — Kuon Studio',
    pageDescription:
      'Explore 12 AI agent use cases for customer support, retail, HR, healthcare, logistics, accounting and contract review.',
  },
};

type SectorFilter = SectorId | 'all';

const Cases = () => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const [sectorFilter, setSectorFilter] = useState<SectorFilter>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    document.title = c.pageTitle;
    document.querySelector('meta[name="description"]')?.setAttribute('content', c.pageDescription);
    return () => {
      document.title = HOME_META[lang].title;
      document.querySelector('meta[name="description"]')?.setAttribute('content', HOME_META[lang].description);
    };
  }, [c, lang]);

  const counts = useMemo(() => {
    const map = new Map<SectorId, number>();
    for (const item of BUSINESS_CASES) map.set(item.sector, (map.get(item.sector) ?? 0) + 1);
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BUSINESS_CASES.filter((item) => {
      if (sectorFilter !== 'all' && item.sector !== sectorFilter) return false;
      if (!q) return true;
      const copy = item[lang];
      const haystack = [copy.title, copy.subtitle, copy.sectorLabel, copy.localAiTag, item.slug, item.code]
        .join(' ')
        .toLowerCase();
      return q.split(/\s+/).every((word) => haystack.includes(word));
    });
  }, [sectorFilter, query, lang]);

  const filterButton = (active: boolean) =>
    `rounded-full border px-3.5 py-1.5 font-display text-[13px] font-semibold transition-colors ${
      active
        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--card)]'
        : 'border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
    }`;

  return (
    <div className="relative min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      <Navbar />
      <main className="pb-20 pt-[7.5rem] sm:pt-28 md:pt-32">
        <div className="wrap">
          <p className="eyebrow">{c.eyebrow}</p>
          <h1 className="mt-3 max-w-3xl font-display text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.12]">
            {c.title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">{c.lead}</p>

          <div className="mt-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2" role="group" aria-label={c.eyebrow}>
              <button
                type="button"
                aria-pressed={sectorFilter === 'all'}
                onClick={() => setSectorFilter('all')}
                className={filterButton(sectorFilter === 'all')}
              >
                {c.allLabel} <span className="opacity-60">· {BUSINESS_CASES.length}</span>
              </button>
              {SECTORS.map((meta) => (
                <button
                  key={meta.sector}
                  type="button"
                  aria-pressed={sectorFilter === meta.sector}
                  onClick={() => setSectorFilter(meta.sector)}
                  className={filterButton(sectorFilter === meta.sector)}
                >
                  {sectorLabelFor(meta.sector, lang)}{' '}
                  <span className="opacity-60">· {counts.get(meta.sector) ?? 0}</span>
                </button>
              ))}
            </div>

            <div className="relative w-full shrink-0 lg:max-w-sm">
              <label htmlFor="kasus-search" className="sr-only">
                {c.searchLabel}
              </label>
              <input
                id="kasus-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={c.searchPlaceholder}
                className="min-h-[42px] w-full rounded-full border border-[var(--line)] bg-[var(--card)] px-4 py-2 pr-9 text-[15px] text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--muted)] focus:border-[var(--burnt)]"
              />
              {query && (
                <button
                  type="button"
                  aria-label={c.clearFilters}
                  onClick={() => setQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 font-display text-lg leading-none text-[var(--muted)] transition-colors hover:text-[var(--burnt)]"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {filtered.length > 0 ? (
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((item) => {
                const copy = item[lang];
                const sandboxId = sandboxCaseForSlug(item.slug);
                return (
                  <li
                    key={item.slug}
                    className="relative flex flex-col rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-5 shadow-signature transition-shadow hover:shadow-[0_1px_3px_rgba(33,22,9,0.07),0_18px_38px_-14px_rgba(33,22,9,0.2)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[var(--burnt)]">{item.code}</span>
                      <span className="rounded-full border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wide text-[var(--muted)]">
                        {copy.sectorLabel}
                      </span>
                    </div>
                    <h2 className="mt-3 font-display text-lg font-semibold leading-snug tracking-[-0.035em] text-[var(--ink)]">
                      <Link
                        to={`/kasus/${item.slug}`}
                        className="transition-colors after:absolute after:inset-0 hover:text-[var(--burnt)] focus-visible:outline-none"
                      >
                        {copy.title}
                      </Link>
                    </h2>
                    <p className="mt-2 text-[15px] leading-relaxed text-[var(--muted)]">{copy.subtitle}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1 font-display text-[11px] font-semibold text-[var(--burnt)]">
                        {c.localAiBadge}
                      </span>
                    </div>
                    <div className="relative z-10 mt-auto pt-5">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--line)] pt-4">
                        <Link
                          to={`/kasus/${item.slug}`}
                          className="font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]"
                        >
                          {c.openCase}
                        </Link>
                        {sandboxId && (
                          <Link
                            to={agenticFlowCasePath(sandboxId)}
                            className="font-display text-sm font-semibold text-[var(--ink)] transition-colors hover:text-[var(--burnt)]"
                          >
                            {c.simulate}
                          </Link>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-8 border-y border-[var(--line)] py-14 text-center">
              <p className="font-display text-lg font-semibold text-[var(--ink)]">{c.emptyTitle}</p>
              <p className="mx-auto mt-2 max-w-md text-[15px] text-[var(--muted)]">{c.emptyBody}</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSectorFilter('all');
                }}
                className="btn-secondary mt-6 !px-5 !py-2.5 !text-sm"
              >
                {c.clearFilters}
              </button>
            </div>
          )}

          <div className="mt-14 flex flex-col gap-6 rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-7 shadow-signature md:flex-row md:items-center md:justify-between md:p-9">
            <div className="max-w-xl">
              <h2 className="font-display text-xl font-semibold tracking-[-0.035em] text-[var(--ink)] md:text-2xl">
                {c.ctaTitle}
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--muted)]">{c.ctaBody}</p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
              <Link to="/agentic-flow" className="btn-primary whitespace-nowrap !px-5 !py-2.5 !text-sm">
                {c.ctaShowcase}
              </Link>
              <Link to="/#contact" className="btn-secondary whitespace-nowrap !px-5 !py-2.5 !text-sm">
                {c.ctaContact}
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Cases;
