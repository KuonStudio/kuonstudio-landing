import { Link } from 'react-router-dom';
import { useLang, useCopy } from '@/lib/i18n';
import { getFeaturedCases, sectorLabelFor } from '@/data/businessCases';

const COPY = {
  id: {
    eyebrow: 'Riset Kasus',
    intro:
      'Dua belas dossier riset operasional: masalah nyata yang berulang di keuangan, F&B, legal, operasional, logistik, dan klinik — dan di titik mana AI lokal Kuon 1 bisa membantu, dengan staf tetap memegang ACC.',
    seeAll: 'Lihat semua 12 riset kasus →',
  },
  en: {
    eyebrow: 'Case Dossiers',
    intro:
      'Twelve operational research dossiers: recurring real problems in finance, F&B, legal, operations, logistics, and clinics — and exactly where local Kuon 1 can help, with staff holding approval.',
    seeAll: 'See all 12 case dossiers →',
  },
};

/** Lightweight homepage strip: 4 featured dossiers in hairline numbered rows. */
const CasesPreviewSection = () => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const featured = getFeaturedCases();

  return (
    <section id="kasus" className="scroll-mt-20 border-t border-[#e8e6dc] py-16 md:py-20">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <p className="mt-4 max-w-2xl font-display text-xl font-medium leading-relaxed text-[#141413] md:text-2xl">
          {c.intro}
        </p>

        <div className="mt-10">
          {featured.map((item) => {
            const copy = item[lang];
            return (
              <Link
                key={item.slug}
                to={`/kasus/${item.slug}`}
                className="group grid grid-cols-[2.75rem_1fr_auto] items-baseline gap-x-4 border-t border-[#e8e6dc] py-5 last:border-b sm:gap-x-6"
              >
                <span className="font-display text-sm font-semibold text-[#98482f]">{item.code}</span>
                <span>
                  <span className="block font-display text-lg font-semibold text-[#141413] transition-colors group-hover:text-[#98482f]">
                    {copy.title}
                  </span>
                  <span className="mt-1 block max-w-2xl text-[15px] text-[#141413]/65">{copy.subtitle}</span>
                  <span className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="font-display text-xs font-semibold uppercase tracking-wide text-[#141413]/50">
                      {sectorLabelFor(item.sector, lang)}
                    </span>
                    <span className="inline-flex items-center rounded-full border border-[#e8e6dc] bg-white px-2.5 py-1 font-display text-[11px] font-semibold text-[#98482f]">
                      {copy.localAiTag}
                    </span>
                  </span>
                </span>
                <span
                  className="self-center font-display text-xl text-[#141413]/40 transition-colors group-hover:text-[#98482f]"
                  aria-hidden="true"
                >
                  →
                </span>
              </Link>
            );
          })}
        </div>

        <p className="mt-8">
          <Link
            to="/kasus"
            className="font-display text-base font-semibold text-[#98482f] transition-colors hover:text-[#141413]"
          >
            {c.seeAll}
          </Link>
        </p>
      </div>
    </section>
  );
};

export default CasesPreviewSection;
