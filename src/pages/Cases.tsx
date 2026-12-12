import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { HOME_META, useLang, useCopy } from '@/lib/i18n';
import { BUSINESS_CASES, SECTORS, sectorLabelFor, type SectorId } from '@/data/businessCases';

const COPY = {
  id: {
    eyebrow: 'Riset Kasus',
    title: 'Dossier riset kasus operasional',
    lead: 'Dua belas riset kasus per kasus: masalah operasional nyata, alasan pekerjaan itu harus dikerjakan AI lokal yang privat, cara Kuon 1 menyelesaikannya dengan harness agen dan verifikasi deterministik, dan titik pasti di mana AI berhenti menunggu ACC staf.',
    searchLabel: 'Cari berdasarkan masalah atau kata kunci',
    searchPlaceholder: 'Cari masalah, kata kunci, atau sektor…',
    allLabel: 'Semua',
    emptyTitle: 'Tidak ada riset yang cocok',
    emptyBody: 'Coba kata kunci lain, atau tampilkan semua sektor.',
    clearFilters: 'Tampilkan semua',
    ctaTitle: 'Punya kasus yang mirip di kantormu?',
    ctaBody: 'Coba skenarionya langsung di Kuon 1, atau diskusikan mana dari dua belas dossier ini yang paling dekat dengan pekerjaan harian timmu.',
    ctaChat: 'Coba Kuon 1 langsung →',
    ctaContact: 'Diskusikan kasusmu',
    pageTitle: 'Riset Kasus — Kuon Studio',
    pageDescription:
      'Dua belas dossier riset AI lokal untuk operasional bisnis: rekonsiliasi faktur, tutup buku, food cost, kontrak vendor, triase WhatsApp, logistik, rekam medis, dan pengetahuan staf — dengan ACC staf dan server internal.',
  },
  en: {
    eyebrow: 'Case Dossiers',
    title: 'Operational case research dossiers',
    lead: 'Twelve case-by-case research dossiers: real operational problems, why the work belongs with private local AI, how Kuon 1 solves it with an agent harness and deterministic verification, and the exact point where the AI stops for staff approval.',
    searchLabel: 'Search by problem or keyword',
    searchPlaceholder: 'Search a problem, keyword, or sector…',
    allLabel: 'All',
    emptyTitle: 'No matching dossiers',
    emptyBody: 'Try another keyword, or show every sector.',
    clearFilters: 'Show all',
    ctaTitle: 'Have a similar case in your office?',
    ctaBody: 'Test the scenario live in Kuon 1, or discuss which of these twelve dossiers sits closest to your team’s daily work.',
    ctaChat: 'Try Kuon 1 live →',
    ctaContact: 'Discuss your case',
    pageTitle: 'Case Dossiers — Kuon Studio',
    pageDescription:
      'Twelve local-AI research dossiers for business operations: invoice reconciliation, month-end close, food cost, vendor contracts, WhatsApp triage, logistics, medical records, and staff knowledge — with staff approval on your internal server.',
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
        ? 'border-[#0f172a] bg-[#0f172a] text-[#f8fafc]'
        : 'border-[#e2e8f0] bg-white text-[#0f172a]/70 hover:border-[#0f172a] hover:text-[#0f172a]'
    }`;

  return (
    <div className="relative min-h-screen bg-[#f8fafc] text-[#0f172a]">
      <Navbar />
      <main className="pt-28 pb-20 md:pt-36">
        <div className="wrap">
          <p className="eyebrow">{c.eyebrow}</p>
          <h1 className="mt-3 max-w-3xl font-display text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.12]">
            {c.title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[#0f172a]/70">{c.lead}</p>

          <div className="mt-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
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

            <div className="relative w-full max-w-sm shrink-0">
              <label htmlFor="kasus-search" className="sr-only">
                {c.searchLabel}
              </label>
              <input
                id="kasus-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={c.searchPlaceholder}
                className="w-full border-b border-[#e2e8f0] bg-transparent py-2.5 pr-8 text-[15px] text-[#0f172a] outline-none transition-colors placeholder:text-[#cbd5e1] focus:border-[#0f766e]"
              />
              {query && (
                <button
                  type="button"
                  aria-label={c.clearFilters}
                  onClick={() => setQuery('')}
                  className="absolute right-0 top-1/2 -translate-y-1/2 font-display text-lg leading-none text-[#0f172a]/50 transition-colors hover:text-[#0f766e]"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {filtered.length > 0 ? (
            <ol className="mt-10">
              {filtered.map((item) => {
                const copy = item[lang];
                return (
                  <li key={item.slug}>
                    <Link
                      to={`/kasus/${item.slug}`}
                      className="group grid grid-cols-[2.75rem_1fr_auto] items-baseline gap-x-4 border-t border-[#e2e8f0] py-6 last:border-b sm:grid-cols-[3.5rem_1fr_auto] sm:gap-x-6"
                    >
                      <span className="font-display text-sm font-semibold text-[#0f766e]">{item.code}</span>
                      <span>
                        <span className="block font-display text-xs font-semibold uppercase tracking-wide text-[#0f172a]/50">
                          {copy.sectorLabel}
                        </span>
                        <span className="mt-1.5 block font-display text-xl font-semibold leading-snug text-[#0f172a] transition-colors group-hover:text-[#0f766e] md:text-2xl">
                          {copy.title}
                        </span>
                        <span className="mt-2 block max-w-2xl text-[15px] leading-relaxed text-[#0f172a]/65">
                          {copy.subtitle}
                        </span>
                        <span className="mt-3 inline-flex items-center rounded-full border border-[#e2e8f0] bg-white px-2.5 py-1 font-display text-[11px] font-semibold text-[#0f766e]">
                          {copy.localAiTag}
                        </span>
                      </span>
                      <span
                        className="self-center font-display text-xl text-[#0f172a]/40 transition-colors group-hover:text-[#0f766e]"
                        aria-hidden="true"
                      >
                        →
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="mt-10 border-y border-[#e2e8f0] py-14 text-center">
              <p className="font-display text-lg font-semibold text-[#0f172a]">{c.emptyTitle}</p>
              <p className="mx-auto mt-2 max-w-md text-[15px] text-[#0f172a]/65">{c.emptyBody}</p>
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

          <div className="mt-16 flex flex-col gap-6 rounded-2xl border border-[#e2e8f0] bg-white p-8 md:flex-row md:items-center md:justify-between md:p-10">
            <div className="max-w-xl">
              <h2 className="font-display text-xl font-semibold text-[#0f172a] md:text-2xl">{c.ctaTitle}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#0f172a]/65">{c.ctaBody}</p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
              <Link to="/#produk" className="btn-primary whitespace-nowrap">
                {c.ctaChat}
              </Link>
              <Link to="/#contact" className="btn-secondary whitespace-nowrap">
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
