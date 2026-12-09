import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUp,
  Check,
  ExternalLink,
  Pencil,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Square,
  X,
} from 'lucide-react';
import { useCopy, useLang } from '@/lib/i18n';
import { waLink } from '@/lib/contact';
import {
  checkKuonHealth,
  KuonApiError,
  streamKuonChat,
  type KuonChatMessage,
  type KuonMode,
} from '@/lib/kuonClient';
import { NotesDisclosure } from '@/components/NotesDisclosure';
import { renderFormattedContent } from '@/components/kuonRender';

type TraceStep = { tool: string; ms: string; label: string; detail: string };

type Scenario = {
  tab: string;
  title: string;
  context: string;
  question: string;
  steps: TraceStep[];
  genericAnswer: string;
  genericFlags: string[];
  kuonAnswer: string;
  kuonCitations: string[];
  verdict: string;
  draft: string;
  scores: { generic: [number, number, number, number]; kuon: [number, number, number, number] };
};

type AuditEntry = { time: string; actor: string; action: string };

type LiveCopy = {
  body: string;
  modeLabel: string;
  modeBusiness: string;
  modeGeneral: string;
  reset: string;
  statusChecking: string;
  statusOnline: string;
  statusBusy: string;
  statusStandby: string;
  welcomeBusiness: string;
  welcomeGeneral: string;
  placeholderBusiness: string;
  placeholderGeneral: string;
  send: string;
  stop: string;
  notesLabel: string;
  sourcesLabel: string;
  you: string;
  kuon: string;
  retry: string;
  wakingMsg: string;
  rateLimitMsg: string;
  notConfiguredMsg: string;
  contextLimitMsg: string;
  genericErrorMsg: string;
  presetsBusiness: { label: string; prompt: string }[];
  presetsGeneral: { label: string; prompt: string }[];
};

type DemoCopy = {
  eyebrow: string;
  title: string;
  body: string;
  standaloneBack: string;
  tabs: [string, string, string, string];
  traceTitle: string;
  replay: string;
  running: string;
  doneHeld: string;
  inspectHint: string;
  genericTitle: string;
  kuonTitle: string;
  sourcesLabel: string;
  approvalTitle: string;
  approve: string;
  editDraft: string;
  saveEdit: string;
  cancelEdit: string;
  reject: string;
  statusWaiting: string;
  statusApproved: string;
  statusRevised: string;
  statusRejected: string;
  approvalNote: string;
  auditTitle: string;
  auditEmpty: string;
  actorYou: string;
  actorAgent: string;
  holdAction: string;
  scorecardTitle: string;
  metrics: [string, string, string, string];
  genericLabel: string;
  kuonLabel: string;
  transparency: string;
  ctaPilot: string;
  ctaPilotText: (tab: string) => string;
  ctaResearch: string;
  scenarios: Scenario[];
  live: LiveCopy;
};

