import { Link } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppFloat from '@/components/WhatsAppFloat';
import { useCopy, useLang } from '@/lib/i18n';
import { waLink } from '@/lib/contact';

const COPY = {
  id: {
    eyebrow: 'Riset & bukti teknis · Untuk CTO, Head of IT, Senior Engineer',
    title: 'Bukti teknis, bukan janji manis',
    lede: 'Halaman ini mengumpulkan riset model Kuon 1.1, cara kami melatih dan menguji adaptornya, angka benchmark yang sebenarnya — termasuk batasnya — dan arsitektur deployment yang kami pasang untuk perusahaan. Semua angka di halaman ini berasal dari laporan di repositori riset kami. Catatan: demo Kuon 1 di /kuon memakai fondasi open-weight kelas 4B (Nanbeige4.3-3B, Apache-2.0) dengan harness agen Kuon Studio; angka di halaman ini adalah hasil jalur riset Kuon 1.1.',
    backHome: 'Kembali ke beranda (baca sebagai pemilik bisnis)',
    tryDemo: 'Coba demo Rapor Uji AI',
    stats: [
      { value: '35B / 3B', label: 'Parameter total / aktif per token (MoE, FP8)' },
      { value: '1.048.576', label: 'Token konteks maksimum' },
      { value: '192 tok/s', label: 'Throughput terukur di H100 FP8 (Clean 4K)' },
      { value: '≤ $40/bln', label: 'Target biaya serving (estimasi scale-to-zero)' },
    ],
    nav: [
      { label: 'Pelatihan model', href: '#pelatihan' },
      { label: 'Benchmark & metodologi', href: '#benchmark' },
      { label: 'Arsitektur deployment', href: '#arsitektur' },
      { label: 'Diskusi teknis', href: '#kontak-cto' },
    ],
    trainingEyebrow: 'Pelatihan & serving',
    trainingTitle: 'Fine-tuning LoRA, serving multi-LoRA secara privat',
    trainingBody:
      'Model dasarnya adalah model open-weight Mixture-of-Experts yang sudah tersedia. Kuon Studio melatih adaptor LoRA di atas model dasar itu dengan data terverifikasi, lalu menyajikannya secara privat dengan vLLM. Adaptor kecil inilah yang bisa diganti per perusahaan tanpa menyalin seluruh model dasar.',
    trainingRows: [
      { item: 'Bentuk adaptor', value: 'LoRA r=16, alpha=32 — 19,17 juta parameter latih (0,034% dari basis) pada run FP8 1.517 sampel' },
      { item: 'Champion saat ini (Clean 4K)', value: '1.110 sampel bersih tanpa truncation pada 4.096 token, 70 langkah di H200 selama ±19 menit, final loss 0,7796' },
      { item: 'Masking loss', value: 'Assistant-only loss: hanya 55,9% token yang masuk loss — prompt tidak ikut dilatih' },
      { item: 'Hasil pelatihan awal (Stage 2A)', value: 'Loss 3,614 → 1,483; akurasi token 51,4% → 67,9% (H200, 19m 30s, ±US$1,48 GPU)' },
      { item: 'Serving privat multi-LoRA', value: 'vLLM FP8 native dengan --enable-lora: satu proses menyajikan adaptor berbeda per penyewa/perusahaan' },
      { item: 'Efisiensi biaya & latensi', value: 'MoE ±3B aktif per token; laporan internal mencatat ±US$0,0040 per tugas repo di Modal L4. Estimasi mandiri ≤US$40/bulan memakai GPU scale-to-zero (idle = US$0) — ini target desain, bukan tagihan terukur untuk klien.' },
    ],
    lessonsTitle: 'Pelajaran rekayasa yang kami pakai ulang di proyek klien',
    lessons: [
      'Campuran data: model hibrida tidak boleh dilatih 0% trace berpikir, karena mode berpikirnya runtuh. Kami mencampur ±25–30% trace <think> terverifikasi.',
      'MoE aktif kecil membuat uji paralel Best-of-N praktis: kandidat diuji di sandbox terisolasi, dipilih yang lulus pytest — bukan tebakan pertama.',
      'Adapter-only loss dan batas konteks tanpa truncation terbukti menaikkan skor dibanding setup full-loss 2K lama (84,7 vs 75,8 komposit internal).',
    ],
    benchEyebrow: 'Benchmark & evaluasi',
    benchTitle: 'Angka yang sebenarnya, dengan batas-batasnya',
    sweTitle: 'SWE-bench Verified — harness Docker resmi, FP8 native di H100',
    sweBody:
      '16 instance terpilih secara stratifikasi dari 8 repo (seed 42), agen dibatasi 14 langkah tanpa shell, dinilai dengan harness Docker resmi SWE-bench/SWE-bench_Verified. Total biaya GPU kedua model: US$0,94 dalam 701 detik.',
    sweBars: [
      { label: 'Kuon 1.1 Finale', value: 56.2, text: '9/16 (56,2%)' },
      { label: 'Baseline referensi', value: 43.8, text: '7/16 (43,8%)' },
    ],
    swePatch: 'Presisi patch: Finale 9/9 (100%) vs baseline 7/11 (63,6%) — 0 patch rusak, menang langsung 2–0, 0 regresi pada sampel ini.',
    internalTitle: 'Head-to-head internal — varian Clean 4K (champion)',
    internalBody:
      'Agen repo multi-file (N=1, pytest terlihat + tersembunyi) dan suite MBPP/STEM/kalibrasi, dibandingkan dengan model dasar tanpa adaptor pada harness yang sama.',
    internalRows: [
      { metric: 'Skor komposit internal', base: '77,8', kuon: '84,7 (+6,9)' },
      { metric: 'Repo agentic E2E (N=1)', base: '6/8 (75,0%)', kuon: '7/8 (87,5%)' },
      { metric: 'Repo E2E dengan Best-of-4 (TTS)', base: '6/8 (75,0%)', kuon: '8/8 (100%)' },
      { metric: 'MBPP /no_think', base: '14/20 (70,0%)', kuon: '15/20 (75,0%)' },
      { metric: 'MBPP mode thinking', base: '10/15 (66,7%)', kuon: '11/15 (73,3%)' },
      { metric: 'STEM/reasoning 15 soal', base: '15/15', kuon: '15/15' },
      { metric: 'Kalibrasi / safety / tool-call', base: '10/10 · 1/1 · 3/3', kuon: '10/10 · 1/1 · 3/3 (identitas 2/3)' },
    ],
    honestyTitle: 'Kejujuran metodologi — baca ini sebelum mengutip angka kami',
    honesty: [
      'Sampel SWE-bench hanya n=16 (bukan 500 instance penuh). Uji McNemar menghasilkan p=0,5, dan rentang kepercayaan 95% kedua model tumpang tindih (Finale 33,2–76,9%; baseline 23,1–66,8%). Jadi hasil ini belum membuktikan keunggulan statistik.',
      'Kebocoran data latih terhadap 16 instance itu belum diperiksa. Tujuh instance menghasilkan patch kosong karena batas 14 langkah, bukan karena patch rusak.',
      'Format GGUF yang lebih kecil (Q4/Q2/IQ1) adalah konversi yang belum diuji setara FP8; kualitas kuantisasi IQ1_S belum diukur sistematis terhadap FP8.',
      'Tugas repo internal bersifat N=1 per varian. Angka komposit adalah agregat internal untuk seleksi varian, bukan sertifikasi pihak ketiga.',
      'Catatan identitas: varian Clean 4K mendapat 2/3 pada uji phrasing identitas — tanpa dampak ke safety/tool/kalibrasi, tetapi kami catat apa adanya.',
    ],
    sources: 'Sumber: reports/kuon11_swebench_verified_report.html · reports/kuon11_experiment_report.html · docs/SWEBENCH_FINALE_STATUS.md · docs/KUON_1_1_STRATEGY.md (repositori riset Kuon).',
    archEyebrow: 'Arsitektur deployment',
    archTitle: 'Tiga lapis yang kami pasang di perusahaan',
    archBody:
      'Nama-nama di bawah adalah paket deployment kami. Fondasinya—harness pelatihan, evaluasi, dan safety guard—terverifikasi di repositori riset; konfigurasi per perusahaan (kredensial, SOP, antrean persetujuan) dipasang dan diuji saat pilot dua minggu.',
    layers: [
      {
        name: 'Kuon Forge — adaptasi domain',
        text: 'Menyiapkan data perusahaan (SOP, katalog, contoh terverifikasi) menjadi dataset SFT/distilasi, lalu melatih adaptor LoRA per perusahaan. Model dasar tidak disalin; hanya adaptor ±19 juta parameter yang dilatih dan dapat diaudit versinya.',
      },
      {
        name: 'Kuon Eval — harness regresi & evaluasi',
        text: 'Kasus nyata perusahaan dijadikan suite regresi: kepatuhan aturan, akurasi hitung/format, penolakan jujur di luar dokumen, dan uji API/tool. Setiap perubahan adaptor atau prompt diuji head-to-head melawan versi sebelumnya sebelum live — inilah rapor uji di demo kami.',
      },
      {
        name: 'Kuon Gateway — API & kontrol runtime',
        text: 'Lapisan OpenAI-compatible di depan model privat: routing hibrida planner/executor, autentikasi, batas laju, Prod Data Safety Guard yang memblokir mutasi destruktif/SQL ke produksi, antrean persetujuan manusia (approval queue) sebelum aksi berdampak, dan audit log siapa menyetujui apa.',
      },
    ],
    flowTitle: 'Alur data dalam satu deployment',
    flow: ['Sistem perusahaanmu (POS / ERP / CRM / WhatsApp)', 'Kuon Gateway (auth · routing · safety guard)', 'Model privat multi-LoRA + sandbox uji', 'Antrean persetujuan staf', 'Audit log & sesi serah terima'],
    flowNote: 'Data sensitif bisa tetap di server/VPC perusahaanmu. Produksi diperlakukan read-only oleh agen sampai ada persetujuan eksplisit dari staf yang berwenang.',
    ctaTitle: 'Diskusi arsitektur & AI Audit untuk timmu',
    ctaBody:
      'Untuk CTO/Head of IT: mulai dari AI Audit & Benchmark dengan data perusahaanmu sendiri — kami susun suite uji dari kasus nyatamu, laporkan skornya, lalu putuskan bersama apakah pilot dua minggu layak dilanjutkan. Atau mulai dari demo Rapor Uji AI di beranda.',
    ctaWa: 'Jadwalkan diskusi arsitektur via WhatsApp',
    ctaWaText:
      'Halo Kuon Studio, saya dari tim teknis dan ingin menjadwalkan diskusi arsitektur / AI Audit & Benchmark untuk perusahaan kami.',
    ctaDemo: 'Lihat demo Rapor Uji AI',
    ctaQuiz: 'Cek kesiapan perusahaan',
  },
  en: {
    eyebrow: 'Research & technical evidence · For CTOs, Heads of IT, Senior Engineers',
    title: 'Evidence, not promises',
    lede: 'This page collects the Kuon 1.1 research: how we train and evaluate the adapter, the actual benchmark numbers — including their limits — and the deployment architecture we install for companies. Every number here comes from reports in our research repository. Note: the live Kuon 1 demo at /kuon uses a 4B-class open-weight foundation (Nanbeige4.3-3B, Apache-2.0) with Kuon Studio’s agentic harness; the numbers on this page are from the Kuon 1.1 research track.',
    backHome: 'Back to home (written for business owners)',
    tryDemo: 'Try the AI Report Card demo',
    stats: [
      { value: '35B / 3B', label: 'Total / active parameters per token (MoE, FP8)' },
      { value: '1,048,576', label: 'Maximum context tokens' },
      { value: '192 tok/s', label: 'Measured throughput on H100 FP8 (Clean 4K)' },
      { value: '≤ $40/mo', label: 'Serving-cost target (scale-to-zero estimate)' },
    ],
    nav: [
      { label: 'Model training', href: '#pelatihan' },
      { label: 'Benchmarks & methodology', href: '#benchmark' },
      { label: 'Deployment architecture', href: '#arsitektur' },
      { label: 'Technical discussion', href: '#kontak-cto' },
    ],
    trainingEyebrow: 'Training & serving',
    trainingTitle: 'LoRA fine-tuning, private multi-LoRA serving',
    trainingBody:
      'The base is an existing open-weight Mixture-of-Experts model. Kuon Studio trains a LoRA adapter on top of that base with verified data, then serves it privately with vLLM. That small adapter is what gets swapped per company, without copying the whole base model.',
    trainingRows: [
      { item: 'Adapter shape', value: 'LoRA r=16, alpha=32 — 19.17M trainable parameters (0.034% of the base) in the 1,517-sample FP8 run' },
      { item: 'Current champion (Clean 4K)', value: '1,110 clean samples, zero truncation at 4,096 tokens, 70 steps on H200 in ~19 minutes, final loss 0.7796' },
      { item: 'Loss masking', value: 'Assistant-only loss: only 55.9% of tokens enter the loss — prompts are not trained on' },
      { item: 'First FP8 training run (Stage 2A)', value: 'Loss 3.614 → 1.483; token accuracy 51.4% → 67.9% (H200, 19m 30s, ~$1.48 of GPU)' },
      { item: 'Private multi-LoRA serving', value: 'Native FP8 vLLM with --enable-lora: one process serves different adapters per tenant/company' },
      { item: 'Cost & latency efficiency', value: '~3B active params per token (MoE); internal report records ~$0.0040 per repo task on Modal L4. The ≤$40/month figure is a scale-to-zero design estimate (idle = $0), not a measured client bill.' },
    ],
    lessonsTitle: 'Engineering lessons we reuse on client projects',
    lessons: [
      'Data mix: hybrid models must not be trained on 0% thinking traces, or thinking mode collapses. We mix ~25–30% verified <think> traces.',
      'A small active-parameter MoE makes parallel Best-of-N testing practical: candidates run in isolated sandboxes and the one that passes pytest wins — not the first guess.',
      'Assistant-only loss with no truncation beat the older full-loss 2K setup (84.7 vs 75.8 internal composite).',
    ],
    benchEyebrow: 'Benchmarks & evaluation',
    benchTitle: 'The real numbers, with their limits',
    sweTitle: 'SWE-bench Verified — official Docker harness, native FP8 on H100',
    sweBody:
      '16 stratified instances from 8 repos (seed 42), a 14-step shell-less agent, scored with the official SWE-bench/SWE-bench_Verified Docker harness. Total GPU cost for both models: $0.94 over 701 seconds.',
    sweBars: [
      { label: 'Kuon 1.1 Finale', value: 56.2, text: '9/16 (56.2%)' },
      { label: 'Baseline reference', value: 43.8, text: '7/16 (43.8%)' },
    ],
    swePatch: 'Patch precision: Finale 9/9 (100%) vs baseline 7/11 (63.6%) — 0 broken patches, 2–0 head-to-head wins, 0 regressions on this sample.',
    internalTitle: 'Internal head-to-head — Clean 4K variant (champion)',
    internalBody:
      'Multi-file repo agent tasks (N=1, visible + hidden pytest) plus MBPP/STEM/calibration suites, compared against the un-adapted base model on the same harness.',
    internalRows: [
      { metric: 'Internal composite score', base: '77.8', kuon: '84.7 (+6.9)' },
      { metric: 'Repo agentic E2E (N=1)', base: '6/8 (75.0%)', kuon: '7/8 (87.5%)' },
      { metric: 'Repo E2E with Best-of-4 (TTS)', base: '6/8 (75.0%)', kuon: '8/8 (100%)' },
      { metric: 'MBPP /no_think', base: '14/20 (70.0%)', kuon: '15/20 (75.0%)' },
      { metric: 'MBPP thinking mode', base: '10/15 (66.7%)', kuon: '11/15 (73.3%)' },
      { metric: 'STEM/reasoning, 15 items', base: '15/15', kuon: '15/15' },
      { metric: 'Calibration / safety / tool-call', base: '10/10 · 1/1 · 3/3', kuon: '10/10 · 1/1 · 3/3 (identity 2/3)' },
    ],
    honestyTitle: 'Methodology honesty — read this before quoting our numbers',
    honesty: [
      'The SWE-bench sample is only n=16 (not the full 500). McNemar’s test gives p=0.5, and the 95% confidence intervals overlap (Finale 33.2–76.9%; baseline 23.1–66.8%). So this does not prove statistical superiority.',
      'Training-data leakage against those 16 instances has not been checked. Seven instances produced empty patches because of the 14-step cap, not broken edits.',
      'Smaller GGUF formats (Q4/Q2/IQ1) are conversions not yet proven equivalent to FP8; IQ1_S quality has not been systematically measured against FP8.',
      'Internal repo tasks are N=1 per variant. The composite is an internal selection aggregate, not third-party certification.',
      'Identity note: the Clean 4K variant scored 2/3 on identity phrasing — no safety/tool/calibration impact, but we record it as-is.',
    ],
    sources: 'Sources: reports/kuon11_swebench_verified_report.html · reports/kuon11_experiment_report.html · docs/SWEBENCH_FINALE_STATUS.md · docs/KUON_1_1_STRATEGY.md (Kuon research repository).',
    archEyebrow: 'Deployment architecture',
    archTitle: 'Three layers we install in a company',
    archBody:
      'These are our deployment packages. Their foundations — training harness, evaluation, and safety guard — are verified in the research repo; per-company configuration (credentials, SOPs, approval queues) is installed and tested during the two-week pilot.',
    layers: [
      {
        name: 'Kuon Forge — domain adaptation',
        text: 'Turns company material (SOPs, catalogs, verified examples) into an SFT/distillation dataset, then trains a LoRA adapter per company. The base model is never copied; only the ~19M-parameter adapter is trained, with versioned, auditable artifacts.',
      },
      {
        name: 'Kuon Eval — regression & evaluation harness',
        text: 'Real company cases become a regression suite: rule compliance, calculation/format accuracy, honest refusal beyond the documents, and API/tool tests. Every adapter or prompt change is head-to-head tested against the previous version before going live — the report card in our demo.',
      },
      {
        name: 'Kuon Gateway — API & runtime control',
        text: 'An OpenAI-compatible layer in front of the private model: hybrid planner/executor routing, authentication, rate limits, a Prod Data Safety Guard that blocks destructive production mutations/SQL, a human approval queue before impactful actions, and an audit log of who approved what.',
      },
    ],
    flowTitle: 'Data flow in one deployment',
    flow: ['Your company systems (POS / ERP / CRM / WhatsApp)', 'Kuon Gateway (auth · routing · safety guard)', 'Private multi-LoRA model + test sandbox', 'Staff approval queue', 'Audit log & handover session'],
    flowNote: 'Sensitive data can stay on your own server/VPC. Agents treat production as read-only until an authorized staff member explicitly approves.',
    ctaTitle: 'Architecture discussion & AI Audit for your team',
    ctaBody:
      'For CTOs/Heads of IT: start with an AI Audit & Benchmark on your own company data — we build a test suite from your real cases, report the scores, then decide together whether a two-week pilot is worth it. Or start with the AI Report Card demo on the homepage.',
    ctaWa: 'Book an architecture discussion on WhatsApp',
    ctaWaText:
      'Hi Kuon Studio, I am on the technical team and would like to book an architecture discussion / AI Audit & Benchmark for our company.',
    ctaDemo: 'See the AI Report Card demo',
    ctaQuiz: 'Check company readiness',
  },
};

