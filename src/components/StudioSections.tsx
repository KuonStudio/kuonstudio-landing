import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';

interface Row {
  title: string;
  desc: string;
}

const SERVICES_COPY: Record<'id' | 'en', { eyebrow: string; intro: string; rows: Row[] }> = {
  id: {
    eyebrow: 'Layanan',
    intro:
      'Kami bangun, latih, dan pasang agen AI di dalam sistem yang sudah kamu pakai — tanpa mengganti software lama.',
    rows: [
      {
        title: 'Agen operasional harian',
        desc: 'Membaca chat, mengecek stok dan rekap kas di POS atau ERP, lalu menyiapkan draf aksi untuk disetujui staf.',
      },
      {
        title: 'Dilatih dari SOP dan datamu',
        desc: 'Jawaban mengikuti katalog, harga, dan aturan kantormu sendiri, lengkap dengan sumber yang bisa dicek.',
      },
      {
        title: 'Privat dan teruji dulu',
        desc: 'Dipasang di servermu sendiri dan diuji dengan kasus nyata kantormu sebelum dipakai tim.',
      },
    ],
  },
  en: {
    eyebrow: 'Services',
    intro:
      'We build, train, and deploy AI agents inside the systems you already use — without replacing your existing software.',
    rows: [
      {
        title: 'Daily operations agent',
        desc: 'Reads chats, checks stock and cash recaps in your POS or ERP, then prepares draft actions for staff approval.',
      },
      {
        title: 'Trained on your SOPs and data',
        desc: 'Answers follow your own catalog, pricing, and office rules, with sources you can verify.',
      },
      {
        title: 'Private, tested first',
        desc: 'Deployed on your own server and tested against your real cases before your team uses it.',
      },
    ],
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
        <NumberedRows rows={c.rows} />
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
