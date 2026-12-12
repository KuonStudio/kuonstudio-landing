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
    eyebrow: 'Karya',
    rows: [
      {
        name: 'Kuon 1',
        desc: 'Mesin AI kami yang bisa kamu coba di halaman ini, dengan verifikasi hitungan.',
        url: '#top',
        internal: true,
      },
      {
        name: 'Selisik',
        desc: 'Produk Kuon Studio untuk pemeriksaan dokumen — detail kemampuan dibahas sesuai kebutuhanmu.',
        url: 'https://selisik.kuonstudio.com',
      },
    ],
  },
  en: {
    eyebrow: 'Work',
    rows: [
      {
        name: 'Kuon 1',
        desc: 'Our AI engine you can try on this page, with verified calculations.',
        url: '#top',
        internal: true,
      },
      {
        name: 'Selisik',
        desc: 'A Kuon Studio product for document checking — capabilities are scoped to your needs.',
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
                className="group grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 border-t border-[#e2e8f0] py-5 last:border-b sm:grid-cols-[220px_1fr_auto] sm:gap-x-6"
              >
                <span className="font-display text-lg font-semibold text-[#0f172a] transition-colors group-hover:text-[#0f766e]">
                  {row.name}
                </span>
                <span className="col-span-2 text-[15px] text-[#0f172a]/65 sm:col-span-1">{row.desc}</span>
                <span className="font-display text-[#0f172a]/50 transition-colors group-hover:text-[#0f766e]" aria-hidden="true">
                  →
                </span>
              </Link>
            ) : (
              <a
                key={row.name}
                href={row.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 border-t border-[#e2e8f0] py-5 last:border-b sm:grid-cols-[220px_1fr_auto] sm:gap-x-6"
              >
                <span className="font-display text-lg font-semibold text-[#0f172a] transition-colors group-hover:text-[#0f766e]">
                  {row.name}
                </span>
                <span className="col-span-2 text-[15px] text-[#0f172a]/65 sm:col-span-1">{row.desc}</span>
                <span className="font-display text-[#0f172a]/50 transition-colors group-hover:text-[#0f766e]" aria-hidden="true">
                  ↗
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
