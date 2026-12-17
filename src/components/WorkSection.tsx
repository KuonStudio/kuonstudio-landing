import { useCopy } from '@/lib/i18n';
import KuonHeroChat from '@/components/KuonHeroChat';

const COPY = {
  id: {
    title: 'Coba Kuon 1 langsung',
    lead: 'Minta Kuon 1 menyusun balasan, merangkum ulasan, atau menghitung penawaran. Gunakan data contoh untuk demo publik ini.',
    selisikName: 'Selisik',
    selisikDesc:
      'Produk Kuon Studio untuk pemeriksaan dokumen dan pencocokan. Detail kemampuannya dibahas sesuai kebutuhan Anda.',
  },
  en: {
    title: 'Try Kuon 1 live',
    lead: 'Ask Kuon 1 to draft a reply, summarize reviews or calculate a quote. Use sample data for this public demo.',
    selisikName: 'Selisik',
    selisikDesc:
      'A Kuon Studio product for document checking and matching. Detailed capabilities are discussed against your needs.',
  },
};

/** Produk: live Kuon 1 chat (anchor #demo dipertahankan) dan Selisik (anchor #work dipertahankan). */
const ProdukSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="produk" className="scroll-mt-24 border-t border-[var(--line)] py-14 md:py-[4.5rem]">
      <div className="wrap">
        <h2 className="max-w-2xl font-display text-[clamp(1.9rem,3vw,2.55rem)] font-[590] leading-[1.1] tracking-[-0.055em] text-[var(--ink)]">
          {c.title}
        </h2>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-[var(--muted)]">{c.lead}</p>

        <div id="demo" className="mt-8 scroll-mt-24">
          <KuonHeroChat />
        </div>

        <div id="work" className="mt-10 scroll-mt-24">
          <a
            href="https://selisik.kuonstudio.com"
            target="_blank"
            rel="noopener noreferrer"
            className="group grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 border-t border-b border-[var(--line)] py-5 sm:grid-cols-[220px_1fr_auto] sm:gap-x-6"
          >
            <span className="font-display text-lg font-semibold text-[var(--ink)] transition-colors group-hover:text-[var(--burnt)]">
              {c.selisikName}
            </span>
            <span className="col-span-2 text-[15px] text-[var(--muted)] sm:col-span-1">{c.selisikDesc}</span>
            <span className="font-display text-[var(--muted)] transition-colors group-hover:text-[var(--burnt)]" aria-hidden="true">
              ↗
            </span>
          </a>
        </div>
      </div>
    </section>
  );
};

export default ProdukSection;
