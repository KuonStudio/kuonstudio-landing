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
  target: string;
}

interface PackageRow {
  name: string;
  price: string;
  desc: string;
}

const SERVICES_COPY: Record<'id' | 'en', {
  eyebrow: string;
  intro: string;
  areas: string;
  rows: ServiceRow[];
  forWho: string;
  note: string;
}> = {
  id: {
    eyebrow: 'Layanan',
    intro:
      'Tiga layanan utama, masing-masing mulai dari satu pekerjaan nyata di sistem yang sudah kamu pakai — tanpa mengganti software lama, dan staf tetap memegang persetujuan.',
    areas:
      'Area kerja: finance, operasi, layanan pelanggan, dokumen, QA, analisis data, back office, dan infrastruktur privat.',
    rows: [
      {
        name: 'Kuon Document Intelligence',
        price: 'Rp5–20 juta / proyek',
        desc: 'Ekstraksi, perbandingan, dan validasi dokumen: data terbaca rapi, selisih ditandai aturan, sisanya diperiksa staf.',
        examples: [
          'Invoice vs PO vs surat jalan — finance & pengadaan',
          'Ekstraksi kontrak dan penawaran vendor',
          'Kelengkapan formulir dan berkas — operasi & back office',
        ],
        target: 'distributor, kantor akuntan, F&B multi-outlet, dan tim back office yang banyak dokumen.',
      },
      {
        name: 'Kuon Business Agents',
        price: 'Rp10–40 juta / proyek',
        desc: 'Agent untuk SOP, administrasi, dan layanan pelanggan: menyiapkan dan mencatat draf, berhenti untuk ACC sebelum aksi penting.',
        examples: [
          'Rekap dan pencatatan harian dari chat dan email',
          'Tanya-jawab SOP, katalog, dan kebijakan dengan sumber',
          'Draf balasan dan analisis data sederhana untuk PIC',
        ],
        target: 'tim operasi, CS, dan back office yang sudah memakai ERP/POS dan aplikasi internal.',
      },
      {
        name: 'Kuon Private AI',
        price: 'Rp25–100 juta+ / proyek',
        desc: 'AI di servermu sendiri: basis pengetahuan, hak akses, gateway API, dan pemantauan — data tidak dikirim ke layanan AI publik. Di luar perangkat keras.',
        examples: [
          'Instalasi di server privat kantor atau VPS privatmu',
          'Basis pengetahuan, hak akses per tim, gateway API ke ERP/POS',
          'Pemantauan, log, dan evaluasi berkala — QA & infrastruktur privat',
        ],
        target: 'perusahaan dengan data sensitif, banyak cabang, atau kebutuhan tata kelola akses.',
      },
    ],
    forWho: 'Untuk siapa',
    note: 'Kisaran di atas adalah contoh estimasi per solusi — beda dengan paket bertahap di bawah. Contoh pekerjaan adalah ilustrasi pilot, bukan janji fitur: lingkup dan batasnya disepakati dulu, lalu dibuktikan hasilnya.',
  },
  en: {
    eyebrow: 'Services',
    intro:
      'Three core services, each starting from one real job inside the systems you already use — without replacing legacy software, and with your staff holding approval.',
    areas:
      'Work areas: finance, operations, customer service, documents, QA, data analysis, back office, and private infrastructure.',
    rows: [
      {
        name: 'Kuon Document Intelligence',
        price: 'Rp5–20M / project',
        desc: 'Document extraction, comparison, and validation: data read cleanly, discrepancies flagged by rules, the rest left for staff to check.',
        examples: [
          'Invoice vs PO vs delivery note — finance & procurement',
          'Contract and vendor-quote extraction',
          'Form and file completeness — operations & back office',
        ],
        target: 'distributors, accounting offices, multi-outlet F&B, and document-heavy back offices.',
      },
      {
        name: 'Kuon Business Agents',
        price: 'Rp10–40M / project',
        desc: 'Agents for SOPs, administration, and customer service: they prepare and log drafts, then stop for approval before any important action.',
        examples: [
          'Daily recaps and logging from chat and email',
          'Q&A over SOPs, catalogs, and policies, with sources',
          'Reply drafts and simple data analysis for review',
        ],
        target: 'operations, CS, and back-office teams already running ERP/POS and internal apps.',
      },
      {
        name: 'Kuon Private AI',
        price: 'Rp25–100M+ / project',
        desc: 'AI on your own server: knowledge base, access rights, API gateway, and monitoring — data never goes to public AI services. Hardware excluded.',
        examples: [
          'Installation on your office server or private VPS',
          'Knowledge base, per-team access rights, API gateway to ERP/POS',
          'Monitoring, logs, and periodic evaluation — QA & private infra',
        ],
        target: 'companies with sensitive data, many branches, or access-governance needs.',
      },
    ],
    forWho: 'Best for',
    note: 'Ranges above are example estimates per solution — separate from the staged packages below. Example jobs are pilot illustrations, not feature promises: scope and limits are agreed first, then proven.',
  },
};

