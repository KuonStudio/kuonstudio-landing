import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';

interface WorkRow {
  name: string;
  desc: string;
  url: string;
  internal?: boolean;
}

const COPY: Record<'id' | 'en', { eyebrow: string; rows: WorkRow[] }> = {
  id: {
    eyebrow: 'Karya terpilih & riset',
    rows: [
      {
        name: 'Kuon 1',
        desc: 'Asisten open-weight 4B (Nanbeige4.3-3B, Apache-2.0) + harness agen.',
        url: '/kuon',
        internal: true,
      },
      {
        name: 'Kuon 1.1 Research',
        desc: 'Benchmark SWE-bench & adaptor LoRA, dengan batas-batasnya apa adanya.',
        url: '/research',
        internal: true,
      },
      {
        name: 'Selisik',
        desc: 'Pipeline audit dokumen & kepatuhan otomatis untuk perusahaan.',
        url: 'https://selisik.kuonstudio.com',
      },
    ],
  },
  en: {
    eyebrow: 'Selected work & research',
    rows: [
      {
        name: 'Kuon 1',
        desc: 'Open-weight 4B assistant (Nanbeige4.3-3B, Apache-2.0) + agentic harness.',
        url: '/kuon',
        internal: true,
      },
      {
        name: 'Kuon 1.1 Research',
        desc: 'SWE-bench & LoRA adapter benchmarks, with honest limits.',
        url: '/research',
        internal: true,
      },
      {
        name: 'Selisik',
        desc: 'Automated document & compliance audit pipeline.',
        url: 'https://selisik.kuonstudio.com',
      },
    ],
  },
};

const WorkSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="work" className="py-16 md:py-20">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <div className="mt-6">
          {c.rows.map((row) =>
            row.internal ? (
              <Link
                key={row.name}
                to={row.url}
                className="group grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 border-t border-[#e8e6dc] py-5 last:border-b sm:grid-cols-[220px_1fr_auto] sm:gap-x-6"
              >
                <span className="font-display text-lg font-semibold text-[#141413] transition-colors group-hover:text-[#98482f]">
                  {row.name}
                </span>
                <span className="col-span-2 text-[15px] text-[#141413]/65 sm:col-span-1">{row.desc}</span>
                <span className="font-display text-[#141413]/50 transition-colors group-hover:text-[#98482f]" aria-hidden="true">
                  &rarr;
                </span>
              </Link>
            ) : (
              <a
                key={row.name}
                href={row.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 border-t border-[#e8e6dc] py-5 last:border-b sm:grid-cols-[220px_1fr_auto] sm:gap-x-6"
              >
                <span className="font-display text-lg font-semibold text-[#141413] transition-colors group-hover:text-[#98482f]">
                  {row.name}
                </span>
                <span className="col-span-2 text-[15px] text-[#141413]/65 sm:col-span-1">{row.desc}</span>
                <span className="font-display text-[#141413]/50 transition-colors group-hover:text-[#98482f]" aria-hidden="true">
                  &nearr;
                </span>
              </a>
            )
          )}
        </div>
      </div>
    </section>
  );
};

export default WorkSection;
