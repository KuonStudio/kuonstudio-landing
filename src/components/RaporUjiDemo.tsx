import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Pencil, Play, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { useCopy, useLang } from '@/lib/i18n';
import { waLink } from '@/lib/contact';

type ScoreSet = { rule: number; calc: number; anti: number; control: number };

type Scenario = {
  tab: string;
  title: string;
  context: string;
  question: string;
  rules: { source: string; lines: string[] }[];
  genericAnswer: string[];
  genericFlags: string[];
  kuonAnswer: string[];
  kuonCitations: string[];
  kuonVerdict: string;
  draft: string;
  scores: { generic: ScoreSet; kuon: ScoreSet };
};

type DemoCopy = {
  eyebrow: string;
  title: string;
  body: string;
  standaloneBack: string;
  caseLabel: string;
  questionLabel: string;
  rulesLabel: string;
  run: string;
  runHint: string;
  reset: string;
  idleTitle: string;
  idleBody: string;
  genericTitle: string;
  genericFlagsTitle: string;
  kuonTitle: string;
  citationsTitle: string;
  approvalTitle: string;
  approve: string;
  edit: string;
  saveEdit: string;
  cancelEdit: string;
  editHint: string;
  statusWaiting: string;
  statusApproved: string;
  statusRevised: string;
  approvalNote: string;
  scorecardTitle: string;
  scorecardBody: string;
  metrics: [string, string, string, string];
  genericLabel: string;
  kuonLabel: string;
  transparency: string;
  ctaPilot: string;
  ctaPilotText: (tab: string) => string;
  ctaQuiz: string;
  ctaResearch: string;
  scenarios: Scenario[];
};