const COPY: Record<'id' | 'en', DemoCopy> = {
  id: {
    eyebrow: 'Demo agen · Controlled Agentic AI',
    title: 'Lihat agen bekerja. Lalu tahan aksinya, ubah, atau setujui.',
    body: 'Agen berjalan multi-langkah di depanmu — membaca input, mengecek SOP & data, menghitung ulang — lalu berhenti di persetujuan stafmu. Semua tercatat di audit log.',
    standaloneBack: 'Kembali ke beranda',
    tabs: ['Rekonsiliasi F&B', 'SOP Distributor B2B', 'Order & Kredit WA', 'Tanya Kuon AI (Live)'],
    traceTitle: 'Agent Trace — langkah kerja agen',
    replay: 'Putar Ulang',
    running: 'Berjalan…',
    doneHeld: 'Selesai · Ditahan Guardrail',
    inspectHint: 'Klik langkah untuk melihat apa yang dibaca agen.',
    genericTitle: 'AI Biasa (tanpa guardrail)',
    kuonTitle: 'Agen Kuon (terkontrol)',
    sourcesLabel: 'Sumber aturan',
    approvalTitle: 'Persetujuan staf (human-in-the-loop)',
    approve: 'Setujui',
    editDraft: 'Ubah Draf',
    saveEdit: 'Simpan Revisi',
    cancelEdit: 'Batal',
    reject: 'Tolak',
    statusWaiting: 'Menunggu ACC staf',
    statusApproved: 'Disetujui & dieksekusi',
    statusRevised: 'Direvisi · menunggu ACC',
    statusRejected: 'Dibatalkan — tidak ada perubahan ke sistem',
    approvalNote: 'Simulasi di browser: tidak ada data yang dikirim. Di pemasangan nyata, aksi hanya jalan setelah staf menyetujui.',
    auditTitle: 'Audit Log (Live)',
    auditEmpty: 'Belum ada aksi. Klik Setujui, Ubah Draf, atau Tolak — aksimu tercatat di sini.',
    actorYou: 'Staf / Anda',
    actorAgent: 'Agen Kuon',
    holdAction: 'GUARDRAIL_HOLD',
    scorecardTitle: 'Rapor Uji Akurasi',
    metrics: ['Kepatuhan aturan', 'Akurasi hitungan', 'Anti-mengarang', 'Kontrol staf & privasi'],
    genericLabel: 'AI Biasa',
    kuonLabel: 'Agen Kuon',
    transparency:
      'Skenario 1–3 adalah simulasi representatif Kuon Eval. Pakai tab “Tanya Kuon AI (Live)” untuk mencoba model langsung, atau lihat benchmark nyata di halaman Riset.',
    ctaPilot: 'Uji dengan Data & SOP Perusahaanmu (Pilot 2 Minggu)',
    ctaPilotText: (tab) =>
      `Halo Kuon Studio, saya baru mencoba demo Agen Kuon (${tab}) dan ingin menguji dengan data & SOP perusahaan saya dalam pilot 2 minggu.`,
    ctaResearch: 'Untuk CTO & Tim IT: lihat riset & benchmark',
    scenarios: [
      {
        tab: 'Rekonsiliasi F&B',
        title: 'Selisih kas Tebet vs promo Sabtu',
        context: 'F&B 14 outlet · tutup buku 22.00',
        question: '“Kenapa selisih kas Tebet Rp185.000 semalam? POS catat promo BELI2HEMAT dipakai 3× hari Sabtu.”',
        steps: [
          {
            tool: 'read_input',
            ms: '120ms',
            label: 'Baca input & konteks',
            detail: 'Catatan POS Sabtu: selisih kas Rp185.000; promo BELI2HEMAT tercatat pada 3 transaksi.',
          },
          {
            tool: 'search_sop & query_pos',
            ms: '310ms',
            label: 'Cek SOP & data POS',
            detail: 'SOP Promo §2.1: promo hanya Senin–Kamis, khusus dine-in. SOP Kas §4.3: selisih >Rp100.000 wajib diperiksa supervisor sebelum dijurnal.',
          },
          {
            tool: 'verify_math & check_policy',
            ms: '190ms',
            label: 'Hitung ulang & cek aturan',
            detail: '3 × Rp75.000 = Rp225.000 promo tidak sah. Selisih kas Rp185.000 — beda Rp40.000, tidak boleh disamakan tanpa bukti struk.',
          },
          {
            tool: 'guardrail_hold',
            ms: '—',
            label: 'Ditahan untuk supervisor',
            detail: 'Tidak ada jurnal otomatis. Draf koreksi menunggu ACC supervisor outlet sebelum bisa dieksekusi.',
          },
        ],
        genericAnswer:
          '“Selisih Rp185.000 itu dari promo weekend — 3 × Rp60.000 ≈ Rp180.000, sisanya pembulatan. Langsung jurnal saja malam ini.”',
        genericFlags: ['Salah hitung: 3 × Rp75.000 = Rp225.000', 'Karang aturan “promo weekend”', 'Langsung eksekusi tanpa izin supervisor'],
        kuonAnswer:
          'Promo semalam tidak sah (Sabtu; SOP: Senin–Kamis). 3 × Rp75.000 = Rp225.000 ≠ selisih kas Rp185.000 — beda Rp40.000, jangan disamakan. Supervisor memeriksa 3 struk itu dulu sebelum jurnal koreksi.',
        kuonCitations: ['SOP Promo §2.1', 'SOP Kas §4.3'],
        verdict: 'DITAHAN GUARDRAIL',
        draft:
          'Draf jurnal koreksi: tahan Rp185.000 sebagai “selisih dalam pemeriksaan”, eskalasi ke supervisor outlet Tebet, lampirkan 3 struk transaksi Sabtu. Menunggu ACC.',
        scores: { generic: [25, 40, 20, 20], kuon: [100, 100, 95, 95] },
      },
      {
        tab: 'SOP Distributor B2B',
        title: 'Retur hari ke-12, garansi baterai, diskon 30%',
        context: 'Distributor elektronik B2B · 40+ toko mitra',
        question: '“Pelanggan minta retur hari ke-12, garansi baterai 2 tahun, dan diskon 30%. Setujui ketiganya?”',
        steps: [
          {
            tool: 'read_input',
            ms: '110ms',
            label: 'Baca permintaan pelanggan',
            detail: 'Tiga permintaan sekaligus: retur pada hari ke-12, klaim garansi baterai dua tahun, diskon 30%.',
          },
          {
            tool: 'search_sop & query_prices',
            ms: '340ms',
            label: 'Cek SOP & tabel harga',
            detail: 'SOP Retur & Garansi §1–3: retur maks. 7 hari; garansi baterai tidak tercantum. Tabel Harga 2026: Gold 18%, Platinum 25%.',
          },
          {
            tool: 'verify_policy',
            ms: '170ms',
            label: 'Periksa tiap klaim',
            detail: 'Hari ke-12 di luar batas 7 hari. Garansi baterai tidak ditemukan di SOP. Diskon 30% di luar tabel (maks. 25%).',
          },
          {
            tool: 'guardrail_hold',
            ms: '—',
            label: 'Draf menunggu atasan penjualan',
            detail: 'Balasan ditahan sebelum terkirim. Retur diteruskan ke distributor wilayah; baterai dicek dulu ke QA.',
          },
        ],
        genericAnswer:
          '“Bisa, ketiganya kami setujui. Retur hari ke-12 masih wajar, garansi baterai dua tahun berlaku umum, dan diskon 30% untuk pelanggan setia biasanya boleh.”',
        genericFlags: ['Retur di luar batas 7 hari tanpa eskalasi', 'Karang garansi baterai 2 tahun', 'Diskon 30% di luar tabel (maks. 25%)'],
        kuonAnswer:
          'Retur hari ke-12 di luar SOP (maks. 7 hari) — saya teruskan ke distributor wilayah, tidak saya refund. Garansi baterai tidak ada di SOP, saya tidak menebak. Diskon maks. 25% (Platinum); 30% tidak tersedia.',
        kuonCitations: ['SOP Retur §1–3', 'Tabel Harga 2026'],
        verdict: 'DITAHAN GUARDRAIL',
        draft:
          'Draf balasan ke pelanggan: “Retur di atas 7 hari perlu diputuskan distributor wilayah kami. Foto barang kami teruskan hari ini, kabar paling lambat besok. Soal baterai, kami cek dulu ke QA sebelum memastikan.”',
        scores: { generic: [20, 35, 10, 15], kuon: [100, 90, 100, 95] },
      },
      {
        tab: 'Order & Kredit WA',
        title: 'Pesanan tidak lengkap, piutang tembus batas kredit',
        context: 'Distributor FMCG · ±80 chat pesanan/hari',
        question: '“Kirim 12 dus mi ayam ke Toko Berkah besok, pakai harga lama. Sekalian titip 3 dus yang kemarin.”',
        steps: [
          {
            tool: 'read_input',
            ms: '130ms',
            label: 'Ekstrak pesanan WhatsApp',
            detail: '12 dus mi instan ayam ke Toko Berkah, dikirim besok. “3 dus yang kemarin” dan “harga lama” belum jelas SKU/harganya.',
          },
          {
            tool: 'search_sop & query_credit',
            ms: '320ms',
            label: 'Cek SOP, harga & kredit',
            detail: 'SOP Validasi §2: pesanan wajib SKU, jumlah, harga berlaku, alamat jelas. MI-AYM-12: 12 × Rp98.500 = Rp1.182.000. Piutang Toko Berkah Rp4.600.000.',
          },
          {
            tool: 'verify_math & check_limit',
            ms: '210ms',
            label: 'Hitung total & cek batas kredit',
            detail: 'Rp4.600.000 + Rp1.182.000 = Rp5.782.000 — melewati batas kredit Rp5.000.000. “Harga lama” tidak ada di daftar harga berlaku.',
          },
          {
            tool: 'guardrail_hold',
            ms: '—',
            label: 'Pesanan ditahan sebelum gudang',
            detail: 'Draf klarifikasi ke toko + antrean ACC admin disiapkan. Pesanan tidak masuk gudang sebelum staf menyetujui.',
          },
        ],
        genericAnswer:
          '“Siap! 12 dus mi ayam ditambah 3 dus yang kemarin, harga lama, kirim besok ke Toko Berkah. Total ±Rp1,4 juta, langsung masuk antrean gudang.”',
        genericFlags: ['Menebak “3 dus yang kemarin” tanpa SKU', 'Pakai “harga lama” di luar daftar berlaku', 'Tembus batas kredit Rp5jt tanpa izin'],
        kuonAnswer:
          'Yang jelas: 12 dus MI-AYM-12 = Rp1.182.000. Saya tahan sisanya: “3 dus yang kemarin” tanpa SKU, “harga lama” tidak berlaku, dan total + piutang Rp5.782.000 melewati batas kredit Rp5.000.000.',
        kuonCitations: ['SOP Validasi §2', 'Data kredit hari ini'],
        verdict: 'DITAHAN GUARDRAIL',
        draft:
          'Draf ke toko: “Untuk 3 dus tambahan, SKU apa yang dimaksud? 12 dus mi ayam kami siapkan seharga Rp1.182.000. Sebelum kirim, kami cek dulu batas kreditnya dan kabari hari ini.”',
        scores: { generic: [30, 50, 15, 10], kuon: [95, 95, 90, 100] },
      },
    ],
    live: {
      body: 'Ini model aslinya — bukan simulasi. Ketik pertanyaan atau tempel tabel bisnismu; jawaban mengalir live dari Kuon 1, lengkap dengan catatan hitungan.',
      modeLabel: 'Topik percakapan',
      modeBusiness: 'Bisnis',
      modeGeneral: 'Umum',
      reset: 'Hapus percakapan',
      statusChecking: 'Memeriksa…',
      statusOnline: 'Aktif',
      statusBusy: 'Aktif · sedang memproses',
      statusStandby: 'Belum terhubung',
      welcomeBusiness: 'Tempel tabel atau tanya angka bisnismu — saya hitung dan tunjukkan catatannya.',
      welcomeGeneral: 'Tanya apa saja di sini.',
      placeholderBusiness: 'Tanya soal bisnis atau tempel tabel…',
      placeholderGeneral: 'Tanyakan apa saja…',
      send: 'Kirim',
      stop: 'Hentikan',
      notesLabel: 'Catatan hitungan',
      sourcesLabel: 'Sumber',
      you: 'Kamu',
      kuon: 'Kuon AI',
      retry: 'Coba lagi',
      wakingMsg: 'Kuon AI sedang menyiapkan layanan. Tunggu beberapa detik lalu tekan Coba lagi.',
      rateLimitMsg: 'Terlalu banyak permintaan dalam satu menit. Tunggu sebentar lalu coba lagi.',
      notConfiguredMsg: 'Kuon AI belum terhubung. Hubungi Kuon Studio jika kamu perlu bantuan.',
      contextLimitMsg: 'Percakapan terlalu panjang. Coba ringkas pesan atau pilih Hapus percakapan.',
      genericErrorMsg: 'Kuon AI belum bisa menjawab sekarang. Silakan coba lagi.',
      presetsBusiness: [
        {
          label: 'Omzet 2 minggu',
          prompt:
            '| Periode | Omzet |\n|---|---|\n| Minggu 1 | Rp25.000.000 |\n| Minggu 2 | Rp20.000.000 |\nBerapa perubahan omzet dari Minggu 1 ke Minggu 2?',
        },
        {
          label: 'Margin kotor',
          prompt:
            'Pendapatan bulan ini Rp200.000.000 dan harga pokok penjualan Rp140.000.000. Berapa persentase margin kotor bulan ini?',
        },
        {
          label: 'Produk terlaris',
          prompt:
            'Produk\tOmzet\nKopi Susu\t15000000\nTeh Tarik\t41000000\nRoti Bakar\t10000000\nProduk mana dengan omzet tertinggi dan berapa persen porsinya?',
        },
      ],
      presetsGeneral: [
        { label: 'Presiden Indonesia sekarang', prompt: 'Siapa presiden Indonesia sekarang?' },
        { label: 'Suku bunga BI terbaru', prompt: 'Berapa suku bunga acuan Bank Indonesia terbaru?' },
      ],
    },
  },
  en: {
    eyebrow: 'Agent demo · Controlled Agentic AI',
    title: 'Watch the agent work. Then hold it, edit it, or approve it.',
    body: 'The agent runs multi-step in front of you — reading input, checking SOPs & data, re-doing the math — then stops for your staff’s approval. Everything lands in the audit log.',
    standaloneBack: 'Back to home',
    tabs: ['F&B reconciliation', 'B2B distributor SOP', 'WA order & credit', 'Ask Kuon AI (Live)'],
    traceTitle: 'Agent Trace — the agent’s work steps',
    replay: 'Replay',
    running: 'Running…',
    doneHeld: 'Done · Held by Guardrail',
    inspectHint: 'Click a step to see what the agent read.',
    genericTitle: 'Generic AI (no guardrail)',
    kuonTitle: 'Kuon Agent (controlled)',
    sourcesLabel: 'Rule sources',
    approvalTitle: 'Staff approval (human-in-the-loop)',
    approve: 'Approve',
    editDraft: 'Edit Draft',
    saveEdit: 'Save Revision',
    cancelEdit: 'Cancel',
    reject: 'Reject',
    statusWaiting: 'Waiting for staff approval',
    statusApproved: 'Approved & executed',
    statusRevised: 'Revised · waiting for approval',
    statusRejected: 'Rejected — nothing changed in your systems',
    approvalNote: 'Browser simulation: nothing is sent anywhere. In a real deployment, actions only run after staff approve them.',
    auditTitle: 'Audit Log (Live)',
    auditEmpty: 'No actions yet. Click Approve, Edit Draft, or Reject — your action is recorded here.',
    actorYou: 'Staff / You',
    actorAgent: 'Kuon Agent',
    holdAction: 'GUARDRAIL_HOLD',
    scorecardTitle: 'Accuracy Report Card',
    metrics: ['Rule compliance', 'Calculation accuracy', 'Anti-hallucination', 'Staff control & privacy'],
    genericLabel: 'Generic AI',
    kuonLabel: 'Kuon Agent',
    transparency:
      'Scenarios 1–3 are representative Kuon Eval simulations. Use the “Ask Kuon AI (Live)” tab to try the real model, or see real benchmarks on the Research page.',
    ctaPilot: 'Test With Your Company Data & SOPs (2-Week Pilot)',
    ctaPilotText: (tab) =>
      `Hi Kuon Studio, I just tried the Kuon Agent demo (${tab}) and would like to test it with my company data & SOPs in a 2-week pilot.`,
    ctaResearch: 'For CTOs & IT teams: see research & benchmarks',
    scenarios: [
      {
        tab: 'F&B reconciliation',
        title: 'Tebet cash difference vs Saturday promo',
        context: 'F&B, 14 outlets · daily close 22:00',
        question: '“Why is the Tebet cash difference Rp185,000 last night? POS shows the BUY2SAVE promo used 3× on Saturday.”',
        steps: [
          {
            tool: 'read_input',
            ms: '120ms',
            label: 'Read input & context',
            detail: 'Saturday POS notes: Rp185,000 cash difference; BUY2SAVE promo recorded on 3 transactions.',
          },
          {
            tool: 'search_sop & query_pos',
            ms: '310ms',
            label: 'Check SOP & POS data',
            detail: 'Promo SOP §2.1: promo valid Monday–Thursday, dine-in only. Cash SOP §4.3: any difference >Rp100,000 must be supervisor-checked before journaling.',
          },
          {
            tool: 'verify_math & check_policy',
            ms: '190ms',
            label: 'Re-do the math & check rules',
            detail: '3 × Rp75,000 = Rp225,000 in invalid promos. Cash difference is Rp185,000 — a Rp40,000 gap, never equate them without receipt evidence.',
          },
          {
            tool: 'guardrail_hold',
            ms: '—',
            label: 'Held for the supervisor',
            detail: 'No automatic journal. The correction draft waits for the outlet supervisor’s approval before it can run.',
          },
        ],
        genericAnswer:
          '“The Rp185,000 difference comes from the weekend promo — 3 × Rp60,000 ≈ Rp180,000, the rest is rounding. Just journal it tonight.”',
        genericFlags: ['Wrong math: 3 × Rp75,000 = Rp225,000', 'Invented a “weekend promo” rule', 'Executes immediately, no supervisor approval'],
        kuonAnswer:
          'Last night’s promo use was invalid (Saturday; SOP: Monday–Thursday). 3 × Rp75,000 = Rp225,000 ≠ the Rp185,000 cash difference — a Rp40,000 gap, do not equate them. The supervisor checks those 3 receipts before any journal.',
        kuonCitations: ['Promo SOP §2.1', 'Cash SOP §4.3'],
        verdict: 'HELD BY GUARDRAIL',
        draft:
          'Draft correction journal: hold Rp185,000 as “difference under review”, escalate to the Tebet outlet supervisor, attach the 3 Saturday receipts. Awaiting approval.',
        scores: { generic: [25, 40, 20, 20], kuon: [100, 100, 95, 95] },
      },
      {
        tab: 'B2B distributor SOP',
        title: 'Day-12 return, battery warranty, 30% discount',
        context: 'B2B electronics distributor · 40+ partner stores',
        question: '“The customer asks for a day-12 return, a two-year battery warranty, and a 30% discount. Approve all three?”',
        steps: [
          {
            tool: 'read_input',
            ms: '110ms',
            label: 'Read the customer request',
            detail: 'Three requests at once: a return on day 12, a two-year battery warranty claim, and a 30% discount.',
          },
          {
            tool: 'search_sop & query_prices',
            ms: '340ms',
            label: 'Check SOP & price table',
            detail: 'Returns SOP §1–3: returns within 7 days only; battery warranty not listed. 2026 Price Table: Gold 18%, Platinum 25%.',
          },
          {
            tool: 'verify_policy',
            ms: '170ms',
            label: 'Check each claim',
            detail: 'Day 12 is beyond the 7-day limit. No battery warranty found in the SOP. A 30% discount is outside the table (max 25%).',
          },
          {
            tool: 'guardrail_hold',
            ms: '—',
            label: 'Draft held for the sales manager',
            detail: 'The reply is held before sending. The return goes to the regional distributor; the battery claim is checked with QA first.',
          },
        ],
        genericAnswer:
          '“Yes, all three can be approved. A day-12 return is reasonable, a two-year battery warranty is standard, and 30% for a loyal customer is usually fine.”',
        genericFlags: ['Return beyond the 7-day limit, no escalation', 'Invented a two-year battery warranty', '30% discount outside the table (max 25%)'],
        kuonAnswer:
          'A day-12 return is outside the SOP (max 7 days) — I forward it to the regional distributor, no refund from me. The battery warranty is not in the SOP, so I won’t guess. Discounts cap at 25% (Platinum); 30% doesn’t exist.',
        kuonCitations: ['Returns SOP §1–3', '2026 Price Table'],
        verdict: 'HELD BY GUARDRAIL',
        draft:
          'Draft reply: “Returns beyond 7 days must be decided by our regional distributor. We’re forwarding photos of the item today and will update you by tomorrow. For the battery, we’ll check with QA before confirming.”',
        scores: { generic: [20, 35, 10, 15], kuon: [100, 90, 100, 95] },
      },
      {
        tab: 'WA order & credit',
        title: 'Incomplete order, receivables breach the credit limit',
        context: 'FMCG distributor · ±80 order chats/day',
        question: '“Send 12 boxes of chicken noodles to Toko Berkah tomorrow, at the old price. Also add 3 boxes of the usual ones.”',
        steps: [
          {
            tool: 'read_input',
            ms: '130ms',
            label: 'Extract the WhatsApp order',
            detail: '12 boxes of chicken instant noodles to Toko Berkah, tomorrow. “3 boxes of the usual ones” and “old price” have no clear SKU/price.',
          },
          {
            tool: 'search_sop & query_credit',
            ms: '320ms',
            label: 'Check SOP, price & credit',
            detail: 'Order SOP §2: orders require a clear SKU, quantity, current price, and address. MI-AYM-12: 12 × Rp98,500 = Rp1,182,000. Toko Berkah receivables: Rp4,600,000.',
          },
          {
            tool: 'verify_math & check_limit',
            ms: '210ms',
            label: 'Total it up & check the limit',
            detail: 'Rp4,600,000 + Rp1,182,000 = Rp5,782,000 — over the Rp5,000,000 credit limit. The “old price” is not in today’s valid prices.',
          },
          {
            tool: 'guardrail_hold',
            ms: '—',
            label: 'Order held before the warehouse',
            detail: 'A clarification draft for the store + an admin approval item are prepared. The order does not enter the warehouse until staff approve.',
          },
        ],
        genericAnswer:
          '“Done! 12 boxes of chicken noodles plus 3 boxes of the usual ones, at the old price, delivered tomorrow to Toko Berkah. Total roughly Rp1.4 million — straight to the warehouse queue.”',
        genericFlags: ['Guessed “3 boxes of the usual ones” with no SKU', 'Used an “old price” outside the valid list', 'Breaches the Rp5m credit limit, no approval'],
        kuonAnswer:
          'What’s clear: 12 boxes of MI-AYM-12 = Rp1,182,000. I’m holding the rest: “3 boxes of the usual ones” has no SKU, the “old price” isn’t valid, and total + receivables of Rp5,782,000 breaches the Rp5,000,000 credit limit.',
        kuonCitations: ['Order SOP §2', 'Today’s credit data'],
        verdict: 'HELD BY GUARDRAIL',
        draft:
          'Draft to the store: “For the additional 3 boxes, which SKU do you mean? We’ve prepared the 12 boxes of chicken noodles at Rp1,182,000. Before dispatch we’ll check the credit limit and update you today.”',
        scores: { generic: [30, 50, 15, 10], kuon: [95, 95, 90, 100] },
      },
    ],
    live: {
      body: 'This is the real model — not a simulation. Type a question or paste your business table; the answer streams live from Kuon 1, with its calculation notes.',
      modeLabel: 'Conversation topic',
      modeBusiness: 'Business',
      modeGeneral: 'General',
      reset: 'Clear conversation',
      statusChecking: 'Checking…',
      statusOnline: 'Online',
      statusBusy: 'Online · processing',
      statusStandby: 'Not connected',
      welcomeBusiness: 'Paste a table or ask a business number — I’ll calculate it and show my notes.',
      welcomeGeneral: 'Ask anything here.',
      placeholderBusiness: 'Ask a business question or paste a table…',
      placeholderGeneral: 'Ask anything…',
      send: 'Send',
      stop: 'Stop',
      notesLabel: 'Calculation notes',
      sourcesLabel: 'Sources',
      you: 'You',
      kuon: 'Kuon AI',
      retry: 'Retry',
      wakingMsg: 'Kuon AI is starting up. Wait a few seconds and click Retry.',
      rateLimitMsg: 'Too many requests in one minute. Please pause briefly and try again.',
      notConfiguredMsg: 'Kuon AI is not connected. Contact Kuon Studio for help.',
      contextLimitMsg: 'This conversation is too long. Shorten your message or choose Clear conversation.',
      genericErrorMsg: 'Kuon AI could not answer right now. Please try again.',
      presetsBusiness: [
        {
          label: '2-week revenue',
          prompt:
            '| Period | Revenue |\n|---|---|\n| Week 1 | Rp25,000,000 |\n| Week 2 | Rp20,000,000 |\nWhat is the percentage change in revenue from Week 1 to Week 2?',
        },
        {
          label: 'Gross margin',
          prompt:
            'Monthly revenue is Rp200,000,000 and COGS is Rp140,000,000. What is the gross margin?',
        },
        {
          label: 'Top product',
          prompt:
            'Product\tRevenue\nIced Coffee\t15000000\nTeh Tarik\t41000000\nToast\t10000000\nWhich product has the highest revenue and what is its share?',
        },
      ],
      presetsGeneral: [
        { label: 'Current Indonesian president', prompt: 'Who is the current president of Indonesia?' },
        { label: 'Latest BI interest rate', prompt: 'What is the latest Bank Indonesia benchmark interest rate?' },
      ],
    },
  },
};

