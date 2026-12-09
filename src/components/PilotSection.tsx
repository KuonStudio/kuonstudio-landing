import { Link } from 'react-router-dom';
import { useCopy } from '@/lib/i18n';

const COPY = {
  id: {
    eyebrow: 'Pilot 2 minggu',
    title: 'Mulai kecil. Ukur angkanya. Putuskan.',
    body: 'Pilih satu pekerjaan yang paling menyita waktu timmu. Dua minggu kemudian kamu punya angka untuk lanjut, ubah, atau berhenti.',
    steps: [
      { period: 'Minggu 1', title: 'Tentukan pekerjaan & batasnya', text: 'Sepakati tugas, data yang dipakai, dan batas yang tidak boleh dilanggar agen.' },
      { period: 'Minggu 2', title: 'Dipakai timmu', text: 'Agen berjalan di aplikasi harianmu, dengan ACC staf di setiap aksi sensitif.' },
      { period: 'Akhir pilot', title: 'Lihat rapor angkanya', text: 'Terima laporan waktu kerja, kesalahan, akurasi, dan perkiraan biaya AI per bulan.' },
    ],
    price: 'Harga tetap · Diuji akurasinya sebelum live · Data privat di servermu',
    trustTitle: 'Kamu tetap pegang kendali',
    trust: [
      { title: 'Persetujuan sebelum bertindak', text: 'Tidak ada pesan terkirim, jurnal, atau pengiriman tanpa ACC stafmu.' },
      { title: 'Semua tercatat', text: 'Apa yang dibaca agen, apa yang diusulkan, dan siapa yang menyetujui — semua di audit log.' },
      { title: 'Datamu di tanganmu', text: 'Data tetap di akun/servermu dan sistem lama tetap dipakai.' },
    ],
    demoLink: 'Lihat dulu demo agen & rapor ujinya',
    researchLink: 'Untuk CTO & Tim IT: riset & benchmark',
  },
  en: {
    eyebrow: '2-week pilot',
    title: 'Start small. Measure it. Decide.',
    body: 'Pick the one job that eats most of your team’s time. Two weeks later you have numbers to continue, adjust, or stop.',
    steps: [
      { period: 'Week 1', title: 'Define the job & its limits', text: 'Agree the task, the data it uses, and the limits the agent must never cross.' },
      { period: 'Week 2', title: 'Your team uses it', text: 'The agent runs in your daily apps, with staff approval on every sensitive action.' },
      { period: 'End of pilot', title: 'See the numbers', text: 'Receive a report on time saved, errors, accuracy, and estimated monthly AI cost.' },
    ],
    price: 'Fixed price · Accuracy-tested before go-live · Private on your server',
    trustTitle: 'You stay in control',
    trust: [
      { title: 'Approval before action', text: 'No message sent, journal posted, or order dispatched without your staff’s approval.' },
      { title: 'Everything is logged', text: 'What the agent read, what it proposed, and who approved it — all in the audit log.' },
      { title: 'Your data stays yours', text: 'Data stays in your accounts/on your server, and your existing systems stay in place.' },
    ],
    demoLink: 'See the agent & report-card demo first',
    researchLink: 'For CTOs & IT teams: research & benchmarks',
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
              to="/#demo"
              className="inline-flex items-center gap-2 font-display font-semibold text-[15px] text-[#141413] hover:text-[#98482f] transition-colors"
            >
              {c.demoLink} &rarr;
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