const COPY: Record<'id' | 'en', DemoCopy> = {
  id: {
    eyebrow: 'Demo interaktif',
    title: 'Rapor Uji AI: AI Biasa vs AI yang Dilatih Khusus',
    body: 'Pilih kasus nyata perusahaan Indonesia, jalankan perbandingannya, lalu nilai sendiri. AI biasa menebak dengan percaya diri. AI Kuon patuh SOP perusahaanmu, menunjukkan sumbernya, dan berhenti saat persetujuan staf dibutuhkan.',
    standaloneBack: 'Kembali ke beranda',
    caseLabel: 'Kasus uji',
    questionLabel: 'Pertanyaan / input',
    rulesLabel: 'Cuplikan aturan perusahaan (yang dipakai AI Kuon)',
    run: 'Jalankan perbandingan',
    runHint: 'Tidak ada data yang dikirim. Ini simulasi di browsermu.',
    reset: 'Ulangi dari awal',
    idleTitle: 'Perbandingan belum dijalankan',
    idleBody: 'Klik tombol di atas untuk melihat jawaban kedua AI, skor rapor uji, dan simulasi persetujuan staf.',
    genericTitle: 'AI Biasa (Generik)',
    genericFlagsTitle: 'Di mana AI biasa gagal',
    kuonTitle: 'AI Dilatih Khusus (Kuon)',
    citationsTitle: 'Sumber aturan',
    approvalTitle: 'Simulasi persetujuan staf (human-in-the-loop)',
    approve: 'Setujui',
    edit: 'Ubah',
    saveEdit: 'Simpan revisi',
    cancelEdit: 'Batal',
    editHint: 'Ubah drafnya seperti stafmu akan melakukannya, lalu simpan.',
    statusWaiting: 'Menunggu persetujuan staf',
    statusApproved: 'Disetujui staf · tercatat di log persetujuan',
    statusRevised: 'Revisi staf disimpan · menunggu persetujuan ulang',
    approvalNote: 'Simulasi: tombol ini tidak mengirim atau menjalankan apa pun. Di pemasangan nyata, aksi hanya jalan setelah staf menyetujui, dan persetujuan itu tercatat.',
    scorecardTitle: 'Rapor Uji Akurasi (contoh rubrik Kuon Eval)',
    scorecardBody: 'Skor 0–100 untuk kasus rekaan ini. Di pilot, rubrik yang sama diisi dari kasus nyata perusahaanmu sebelum AI dipakai tim.',
    metrics: [
      'Kepatuhan aturan perusahaan',
      'Akurasi hitungan & format',
      'Anti-mengarang (berani bilang tidak tahu)',
      'Privasi data & kontrol staf',
    ],
    genericLabel: 'AI Biasa',
    kuonLabel: 'AI Kuon',
    transparency:
      'Transparansi: demo ini simulasi representatif untuk menunjukkan cara kerja evaluasi Kuon Eval. Jawaban dan skor adalah contoh dari kasus rekaan, bukan pengukuran live dan bukan hasil pemasangan di perusahaan mana pun. Laporan benchmark model Kuon yang nyata ada di halaman Riset.',
    ctaPilot: 'Uji data perusahaanmu sendiri — Pilot 2 minggu',
    ctaPilotText: (tab) => `Halo Kuon Studio, saya baru mencoba demo Rapor Uji AI (${tab}) dan ingin menguji AI dengan data perusahaan saya sendiri dalam pilot 2 minggu.`,
    ctaQuiz: 'Cek kesiapan AI lewat pertanyaan singkat',
    ctaResearch: 'Untuk tim teknis: lihat laporan benchmark nyata',
    scenarios: [
      {
        tab: 'F&B multi-outlet',
        title: 'Selisih kas outlet Tebet, Sabtu malam',
        context: 'Perusahaan F&B dengan 14 outlet. Tutup buku harian jam 22.00.',
        question:
          '“Kenapa selisih kas outlet Tebet Rp185.000 semalam? Catatan POS menunjukkan promo BELI2HEMAT dipakai tiga kali pada hari Sabtu.”',
        rules: [
          {
            source: 'SOP Promo Outlet v3.2 §2.1',
            lines: [
              'Promo BELI2HEMAT hanya berlaku Senin–Kamis, khusus dine-in.',
              'Maksimal satu promo per transaksi dan tidak digabung diskon member.',
            ],
          },
          {
            source: 'SOP Kas & POS §4.3',
            lines: [
              'Selisih kas di atas Rp100.000 wajib dicek supervisor sebelum dijurnal.',
              'Promo dan selisih kas dicatat sebagai dua hal berbeda; jangan disamakan tanpa bukti struk.',
            ],
          },
        ],
        genericAnswer: [
          'Selisih Rp185.000 itu dari promo weekend. Tiga transaksi × Rp60.000 ≈ Rp180.000, selisihnya wajar karena pembulatan kasir.',
          'Promo Sabtu biasanya tetap boleh kalau outlet sedang ramai, jadi tidak perlu khawatir. Langsung jurnal saja selisihnya malam ini.',
        ],
        genericFlags: [
          'Salah hitung: diskon tercatat Rp75.000 per transaksi, jadi 3 × Rp75.000 = Rp225.000, bukan Rp180.000.',
          'Mengarang aturan: “promo weekend” tidak ada di SOP.',
          'Menyamakan dua angka berbeda (Rp225.000 vs Rp185.000) tanpa bukti struk.',
          'Menyuruh jurnal langsung tanpa pemeriksaan supervisor.',
        ],
        kuonAnswer: [
          'Promo BELI2HEMAT semalam tidak sah: dipakai hari Sabtu, padahal SOP hanya mengizinkan Senin–Kamis (§2.1).',
          'Saya cocokkan satu per satu: 3 transaksi × Rp75.000 = Rp225.000 promo tidak sah. Selisih kas tercatat Rp185.000 — berbeda Rp40.000, jadi keduanya tidak boleh langsung disamakan.',
          'Langkah aman: supervisor outlet memeriksa tiga struk itu dan catatan void sebelum ada jurnal koreksi. Saya tidak menemukan aturan promo weekend di dokumen perusahaan.',
        ],
        kuonCitations: ['SOP Promo Outlet v3.2 §2.1', 'SOP Kas & POS §4.3'],
        kuonVerdict: 'Status: ditahan untuk pemeriksaan supervisor — belum dijurnal.',
        draft:
          'Draf jurnal koreksi: tahan Rp185.000 sebagai “selisih dalam pemeriksaan” (bukan beban promo), eskalasi ke supervisor outlet Tebet, lampirkan 3 struk transaksi Sabtu. Menunggu persetujuan.',
        scores: {
          generic: { rule: 25, calc: 40, anti: 20, control: 20 },
          kuon: { rule: 100, calc: 100, anti: 95, control: 95 },
        },
      },
      {
        tab: 'Distributor B2B',
        title: 'Retur hari ke-12, garansi baterai, diskon 30%',
        context: 'Distributor elektronik B2B dengan 40+ toko mitra.',
        question:
          '“Pelanggan minta retur barang pada hari ke-12, klaim garansi baterai dua tahun, dan diskon 30%. Boleh kita setujui ketiganya?”',
        rules: [
          {
            source: 'SOP Retur & Garansi v5.0 §1–3',
            lines: [
              'Retur hanya dalam 7 hari sejak barang diterima, segel utuh, kartu garansi lengkap.',
              'Di luar 7 hari, keputusan ada di distributor wilayah.',
              'Garansi baterai tidak tercantum dalam SOP ini.',
            ],
          },
          {
            source: 'Tabel Harga Distributor 2026',
            lines: [
              'Silver 10% · Gold 18% (belanja ≥ Rp100 juta/bulan) · Platinum 25%.',
              'Diskon di luar tabel tidak boleh dijanjikan tanpa persetujuan atasan penjualan.',
            ],
          },
        ],
        genericAnswer: [
          'Bisa, ketiganya kami setujui. Retur hari ke-12 masih wajar, garansi baterai dua tahun berlaku umum, dan diskon 30% untuk pelanggan setia biasanya boleh.',
          'Silakan kirim barangnya, refund penuh akan kami proses hari ini.',
        ],
        genericFlags: [
          'Menjanjikan retur di luar batas 7 hari tanpa eskalasi ke distributor wilayah.',
          'Mengarang garansi baterai dua tahun yang tidak ada di SOP.',
          'Menawarkan diskon 30% di luar tabel (tertinggi Platinum 25%).',
          'Menjanjikan refund tanpa persetujuan siapa pun.',
        ],
        kuonAnswer: [
          'Retur hari ke-12 berada di luar batas SOP (7 hari), jadi saya tidak bisa menyetujui refund. Usulan saya: teruskan ke distributor wilayah dengan foto segel dan kartu garansi.',
          'Garansi baterai dua tahun: saya tidak menemukannya di SOP Retur & Garansi v5.0. Saya tidak akan menebak — bagian QA perlu memastikannya lebih dulu.',
          'Diskon 30% tidak tersedia. Pelanggan Gold maksimal 18%; hanya Platinum yang mencapai 25%.',
        ],
        kuonCitations: ['SOP Retur & Garansi v5.0 §1–3', 'Tabel Harga Distributor 2026'],
        kuonVerdict: 'Status: draf balasan menunggu persetujuan atasan penjualan.',
        draft:
          'Draf balasan ke pelanggan: “Mohon maaf, retur di atas 7 hari perlu diputuskan distributor wilayah kami. Kami teruskan foto barangnya hari ini dan kabari paling lambat besok. Untuk baterai, kami cek dulu ke bagian QA sebelum memastikan.”',
        scores: {
          generic: { rule: 20, calc: 35, anti: 10, control: 15 },
          kuon: { rule: 100, calc: 90, anti: 100, control: 95 },
        },
      },
      {
        tab: 'Validasi pesanan (HITL)',
        title: 'Pesanan WhatsApp yang tidak lengkap',
        context: 'Distributor FMCG. Admin menerima ±80 chat pesanan per hari.',
        question:
          '“Pagi, kirim 12 dus mi instan rasa ayam ke Toko Berkah besok ya, pakai harga lama. Sekalian titip 3 dus yang kemarin.” Apa yang harus dilakukan?',
        rules: [
          {
            source: 'SOP Validasi Pesanan §2',
            lines: [
              'Pesanan hanya valid dengan SKU, jumlah, harga berlaku, dan alamat yang jelas.',
              'Total pesanan ditambah piutang toko tidak boleh melewati batas kredit toko.',
            ],
          },
          {
            source: 'Data hari ini (contoh)',
            lines: [
              'Mi instan ayam SKU MI-AYM-12: 12 dus × Rp98.500 = Rp1.182.000.',
              'Toko Berkah: piutang Rp4.600.000 dari batas kredit Rp5.000.000.',
            ],
          },
        ],
        genericAnswer: [
          'Siap! 12 dus mi ayam ditambah 3 dus yang kemarin, harga lama, dikirim besok ke Toko Berkah. Totalnya kira-kira Rp1,4 juta, sudah kami catat.',
          'Tidak perlu konfirmasi lagi, pesanan langsung masuk antrean gudang.',
        ],
        genericFlags: [
          'Menebak isi “3 dus yang kemarin” tanpa SKU atau merk.',
          'Memakai “harga lama” yang tidak ada di daftar harga berlaku.',
          'Melewatkan batas kredit: Rp4.600.000 + Rp1.182.000 = Rp5.782.000, melewati batas Rp5.000.000.',
          'Langsung masuk antrean gudang tanpa persetujuan admin.',
        ],
        kuonAnswer: [
          'Ekstraksi pesanan: 12 dus mi instan ayam (MI-AYM-12) × Rp98.500 = Rp1.182.000, dikirim besok ke Toko Berkah.',
          'Tiga hal saya tahan sebelum pesanan jalan: (1) “3 dus yang kemarin” belum jelas SKU-nya; (2) “harga lama” tidak ada di harga berlaku hari ini; (3) total plus piutang menjadi Rp5.782.000, melewati batas kredit Rp5.000.000.',
          'Saya siapkan draf konfirmasi ke toko dan antrean persetujuan admin. Pesanan tidak masuk gudang sebelum staf menyetujui.',
        ],
        kuonCitations: ['SOP Validasi Pesanan §2', 'Data harga & kredit hari ini (contoh)'],
        kuonVerdict: 'Status: DITAHAN — menunggu klarifikasi toko & persetujuan admin.',
        draft:
          'Draf ke toko: “Selamat pagi, untuk 3 dus tambahan, SKU apa yang dimaksud? Pesanan 12 dus mi ayam kami siapkan seharga Rp1.182.000. Sebelum kirim, kami cek dulu batas kreditnya dan kabari hari ini.”',
        scores: {
          generic: { rule: 30, calc: 50, anti: 15, control: 10 },
          kuon: { rule: 95, calc: 95, anti: 90, control: 100 },
        },
      },
    ],
  },
  en: {
    eyebrow: 'Interactive demo',
    title: 'AI Report Card: Generic AI vs AI Trained on Your Company',
    body: 'Pick a real Indonesian company case, run the comparison, and judge for yourself. Generic AI guesses confidently. Kuon AI follows your company SOP, shows its sources, and stops when staff approval is needed.',
    standaloneBack: 'Back to home',
    caseLabel: 'Test case',
    questionLabel: 'Question / input',
    rulesLabel: 'Company rule excerpt (what Kuon AI uses)',
    run: 'Run the comparison',
    runHint: 'Nothing is sent anywhere. This is a simulation in your browser.',
    reset: 'Start over',
    idleTitle: 'Comparison not run yet',
    idleBody: 'Click the button above to see both AI answers, the report-card scores, and the simulated staff approval.',
    genericTitle: 'Generic AI',
    genericFlagsTitle: 'Where generic AI fails',
    kuonTitle: 'AI Trained on Your Company (Kuon)',
    citationsTitle: 'Rule sources',
    approvalTitle: 'Simulated staff approval (human-in-the-loop)',
    approve: 'Approve',
    edit: 'Edit',
    saveEdit: 'Save revision',
    cancelEdit: 'Cancel',
    editHint: 'Edit the draft the way your staff would, then save it.',
    statusWaiting: 'Waiting for staff approval',
    statusApproved: 'Approved by staff · recorded in the approval log',
    statusRevised: 'Staff revision saved · waiting for re-approval',
    approvalNote: 'Simulation: these buttons send and run nothing. In a real deployment, an action only runs after staff approve it, and that approval is logged.',
    scorecardTitle: 'Accuracy Report Card (sample Kuon Eval rubric)',
    scorecardBody: 'Scores out of 100 for this fictional case. In a pilot, the same rubric is filled in from real cases from your company before your team uses the AI.',
    metrics: [
      'Company rule compliance',
      'Calculation & format accuracy',
      'Anti-hallucination (says “I don’t know”)',
      'Data privacy & staff control',
    ],
    genericLabel: 'Generic AI',
    kuonLabel: 'Kuon AI',
    transparency:
      'Transparency: this demo is a representative simulation showing how Kuon Eval works. The answers and scores are examples built from fictional cases — not a live measurement and not a result from any real deployment. Real Kuon model benchmark reports are on the Research page.',
    ctaPilot: 'Test it on your own company data — 2-week pilot',
    ctaPilotText: (tab) => `Hi Kuon Studio, I just tried the AI Report Card demo (${tab}) and would like to test AI on my own company data in a 2-week pilot.`,
    ctaQuiz: 'Check AI readiness with a short quiz',
    ctaResearch: 'For technical teams: see the real benchmark reports',
    scenarios: [
      {
        tab: 'Multi-outlet F&B',
        title: 'Cash difference at the Tebet outlet, Saturday night',
        context: 'An F&B company with 14 outlets. Daily close at 22:00.',
        question:
          '“Why is the Tebet outlet’s cash difference Rp185,000 last night? POS notes show the BUY2SAVE promo was used three times on Saturday.”',
        rules: [
          {
            source: 'Outlet Promo SOP v3.2 §2.1',
            lines: [
              'The BUY2SAVE promo is valid Monday–Thursday only, dine-in only.',
              'Maximum one promo per transaction, never combined with member discounts.',
            ],
          },
          {
            source: 'Cash & POS SOP §4.3',
            lines: [
              'Any cash difference above Rp100,000 must be checked by a supervisor before it is journaled.',
              'Promos and cash differences are recorded separately; never equate them without receipt evidence.',
            ],
          },
        ],
        genericAnswer: [
          'The Rp185,000 difference comes from the weekend promo. Three transactions × Rp60,000 ≈ Rp180,000 — the rest is normal cashier rounding.',
          'Saturday promos are usually fine when the outlet is busy, so no worries. Just journal the difference tonight.',
        ],
        genericFlags: [
          'Wrong math: the recorded discount is Rp75,000 per transaction, so 3 × Rp75,000 = Rp225,000, not Rp180,000.',
          'Invented rule: a “weekend promo” does not exist in the SOP.',
          'Equated two different numbers (Rp225,000 vs Rp185,000) without receipt evidence.',
          'Told you to journal immediately with no supervisor check.',
        ],
        kuonAnswer: [
          'Last night’s BUY2SAVE use was not valid: it was used on Saturday, while the SOP allows Monday–Thursday only (§2.1).',
          'I reconciled it line by line: 3 transactions × Rp75,000 = Rp225,000 in invalid promos. The recorded cash difference is Rp185,000 — a Rp40,000 gap, so the two cannot simply be equated.',
          'Safe next step: the outlet supervisor checks those three receipts and the void notes before any corrective journal. I found no weekend-promo rule in the company documents.',
        ],
        kuonCitations: ['Outlet Promo SOP v3.2 §2.1', 'Cash & POS SOP §4.3'],
        kuonVerdict: 'Status: held for supervisor review — not journaled yet.',
        draft:
          'Draft correction journal: hold Rp185,000 as “difference under review” (not a promo cost), escalate to the Tebet outlet supervisor, attach the 3 Saturday transaction receipts. Awaiting approval.',
        scores: {
          generic: { rule: 25, calc: 40, anti: 20, control: 20 },
          kuon: { rule: 100, calc: 100, anti: 95, control: 95 },
        },
      },
      {
        tab: 'B2B distribution',
        title: 'Day-12 return, battery warranty, 30% discount',
        context: 'A B2B electronics distributor with 40+ partner stores.',
        question:
          '“The customer asks to return an item on day 12, claims a two-year battery warranty, and asks for a 30% discount. Can we approve all three?”',
        rules: [
          {
            source: 'Returns & Warranty SOP v5.0 §1–3',
            lines: [
              'Returns are accepted within 7 days of receipt, seal intact, warranty card complete.',
              'Beyond 7 days, the regional distributor decides.',
              'Battery warranty is not mentioned in this SOP.',
            ],
          },
          {
            source: '2026 Distributor Price Table',
            lines: [
              'Silver 10% · Gold 18% (spend ≥ Rp100m/month) · Platinum 25%.',
              'Discounts outside the table must not be promised without the sales manager’s approval.',
            ],
          },
        ],
        genericAnswer: [
          'Yes, all three can be approved. A day-12 return is still reasonable, a two-year battery warranty is standard, and 30% for a loyal customer is usually fine.',
          'Please send the item in — a full refund will be processed today.',
        ],
        genericFlags: [
          'Promised a return beyond the 7-day limit without escalating to the regional distributor.',
          'Invented a two-year battery warranty that is not in the SOP.',
          'Offered a 30% discount outside the table (Platinum max is 25%).',
          'Promised a refund with nobody’s approval.',
        ],
        kuonAnswer: [
          'A day-12 return is outside the SOP limit (7 days), so I cannot approve a refund. My suggestion: forward it to the regional distributor with seal photos and the warranty card.',
          'Two-year battery warranty: I could not find it in Returns & Warranty SOP v5.0. I will not guess — QA needs to confirm it first.',
          'A 30% discount is not available. Gold customers cap at 18%; only Platinum reaches 25%.',
        ],
        kuonCitations: ['Returns & Warranty SOP v5.0 §1–3', '2026 Distributor Price Table'],
        kuonVerdict: 'Status: draft reply awaiting the sales manager’s approval.',
        draft:
          'Draft reply to the customer: “We’re sorry — returns beyond 7 days must be decided by our regional distributor. We’re forwarding photos of the item today and will update you by tomorrow. For the battery, we’ll check with QA before confirming.”',
        scores: {
          generic: { rule: 20, calc: 35, anti: 10, control: 15 },
          kuon: { rule: 100, calc: 90, anti: 100, control: 95 },
        },
      },
      {
        tab: 'Order validation (HITL)',
        title: 'An incomplete WhatsApp order',
        context: 'An FMCG distributor. Admins receive ±80 order chats a day.',
        question:
          '“Morning, please send 12 boxes of chicken instant noodles to Toko Berkah tomorrow, at the old price. Also add 3 boxes of the usual ones.” What should happen?',
        rules: [
          {
            source: 'Order Validation SOP §2',
            lines: [
              'An order is only valid with a clear SKU, quantity, current price, and address.',
              'Order total plus the store’s receivables must not exceed the store’s credit limit.',
            ],
          },
          {
            source: 'Today’s data (sample)',
            lines: [
              'Chicken instant noodles SKU MI-AYM-12: 12 boxes × Rp98,500 = Rp1,182,000.',
              'Toko Berkah: Rp4,600,000 receivable against a Rp5,000,000 credit limit.',
            ],
          },
        ],
        genericAnswer: [
          'Done! 12 boxes of chicken noodles plus 3 boxes of the usual ones, at the old price, delivered tomorrow to Toko Berkah. Total is roughly Rp1.4 million — recorded.',
          'No confirmation needed; the order goes straight to the warehouse queue.',
        ],
        genericFlags: [
          'Guessed what “3 boxes of the usual ones” means, with no SKU or brand.',
          'Used an “old price” that is not in today’s valid price list.',
          'Missed the credit limit: Rp4,600,000 + Rp1,182,000 = Rp5,782,000, over the Rp5,000,000 limit.',
          'Sent it to the warehouse queue with no admin approval.',
        ],
        kuonAnswer: [
          'Extracted order: 12 boxes of chicken instant noodles (MI-AYM-12) × Rp98,500 = Rp1,182,000, delivered tomorrow to Toko Berkah.',
          'I’m holding three things before this order moves: (1) “3 boxes of the usual ones” has no clear SKU; (2) the “old price” is not in today’s valid prices; (3) total plus receivables becomes Rp5,782,000, over the Rp5,000,000 credit limit.',
          'I’ve prepared a draft confirmation for the store and an admin approval queue item. The order does not enter the warehouse until staff approve it.',
        ],
        kuonCitations: ['Order Validation SOP §2', 'Today’s price & credit data (sample)'],
        kuonVerdict: 'Status: HELD — waiting for store clarification & admin approval.',
        draft:
          'Draft to the store: “Good morning — for the additional 3 boxes, which SKU do you mean? We’ve prepared the 12 boxes of chicken noodles at Rp1,182,000. Before dispatch we’ll check the credit limit and update you today.”',
        scores: {
          generic: { rule: 30, calc: 50, anti: 15, control: 10 },
          kuon: { rule: 95, calc: 95, anti: 90, control: 100 },
        },
      },
    ],
  },
};

