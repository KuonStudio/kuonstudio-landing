import { Link } from 'react-router-dom';
import { useLang, useCopy } from '@/lib/i18n';
import { getFeaturedCases, sectorLabelFor } from '@/data/businessCases';

const COPY = {
  id: {
    eyebrow: 'Use case',
    title: 'Contoh lain dari berbagai bidang usaha',
    intro: 'Empat use case pilihan: lihat masalahnya, data yang dicek, dan keputusan yang tetap di tangan tim Anda.',
    seeAll: 'Lihat 12 use case →',
    badge: 'AI Lokal · ACC',
    open: 'Buka use case →',
  },
  en: {
    eyebrow: 'Use cases',
    title: 'More examples across industries',
    intro: 'Four featured use cases: see the problem, the data checked, and the decisions your team keeps.',
    seeAll: 'See all 12 use cases →',
    badge: 'Local AI · ACC',
    open: 'Open use case →',
  },
};

/** Homepage strip: 4 featured cases as clean cards linking to the detail page. */
const CasesPreviewSection = () => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const featured = getFeaturedCases();

  return (
    <section id="kasus" className="scroll-mt-24 border-t border-[var(--line)] py-14 md:py-[4.5rem]">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{c.eyebrow}</p>
            <h2 className="mt-3 max-w-2xl font-display text-[clamp(1.9rem,3vw,2.55rem)] font-[590] leading-[1.1] tracking-[-0.055em] text-[var(--ink)]">
              {c.title}
            </h2>
            <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-[var(--muted)]">{c.intro}</p>
          </div>
          <Link
            to="/kasus"
            className="shrink-0 font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]"
          >
            {c.seeAll}
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {featured.map((item) => {
            const copy = item[lang];
            return (
              <Link
                key={item.slug}
                to={`/kasus/${item.slug}`}
                className="group flex flex-col rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-5 shadow-signature transition-shadow hover:shadow-[0_1px_3px_rgba(33,22,9,0.07),0_18px_38px_-14px_rgba(33,22,9,0.2)] md:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[var(--burnt)]">{item.code}</span>
                  <span className="rounded-full border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wide text-[var(--muted)]">
                    {sectorLabelFor(item.sector, lang)}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold leading-snug tracking-[-0.035em] text-[var(--ink)] transition-colors group-hover:text-[var(--burnt)] md:text-[1.15rem]">
                  {copy.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--muted)]">{copy.subtitle}</p>
                <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                  <span className="inline-flex items-center rounded-full border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1 font-display text-[11px] font-semibold text-[var(--burnt)]">
                    {c.badge}
                  </span>
                  <span className="font-display text-sm font-semibold text-[var(--burnt)]">{c.open}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CasesPreviewSection;