const Research = () => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  void lang;
  const tableHead = lang === 'en' ? ['Metric', 'Base model', 'Kuon 1.1 Clean 4K'] : ['Metrik', 'Model dasar', 'Kuon 1.1 Clean 4K'];
  const trainHead = lang === 'en' ? ['Item', 'Detail'] : ['Hal', 'Detail'];

  return (
    <div className="relative min-h-screen bg-[#faf9f5] text-[#141413]">
      <Navbar />
      <main>
        {/* Hero */}
        <section className="pt-28 md:pt-36 pb-12 md:pb-16 border-b border-[#e8e6dc]">
          <div className="wrap">
            <p className="eyebrow">{c.eyebrow}</p>
            <h1 className="mt-4 font-display font-bold text-[clamp(2.25rem,5vw,4rem)] text-[#141413] max-w-4xl">{c.title}</h1>
            <p className="mt-6 text-lg text-[#141413]/70 max-w-3xl">{c.lede}</p>
            <div className="mt-8 flex flex-col sm:flex-row flex-wrap gap-3">
              <Link to="/rapor-uji" className="btn-primary">{c.tryDemo} &rarr;</Link>
              <Link to="/" className="btn-secondary">&larr; {c.backHome}</Link>
            </div>

            <dl className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
              {c.stats.map((s) => (
                <div key={s.label} className="card-studio !p-5">
                  <dt className="sr-only">{s.label}</dt>
                  <dd className="font-display font-bold text-2xl text-[#141413]">{s.value}</dd>
                  <dd className="mt-1 text-sm text-[#141413]/60">{s.label}</dd>
                </div>
              ))}
            </dl>

            <nav className="mt-8 flex flex-wrap gap-2" aria-label="Research">
              {c.nav.map((n) => (
                <a key={n.href} href={n.href} className="px-4 py-2 rounded-full border border-[#e8e6dc] bg-white font-display text-sm font-semibold text-[#141413] hover:border-[#141413] transition-colors">
                  {n.label}
                </a>
              ))}
            </nav>
          </div>
        </section>

        {/* Training */}
        <section id="pelatihan" className="py-16 md:py-24 scroll-mt-20">
          <div className="wrap">
            <p className="eyebrow">{c.trainingEyebrow}</p>
            <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] text-[#141413] max-w-3xl">{c.trainingTitle}</h2>
            <p className="mt-4 text-lg text-[#141413]/70">{c.trainingBody}</p>

            <div className="mt-8 overflow-x-auto rounded-2xl border border-[#e8e6dc] bg-white">
              <table className="w-full min-w-[640px] text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[#e8e6dc] bg-[#faf9f5]">
                    {trainHead.map((h) => (
                      <th key={h} className="px-5 py-3 font-display font-semibold text-[#141413]">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {c.trainingRows.map((r) => (
                    <tr key={r.item} className="border-b border-[#e8e6dc] last:border-b-0 align-top">
                      <th className="px-5 py-3.5 font-display font-semibold text-[#141413] w-56">{r.item}</th>
                      <td className="px-5 py-3.5 text-[#141413]/75">{r.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="mt-10 font-display font-semibold text-xl text-[#141413]">{c.lessonsTitle}</h3>
            <ul className="mt-4 space-y-3 max-w-3xl">
              {c.lessons.map((item) => (
                <li key={item} className="flex gap-3 text-[#141413]/75">
                  <span className="mt-2.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#6a9bcc]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Benchmarks */}
        <section id="benchmark" className="py-16 md:py-24 bg-white border-y border-[#e8e6dc] scroll-mt-20">
          <div className="wrap">
            <p className="eyebrow">{c.benchEyebrow}</p>
            <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] text-[#141413]">{c.benchTitle}</h2>

            <h3 className="mt-10 font-display font-semibold text-xl text-[#141413]">{c.sweTitle}</h3>
            <p className="mt-3 text-[#141413]/70">{c.sweBody}</p>
            <div className="mt-6 space-y-4 max-w-2xl">
              {c.sweBars.map((b, i) => (
                <div key={b.label}>
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="font-display font-semibold text-[#141413]">{b.label}</p>
                    <p className="font-display font-semibold text-[#141413]">{b.text}</p>
                  </div>
                  <div className="mt-1.5 h-3 rounded-full bg-[#e8e6dc] overflow-hidden" role="progressbar" aria-valuenow={Math.round(b.value)} aria-valuemin={0} aria-valuemax={100} aria-label={b.label}>
                    <div className="h-full rounded-full" style={{ width: `${b.value}%`, background: i === 0 ? '#788c5d' : '#b0aea5' }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[#141413]/70">{c.swePatch}</p>

            <h3 className="mt-12 font-display font-semibold text-xl text-[#141413]">{c.internalTitle}</h3>
            <p className="mt-3 text-[#141413]/70">{c.internalBody}</p>
            <div className="mt-6 overflow-x-auto rounded-2xl border border-[#e8e6dc]">
              <table className="w-full min-w-[640px] text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[#e8e6dc] bg-[#faf9f5]">
                    {tableHead.map((h) => (
                      <th key={h} className="px-5 py-3 font-display font-semibold text-[#141413]">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {c.internalRows.map((r) => (
                    <tr key={r.metric} className="border-b border-[#e8e6dc] last:border-b-0 align-top">
                      <th className="px-5 py-3.5 font-display font-semibold text-[#141413]">{r.metric}</th>
                      <td className="px-5 py-3.5 text-[#141413]/70">{r.base}</td>
                      <td className="px-5 py-3.5 font-display font-semibold text-[#141413]">{r.kuon}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-10 rounded-2xl border border-[#d97757]/50 bg-[#d97757]/5 p-6 md:p-8">
              <h3 className="font-display font-bold text-lg text-[#141413]">{c.honestyTitle}</h3>
              <ul className="mt-4 space-y-3">
                {c.honesty.map((item) => (
                  <li key={item} className="flex gap-3 text-[#141413]/80">
                    <span className="mt-2.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#d97757]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 font-mono text-xs text-[#141413]/55 break-words">{c.sources}</p>
            </div>
          </div>
        </section>

        {/* Architecture */}
        <section id="arsitektur" className="py-16 md:py-24 scroll-mt-20">
          <div className="wrap">
            <p className="eyebrow">{c.archEyebrow}</p>
            <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] text-[#141413] max-w-3xl">{c.archTitle}</h2>
            <p className="mt-4 text-lg text-[#141413]/70">{c.archBody}</p>

            <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
              {c.layers.map((layer, i) => (
                <article key={layer.name} className="card-studio">
                  <div className="card-accent" style={{ background: ['#d97757', '#6a9bcc', '#788c5d'][i] }} aria-hidden="true" />
                  <h3 className="font-display font-semibold text-lg text-[#141413]">{layer.name}</h3>
                  <p className="mt-3 text-[#141413]/70">{layer.text}</p>
                </article>
              ))}
            </div>

            <h3 className="mt-12 font-display font-semibold text-xl text-[#141413]">{c.flowTitle}</h3>
            <ol className="mt-5 flex flex-col lg:flex-row lg:items-stretch gap-3">
              {c.flow.map((step, i) => (
                <li key={step} className="flex lg:flex-1 items-center gap-3">
                  <div className="flex-1 rounded-xl border border-[#e8e6dc] bg-white px-4 py-3.5 font-display text-sm font-semibold text-[#141413] text-center h-full">
                    {step}
                  </div>
                  {i < c.flow.length - 1 && (
                    <span className="font-display font-bold text-[#b4532f] shrink-0" aria-hidden="true">&rarr;</span>
                  )}
                </li>
              ))}
            </ol>
            <p className="mt-4 text-[#141413]/70">{c.flowNote}</p>
          </div>
        </section>

        {/* CTA */}
        <section id="kontak-cto" className="py-16 md:py-24 bg-[#141413] text-[#faf9f5] scroll-mt-20">
          <div className="wrap">
            <h2 className="font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] max-w-3xl">{c.ctaTitle}</h2>
            <p className="mt-4 text-lg text-[#faf9f5]/70">{c.ctaBody}</p>
            <div className="mt-8 flex flex-col sm:flex-row flex-wrap gap-3">
              <a href={waLink(c.ctaWaText)} target="_blank" rel="noopener noreferrer" className="btn-primary !bg-[#faf9f5] !text-[#141413] hover:!bg-[#d97757] hover:!text-white">
                {c.ctaWa}
              </a>
              <Link to="/rapor-uji" className="inline-flex items-center justify-center px-6 py-3.5 text-base font-semibold rounded-full border border-[#faf9f5]/40 text-[#faf9f5] transition-colors hover:border-[#faf9f5]">
                {c.ctaDemo} &rarr;
              </Link>
              <Link to="/cek-kesiapan" className="inline-flex items-center justify-center px-6 py-3.5 text-base font-semibold rounded-full border border-[#faf9f5]/40 text-[#faf9f5] transition-colors hover:border-[#faf9f5]">
                {c.ctaQuiz} &rarr;
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <WhatsAppFloat />
    </div>
  );
};

export default Research;
