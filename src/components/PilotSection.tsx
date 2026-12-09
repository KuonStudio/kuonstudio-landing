import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';

const COPY = {
  id: {
    eyebrow: 'Cara mulai',
    title: 'Coba dulu 2 minggu di satu pekerjaan',
    body: 'Tidak perlu langsung proyek besar. Pilih satu pekerjaan paling makan waktu, lalu nilai hasilnya sendiri.',
    steps: [
      { period: 'Minggu 1', title: 'Susun & uji akurasi', text: 'Kita sepakati tugas dan batasnya, latih agen dari SOP/datamu, lalu uji pakai kasus nyata.' },
      { period: 'Minggu 2', title: 'Dipakai tim harian', text: 'Agen jalan di sistemmu. Setiap aksi penting tetap berhenti menunggu persetujuan staf.' },
      { period: 'Akhir minggu 2', title: 'Putuskan dari hasil', text: 'Kamu terima laporan waktu yang dihemat, akurasi, dan biaya bulanan — baru putuskan mau lanjut atau cukup.' },
    ],
    note: 'Harga tetap disepakati di awal · Kode dan data milikmu · Bisa dipasang di servermu sendiri.',
    quiz: 'Belum tahu mulai dari mana? Isi cek kesiapan 2 menit',
  },
  en: {
    eyebrow: 'How we work',
    title: 'Start with a 2-week pilot on one job',
    body: 'No big commitment up front. Pick one time-consuming job and judge the results with real numbers.',
    steps: [
      { period: 'Week 1', title: 'Build & test accuracy', text: 'We agree on scope and limits, train the agent on your SOPs/data, and test it on real cases.' },
      { period: 'Week 2', title: 'Used by your team', text: 'The agent runs in your daily tools. Sensitive actions always wait for staff approval.' },
      { period: 'End of week 2', title: 'Decide from the report', text: 'You get a report on time saved, accuracy, and monthly cost — then decide whether to continue.' },
    ],
    note: 'Fixed price agreed upfront · You own the code and data · Can run on your own server.',
    quiz: 'Not sure where to start? Take the 2-minute readiness check',
  },
};

const PilotSection = () => {
  const c = useCopy(COPY);
  return (
    <section id="process" className="py-16 md:py-24">
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.6rem)] text-[#141413] max-w-3xl">
          {c.title}
        </h2>
        <p className="mt-3 text-lg text-[#141413]/70">{c.body}</p>

        <ol className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {c.steps.map((step) => (
            <li key={step.title} className="border-l-2 border-[#d97757] pl-5">
              <p className="font-display font-semibold text-sm text-[#b4532f]">{step.period}</p>
              <h3 className="mt-1.5 font-display font-semibold text-lg text-[#141413]">{step.title}</h3>
              <p className="mt-2 text-[15px] text-[#141413]/70">{step.text}</p>
            </li>
          ))}
        </ol>

        <p className="mt-8 font-display font-semibold text-[15px] text-[#141413]">{c.note}</p>
        <p className="mt-3">
          <Link to="/cek-kesiapan" className="font-display font-semibold text-[15px] text-[#98482f] hover:text-[#141413] transition-colors">
            {c.quiz} &rarr;
          </Link>
        </p>
      </div>
    </section>
  );
};

export default PilotSection;
