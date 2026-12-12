import { useCopy } from '@/lib/i18n';
import { waLink } from '@/lib/contact';

const COPY = {
  id: {
    eyebrow: 'AI privat untuk bisnis',
    title: 'Cek dokumen dan buat rekap lebih cepat.',
    subline:
      'Kuon Studio menghubungkan AI dengan sistem yang Anda pakai. AI menandai selisih tagihan, tim Anda memutuskan pembayarannya.',
    wa: 'Diskusikan lewat WhatsApp',
    waText: 'Halo Kuon Studio, saya ingin membahas satu pekerjaan berulang di perusahaan kami untuk diotomasi dengan AI privat.',
    example: 'Lihat harga',
    cardTitle: 'Selisih tagihan',
    illustrative: 'Simulasi',
    rows: [
      { label: 'Ditagih', value: '100 sak × Rp395.000' },
      { label: 'Diterima', value: '95 sak × Rp385.000' },
    ],
    diff: '5 sak belum tiba. Harga tagihan Rp10.000 lebih tinggi per sak dari harga pesanan.',
    held: 'Rp2.925.000',
    fullLink: 'Periksa tiga dokumen ↓',
  },
  en: {
    eyebrow: 'Private AI for business',
    title: 'Check documents and prepare reports faster.',
    subline:
      'Kuon Studio connects AI to the systems you already use. AI flags invoice discrepancies. Your team decides what to pay.',
    wa: 'Discuss on WhatsApp',
    waText: 'Hi Kuon Studio, I would like to discuss one repetitive job at our company to automate with private AI.',
    example: 'See pricing',
    cardTitle: 'Invoice discrepancy',
    illustrative: 'Simulation',
    rows: [
      { label: 'Billed', value: '100 sacks × Rp395,000' },
      { label: 'Received', value: '95 sacks × Rp385,000' },
    ],
    diff: '5 sacks are still missing. The supplier billed Rp10,000 more per sack than the agreed price.',
    held: 'Rp2,925,000',
    fullLink: 'Review the three documents ↓',
  },
};

const HeroSection = () => {
  const c = useCopy(COPY);
  return (
    <section className="flex items-center border-b border-[#e2e8f0] pt-32 pb-14 md:pt-36 md:pb-20">
      <div className="wrap grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="animate-rise">
          <p className="eyebrow">{c.eyebrow}</p>
          <h1 className="mt-4 font-display text-[clamp(2.1rem,4.6vw,3.4rem)] font-bold leading-[1.12] text-[#0f172a]">
            {c.title}
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-[#0f172a]/75">{c.subline}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a href={waLink(c.waText)} target="_blank" rel="noopener noreferrer" className="btn-primary">
              {c.wa}
            </a>
            <a
              href="#paket"
              className="font-display text-[15px] font-semibold text-[#0f766e] transition-colors hover:text-[#0f172a]"
            >
              {c.example}
            </a>
          </div>
        </div>

        <div className="animate-rise animation-delay-100 overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_12px_40px_rgba(15,23,42,0.07)]">
          <div className="bg-[#0b3536] p-5 text-white sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-sm font-semibold">{c.cardTitle}</p>
              <span className="rounded-full border border-teal-200/40 px-2.5 py-1 text-xs text-teal-100">
                {c.illustrative}
              </span>
            </div>
            <p className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">{c.held}</p>
            <p className="mt-2 text-sm leading-relaxed text-teal-50">{c.diff}</p>
          </div>
          <dl className="px-5 py-4">
            {c.rows.map((row) => (
              <div key={row.label} className="flex items-baseline justify-between gap-3 border-b border-[#e2e8f0] py-2.5 last:border-b-0">
                <dt className="text-sm text-[#0f172a]/65">{row.label}</dt>
                <dd className="text-right font-display text-sm font-semibold text-[#0f172a]">{row.value}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-[#e2e8f0] px-5 py-3.5">
            <a href="#contoh" className="font-display text-sm font-semibold text-[#0f766e] transition-colors hover:text-[#0f172a]">
              {c.fullLink}
            </a>
          </p>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