const PACKAGES_COPY: Record<'id' | 'en', {
  eyebrow: string;
  intro: string;
  rows: PackageRow[];
  note: string;
  cta: string;
}> = {
  id: {
    eyebrow: 'Paket',
    intro: 'Paket berdasarkan tahap pengerjaan — beda dengan estimasi per solusi di atas. Mulai kecil, ukur hasilnya, lanjut bila terbukti.',
    rows: [
      {
        name: 'AI Proof of Concept',
        price: 'Rp3–5 juta / proyek',
        desc: '1 kasus pekerjaan, prototipe yang bisa dicoba timmu, sampel data nyata, plus penilaian kelayakan dan potensi ROI.',
      },
      {
        name: 'AI Business Automation',
        price: 'Rp8–20 juta / proyek',
        desc: 'Satu alur kerja utuh: integrasi API, basis pengetahuan, dasbor sederhana, titik persetujuan staf, pemasangan, dan dokumentasi.',
      },
      {
        name: 'Custom Agentic AI System',
        price: 'Rp25–75 juta+ / proyek',
        desc: 'Sistem khusus untuk ERP/POS dan aplikasi internalmu: server privat, evaluasi, keamanan akses, dan pemantauan sejak awal.',
      },
      {
        name: 'AI Managed Services',
        price: 'Rp1,5–10 juta / bulan',
        desc: 'Pemantauan, perawatan, pembaruan, evaluasi berkala, dan perbaikan sesuai kontrak — supaya sistem tetap akurat setelah pilot.',
      },
    ],
    note: 'Semua harga adalah usulan estimasi, bukan tarif resmi — angka final tergantung cakupan setelah diskusi. Biaya token AI, GPU/server, lisensi, dan integrasi tambahan dihitung terpisah.',
    cta: 'Minta estimasi untuk kasusmu →',
  },
  en: {
    eyebrow: 'Packages',
    intro: 'Packages by delivery stage — separate from the per-solution estimates above. Start small, measure the result, continue when it proves out.',
    rows: [
      {
        name: 'AI Proof of Concept',
        price: 'Rp3–5M / project',
        desc: '1 use case, a working prototype your team can try, real data samples, plus feasibility and ROI assessment.',
      },
      {
        name: 'AI Business Automation',
        price: 'Rp8–20M / project',
        desc: 'One complete workflow: API integration, knowledge base, simple dashboard, staff approval points, installation, and documentation.',
      },
      {
        name: 'Custom Agentic AI System',
        price: 'Rp25–75M+ / project',
        desc: 'A custom system for your ERP/POS and internal apps: private server, evaluation, access security, and monitoring from day one.',
      },
      {
        name: 'AI Managed Services',
        price: 'Rp1.5–10M / month',
        desc: 'Monitoring, maintenance, updates, periodic evaluation, and fixes under contract — so the system stays accurate after the pilot.',
      },
    ],
    note: 'All prices are proposed estimates, not an official rate card — the final figure depends on scope after discussion. AI token, GPU/server, licence, and extra integration costs are billed separately.',
    cta: 'Request an estimate for your case →',
  },
};

const PROCESS_COPY: Record<'id' | 'en', { eyebrow: string; rows: Row[]; guideLink: string }> = {
  id: {
    eyebrow: 'Cara mulai',
    guideLink: 'Lihat panduan persiapan & checklist implementasi →',
    rows: [
      {
        title: 'Mulai dari satu pekerjaan',
        desc: 'Pilih tugas yang paling makan waktu, sepakati batasnya, lalu uji akurasinya selama dua minggu.',
      },
      {
        title: 'Dipakai harian dengan ACC staf',
        desc: 'Agen berjalan di sistemmu, tetapi setiap aksi penting berhenti menunggu persetujuan staf.',
      },
      {
        title: 'Putuskan dari hasilnya',
        desc: 'Terima laporan waktu yang dihemat dan biaya bulanannya, lalu putuskan lanjut atau berhenti.',
      },
    ],
  },
  en: {
    eyebrow: 'How it starts',
    guideLink: 'See implementation guide & readiness checklist →',
    rows: [
      {
        title: 'Start with one job',
        desc: 'Pick the most time-consuming task, agree on its limits, and test accuracy over two weeks.',
      },
      {
        title: 'Used daily, staff-approved',
        desc: 'The agent runs inside your systems, but every important action waits for staff approval.',
      },
      {
        title: 'Decide from the results',
        desc: 'Receive a report on time saved and monthly cost, then choose to continue or stop.',
      },
    ],
  },
};