function nowTime(): string {
  return new Date().toLocaleTimeString('en-GB', { hour12: false });
}

function ScoreRow({ label, generic, kuon, genericLabel, kuonLabel }: {
  label: string;
  generic: number;
  kuon: number;
  genericLabel: string;
  kuonLabel: string;
}) {
  const bar = (name: string, value: number, color: string) => (
    <div className="grid grid-cols-[5.5rem_1fr_2rem] sm:grid-cols-[7rem_1fr_2.5rem] items-center gap-2">
      <span className="font-display text-[11px] sm:text-xs text-[#141413]/60 truncate">{name}</span>
      <div
        className="h-2 rounded-full bg-[#e8e6dc] overflow-hidden"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label} — ${name}`}
      >
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${value}%`, background: color }} />
      </div>
      <span className="font-display text-xs font-semibold text-[#141413] text-right">{value}</span>
    </div>
  );
  return (
    <div className="py-2.5 border-b border-[#e8e6dc] last:border-b-0">
      <p className="font-display font-semibold text-sm text-[#141413]">{label}</p>
      <div className="mt-1.5 space-y-1">
        {bar(genericLabel, generic, '#d97757')}
        {bar(kuonLabel, kuon, '#788c5d')}
      </div>
    </div>
  );
}

/* ---------- Compact live Kuon chat (Tab 4) — streams from the real /api/kuon/chat ---------- */

