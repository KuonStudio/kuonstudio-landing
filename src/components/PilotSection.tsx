import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';

const COPY = {
  id: {
    eyebrow: 'Uji coba dua minggu',
    title: 'Mulai kecil, ukur hasilnya',
    body: 'Pilih satu pekerjaan yang paling menyita waktu timmu. Dua minggu kemudian kamu punya angka untuk memutuskan: lanjut, minta perubahan, atau berhenti.',
    steps: [
      { period: 'Minggu pertama', title: 'Tentukan pekerjaannya', text: 'Dalam dua pertemuan, kita sepakati tugas, data yang dipakai, batas yang tidak boleh dilanggar AI, dan cara menilai hasilnya.' },
      { period: 'Minggu kedua', title: 'Dipakai timmu', text: 'AI berjalan di aplikasi harianmu. Kami mendampingi staf dan memperbaiki alurnya setiap hari.' },
      { period: 'Akhir uji coba', title: 'Lihat angkanya', text: 'Kamu menerima laporan waktu kerja, jumlah kesalahan, dan perkiraan biaya AI per bulan.' },
    ],
    price: 'Harga tetap, disepakati sebelum mulai.',
    trustTitle: 'Kamu tetap pegang kendali',
    trust: [
      { title: 'Persetujuan sebelum bertindak', text: 'AI tidak mengirim pesan, membayar, atau menghapus data tanpa persetujuan stafmu.' },
      { title: 'Semua tercatat', text: 'Kamu bisa melihat apa yang dibaca dan diusulkan AI, serta siapa yang menyetujuinya.' },
      { title: 'Datamu di tanganmu', text: 'Data disimpan di akunmu. Untuk data sensitif, sistem bisa dipasang di servermu sendiri.' },
    ],
    quizLink: 'Belum yakin mulai dari mana? Cek kesiapan bisnismu',
    raporLink: 'Lihat dulu bentuk rapor ujinya di demo Rapor Uji AI',
    researchLink: 'Untuk tim teknis & CTO: riset dan benchmark kami',
  },
  en: {
    eyebrow: 'Two-week trial',
    title: 'Start small, measure the result',
    body: 'Pick the one job that eats the most of your team’s time. Two weeks later you have numbers to decide: continue, adjust, or stop.',
    steps: [
      { period: 'Week 1', title: 'Define the job', text: 'In two calls we agree the task, the data it uses, the limits AI must not cross, and how we judge the result.' },
      { period: 'Week 2', title: 'Your team uses it', text: 'AI runs inside the tools you use every day. We work alongside your staff and improve the flow daily.' },
      { period: 'End of trial', title: 'See the numbers', text: 'You receive a report on time spent, error count, and the estimated monthly AI cost.' },
    ],
    price: 'Fixed price, agreed before we start.',
    trustTitle: 'You stay in control',
    trust: [
      { title: 'Approval before action', text: 'AI does not send messages, make payments, or delete data without your staff’s approval.' },
      { title: 'Everything is logged', text: 'You can see what AI read and proposed, and who approved it.' },
      { title: 'Your data stays with you', text: 'Data lives in your accounts. For sensitive data, the system can run on your own server.' },
    ],
    quizLink: 'Not sure where to start? Check your business readiness',
    raporLink: 'See the report-card format first in the AI Report Card demo',
    researchLink: 'For technical teams & CTOs: our research and benchmarks',
  },
};

const PilotSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="process" className="py-16 md:py-24 bg-white border-y border-[#e8e6dc]">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] text-[#141413] max-w-3xl">{c.title}</h2>
        <p className="mt-4 text-lg text-[#141413]/70">{c.body}</p>

        <ol className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
          {c.steps.map((step) => (
            <li key={step.title} className="border-l-2 border-[#d97757] pl-5">
              <p className="font-display font-semibold text-sm text-[#b4532f]">
                {step.period}
              </p>
              <h3 className="mt-2 font-display font-semibold text-lg text-[#141413]">{step.title}</h3>
              <p className="mt-2 text-[#141413]/70">{step.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 font-display font-semibold text-[#141413]">{c.price}</p>

        <div className="mt-12 bg-[#e8e6dc]/50 border border-[#e8e6dc] rounded-2xl p-7 md:p-10">
          <h3 className="font-display font-semibold text-xl text-[#141413]">{c.trustTitle}</h3>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {c.trust.map((item) => (
              <div key={item.title}>
                <p className="font-display font-semibold text-[#141413]">{item.title}</p>
                <p className="mt-1.5 text-[#141413]/70">{item.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              to="/cek-kesiapan"
              className="inline-flex items-center gap-2 font-display font-semibold text-[15px] text-[#141413] hover:text-[#98482f] transition-colors"
            >
              {c.quizLink} &rarr;
            </Link>
            <Link
              to="/rapor-uji"
              className="inline-flex items-center gap-2 font-display font-semibold text-[15px] text-[#141413] hover:text-[#98482f] transition-colors"
            >
              {c.raporLink} &rarr;
            </Link>
            <Link
              to="/research"
              className="inline-flex items-center gap-2 font-display font-semibold text-[15px] text-[#141413]/70 hover:text-[#141413] transition-colors"
            >
              {c.researchLink} &rarr;
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PilotSection;
