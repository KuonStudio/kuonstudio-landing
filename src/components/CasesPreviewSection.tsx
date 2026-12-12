import { Link } from 'react-router-dom';
import { useLang, useCopy } from '@/lib/i18n';
import { getFeaturedCases, sectorLabelFor } from '@/data/businessCases';

const COPY = {
  id: {
    title: 'Masalah nyata yang bisa kami bantu selesaikan',
    intro:
      'Dua belas riset kasus dari pekerjaan sehari-hari — faktur, stok, komplain, sampai rekam medis.',
    seeAll: 'Lihat semua 12 riset →',
  },
  en: {
    title: 'Real problems we can help you solve',
    intro: 'Twelve researched cases from everyday work — invoices, stock, complaints, medical records.',
    seeAll: 'See all 12 cases →',
  },
};

/** Homepage strip: 4 featured cases. Title links to the detail page; the summary line expands in place. */
const CasesPreviewSection = () => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const featured = getFeaturedCases();

  return (
    <section id="kasus" className="scroll-mt-24 border-t border-[#e2e8f0] py-16 md:py-20">
      <div className="wrap">
        <h2 className="max-w-2xl font-display text-2xl font-bold leading-tight text-[#0f172a] md:text-[2rem]">
          {c.title}
        </h2>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-[#0f172a]/75">{c.intro}</p>

        <div className="mt-8">
          {featured.map((item) => {
            const copy = item[lang];
            return (
              <div
                key={item.slug}
                className="group relative grid grid-cols-[2.75rem_1fr_auto] items-baseline gap-x-4 border-t border-[#e2e8f0] py-5 last:border-b sm:gap-x-6"
              >
                <span className="font-display text-sm font-semibold text-[#0f766e]">{item.code}</span>
                <div className="min-w-0">
                  <h3>
                    <Link
                      to={`/kasus/${item.slug}`}
                      className="font-display text-lg font-semibold text-[#0f172a] transition-colors after:absolute after:inset-0 group-hover:text-[#0f766e]"
                    >
                      {copy.title}
                    </Link>
                  </h3>
                  <details className="relative z-10 mt-1.5">
                    <summary className="cursor-pointer font-display text-xs font-semibold uppercase tracking-wide text-[#0f172a]/65 transition-colors hover:text-[#0f766e]">
                      {sectorLabelFor(item.sector, lang)}
                    </summary>
                    <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-[#0f172a]/70">{copy.subtitle}</p>
                  </details>
                </div>
                <span
                  className="pointer-events-none self-center font-display text-xl text-[#0f172a]/55 transition-colors group-hover:text-[#0f766e]"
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
            className="font-display text-base font-semibold text-[#0f172a] transition-colors hover:text-[#0f172a]"
          >
            {c.seeAll}
          </Link>
        </p>
      </div>
    </section>
  );
};

export default CasesPreviewSection;
