import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';

interface Row {
  title: string;
  desc: string;
}

interface ServiceRow {
  name: string;
  price: string;
  desc: string;
  examples: string[];
}

interface PackageRow {
  name: string;
  price: string;
  desc: string;
}

const SERVICES_COPY: Record<'id' | 'en', {
  title: string;
  intro: string;
  examplesSummary: string;
  rows: ServiceRow[];
  noteSummary: string;
  note: string;
}> = {
  id: {
    title: 'Layanan untuk tim Anda',
    intro: 'Kami menyesuaikan alur kerja dengan aplikasi dan aturan tim Anda. Berikut perkiraan biaya untuk proyek penuh.',
    examplesSummary: 'Contoh pekerjaan',
    rows: [
      {
        name: 'Kuon Business Agents',
        price: 'Rp10–40 juta / proyek',
        desc: 'Hubungkan WhatsApp, email, dan kalender agar setiap permintaan punya tindak lanjut.',
        examples: [
          'Penawaran dan pengingat untuk tim penjualan',
          'Jadwal kunjungan pelanggan',
          'Laporan keluhan per cabang',
        ],
      },
      {
        name: 'Kuon Document Intelligence',
        price: 'Rp5–20 juta / proyek',
        desc: 'Temukan berkas yang kurang, tenggat kontrak, atau selisih tagihan tanpa membaca setiap halaman.',
        examples: [
          'Cek kelengkapan formulir pendaftaran',
          'Ringkasan kontrak dan tanggal perpanjangan',
          'Pencocokan tagihan, pesanan, dan surat jalan',
        ],
      },
      {
        name: 'Kuon Private AI',
        price: 'Rp25–100 juta+ / proyek',
        desc: 'Jalankan AI di server Anda. Setiap tim bisa mencari jawaban dari dokumen yang boleh mereka baca.',
        examples: [
          'Pasang di server kantor atau VPS privat Anda',
          'Pencarian panduan kerja dengan rujukan sumber',
          'Pengaturan akses dan riwayat penggunaan',
        ],
      },
    ],
    noteSummary: 'Apa yang menentukan biaya proyek?',
    note: 'Lingkup disepakati dulu sebelum dikerjakan. Perangkat keras server di luar harga Private AI.',
  },
  en: {
    title: 'Services for your team',
    intro: 'We build around your existing apps and business rules. These estimates cover a full project.',
    examplesSummary: 'Example jobs',
    rows: [
      {
        name: 'Kuon Business Agents',
        price: 'Rp10–40M / project',
        desc: 'Connect WhatsApp, email and calendars so your team can follow up on every request.',
        examples: [
          'Sales quotes and follow-up reminders',
          'Customer appointment scheduling',
          'Complaint reports by location',
        ],
      },
      {
        name: 'Kuon Document Intelligence',
        price: 'Rp5–20M / project',
        desc: 'Spot missing files, contract deadlines or invoice discrepancies without reading every page.',
        examples: [
          'Registration completeness checks',
          'Contract summaries and renewal dates',
          'Invoice, order and delivery note matching',
        ],
      },
      {
        name: 'Kuon Private AI',
        price: 'Rp25–100M+ / project',
        desc: 'Run AI on your own server. Each team can find answers in the documents they have permission to read.',
        examples: [
          'Install on your office server or private VPS',
          'Handbook search with source references',
          'Access controls and usage history',
        ],
      },
    ],
    noteSummary: 'What determines the project cost?',
    note: 'Scope is agreed before work starts. Server hardware is excluded from Private AI pricing.',
  },
};