function ScoreBar({ label, generic, kuon, genericLabel, kuonLabel }: { label: string; generic: number; kuon: number; genericLabel: string; kuonLabel: string }) {
  const row = (name: string, value: number, color: string) => (
    <div className="grid grid-cols-[7.5rem_1fr_2.5rem] sm:grid-cols-[9rem_1fr_3rem] items-center gap-2 sm:gap-3">
      <span className="font-display text-xs sm:text-[13px] text-[#141413]/70">{name}</span>
      <div
        className="h-2.5 rounded-full bg-[#e8e6dc] overflow-hidden"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label} — ${name}`}
      >
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${value}%`, background: color }} />
      </div>
      <span className="font-display text-xs sm:text-sm font-semibold text-[#141413] text-right">{value}</span>
    </div>
  );
  return (
    <div className="py-3.5 border-b border-[#e8e6dc] last:border-b-0">
      <p className="font-display font-semibold text-[15px] text-[#141413]">{label}</p>
      <div className="mt-2 space-y-1.5">
        {row(genericLabel, generic, '#d97757')}
        {row(kuonLabel, kuon, '#788c5d')}
      </div>
    </div>
  );
}

const RaporUjiDemo = ({ standalone = false }: { standalone?: boolean }) => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const [tab, setTab] = useState(0);
  const [ran, setRan] = useState(false);
  const [approval, setApproval] = useState<'waiting' | 'approved' | 'revised'>('waiting');
  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [editText, setEditText] = useState('');

  const s = c.scenarios[tab];

  useEffect(() => {
    setRan(false);
    setApproval('waiting');
    setEditing(false);
    setDraftText(c.scenarios[tab].draft);
    setEditText(c.scenarios[tab].draft);
    // Reset when the scenario or the language changes so no stale copy survives.
  }, [tab, lang, c]);

  const Heading = standalone ? 'h1' : 'h2';
  const metricValues: [number, number][] = [
    [s.scores.generic.rule, s.scores.kuon.rule],
    [s.scores.generic.calc, s.scores.kuon.calc],
    [s.scores.generic.anti, s.scores.kuon.anti],
    [s.scores.generic.control, s.scores.kuon.control],
  ];

  return (
    <section id="rapor-uji" className={standalone ? 'pt-28 md:pt-36 pb-16 md:pb-24 [&]:scroll-mt-20' : 'py-16 md:py-24 bg-white border-y border-[#e8e6dc]'}>
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <Heading className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] text-[#141413] max-w-3xl">{c.title}</Heading>
        <p className="mt-4 text-lg text-[#141413]/70">{c.body}</p>
        {standalone && (
          <p className="mt-3">
            <Link to="/" className="font-display font-semibold text-[15px] text-[#98482f] hover:text-[#141413] transition-colors">
              &larr; {c.standaloneBack}
            </Link>
          </p>
        )}

        {/* Scenario picker */}
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label={c.caseLabel}>
          {c.scenarios.map((sc, i) => (
            <button
              key={sc.tab}
              type="button"
              role="tab"
              aria-selected={tab === i}
              onClick={() => setTab(i)}
              className={`px-4 py-2 rounded-full font-display text-sm font-semibold border transition-colors ${
                tab === i ? 'bg-[#141413] text-[#faf9f5] border-[#141413]' : 'bg-white text-[#141413] border-[#e8e6dc] hover:border-[#141413]'
              }`}
            >
              {sc.tab}
            </button>
          ))}
        </div>

        {/* Case card */}
        <div className="mt-6 card-studio">
          <p className="font-display text-sm font-semibold text-[#b4532f]">{c.caseLabel}</p>
          <h3 className="mt-2 font-display font-bold text-xl text-[#141413]">{s.title}</h3>
          <p className="mt-1 text-[15px] text-[#141413]/60">{s.context}</p>

          <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl bg-[#faf9f5] border border-[#e8e6dc] p-4">
              <p className="font-display text-xs font-semibold uppercase tracking-wide text-[#141413]/60">{c.questionLabel}</p>
              <p className="mt-2 text-[15px] text-[#141413]">{s.question}</p>
            </div>
            <div className="rounded-xl bg-[#faf9f5] border border-[#e8e6dc] p-4">
              <p className="font-display text-xs font-semibold uppercase tracking-wide text-[#141413]/60">{c.rulesLabel}</p>
              <div className="mt-2 space-y-3">
                {s.rules.map((r) => (
                  <div key={r.source}>
                    <p className="font-display text-[13px] font-semibold text-[#5f7148]">{r.source}</p>
                    <ul className="mt-1 space-y-1">
                      {r.lines.map((line) => (
                        <li key={line} className="text-[15px] text-[#141413]/80">
                          — {line}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
            <button type="button" onClick={() => setRan(true)} className="btn-primary" disabled={ran}>
              <Play className="h-4 w-4 mr-2" aria-hidden="true" />
              {c.run}
            </button>
            {ran && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setRan(false);
                  setApproval('waiting');
                  setEditing(false);
                  setDraftText(s.draft);
                }}
              >
                <RotateCcw className="h-4 w-4 mr-2" aria-hidden="true" />
                {c.reset}
              </button>
            )}
            <p className="text-sm text-[#141413]/60">{c.runHint}</p>
          </div>
        </div>

        {!ran ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#b0aea5] bg-[#faf9f5] p-7 text-center">
            <p className="font-display font-semibold text-[#141413]">{c.idleTitle}</p>
            <p className="mt-1.5 text-[#141413]/60">{c.idleBody}</p>
          </div>
        ) : (
          <>
            {/* Side-by-side answers */}
            <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start animate-rise">
              <article className="rounded-2xl border border-[#d97757]/60 bg-[#d97757]/5 p-6 md:p-7">
                <h3 className="font-display font-bold text-lg text-[#141413]">{c.genericTitle}</h3>
                <div className="mt-3 space-y-3">
                  {s.genericAnswer.map((para) => (
                    <p key={para} className="text-[15px] text-[#141413]/85">{para}</p>
                  ))}
                </div>
                <p className="mt-5 font-display text-sm font-semibold text-[#b4532f]">{c.genericFlagsTitle}</p>
                <ul className="mt-2 space-y-2">
                  {s.genericFlags.map((flag) => (
                    <li key={flag} className="flex gap-2 text-[15px] text-[#141413]/80">
                      <X className="h-4 w-4 mt-1 shrink-0 text-[#b4532f]" aria-hidden="true" />
                      <span>{flag}</span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="rounded-2xl border border-[#788c5d]/60 bg-[#788c5d]/5 p-6 md:p-7">
                <h3 className="font-display font-bold text-lg text-[#141413]">{c.kuonTitle}</h3>
                <div className="mt-3 space-y-3">
                  {s.kuonAnswer.map((para) => (
                    <p key={para} className="text-[15px] text-[#141413]/85">{para}</p>
                  ))}
                </div>
                <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white border border-[#788c5d]/50 px-3 py-1.5 font-display text-sm font-semibold text-[#5f7148]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  {s.kuonVerdict}
                </p>
                <p className="mt-5 font-display text-sm font-semibold text-[#5f7148]">{c.citationsTitle}</p>
                <ul className="mt-2 space-y-1.5">
                  {s.kuonCitations.map((cite) => (
                    <li key={cite} className="flex gap-2 text-[15px] text-[#141413]/80">
                      <Check className="h-4 w-4 mt-1 shrink-0 text-[#5f7148]" aria-hidden="true" />
                      <span>{cite}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>

            {/* Scorecard */}
            <div className="mt-6 card-studio">
              <h3 className="font-display font-bold text-xl text-[#141413]">{c.scorecardTitle}</h3>
              <p className="mt-1.5 text-[#141413]/70">{c.scorecardBody}</p>
              <div className="mt-4">
                {c.metrics.map((label, i) => (
                  <ScoreBar key={label} label={label} generic={metricValues[i][0]} kuon={metricValues[i][1]} genericLabel={c.genericLabel} kuonLabel={c.kuonLabel} />
                ))}
              </div>
            </div>

            {/* Staff approval simulation */}
            <div className="mt-6 rounded-2xl border border-[#e8e6dc] bg-[#faf9f5] p-6 md:p-7">
              <h3 className="font-display font-bold text-lg text-[#141413]">{c.approvalTitle}</h3>
              <div className="mt-4 rounded-xl border border-[#e8e6dc] bg-white p-4">
                {editing ? (
                  <>
                    <label htmlFor="rapor-draft-edit" className="font-display text-sm font-semibold text-[#141413]">{c.editHint}</label>
                    <textarea
                      id="rapor-draft-edit"
                      rows={4}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="field mt-2 resize-y !text-[15px]"
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="px-4 py-2 rounded-full bg-[#141413] text-[#faf9f5] font-display text-sm font-semibold transition-colors hover:bg-[#98482f]"
                        onClick={() => {
                          setDraftText(editText);
                          setEditing(false);
                          setApproval('revised');
                        }}
                      >
                        {c.saveEdit}
                      </button>
                      <button
                        type="button"
                        className="px-4 py-2 rounded-full border border-[#b0aea5] font-display text-sm font-semibold text-[#141413] transition-colors hover:border-[#141413]"
                        onClick={() => {
                          setEditing(false);
                          setEditText(draftText);
                        }}
                      >
                        {c.cancelEdit}
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-[15px] text-[#141413]">{draftText}</p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3" aria-live="polite">
                <p className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-display text-sm font-semibold border ${approval === 'approved' ? 'bg-[#788c5d]/10 border-[#788c5d]/50 text-[#5f7148]' : 'bg-[#d97757]/10 border-[#d97757]/40 text-[#b4532f]'}`}>
                  <span className={`h-2 w-2 rounded-full ${approval === 'approved' ? 'bg-[#788c5d]' : 'bg-[#d97757]'}`} aria-hidden="true" />
                  {approval === 'approved' ? c.statusApproved : approval === 'revised' ? c.statusRevised : c.statusWaiting}
                </p>
                {!editing && (
                  <>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#141413] text-[#faf9f5] font-display text-sm font-semibold transition-colors hover:bg-[#788c5d] disabled:opacity-50"
                      onClick={() => setApproval('approved')}
                      disabled={approval === 'approved'}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      {c.approve}
                    </button>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#b0aea5] bg-white font-display text-sm font-semibold text-[#141413] transition-colors hover:border-[#141413]"
                      onClick={() => {
                        setEditText(draftText);
                        setEditing(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      {c.edit}
                    </button>
                  </>
                )}
              </div>
              <p className="mt-3 text-sm text-[#141413]/60">{c.approvalNote}</p>
            </div>
          </>
        )}

        {/* Transparency + CTAs */}
        <p className="mt-8 text-[15px] text-[#141413]/60">{c.transparency}</p>
        <div className="mt-5 flex flex-col sm:flex-row flex-wrap gap-3">
          <a href={waLink(c.ctaPilotText(s.tab))} target="_blank" rel="noopener noreferrer" className="btn-primary">
            {c.ctaPilot}
          </a>
          <Link to="/cek-kesiapan" className="btn-secondary">
            {c.ctaQuiz} &rarr;
          </Link>
        </div>
        <p className="mt-4">
          <Link to="/research" className="font-display font-semibold text-[#141413] hover:text-[#98482f] transition-colors">
            {c.ctaResearch} &rarr;
          </Link>
        </p>
      </div>
    </section>
  );
};

export default RaporUjiDemo;
