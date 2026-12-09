import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';

interface WorkProduct {
  name: string;
  accent: string;
  tagline: string;
  img?: string;
  alt?: string;
  caption?: string;
  imgClass?: string;
  body: string;
  url: string;
  internal?: boolean;
  ctaLabel?: string;
  host: string;
}

const COPY: Record<'id' | 'en', {
  eyebrow: string;
  title: string;
  visit: string;
  products: WorkProduct[];
}> = {
  id: {
    eyebrow: 'Karya',
    title: 'Alat buatan kami, bisa dicoba sekarang',
    visit: 'Buka aplikasi',
    products: [
      {
        name: 'Rapor Uji AI',
        accent: '#6a9bcc',
        tagline: 'Bandingkan AI biasa vs AI yang dilatih khusus perusahaanmu',
        body: 'Tiga kasus nyata perusahaan Indonesia: selisih kas F&B, SOP retur distributor, dan validasi pesanan. Jalankan perbandingannya, lihat skor akurasinya, lalu coba tombol persetujuan stafnya.',
        url: '/rapor-uji',
        internal: true,
        ctaLabel: 'Coba Rapor Uji AI',
        host: 'Simulasi di browser. Tanpa akun, tanpa data yang dikirim.',
      },
      {
        name: 'Kuon 1',
        accent: '#788c5d',
        tagline: 'Model bahasa buatan kami untuk angka dan dokumen',
        body: 'Tempel tabel penjualan untuk membandingkan omzet dua minggu. Kamu juga bisa bertanya dalam bahasa Indonesia atau Inggris.',
        url: '/kuon',
        internal: true,
        ctaLabel: 'Coba Kuon 1',
        host: 'Tanpa akun.',
      },
      {
        name: 'Selisik',
        accent: '#d97757',
        tagline: 'Pencari calon klien untuk pekerja lepas dan tim penjualan',
        img: '/selisik-pipeline.png',
        alt: 'Halaman Pipeline Selisik: delapan calon klien contoh dengan status dan skor 1–10',
        caption: 'Contoh daftar calon klien.',
        imgClass: 'w-full',
        body: 'Sebutkan jenis usaha yang kamu cari. Selisik mencari calon klien di situs bisnis Indonesia dan menyiapkan pesan pembuka yang bisa kamu ubah.',
        ctaLabel: 'Buka Selisik',
        url: 'https://selisik.kuonstudio.com',
        host: 'Masuk dengan kode dari email.',
      },
    ],
  },
  en: {
    eyebrow: 'Work',
    title: 'Tools we built, open to try',
    visit: 'Visit live app',
    products: [
      {
        name: 'AI Report Card',
        accent: '#6a9bcc',
        tagline: 'Compare generic AI vs AI trained on your company',
        body: 'Three real Indonesian company cases: F&B cash differences, distributor return SOPs, and order validation. Run the comparison, see the accuracy scores, and try the staff approval buttons.',
        url: '/rapor-uji',
        internal: true,
        ctaLabel: 'Try the AI Report Card',
        host: 'A simulation in your browser. No account, nothing sent anywhere.',
      },
      {
        name: 'Kuon 1',
        accent: '#788c5d',
        tagline: 'Our own language model for numbers and documents',
        body: 'Paste a sales table to compare two weeks of revenue. Ask questions in Indonesian or English.',
        url: '/kuon',
        internal: true,
        ctaLabel: 'Try Kuon 1',
        host: 'No account needed.',
      },
      {
        name: 'Selisik',
        accent: '#d97757',
        tagline: 'Client-finding agent for freelancers and sales teams',
        img: '/selisik-pipeline.png',
        alt: 'Selisik Pipeline page: eight sample leads with status and a 1–10 score',
        caption: 'App screenshot with fictional sample data.',
        imgClass: 'w-full',
        body: 'Describe the businesses you want to reach. Selisik finds prospects on Indonesian business sites and drafts an opening message you can edit.',
        ctaLabel: 'Open Selisik',
        url: 'https://selisik.kuonstudio.com',
        host: 'In Indonesian. Sign in with an email code.',
      },
    ],
  },
};

const WorkSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="work" className="py-16 md:py-24">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] text-[#141413]">{c.title}</h2>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {c.products.map((p) => (
            <article key={p.name} className="card-studio">
              <div className="card-accent" style={{ background: p.accent }} aria-hidden="true" />
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-display font-semibold text-xl text-[#141413]">{p.name}</h3>
              </div>
              <p className="mt-1 font-display text-[15px] text-[#141413]/60">{p.tagline}</p>

              {p.img && (
                <div className="mt-6 w-full rounded-xl border border-[#e8e6dc] overflow-hidden bg-[#FAF8F5]">
                  <img src={p.img} alt={p.alt || p.name} loading="lazy" className={p.imgClass} />
                </div>
              )}

              {p.caption && <p className="mt-2 text-sm text-[#141413]/60">{p.caption}</p>}
              <p className="mt-4 text-[#141413]/70">{p.body}</p>
              <div className="mt-6 pt-4 border-t border-[#e8e6dc] grid gap-1">
                {p.internal ? (
                  <Link
                    to={p.url}
                    className="font-display font-semibold text-[#141413] hover:text-[#98482f] transition-colors"
                  >
                    {p.ctaLabel || c.visit} &rarr;
                  </Link>
                ) : (
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-display font-semibold text-[#141413] hover:text-[#98482f] transition-colors"
                  >
                    {p.ctaLabel || c.visit} &rarr;
                  </a>
                )}
                <p className="text-[15px] text-[#141413]/60">{p.host}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WorkSection;