const PACKAGES_COPY: Record<'id' | 'en', {
  title: string;
  intro: string;
  startHere: string;
  rows: PackageRow[];
  noteSummary: string;
  note: string;
  cta: string;
}> = {
  id: {
    title: 'Estimasi biaya per tahap',
    intro: 'Uji satu alur kerja sebelum memutuskan investasi lebih besar. Perawatan bulanan terpisah.',
    startHere: 'Mulai di sini',
    rows: [
      {
        name: 'AI Proof of Concept',
        price: 'Rp3–5 juta / proyek',
        desc: 'Tim Anda mencoba prototipe dengan contoh data sendiri. Kami menilai hasilnya bersama Anda.',
      },
      {
        name: 'AI Business Automation',
        price: 'Rp8–20 juta / proyek',
        desc: 'Satu alur kerja lengkap, dari permintaan masuk hingga persetujuan staf, beserta panduan penggunaan.',
      },
      {
        name: 'Custom Agentic AI System',
        price: 'Rp25–75 juta+ / proyek',
        desc: 'Agen AI di server privat menghubungkan pekerjaan lintas tim, dari penjualan hingga layanan pelanggan.',
      },
      {
        name: 'AI Managed Services',
        price: 'Rp1,5–10 juta / bulan',
        desc: 'Perawatan bulanan: pemantauan, pembaruan, evaluasi, dan perbaikan sesuai kontrak.',
      },
    ],
    noteSummary: 'Kuon 1 berjalan lokal di server Anda — tanpa biaya token AI per panggilan.',
    note: 'Harga paket tidak termasuk server dan integrasi tambahan. Semua harga estimasi awal, bukan tarif final — angka pasti setelah lingkup disepakati.',
    cta: 'Minta estimasi untuk kasus Anda →',
  },
  en: {
    title: 'Estimated costs by stage',
    intro: 'Try one workflow before committing to a larger project. Monthly support is separate.',
    startHere: 'Start here',
    rows: [
      {
        name: 'AI Proof of Concept',
        price: 'Rp3–5M / project',
        desc: 'One use case, a prototype on your team’s real data, plus feasibility assessment.',
      },
      {
        name: 'AI Business Automation',
        price: 'Rp8–20M / project',
        desc: 'One complete workflow from incoming request to staff approval, with a user guide.',
      },
      {
        name: 'Custom Agentic AI System',
        price: 'Rp25–75M+ / project',
        desc: 'AI agents on a private server coordinate work across teams, from sales to customer support.',
      },
      {
        name: 'AI Managed Services',
        price: 'Rp1.5–10M / month',
        desc: 'Monthly care: monitoring, updates, evaluation, and contracted fixes.',
      },
    ],
    noteSummary: 'Kuon 1 runs locally on your server — no per-call AI token charges.',
    note: 'Package prices exclude server hardware and extra integrations. All prices are early estimates, not final rates — the exact figure follows the agreed scope.',
    cta: 'Request an estimate for your case →',
  },
};

const PROCESS_COPY: Record<'id' | 'en', { title: string; rows: Row[]; guideLink: string }> = {
  id: {
    title: 'Cara mulai dalam tiga langkah',
    guideLink: 'Lihat panduan persiapan →',
    rows: [
      {
        title: 'Pilih satu pekerjaan',
        desc: 'Pilih tugas yang paling menyita waktu dan tentukan hasil yang ingin Anda ukur.',
      },
      {
        title: 'Uji bersama tim',
        desc: 'Tim Anda memeriksa hasil AI sebelum menyetujui tindakan penting.',
      },
      {
        title: 'Nilai manfaatnya',
        desc: 'Bandingkan waktu yang dihemat dengan biaya bulanan sebelum memutuskan untuk lanjut.',
      },
    ],
  },
  en: {
    title: 'Getting started in three steps',
    guideLink: 'See the preparation guide and checklist →',
    rows: [
      {
        title: 'Pick one job',
        desc: 'Pick a time-consuming task and decide which results to measure.',
      },
      {
        title: 'Test it with your team',
        desc: 'Your team reviews the results before approving important actions.',
      },
      {
        title: 'Decide from the results',
        desc: 'Compare time saved with monthly costs before deciding whether to continue.',
      },
    ],
  },
};

function NumberedRows({ rows }: { rows: Row[] }) {
  return (
    <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-6 lg:gap-8">
      {rows.map((row, i) => (
        <li key={row.title} className="border-t border-dashed border-[var(--burnt)] pt-5">
          <span className="mono-badge font-mono text-sm">
            {String(i + 1).padStart(2, '0')}
          </span>
          <h3 className="mt-3 font-display text-lg font-[635] tracking-[-0.04em] text-[var(--ink)]">{row.title}</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-[var(--muted)]">{row.desc}</p>
        </li>
      ))}
    </ol>
  );
}