function NumberedRows({ rows }: { rows: Row[] }) {
  return (
    <ol className="mt-6">
      {rows.map((row, i) => (
        <li
          key={row.title}
          className="grid grid-cols-[2.5rem_1fr] items-baseline gap-x-4 gap-y-1 border-t border-[#e2e8f0] py-5 last:border-b sm:grid-cols-[3.5rem_260px_1fr] sm:gap-x-6"
        >
          <span className="font-display text-sm font-semibold text-[#0f766e]">
            {String(i + 1).padStart(2, '0')}
          </span>
          <span className="font-display text-lg font-semibold text-[#0f172a]">{row.title}</span>
          <span className="col-span-2 text-[15px] text-[#0f172a]/65 sm:col-span-1">{row.desc}</span>
        </li>
      ))}
    </ol>
  );
}

export const ServicesSection = () => {
  const c = useCopy(SERVICES_COPY);
  return (
    <section id="layanan" className="scroll-mt-20 py-16 md:py-20">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <p className="mt-4 max-w-2xl font-display text-xl font-medium leading-relaxed text-[#0f172a] md:text-2xl">
          {c.intro}
        </p>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#0f172a]/60">{c.areas}</p>

        <ol className="mt-8">
          {c.rows.map((row, i) => (
            <li key={row.name} className="border-t border-[#e2e8f0] py-6 last:border-b md:py-7">
              <div className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-[3.5rem_1fr_auto] sm:items-baseline">
                <span className="hidden font-display text-sm font-semibold text-[#0f766e] sm:block">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="font-display text-xl font-semibold text-[#0f172a] md:text-2xl">{row.name}</h3>
                <p className="font-display text-base font-bold text-[#0f766e] sm:text-right sm:text-lg">{row.price}</p>
              </div>
              <div className="mt-3 sm:pl-[4.75rem]">
                <p className="max-w-3xl text-[15px] leading-relaxed text-[#0f172a]/70">{row.desc}</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {row.examples.map((ex) => (
                    <li
                      key={ex}
                      className="inline-flex items-center rounded-full border border-[#e2e8f0] bg-white px-3 py-1.5 text-[13px] font-medium text-[#0f172a]/75"
                    >
                      {ex}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#0f172a]/60">
                  <span className="font-display font-semibold uppercase tracking-wide text-[#0f172a]/50">{c.forWho}: </span>
                  {row.target}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[#0f172a]/55">{c.note}</p>
      </div>
    </section>
  );
};

export const PackagesSection = () => {
  const c = useCopy(PACKAGES_COPY);
  return (
    <section id="paket" className="scroll-mt-20 border-t border-[#e2e8f0] py-16 md:py-20">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <p className="mt-4 max-w-2xl font-display text-xl font-medium leading-relaxed text-[#0f172a] md:text-2xl">
          {c.intro}
        </p>

        <ol className="mt-8">
          {c.rows.map((row, i) => (
            <li
              key={row.name}
              className="grid grid-cols-1 gap-x-6 gap-y-1.5 border-t border-[#e2e8f0] py-5 last:border-b sm:grid-cols-[3.5rem_1fr_auto] sm:items-baseline md:py-6"
            >
              <span className="hidden font-display text-sm font-semibold text-[#0f766e] sm:block">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold text-[#0f172a]">{row.name}</h3>
                <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-[#0f172a]/65">{row.desc}</p>
              </div>
              <p className="font-display text-base font-bold text-[#0f172a] sm:text-right sm:text-lg">{row.price}</p>
            </li>
          ))}
        </ol>

        <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[#0f172a]/55">{c.note}</p>
        <p className="mt-4">
          <a href="#contact" className="font-display text-sm font-semibold text-[#0f766e] transition-colors hover:text-[#0f172a]">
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
    <section id="mulai" className="scroll-mt-20 border-t border-[#e2e8f0] py-16 md:py-20">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <NumberedRows rows={c.rows} />
        <p className="mt-6">
          <Link
            to="/mulai"
            className="font-display text-sm font-semibold text-[#0f766e] transition-colors hover:text-[#0f172a]"
          >
            {c.guideLink}
          </Link>
        </p>
      </div>
    </section>
  );
};
