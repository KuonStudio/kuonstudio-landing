import { Link } from 'react-router-dom';
import { useLang, useCopy } from '@/lib/i18n';
import { getFeaturedCases, sectorLabelFor } from '@/data/businessCases';

const COPY = {
  id: {
    title: 'Contoh lain dari berbagai bidang usaha',
    intro: 'Lihat data yang dibutuhkan, langkah kerja agen, dan keputusan yang tetap di tangan tim Anda.',
    seeAll: 'Lihat 12 contoh kasus →',
  },
  en: {
    title: 'More examples across industries',
    intro: 'Explore the data each workflow needs, the steps the agent takes and what your team decides.',
    seeAll: 'See all 12 cases →',
  },
};

/** Homepage strip: 4 featured cases. Title links to the detail page; the summary line expands in place. */
const CasesPreviewSection = () => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const featured = getFeaturedCases();

  return (
    <section id="kasus" className="scroll-mt-24 border-t border-[var(--line)] py-14 md:py-[4.5rem]">
      <div className="wrap">
        <h2 className="max-w-2xl font-display text-[clamp(1.9rem,3vw,2.55rem)] font-[590] leading-[1.1] tracking-[-0.055em] text-[var(--ink)]">
          {c.title}
        </h2>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-[var(--muted)]">{c.intro}</p>

        <div className="mt-8">
          {featured.map((item) => {
            const copy = item[lang];
            return (
              <div
                key={item.slug}
                className="group relative grid grid-cols-[2.75rem_1fr_auto] items-baseline gap-x-4 border-t border-[var(--line)] py-5 last:border-b sm:gap-x-6"
              >
                <span className="font-display text-sm font-semibold text-[var(--burnt)]">{item.code}</span>
                <div className="min-w-0">
                  <h3>
                    <Link
                      to={`/kasus/${item.slug}`}
                      className="font-display text-lg font-semibold text-[var(--ink)] transition-colors after:absolute after:inset-0 group-hover:text-[var(--burnt)]"
                    >
                      {copy.title}
                    </Link>
                  </h3>
                  <details className="relative z-10 mt-1.5">
                    <summary className="cursor-pointer font-display text-xs font-semibold uppercase tracking-wide text-[var(--muted)] transition-colors hover:text-[var(--burnt)]">
                      {sectorLabelFor(item.sector, lang)}
                    </summary>
                    <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-[var(--muted)]">{copy.subtitle}</p>
                  </details>
                </div>
                <span
                  className="pointer-events-none self-center font-display text-xl text-[var(--muted)] transition-colors group-hover:text-[var(--burnt)]"
                  aria-hidden="true"
                >
                  →
                </span>
              </div>
            );
          })}
        </div>

        <p className="mt-8">
          <Link
            to="/kasus"
            className="font-display text-base font-semibold text-[var(--ink)] transition-colors hover:text-[var(--ink)]"
          >
            {c.seeAll}
          </Link>
        </p>
      </div>
    </section>
  );
};

export default CasesPreviewSection;