export const ServicesSection = () => {
  const c = useCopy(SERVICES_COPY);
  return (
    <section id="layanan" className="scroll-mt-24 py-14 md:py-[4.5rem]">
      <div className="wrap">
        <h2 className="max-w-2xl font-display text-[clamp(1.9rem,3vw,2.55rem)] font-[590] leading-[1.1] tracking-[-0.055em] text-[var(--ink)]">
          {c.title}
        </h2>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-[var(--muted)]">{c.intro}</p>

        <ol className="mt-8">
          {c.rows.map((row, i) => (
            <li key={row.name} className="border-t border-[var(--line)] py-6 last:border-b md:py-7">
              <div className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-[3.5rem_1fr_auto] sm:items-baseline">
                <span className="hidden font-display text-sm font-semibold text-[var(--burnt)] sm:block">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="font-display text-xl font-semibold text-[var(--ink)] md:text-2xl">{row.name}</h3>
                <p className="font-display text-base font-bold text-[var(--burnt)] sm:text-right sm:text-lg">{row.price}</p>
              </div>
              <div className="mt-3 sm:pl-[4.75rem]">
                <p className="max-w-3xl text-[15px] leading-relaxed text-[var(--muted)]">{row.desc}</p>
                <details className="mt-3">
                  <summary className="cursor-pointer font-display text-[13px] font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]">
                    {c.examplesSummary}
                  </summary>
                  <ul className="mt-2.5 flex flex-wrap gap-2">
                    {row.examples.map((ex) => (
                      <li
                        key={ex}
                        className="inline-flex items-center rounded-full border border-[var(--line)] bg-[var(--card)] px-3 py-1.5 text-[13px] font-medium text-[var(--muted)]"
                      >
                        {ex}
                      </li>
                    ))}
                  </ul>
                </details>
              </div>
            </li>
          ))}
        </ol>

        <details className="mt-5 max-w-3xl">
          <summary className="cursor-pointer text-sm font-medium leading-relaxed text-[var(--muted)] transition-colors hover:text-[var(--burnt)]">
            {c.noteSummary}
          </summary>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{c.note}</p>
        </details>
      </div>
    </section>
  );
};

export const PackagesSection = () => {
  const c = useCopy(PACKAGES_COPY);
  return (
    <section id="paket" className="scroll-mt-24 border-t border-[var(--line)] py-14 md:py-[4.5rem]">
      <div className="wrap">
        <h2 className="max-w-2xl font-display text-[clamp(1.9rem,3vw,2.55rem)] font-[590] leading-[1.1] tracking-[-0.055em] text-[var(--ink)]">
          {c.title}
        </h2>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-[var(--muted)]">{c.intro}</p>

        <ol className="mt-8 space-y-3">
          {c.rows.map((row, i) => (
            <li
              key={row.name}
              className={`shadow-signature grid grid-cols-1 gap-x-6 gap-y-1.5 rounded-[1.32rem] border px-5 py-5 sm:grid-cols-[3.5rem_1fr_auto] sm:items-baseline md:px-6 ${
                i === 0
                  ? 'border-[var(--deep)] bg-[var(--tint)]'
                  : 'border-[var(--line)] bg-[var(--card)]'
              }`}
            >
              <span className="hidden font-display text-sm font-semibold text-[var(--burnt)] sm:block">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div>
                <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-display text-lg font-semibold text-[var(--ink)]">
                  {row.name}
                  {i === 0 && (
                    <span className="inline-flex items-center rounded-full bg-[var(--hot)] px-2.5 py-0.5 font-display text-[11px] font-bold text-[var(--ink)]">
                      {c.startHere}
                    </span>
                  )}
                </h3>
                <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-[var(--muted)]">{row.desc}</p>
              </div>
              <p className="font-display text-base font-bold text-[var(--ink)] sm:text-right sm:text-lg">{row.price}</p>
            </li>
          ))}
        </ol>

        <details className="mt-5 max-w-3xl">
          <summary className="cursor-pointer text-sm font-medium leading-relaxed text-[var(--muted)] transition-colors hover:text-[var(--burnt)]">
            {c.noteSummary}
          </summary>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{c.note}</p>
        </details>
        <p className="mt-4">
          <a href="#contact" className="font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]">
            {c.cta}
          </a>
        </p>
      </div>
    </section>
  );
};

export const ProcessSection = () => {
  const c = useCopy(PROCESS_COPY);
  return (
    <section id="mulai" className="scroll-mt-24 border-t border-[var(--line)] py-14 md:py-[4.5rem]">
      <div className="wrap">
        <h2 className="max-w-2xl font-display text-[clamp(1.9rem,3vw,2.55rem)] font-[590] leading-[1.1] tracking-[-0.055em] text-[var(--ink)]">
          {c.title}
        </h2>
        <NumberedRows rows={c.rows} />
        <p className="mt-6">
          <Link
            to="/mulai"
            className="font-display text-sm font-semibold text-[var(--burnt)] transition-colors hover:text-[var(--ink)]"
          >
            {c.guideLink}
          </Link>
        </p>
      </div>
    </section>
  );
};
