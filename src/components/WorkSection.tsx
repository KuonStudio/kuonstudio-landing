import { useCopy } from '@/lib/i18n';
import KuonHeroChat from '@/components/KuonHeroChat';

const COPY = {
  id: {
    title: 'Coba Kuon 1 langsung',
    lead: 'Tanya hitungan, tempel tabel, atau lampirkan file — tanpa daftar. Untuk data perusahaan, Kuon 1 dipasang di server Anda sendiri.',
    selisikName: 'Selisik',
    selisikDesc:
      'Produk Kuon Studio untuk pemeriksaan dokumen dan pencocokan. Detail kemampuannya dibahas sesuai kebutuhan Anda.',
  },
  en: {
    title: 'Try Kuon 1 live',
    lead: 'Ask a calculation, paste a table, or attach a file — no sign-up. For company data, Kuon 1 runs on your own server.',
    selisikName: 'Selisik',
    selisikDesc:
      'A Kuon Studio product for document checking and matching. Detailed capabilities are discussed against your needs.',
  },
};

/** Produk: live Kuon 1 chat (anchor #demo dipertahankan) dan Selisik (anchor #work dipertahankan). */
const ProdukSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="produk" className="scroll-mt-24 border-t border-[#e2e8f0] py-16 md:py-20">
      <div className="wrap">
        <h2 className="max-w-2xl font-display text-2xl font-bold leading-tight text-[#0f172a] md:text-[2rem]">
          {c.title}
        </h2>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-[#0f172a]/75">{c.lead}</p>

        <div id="demo" className="mt-8 scroll-mt-24">
          <KuonHeroChat />
        </div>

        <div id="work" className="mt-10 scroll-mt-24">
          <a
            href="https://selisik.kuonstudio.com"
            target="_blank"
            rel="noopener noreferrer"
            className="group grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 border-t border-b border-[#e2e8f0] py-5 sm:grid-cols-[220px_1fr_auto] sm:gap-x-6"
          >
            <span className="font-display text-lg font-semibold text-[#0f172a] transition-colors group-hover:text-[#0f766e]">
              {c.selisikName}
            </span>
            <span className="col-span-2 text-[15px] text-[#0f172a]/70 sm:col-span-1">{c.selisikDesc}</span>
            <span className="font-display text-[#0f172a]/65 transition-colors group-hover:text-[#0f766e]" aria-hidden="true">
              ↗
            </span>
          </a>
        </div>
      </div>
    </section>
  );
};

export default ProdukSection;
