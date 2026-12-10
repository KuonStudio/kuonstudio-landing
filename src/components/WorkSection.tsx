import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';

interface WorkProduct {
  name: string;
  accent: string;
  tagline: string;
  body: string;
  url: string;
  internal?: boolean;
  ctaLabel: string;
  host: string;
}

const COPY: Record<'id' | 'en', { eyebrow: string; title: string; products: WorkProduct[] }> = {
  id: {
    eyebrow: 'Produk buatan kami',
    title: 'Bukti kerja yang bisa langsung dicoba',
    products: [
      {
        name: 'Kuon 1',
        accent: '#788c5d',
        tagline: 'Asisten open-weight kelas 4B untuk hitung data & baca dokumen',
        body: 'Ditenagai Nanbeige4.3-3B (open-weight, Apache-2.0) plus harness agen dan verifikasi Kuon Studio. Tempel tabel penjualan atau tanyakan angka bisnis dalam bahasa Indonesia maupun Inggris — jawaban streaming live beserta catatan hitungannya, dan bisa jalan di CPU lokal sederhana.',
        url: '/kuon',
        internal: true,
        ctaLabel: 'Coba Kuon 1',
        host: 'Gratis dicoba, tanpa akun.',
      },
      {
        name: 'Selisik',
        accent: '#d97757',
        tagline: 'Agen pencari calon klien B2B untuk tim sales',
        body: 'Masukkan jenis perusahaan yang dicari. Selisik merangkum daftar prospek dan menyiapkan draf pesan pembuka yang tinggal kamu revisi.',
        url: 'https://selisik.kuonstudio.com',
        ctaLabel: 'Buka Selisik',
        host: 'Masuk dengan kode email.',
      },
    ],
  },
  en: {
    eyebrow: 'What we built',
    title: 'Live tools you can try right now',
    products: [
      {
        name: 'Kuon 1',
        accent: '#788c5d',
        tagline: 'Compact 4B-class open-weight assistant for business numbers and documents',
        body: 'Powered by Nanbeige4.3-3B (open-weight, Apache-2.0) with Kuon Studio’s agentic harness and verification. Paste a sales table or ask a business question in Indonesian or English — answers stream live with calculation notes, and it can run on modest local CPU hardware.',
        url: '/kuon',
        internal: true,
        ctaLabel: 'Try Kuon 1',
        host: 'Free to try, no account needed.',
      },
      {
        name: 'Selisik',
        accent: '#d97757',
        tagline: 'B2B prospect-finding agent for sales teams',
        body: 'Describe the businesses you want to reach. Selisik builds the lead list and drafts an opening message for you to review.',
        url: 'https://selisik.kuonstudio.com',
        ctaLabel: 'Open Selisik',
        host: 'Sign in with an email code.',
      },
    ],
  },
};

const WorkSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="work" className="py-16 md:py-24 bg-white border-y border-[#e8e6dc]">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.6rem)] text-[#141413]">{c.title}</h2>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {c.products.map((p) => (
            <article key={p.name} className="card-studio !p-6">
              <div className="card-accent" style={{ background: p.accent }} aria-hidden="true" />
              <h3 className="font-display font-semibold text-xl text-[#141413]">{p.name}</h3>
              <p className="mt-1 font-display text-[15px] text-[#141413]/60">{p.tagline}</p>
              <p className="mt-3 text-[15px] text-[#141413]/75">{p.body}</p>
              <div className="mt-5 pt-4 border-t border-[#e8e6dc] flex flex-wrap items-center justify-between gap-2">
                {p.internal ? (
                  <Link
                    to={p.url}
                    className="font-display font-semibold text-[15px] text-[#141413] hover:text-[#98482f] transition-colors"
                  >
                    {p.ctaLabel} &rarr;
                  </Link>
                ) : (
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-display font-semibold text-[15px] text-[#141413] hover:text-[#98482f] transition-colors"
                  >
                    {p.ctaLabel} &rarr;
                  </a>
                )}
                <span className="text-xs text-[#141413]/55">{p.host}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WorkSection;