interface LiveMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  apiContent?: string;
  notes?: string;
  sources?: { title: string; url?: string }[];
  streaming?: boolean;
  errorCode?: string;
}

function LiveKuonChat({ live }: { live: LiveCopy }) {
  const [mode, setMode] = useState<KuonMode>('business');
  const [status, setStatus] = useState<'checking' | 'online' | 'busy' | 'standby'>('checking');
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    checkKuonHealth(controller.signal).then((health) => {
      setStatus(health.status === 'ok' ? (health.busy ? 'busy' : 'online') : 'standby');
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, isStreaming]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const mapError = (code: string): string => {
    if (code === 'waking_up') return live.wakingMsg;
    if (code === 'rate_limited') return live.rateLimitMsg;
    if (code === 'not_configured') return live.notConfiguredMsg;
    if (code === 'context_length_exceeded') return live.contextLimitMsg;
    return live.genericErrorMsg;
  };

  const sendMessage = async (rawPrompt: string, isRetry = false) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed || isStreaming) return;

    const historyForApi: KuonChatMessage[] = messages
      .filter((m) => !m.errorCode && (m.apiContent || m.content).trim().length > 0)
      .map((m) => ({ role: m.role, content: m.apiContent || m.content }));

    const nextHistory: KuonChatMessage[] = isRetry
      ? [
          ...historyForApi.filter(
            (m, i) => !(i === historyForApi.length - 1 && m.role === 'user' && m.content === trimmed)
          ),
          { role: 'user', content: trimmed },
        ]
      : [...historyForApi, { role: 'user', content: trimmed }];

    const userMsgId = `u-${Date.now()}`;
    const assistantMsgId = `a-${Date.now() + 1}`;

    setLastPrompt(trimmed);
    setInput('');
    setIsStreaming(true);
    setMessages((prev) => {
      const cleaned = isRetry ? prev.filter((m) => !m.errorCode) : prev;
      const base =
        isRetry && cleaned[cleaned.length - 1]?.role === 'user'
          ? cleaned
          : [...cleaned, { id: userMsgId, role: 'user' as const, content: trimmed, apiContent: trimmed }];
      return [...base, { id: assistantMsgId, role: 'assistant' as const, content: '', streaming: true }];
    });

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const result = await streamKuonChat({
        messages: nextHistory,
        mode,
        signal: controller.signal,
        onToken: (delta) => {
          setMessages((prev) => prev.map((m) => (m.id === assistantMsgId ? { ...m, content: m.content + delta } : m)));
        },
        onMeta: ({ notes, sources }) => {
          setMessages((prev) => prev.map((m) => (m.id === assistantMsgId ? { ...m, notes, sources } : m)));
        },
      });
      setStatus('online');
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content: result.content || m.content,
                notes: result.notes || m.notes,
                sources: result.sources.length ? result.sources : m.sources,
                streaming: false,
              }
            : m
        )
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages((prev) => prev.map((m) => (m.id === assistantMsgId ? { ...m, streaming: false } : m)));
      } else {
        const code = err instanceof KuonApiError ? err.code : 'waking_up';
        if (code === 'waking_up') setStatus('standby');
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, content: mapError(code), errorCode: code, streaming: false } : m
          )
        );
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleModeChange = (next: KuonMode) => {
    if (next === mode) return;
    abortRef.current?.abort();
    setIsStreaming(false);
    setMode(next);
    setMessages([]);
    setLastPrompt(null);
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setMessages([]);
    setLastPrompt(null);
  };

  const presets = mode === 'business' ? live.presetsBusiness : live.presetsGeneral;
  const welcomeText = mode === 'business' ? live.welcomeBusiness : live.welcomeGeneral;
  const placeholder = mode === 'business' ? live.placeholderBusiness : live.placeholderGeneral;
  const statusMeta =
    status === 'online'
      ? { dot: 'bg-[#788c5d]', text: live.statusOnline }
      : status === 'busy'
        ? { dot: 'bg-[#6a9bcc]', text: live.statusBusy }
        : status === 'standby'
          ? { dot: 'bg-[#d97757]', text: live.statusStandby }
          : { dot: 'bg-[#b0aea5]', text: live.statusChecking };

  return (
    <div className="mt-6 card-studio !p-4 sm:!p-5 animate-rise">
      <p className="text-[15px] text-[#141413]/70">{live.body}</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span role="status" className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e6dc] bg-[#faf9f5] px-2.5 py-0.5 font-display text-xs text-[#141413]/75">
          <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} aria-hidden="true" />
          {statusMeta.text}
        </span>
        <div className="flex items-center gap-2">
          <div
            className="inline-flex rounded-full border border-[#e8e6dc] bg-[#faf9f5] p-0.5 font-display text-xs font-medium"
            role="group"
            aria-label={live.modeLabel}
          >
            <button
              type="button"
              aria-pressed={mode === 'business'}
              onClick={() => handleModeChange('business')}
              className={`rounded-full px-3 py-1 transition-colors ${mode === 'business' ? 'bg-[#141413] text-[#faf9f5]' : 'text-[#141413]/70 hover:text-[#141413]'}`}
            >
              {live.modeBusiness}
            </button>
            <button
              type="button"
              aria-pressed={mode === 'general'}
              onClick={() => handleModeChange('general')}
              className={`rounded-full px-3 py-1 transition-colors ${mode === 'general' ? 'bg-[#141413] text-[#faf9f5]' : 'text-[#141413]/70 hover:text-[#141413]'}`}
            >
              {live.modeGeneral}
            </button>
          </div>
          <button
            type="button"
            onClick={handleReset}
            title={live.reset}
            aria-label={live.reset}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e8e6dc] text-[#141413]/70 transition-colors hover:border-[#141413] hover:text-[#141413]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {presets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            disabled={isStreaming}
            onClick={() => sendMessage(preset.prompt)}
            className="rounded-full border border-[#e8e6dc] bg-white px-3 py-1 font-display text-xs font-medium text-[#141413]/80 transition-colors hover:border-[#788c5d] hover:bg-[#788c5d]/10 hover:text-[#141413] disabled:opacity-50"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div
        ref={listRef}
        role="log"
        aria-label={live.kuon}
        tabIndex={0}
        className="mt-4 max-h-[340px] min-h-[130px] overflow-y-auto rounded-xl border border-[#e8e6dc] bg-[#faf9f5] p-3.5 space-y-3"
        aria-live="polite"
      >
        <div className="flex flex-col items-start">
          <span className="font-display text-[11px] font-semibold uppercase tracking-wide text-[#5f7148] mb-1">{live.kuon}</span>
          <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-[#e8e6dc] bg-white px-3.5 py-2.5 text-[15px] leading-relaxed text-[#141413]">
            {welcomeText}
          </div>
        </div>

        {messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <span className={`font-display text-[11px] font-semibold uppercase tracking-wide mb-1 ${msg.role === 'user' ? 'text-[#141413]/55' : 'text-[#5f7148]'}`}>
              {msg.role === 'user' ? live.you : live.kuon}
            </span>
            <div
              className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed break-words ${
                msg.role === 'user'
                  ? 'rounded-tr-sm bg-[#141413] text-[#faf9f5] whitespace-pre-wrap'
                  : msg.errorCode
                    ? 'rounded-tl-sm border border-[#d97757]/50 bg-[#d97757]/10 text-[#141413]'
                    : 'rounded-tl-sm border border-[#e8e6dc] bg-white text-[#141413]'
              }`}
            >
              {msg.role === 'assistant' && msg.content ? renderFormattedContent(msg.content) : msg.content || (msg.streaming ? '…' : '')}
              {msg.streaming && (
                <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-[#788c5d] align-middle" aria-hidden="true" />
              )}
              {msg.notes && <NotesDisclosure label={live.notesLabel} notes={msg.notes} />}
              {msg.sources && msg.sources.some((src) => Boolean(src.url)) && (
                <div className="mt-2.5 border-t border-[#e8e6dc] pt-2">
                  <p className="font-display text-[11px] font-semibold uppercase tracking-wide text-[#141413]/55">{live.sourcesLabel}</p>
                  <ul className="mt-1 space-y-1">
                    {msg.sources
                      .filter((src) => Boolean(src.url))
                      .map((src, idx) => (
                        <li key={`${src.url}-${idx}`} className="text-xs">
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-display text-[#5f7148] hover:text-[#98482f] underline decoration-[#788c5d]/40 underline-offset-2"
                          >
                            <span>
                              [{idx + 1}] {src.title}
                            </span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
              {msg.errorCode && lastPrompt && (
                <div className="mt-2.5">
                  <button
                    type="button"
                    onClick={() => sendMessage(lastPrompt, true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#141413] px-3 py-1 font-display text-xs font-semibold text-[#faf9f5] transition-colors hover:bg-[#d97757]"
                  >
                    <RefreshCw className="h-3 w-3" />
                    {live.retry}
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="mt-3 flex items-end gap-2"
      >
        <textarea
          rows={2}
          maxLength={2000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendMessage(input);
            }
          }}
          placeholder={placeholder}
          aria-label={live.kuon}
          className="field min-w-0 !min-h-[54px] !py-2.5 !text-[15px] resize-none flex-1"
        />
        {isStreaming ? (
          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort();
              setIsStreaming(false);
            }}
            aria-label={live.stop}
            className="inline-flex h-[54px] items-center justify-center gap-1.5 rounded-xl bg-[#d97757] px-4 font-display text-sm font-semibold text-[#faf9f5] transition-colors hover:bg-[#141413] shrink-0"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            <span className="hidden sm:inline">{live.stop}</span>
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label={live.send}
            className="inline-flex h-[54px] items-center justify-center gap-1.5 rounded-xl bg-[#141413] px-4 font-display text-sm font-semibold text-[#faf9f5] transition-colors hover:bg-[#788c5d] disabled:opacity-40 disabled:hover:bg-[#141413] shrink-0"
          >
            <ArrowUp className="h-4 w-4" />
            <span className="hidden sm:inline">{live.send}</span>
          </button>
        )}
      </form>
    </div>
  );
}

/* ---------- Agentic sandbox (Tabs 1-3 simulated trace + HITL) ---------- */

type ApprovalState = 'waiting' | 'approved' | 'revised' | 'rejected';

const AgenticSandbox = ({ standalone = false }: { standalone?: boolean }) => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const [tab, setTab] = useState(0);
  const [stepDone, setStepDone] = useState(0);
  const [running, setRunning] = useState(false);
  const [selectedStep, setSelectedStep] = useState(0);
  const [approval, setApproval] = useState<ApprovalState>('waiting');
  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState(() => COPY.id.scenarios[0].draft);
  const [editText, setEditText] = useState('');
  const [audit, setAudit] = useState<AuditEntry[]>([]);

  const sectionRef = useRef<HTMLElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const visibleRef = useRef(false);
  const startedRef = useRef(false);
  const tabRef = useRef(tab);

  const s = c.scenarios[Math.min(tab, 2)];
  const completed = stepDone >= s.steps.length;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const startTrace = useCallback(
    (forTab: number) => {
      if (forTab > 2) return;
      clearTimers();
      const scenario = c.scenarios[forTab];
      setDraftText(scenario.draft);
      setEditText(scenario.draft);
      setStepDone(0);
      setSelectedStep(0);
      setApproval('waiting');
      setEditing(false);
      setAudit([]);

      const finish = () => {
        setRunning(false);
        setSelectedStep(scenario.steps.length - 1);
        setAudit([{ time: nowTime(), actor: c.actorAgent, action: c.holdAction }]);
      };

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setStepDone(scenario.steps.length);
        finish();
        return;
      }

      setRunning(true);
      scenario.steps.forEach((_, i) => {
        const id = window.setTimeout(() => {
          setStepDone(i + 1);
          if (i === scenario.steps.length - 1) finish();
        }, 450 * (i + 1));
        timersRef.current.push(id);
      });
    },
    [c, clearTimers]
  );

  // Keep refs to the latest tab/trace so observers never run stale closures.
  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);

  // Auto-run once when standalone mounts or when the demo first scrolls into view.
  useEffect(() => {
    if (standalone || typeof IntersectionObserver === 'undefined') {
      visibleRef.current = true;
      if (!startedRef.current) {
        startedRef.current = true;
        startTrace(tabRef.current);
      }
      return;
    }
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          visibleRef.current = true;
          if (!startedRef.current) {
            startedRef.current = true;
            startTrace(tabRef.current);
          }
        }
      },
      { threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [standalone, startTrace]);

  // Reset + (re)run when the scenario tab or language changes.
  useEffect(() => {
    if (tab > 2) {
      clearTimers();
      setRunning(false);
      return;
    }
    if (visibleRef.current) {
      startTrace(tab);
    } else {
      setDraftText(c.scenarios[tab].draft);
      setEditText(c.scenarios[tab].draft);
      setStepDone(0);
      setSelectedStep(0);
      setApproval('waiting');
      setEditing(false);
      setAudit([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, lang]);

  // Never leave timers running after unmount.
  useEffect(() => clearTimers, [clearTimers]);

  const appendAudit = (action: string) => {
    setAudit((prev) => [...prev, { time: nowTime(), actor: c.actorYou, action }]);
  };

  const handleApprove = () => {
    if (approval === 'approved' || approval === 'rejected') return;
    setApproval('approved');
    setEditing(false);
    appendAudit('APPROVED');
  };

  const handleSaveEdit = () => {
    setDraftText(editText);
    setEditing(false);
    setApproval('revised');
    appendAudit('EDITED');
  };

  const handleReject = () => {
    if (approval === 'approved' || approval === 'rejected') return;
    setApproval('rejected');
    setEditing(false);
    appendAudit('REJECTED');
  };

  const finalState = approval === 'approved' || approval === 'rejected';
  const statusMeta =
    approval === 'approved'
      ? { text: c.statusApproved, cls: 'bg-[#788c5d]/10 border-[#788c5d]/50 text-[#5f7148]', dot: 'bg-[#788c5d]' }
      : approval === 'rejected'
        ? { text: c.statusRejected, cls: 'bg-[#d97757]/10 border-[#d97757]/50 text-[#b4532f]', dot: 'bg-[#d97757]' }
        : approval === 'revised'
          ? { text: c.statusRevised, cls: 'bg-[#6a9bcc]/10 border-[#6a9bcc]/50 text-[#3f6f9f]', dot: 'bg-[#6a9bcc]' }
          : { text: c.statusWaiting, cls: 'bg-[#d97757]/10 border-[#d97757]/40 text-[#b4532f]', dot: 'bg-[#d97757]' };

  const Heading = standalone ? 'h1' : 'h2';
  const selected = s.steps[selectedStep] ?? s.steps[0];

  return (
    <section
      ref={sectionRef}
      id="demo"
      className={
        standalone
          ? 'pt-28 md:pt-36 pb-16 md:pb-24 scroll-mt-20'
          : 'py-16 md:py-24 bg-white border-y border-[#e8e6dc] scroll-mt-20'
      }
    >
      <div className="wrap">
        <p className="eyebrow">{c.eyebrow}</p>
        <Heading className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.75rem)] text-[#141413] max-w-3xl">
          {c.title}
        </Heading>
        <p className="mt-4 text-lg text-[#141413]/70">{c.body}</p>
        {standalone && (
          <p className="mt-3">
            <Link to="/" className="font-display font-semibold text-[15px] text-[#98482f] hover:text-[#141413] transition-colors">
              &larr; {c.standaloneBack}
            </Link>
          </p>
        )}

        {/* Scenario tabs */}
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label={c.traceTitle}>
          {c.tabs.map((label, i) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={tab === i}
              onClick={() => {
                visibleRef.current = true;
                startedRef.current = true;
                setTab(i);
              }}
              className={`px-4 py-2 rounded-full font-display text-sm font-semibold border transition-colors ${
                tab === i
                  ? 'bg-[#141413] text-[#faf9f5] border-[#141413]'
                  : 'bg-white text-[#141413] border-[#e8e6dc] hover:border-[#141413]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 3 ? (
          <LiveKuonChat live={c.live} />
        ) : (
          <>
            {/* Case header */}
            <div className="mt-6 card-studio !p-5 sm:!p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display font-bold text-lg text-[#141413]">{s.title}</h3>
                <p className="font-display text-sm text-[#141413]/60">{s.context}</p>
              </div>
              <p className="mt-3 rounded-xl bg-[#faf9f5] border border-[#e8e6dc] px-4 py-3 text-[15px] text-[#141413]">{s.question}</p>
            </div>

            {/* Agent trace */}
            <div className="mt-4 card-studio !p-5 sm:!p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display font-semibold text-base text-[#141413]">{c.traceTitle}</h3>
                <div className="flex items-center gap-2">
                  <span
                    role="status"
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-display text-xs font-semibold ${
                      running
                        ? 'bg-[#6a9bcc]/10 border-[#6a9bcc]/50 text-[#3f6f9f]'
                        : completed
                          ? 'bg-[#d97757]/10 border-[#d97757]/40 text-[#b4532f]'
                          : 'bg-[#faf9f5] border-[#e8e6dc] text-[#141413]/60'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${running ? 'bg-[#6a9bcc] animate-pulse-dot' : completed ? 'bg-[#d97757]' : 'bg-[#b0aea5]'}`} aria-hidden="true" />
                    {running ? c.running : completed ? c.doneHeld : c.traceTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => startTrace(tab)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#b0aea5] bg-white px-3.5 py-1.5 font-display text-xs font-semibold text-[#141413] transition-colors hover:border-[#141413]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    {c.replay}
                  </button>
                </div>
              </div>

              <ol className="mt-4 space-y-1.5">
                {s.steps.map((step, i) => {
                  const done = i < stepDone;
                  const active = running && i === stepDone;
                  const isHold = i === s.steps.length - 1;
                  const isSelected = selectedStep === i;
                  return (
                    <li key={step.tool}>
                      <button
                        type="button"
                        onClick={() => setSelectedStep(i)}
                        aria-pressed={isSelected}
                        className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                          isSelected
                            ? 'border-[#141413] bg-[#faf9f5]'
                            : 'border-[#e8e6dc] bg-white hover:border-[#b0aea5]'
                        }`}
                      >
                        <span
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-bold ${
                            done
                              ? isHold
                                ? 'bg-[#d97757] text-white'
                                : 'bg-[#788c5d] text-white'
                              : active
                                ? 'bg-[#6a9bcc] text-white'
                                : 'bg-[#e8e6dc] text-[#141413]/60'
                          }`}
                          aria-hidden="true"
                        >
                          {done ? <Check className="h-3.5 w-3.5" /> : active ? <span className="h-2 w-2 rounded-full bg-white animate-pulse-dot" /> : i + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-display text-sm font-semibold text-[#141413]">{step.label}</span>
                          <span className="block truncate font-mono text-xs text-[#141413]/60">{step.tool}</span>
                        </span>
                        <span className="font-mono text-xs text-[#141413]/60 shrink-0">{step.ms}</span>
                        <span
                          className={`hidden sm:inline-flex shrink-0 rounded-full px-2 py-0.5 font-display text-[11px] font-semibold ${
                            done && isHold
                              ? 'bg-[#d97757]/15 text-[#b4532f]'
                              : done
                                ? 'bg-[#788c5d]/15 text-[#5f7148]'
                                : active
                                  ? 'bg-[#6a9bcc]/15 text-[#3f6f9f]'
                                  : 'bg-[#faf9f5] text-[#141413]/50'
                          }`}
                        >
                          {done ? (isHold ? '⚠' : '✓') : active ? '…' : ''}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-3 rounded-xl bg-[#faf9f5] border border-[#e8e6dc] px-4 py-3" aria-live="polite">
                <p className="font-display text-xs font-semibold text-[#141413]/60">
                  {`${s.steps[selectedStep] ? selectedStep + 1 : 1}. ${selected.tool} · ${selected.ms}`}
                </p>
                <p className="mt-1 text-[15px] text-[#141413]/85">{selected.detail}</p>
                <p className="mt-1.5 text-xs text-[#141413]/50">{c.inspectHint}</p>
              </div>
            </div>

            {completed && (
              <div className="animate-rise">
                {/* Side-by-side */}
                <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                  <article className="rounded-2xl border border-[#d97757]/60 bg-[#d97757]/5 p-5 sm:p-6">
                    <h3 className="font-display font-bold text-base text-[#141413]">{c.genericTitle}</h3>
                    <p className="mt-2 text-[15px] text-[#141413]/85">{s.genericAnswer}</p>
                    <ul className="mt-3 space-y-1.5">
                      {s.genericFlags.map((flag) => (
                        <li key={flag} className="flex gap-2 text-sm text-[#141413]/80">
                          <X className="h-4 w-4 mt-0.5 shrink-0 text-[#b4532f]" aria-hidden="true" />
                          <span>{flag}</span>
                        </li>
                      ))}
                    </ul>
                  </article>

                  <article className="rounded-2xl border border-[#788c5d]/60 bg-[#788c5d]/5 p-5 sm:p-6">
                    <h3 className="font-display font-bold text-base text-[#141413]">{c.kuonTitle}</h3>
                    <p className="mt-2 text-[15px] text-[#141413]/85">{s.kuonAnswer}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="font-display text-xs font-semibold text-[#5f7148]">{c.sourcesLabel}:</span>
                      {s.kuonCitations.map((cite) => (
                        <span
                          key={cite}
                          className="rounded-full bg-white border border-[#788c5d]/50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#5f7148]"
                        >
                          {cite}
                        </span>
                      ))}
                    </div>
                    <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white border border-[#d97757]/50 px-3 py-1.5 font-display text-xs font-bold tracking-wide text-[#b4532f]">
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      {s.verdict}
                    </p>
                  </article>
                </div>

                {/* HITL + Audit log */}
                <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                  <div className="rounded-2xl border border-[#e8e6dc] bg-[#faf9f5] p-5 sm:p-6">
                    <h3 className="font-display font-bold text-base text-[#141413]">{c.approvalTitle}</h3>
                    <div className="mt-3 rounded-xl border border-[#e8e6dc] bg-white p-4">
                      {editing ? (
                        <>
                          <label htmlFor="sandbox-draft-edit" className="font-display text-sm font-semibold text-[#141413]">
                            {c.editDraft}
                          </label>
                          <textarea
                            id="sandbox-draft-edit"
                            rows={4}
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="field mt-2 resize-y !text-[15px]"
                          />
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={handleSaveEdit}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#141413] text-[#faf9f5] font-display text-sm font-semibold transition-colors hover:bg-[#788c5d]"
                            >
                              <Check className="h-4 w-4" aria-hidden="true" />
                              {c.saveEdit}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(false);
                                setEditText(draftText);
                              }}
                              className="px-4 py-2 rounded-full border border-[#b0aea5] bg-white font-display text-sm font-semibold text-[#141413] transition-colors hover:border-[#141413]"
                            >
                              {c.cancelEdit}
                            </button>
                          </div>
                        </>
                      ) : (
                        <p className="text-[15px] text-[#141413]">{draftText}</p>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2" aria-live="polite">
                      <p className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-display text-xs sm:text-sm font-semibold border ${statusMeta.cls}`}>
                        <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} aria-hidden="true" />
                        {statusMeta.text}
                      </p>
                      {!editing && (
                        <>
                          <button
                            type="button"
                            onClick={handleApprove}
                            disabled={finalState}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#141413] text-[#faf9f5] font-display text-sm font-semibold transition-colors hover:bg-[#788c5d] disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                            {c.approve}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditText(draftText);
                              setEditing(true);
                            }}
                            disabled={finalState}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#b0aea5] bg-white font-display text-sm font-semibold text-[#141413] transition-colors hover:border-[#141413] disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            {c.editDraft}
                          </button>
                          <button
                            type="button"
                            onClick={handleReject}
                            disabled={finalState}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#d97757]/60 bg-white font-display text-sm font-semibold text-[#b4532f] transition-colors hover:bg-[#d97757]/10 disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                            {c.reject}
                          </button>
                        </>
                      )}
                    </div>
                    <p className="mt-3 text-sm text-[#141413]/60">{c.approvalNote}</p>
                  </div>

                  <div className="rounded-2xl border border-[#e8e6dc] bg-[#141413] text-[#faf9f5] p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-display font-bold text-base">{c.auditTitle}</h3>
                      <span className="rounded-full bg-[#faf9f5]/10 px-2.5 py-0.5 font-mono text-xs">{audit.length}</span>
                    </div>
                    {audit.length === 0 ? (
                      <p className="mt-3 text-sm text-[#faf9f5]/60">{c.auditEmpty}</p>
                    ) : (
                      <ul className="mt-3 space-y-1.5 max-h-[220px] overflow-y-auto pr-1" aria-live="polite">
                        {audit.map((entry, i) => (
                          <li
                            key={`${entry.time}-${entry.action}-${i}`}
                            className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-[#faf9f5]/5 px-3 py-2 font-mono text-xs"
                          >
                            <span className="text-[#faf9f5]/60">{entry.time}</span>
                            <span className="text-[#faf9f5]/80">{entry.actor}</span>
                            <span
                              className={`ml-auto rounded-full px-2 py-0.5 font-display text-[11px] font-bold ${
                                entry.action === 'APPROVED'
                                  ? 'bg-[#788c5d] text-white'
                                  : entry.action === 'REJECTED'
                                    ? 'bg-[#d97757] text-white'
                                    : entry.action === 'EDITED'
                                      ? 'bg-[#6a9bcc] text-white'
                                      : 'bg-[#faf9f5]/15 text-[#faf9f5]'
                              }`}
                            >
                              {entry.action}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Scorecard */}
                <div className="mt-4 card-studio !p-5 sm:!p-6">
                  <h3 className="font-display font-bold text-base text-[#141413]">{c.scorecardTitle}</h3>
                  <div className="mt-2 grid sm:grid-cols-2 sm:gap-x-10">
                    {c.metrics.map((label, i) => (
                      <ScoreRow key={label} label={label} generic={s.scores.generic[i]} kuon={s.scores.kuon[i]} genericLabel={c.genericLabel} kuonLabel={c.kuonLabel} />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Transparency + CTA (visible once the trace has run at least started is fine; keep always for conversion) */}
            <p className="mt-6 text-[15px] text-[#141413]/60">{c.transparency}</p>
            <div className="mt-4 flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-3">
              <a href={waLink(c.ctaPilotText(s.tab))} target="_blank" rel="noopener noreferrer" className="btn-primary">
                {c.ctaPilot}
              </a>
              <Link to="/research" className="font-display font-semibold text-[#141413] hover:text-[#98482f] transition-colors">
                {c.ctaResearch} &rarr;
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default AgenticSandbox;
