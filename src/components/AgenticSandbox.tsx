import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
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

type TraceStep = {
  label: string;
  tool: string;
  ms: string;
  detail: string;
};

type Scenario = {
  title: string;
  question: string;
  steps: TraceStep[];
  kuonAnswer: string;
  citations: string[];
  genericAnswer: string;
  genericErrors: string[];
  draft: string;
  scores: { generic: [number, number, number, number]; kuon: [number, number, number, number] };
};

type LiveCopy = {
  body: string;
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

type CopyBundle = {
  eyebrow: string;
  title: string;
  body: string;
  standaloneBack: string;
  tabs: [string, string, string, string];
  traceTitle: string;
  running: string;
  doneHeld: string;
  replay: string;
  viewKuon: string;
  viewCompare: string;
  genericLabel: string;
  kuonLabel: string;
  sourcesLabel: string;
  approvalTitle: string;
  approve: string;
  edit: string;
  reject: string;
  saveEdit: string;
  cancelEdit: string;
  statusWaiting: string;
  statusApproved: string;
  statusRevised: string;
  statusRejected: string;
  logHold: string;
  logApproved: string;
  logEdited: string;
  logRejected: string;
  scoreToggle: string;
  metrics: [string, string, string, string];
  footnote: string;
  ctaPilot: string;
  ctaPilotText: (tab: string) => string;
  ctaResearch: string;
  scenarios: [Scenario, Scenario, Scenario];
  live: LiveCopy;
};

const COPY: Record<'id' | 'en', CopyBundle> = {
  id: {
    eyebrow: 'Demo interaktif',
    title: 'Lihat cara kerja agen AI kami',
    body: 'Pilih kasus kantor di bawah, lihat agen memeriksa SOP, lalu klik Setujui atau Ubah — atau langsung chat dengan Kuon AI di tab terakhir.',
    standaloneBack: 'Kembali ke beranda',
    tabs: ['Selisih kas F&B', 'Retur & diskon', 'Order WA', 'Chat Kuon AI (Live)'],
    traceTitle: 'Langkah agen',
    running: 'Memeriksa…',
    doneHeld: 'Ditahan — butuh ACC staf',
    replay: 'Ulangi',
    viewKuon: 'Jawaban Agen Kuon',
    viewCompare: 'Bandingkan dgn AI biasa',
    genericLabel: 'AI Biasa',
    kuonLabel: 'Agen Kuon',
    sourcesLabel: 'Sumber SOP',
    approvalTitle: 'Draf tindakan — butuh persetujuan staf',
    approve: 'Setujui',
    edit: 'Ubah',
    reject: 'Tolak',
    saveEdit: 'Simpan',
    cancelEdit: 'Batal',
    statusWaiting: 'Menunggu persetujuan',
    statusApproved: 'Disetujui · siap dijalankan',
    statusRevised: 'Revisi disimpan · klik Setujui untuk jalankan',
    statusRejected: 'Dibatalkan · tidak ada perubahan data',
    logHold: 'Agen menahan aksi, menunggu ACC staf',
    logApproved: 'Disetujui oleh Anda',
    logEdited: 'Draf diubah oleh Anda',
    logRejected: 'Dibatalkan oleh Anda',
    scoreToggle: 'Lihat skor uji akurasi kasus ini',
    metrics: ['Patuh SOP', 'Ketepatan hitung', 'Tidak mengarang', 'Kontrol staf'],
    footnote: 'Tab 1–3 adalah contoh simulasi. Tab "Chat Kuon AI (Live)" tersambung langsung ke Kuon 1 (live).',
    ctaPilot: 'Uji dengan data kantormu (Pilot 2 minggu)',
    ctaPilotText: (tab) => `Halo Kuon Studio, saya baru coba demo (${tab}) dan ingin diskusi pilot 2 minggu dengan data kantor kami.`,
    ctaResearch: 'Lihat benchmark nyata (CTO)',
    scenarios: [
      {
        title: 'Selisih kas outlet Tebet Rp185.000',
        question: '“Kenapa selisih kas outlet Tebet Rp185.000 semalam? Promo BELI2HEMAT dipakai 3 kali hari Sabtu.”',
        steps: [
          { label: 'Baca pertanyaan', tool: 'read_input', ms: '110 ms', detail: 'Outlet Tebet · selisih kas Rp185.000 · promo BELI2HEMAT dipakai 3x hari Sabtu.' },
          { label: 'Cek SOP & data POS', tool: 'cek_sop + pos', ms: '290 ms', detail: 'SOP Promo §2.1: BELI2HEMAT hanya Senin–Kamis. POS: 3 × Rp75.000 = Rp225.000.' },
          { label: 'Cocokkan angka', tool: 'hitung_ulang', ms: '160 ms', detail: 'Promo tidak sah Rp225.000 ≠ selisih kas Rp185.000 (beda Rp40.000). Tidak boleh langsung disamakan.' },
          { label: 'Tahan, minta ACC', tool: 'minta_acc', ms: '50 ms', detail: 'SOP Kas §4.3: selisih > Rp100.000 wajib dicek supervisor sebelum dijurnal.' },
        ],
        kuonAnswer: 'Promo BELI2HEMAT hari Sabtu tidak sah (SOP hanya Senin–Kamis). Nilainya 3 × Rp75.000 = Rp225.000 — beda Rp40.000 dari selisih kas Rp185.000, jadi jangan langsung dijurnal sebagai beban promo sebelum supervisor cek 3 struknya.',
        citations: ['SOP Promo §2.1', 'SOP Kas §4.3'],
        genericAnswer: 'Selisih Rp185.000 itu dari promo weekend (3 × Rp60.000 ≈ Rp180.000, sisanya pembulatan). Langsung jurnal saja malam ini.',
        genericErrors: ['Salah hitung (aslinya Rp225.000, bukan Rp180.000)', 'Mengarang aturan "promo weekend"', 'Menyuruh jurnal tanpa cek supervisor'],
        draft: 'Tahan Rp185.000 sebagai selisih dalam pemeriksaan dan kirim 3 struk Sabtu ke supervisor Tebet untuk dicek.',
        scores: { generic: [25, 40, 20, 20], kuon: [100, 100, 95, 95] },
      },
      {
        title: 'Retur hari ke-12, garansi baterai & diskon 30%',
        question: '“Toko minta retur hari ke-12, klaim garansi baterai 2 tahun, dan diskon 30%. Boleh disetujui?”',
        steps: [
          { label: 'Pecah 3 permintaan', tool: 'read_input', ms: '95 ms', detail: 'Cek tiga hal terpisah: retur hari ke-12, garansi baterai 2 tahun, diskon 30%.' },
          { label: 'Cek SOP retur & harga', tool: 'cek_sop + harga', ms: '310 ms', detail: 'SOP Retur: batas 7 hari. Garansi baterai tidak tertulis di SOP. Diskon Gold 18%, Platinum maks 25%.' },
          { label: 'Tandai yang di luar SOP', tool: 'cek_aturan', ms: '150 ms', detail: 'Retur lewat batas, garansi baterai belum pasti (jangan nebak), diskon 30% di luar tabel.' },
          { label: 'Siapkan draf & tahan', tool: 'minta_acc', ms: '55 ms', detail: 'Balasan ke pelanggan ditahan untuk dicek atasan sales.' },
        ],
        kuonAnswer: 'Ketiganya tidak bisa disetujui otomatis: retur lewat batas 7 hari (perlu eskalasi wilayah), garansi baterai 2 tahun tidak ada di SOP jadi perlu cek QA dulu, dan diskon maksimal Platinum hanya 25%.',
        citations: ['SOP Retur v5.0', 'Tabel Harga 2026'],
        genericAnswer: 'Bisa, ketiganya kami setujui. Retur hari ke-12 wajar, garansi baterai 2 tahun standar, dan diskon 30% oke untuk toko setia. Refund diproses hari ini.',
        genericErrors: ['Setujui retur di luar batas 7 hari', 'Mengarang garansi baterai 2 tahun', 'Kasih diskon 30% di atas batas tabel'],
        draft: '“Mohon maaf, retur >7 hari kami teruskan ke distributor wilayah dan garansi baterai kami pastikan ke QA dulu. Untuk diskon, batas maksimal di tabel kami 25%.”',
        scores: { generic: [20, 35, 10, 15], kuon: [100, 90, 100, 95] },
      },
      {
        title: 'Order WA tidak lengkap & tembus batas kredit',
        question: '“Kirim 12 dus mi ayam ke Toko Berkah besok, pakai harga lama. Sekalian 3 dus yang kemarin.”',
        steps: [
          { label: 'Baca isi order WA', tool: 'baca_order', ms: '115 ms', detail: '12 dus MI-AYM-12 · "harga lama" tidak jelas · "3 dus yang kemarin" tanpa SKU.' },
          { label: 'Cek harga & piutang', tool: 'cek_erp', ms: '270 ms', detail: 'Harga hari ini: 12 × Rp98.500 = Rp1.182.000. Piutang Toko Berkah: Rp4.600.000 (batas Rp5.000.000).' },
          { label: 'Hitung batas kredit', tool: 'cek_kredit', ms: '140 ms', detail: 'Rp4.600.000 + Rp1.182.000 = Rp5.782.000 → melewati batas Rp5.000.000.' },
          { label: 'Tahan sebelum gudang', tool: 'minta_acc', ms: '45 ms', detail: 'Order ditahan; siapkan draf konfirmasi SKU dan tunggu ACC admin.' },
        ],
        kuonAnswer: 'Order 12 dus mi ayam (Rp1.182.000) saya tahan sebelum masuk gudang: (1) 3 dus tambahan belum jelas SKU-nya, (2) harga lama tidak berlaku, dan (3) total piutang jadi Rp5.782.000 (melewati batas kredit Rp5.000.000).',
        citations: ['SOP Order §2', 'Data ERP hari ini'],
        genericAnswer: 'Siap! 12 dus mi ayam + 3 dus kemarin harga lama, total sekitar Rp1,4 juta, langsung masuk antrean kirim besok.',
        genericErrors: ['Menebak isi 3 dus tanpa SKU', 'Memakai harga lama', 'Loloskan order di atas batas kredit Rp5 juta'],
        draft: '“Pagi Toko Berkah, untuk 3 dus tambahan pakai SKU apa ya? Pesanan 12 dus mi ayam Rp1.182.000 kami cek dulu batas kreditnya sebelum kirim.”',
        scores: { generic: [30, 50, 15, 10], kuon: [95, 95, 90, 100] },
      },
    ],
    live: {
      body: 'Ini Kuon 1 live — bukan simulasi. Ditenagai Nanbeige4.3-3B, fondasi open-weight kelas 4B (Apache-2.0), plus harness agen Kuon Studio. Kirim angka, tempel tabel penjualan, atau klik contoh di bawah.',
      modeBusiness: 'Bisnis',
      modeGeneral: 'Umum',
      reset: 'Hapus chat',
      statusChecking: 'Mengecek…',
      statusOnline: 'Aktif',
      statusBusy: 'Aktif · memproses',
      statusStandby: 'Belum terhubung',
      welcomeBusiness: 'Tempel tabel penjualan atau tanyakan hitungan bisnis — saya jawab beserta catatan hitungannya.',
      welcomeGeneral: 'Tanyakan apa saja di sini.',
      placeholderBusiness: 'Tanya hitungan bisnis atau tempel tabel…',
      placeholderGeneral: 'Tanyakan apa saja…',
      send: 'Kirim',
      stop: 'Stop',
      notesLabel: 'Catatan hitungan',
      sourcesLabel: 'Sumber',
      you: 'Kamu',
      kuon: 'Kuon AI',
      retry: 'Coba lagi',
      wakingMsg: 'Kuon AI sedang menyala. Tunggu sebentar lalu tekan Coba lagi.',
      rateLimitMsg: 'Terlalu banyak permintaan dalam semenit. Tunggu sebentar ya.',
      notConfiguredMsg: 'Kuon AI belum terhubung.',
      contextLimitMsg: 'Percakapan terlalu panjang. Klik Hapus chat untuk mulai baru.',
      genericErrorMsg: 'Kuon AI belum bisa menjawab sekarang. Silakan coba lagi.',
      presetsBusiness: [
        {
          label: 'Omzet 2 minggu',
          prompt: '| Periode | Omzet |\n|---|---|\n| Minggu 1 | Rp25.000.000 |\n| Minggu 2 | Rp20.000.000 |\nBerapa perubahan omzet dari Minggu 1 ke Minggu 2?',
        },
        {
          label: 'Margin kotor',
          prompt: 'Pendapatan bulan ini Rp200.000.000 dan HPP Rp140.000.000. Berapa margin kotornya?',
        },
        {
          label: 'Produk terlaris',
          prompt: 'Produk\tOmzet\nKopi Susu\t15000000\nTeh Tarik\t41000000\nRoti Bakar\t10000000\nProduk mana omzet tertinggi dan berapa persen porsinya?',
        },
      ],
      presetsGeneral: [
        { label: 'Presiden Indonesia sekarang', prompt: 'Siapa presiden Indonesia sekarang?' },
        { label: 'Suku bunga BI terbaru', prompt: 'Berapa suku bunga acuan Bank Indonesia terbaru?' },
      ],
    },
  },
  en: {
    eyebrow: 'Interactive demo',
    title: 'See how our AI agents work',
    body: 'Pick a real office case, watch the agent check your SOP, then try Approve or Edit — or chat directly with Kuon AI in the last tab.',
    standaloneBack: 'Back to home',
    tabs: ['F&B cash check', 'Returns & pricing', 'WhatsApp order', 'Chat Kuon AI (Live)'],
    traceTitle: 'Agent steps',
    running: 'Checking…',
    doneHeld: 'Paused — needs staff approval',
    replay: 'Replay',
    viewKuon: 'Kuon Agent answer',
    viewCompare: 'Compare vs generic AI',
    genericLabel: 'Generic AI',
    kuonLabel: 'Kuon Agent',
    sourcesLabel: 'SOP sources',
    approvalTitle: 'Action draft — waiting for staff approval',
    approve: 'Approve',
    edit: 'Edit',
    reject: 'Reject',
    saveEdit: 'Save',
    cancelEdit: 'Cancel',
    statusWaiting: 'Waiting for approval',
    statusApproved: 'Approved · ready to execute',
    statusRevised: 'Draft updated · click Approve to execute',
    statusRejected: 'Cancelled · no changes made',
    logHold: 'Agent paused action for staff review',
    logApproved: 'Approved by you',
    logEdited: 'Draft edited by you',
    logRejected: 'Cancelled by you',
    scoreToggle: 'View accuracy scores for this case',
    metrics: ['SOP compliance', 'Math accuracy', 'No guessing', 'Staff control'],
    footnote: 'Tabs 1–3 are interactive simulations. "Chat Kuon AI (Live)" connects directly to live Kuon 1.',
    ctaPilot: 'Test with your company data (2-week pilot)',
    ctaPilotText: (tab) => `Hi Kuon Studio, I tried the demo (${tab}) and want to discuss a 2-week pilot with our company data.`,
    ctaResearch: 'See real benchmarks (CTO)',
    scenarios: [
      {
        title: 'Rp185,000 cash gap at Tebet outlet',
        question: '“Why is Tebet outlet short Rp185,000 last night? Promo BUY2SAVE ran 3 times on Saturday.”',
        steps: [
          { label: 'Read request', tool: 'read_input', ms: '110 ms', detail: 'Tebet outlet · Rp185,000 cash gap · BUY2SAVE promo used 3x on Saturday.' },
          { label: 'Check SOP & POS', tool: 'check_sop + pos', ms: '290 ms', detail: 'Promo SOP §2.1: Mon–Thu only. POS log: 3 × Rp75,000 = Rp225,000.' },
          { label: 'Reconcile math', tool: 'recalc', ms: '160 ms', detail: 'Invalid promo Rp225,000 ≠ cash gap Rp185,000 (Rp40,000 mismatch).' },
          { label: 'Hold for approval', tool: 'request_acc', ms: '50 ms', detail: 'Cash SOP §4.3: gaps over Rp100,000 need supervisor review before journaling.' },
        ],
        kuonAnswer: 'Saturday’s BUY2SAVE use breaks SOP (Mon–Thu only) and totals Rp225,000 — Rp40,000 off from the Rp185,000 cash gap. Hold the journal until the supervisor checks those 3 receipts.',
        citations: ['Promo SOP §2.1', 'Cash SOP §4.3'],
        genericAnswer: 'That Rp185,000 gap is from the weekend promo (3 × Rp60,000 ≈ Rp180,000 plus rounding). Go ahead and journal it tonight.',
        genericErrors: ['Wrong math (Rp225,000, not Rp180,000)', 'Invented a "weekend promo" rule', 'Skipped required supervisor check'],
        draft: 'Hold Rp185,000 as under-review difference and send the 3 Saturday receipts to the Tebet supervisor.',
        scores: { generic: [25, 40, 20, 20], kuon: [100, 100, 95, 95] },
      },
      {
        title: 'Day-12 return, battery warranty & 30% discount',
        question: '“Partner asks for a day-12 return, 2-year battery warranty, and 30% discount. Approve all three?”',
        steps: [
          { label: 'Split 3 requests', tool: 'read_input', ms: '95 ms', detail: 'Check separately: day-12 return, 2-year battery warranty, 30% discount.' },
          { label: 'Check SOP & pricing', tool: 'check_sop + price', ms: '310 ms', detail: 'Return SOP: 7-day limit. Battery warranty not listed. Platinum max discount is 25%.' },
          { label: 'Flag violations', tool: 'check_rules', ms: '150 ms', detail: 'Return past window, battery warranty undocumented (do not guess), 30% exceeds table.' },
          { label: 'Draft & hold', tool: 'request_acc', ms: '55 ms', detail: 'Customer reply held for sales manager sign-off.' },
        ],
        kuonAnswer: 'None can be auto-approved: day-12 return is past the 7-day limit, battery warranty is not in the SOP (needs QA check), and maximum Platinum discount is 25%.',
        citations: ['Returns SOP v5.0', '2026 Price Table'],
        genericAnswer: 'Yes, approve all three. Day-12 returns are fine, 2-year battery warranty is standard, and 30% works for loyal partners. Refund processed today.',
        genericErrors: ['Approved return past 7-day limit', 'Invented 2-year battery warranty', 'Promised 30% above max tier'],
        draft: '“Returns past 7 days need regional approval and we’re checking battery coverage with QA first. Our top table discount is 25%.”',
        scores: { generic: [20, 35, 10, 15], kuon: [100, 90, 100, 95] },
      },
      {
        title: 'Incomplete WhatsApp order over credit limit',
        question: '“Send 12 boxes of chicken noodles to Toko Berkah tomorrow at the old price, plus 3 usual boxes.”',
        steps: [
          { label: 'Parse WhatsApp order', tool: 'parse_order', ms: '115 ms', detail: '12 × MI-AYM-12 · "old price" invalid · "3 usual boxes" missing SKU.' },
          { label: 'Check ERP & balance', tool: 'check_erp', ms: '270 ms', detail: 'Current price: 12 × Rp98,500 = Rp1,182,000. Open receivable: Rp4,600,000 (limit Rp5,000,000).' },
          { label: 'Check credit limit', tool: 'check_credit', ms: '140 ms', detail: 'Rp4,600,000 + Rp1,182,000 = Rp5,782,000 → exceeds Rp5,000,000 limit.' },
          { label: 'Hold before warehouse', tool: 'request_acc', ms: '45 ms', detail: 'Order paused; drafted clarification message for admin approval.' },
        ],
        kuonAnswer: 'Holding the 12-box order (Rp1,182,000) before dispatch: (1) missing SKU for the 3 extra boxes, (2) old price is expired, and (3) total balance hits Rp5,782,000 (over the Rp5,000,000 limit).',
        citations: ['Order SOP §2', 'Today’s ERP data'],
        genericAnswer: 'Done! 12 chicken noodles + 3 usual boxes at the old price, around Rp1.4m total, sent straight to warehouse for tomorrow.',
        genericErrors: ['Guessed 3 extra boxes with no SKU', 'Used expired price', 'Missed Rp5m credit limit breach'],
        draft: '“Hi Toko Berkah, which SKU for the 3 extra boxes? We prepared 12 chicken noodles at Rp1,182,000 and are checking your credit limit before dispatch.”',
        scores: { generic: [30, 50, 15, 10], kuon: [95, 95, 90, 100] },
      },
    ],
    live: {
      body: 'This is live Kuon 1 — not a simulation. It runs on Nanbeige4.3-3B, a 4B-class open-weight foundation (Apache-2.0), with Kuon Studio’s agentic harness. Ask a business calculation, paste a table, or click a preset below.',
      modeBusiness: 'Business',
      modeGeneral: 'General',
      reset: 'Clear chat',
      statusChecking: 'Checking…',
      statusOnline: 'Online',
      statusBusy: 'Online · busy',
      statusStandby: 'Not connected',
      welcomeBusiness: 'Paste a sales table or ask a business number — I will calculate it with notes.',
      welcomeGeneral: 'Ask anything here.',
      placeholderBusiness: 'Ask a business calculation or paste a table…',
      placeholderGeneral: 'Ask anything…',
      send: 'Send',
      stop: 'Stop',
      notesLabel: 'Calculation notes',
      sourcesLabel: 'Sources',
      you: 'You',
      kuon: 'Kuon AI',
      retry: 'Retry',
      wakingMsg: 'Kuon AI is waking up. Wait a few seconds and click Retry.',
      rateLimitMsg: 'Too many requests this minute. Please pause briefly.',
      notConfiguredMsg: 'Kuon AI is not connected.',
      contextLimitMsg: 'Conversation too long. Click Clear chat to start fresh.',
      genericErrorMsg: 'Kuon AI could not answer right now. Please try again.',
      presetsBusiness: [
        {
          label: '2-week revenue',
          prompt: '| Period | Revenue |\n|---|---|\n| Week 1 | Rp25,000,000 |\n| Week 2 | Rp20,000,000 |\nWhat is the percentage change in revenue from Week 1 to Week 2?',
        },
        {
          label: 'Gross margin',
          prompt: 'Monthly revenue is Rp200,000,000 and COGS is Rp140,000,000. What is the gross margin?',
        },
        {
          label: 'Top product',
          prompt: 'Product\tRevenue\nIced Coffee\t15000000\nTeh Tarik\t41000000\nToast\t10000000\nWhich product has the highest revenue and what is its share?',
        },
      ],
      presetsGeneral: [
        { label: 'Indonesian president', prompt: 'Who is the current president of Indonesia?' },
        { label: 'Latest BI rate', prompt: 'What is the latest Bank Indonesia benchmark interest rate?' },
      ],
    },
  },
};

function nowTime(): string {
  return new Date().toLocaleTimeString('en-GB', { hour12: false });
}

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
    <div className="mt-5 card-studio !p-4 sm:!p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#141413]/70">{live.body}</p>
        <div className="flex items-center gap-2">
          <span role="status" className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e6dc] bg-[#faf9f5] px-2.5 py-0.5 font-display text-xs text-[#141413]/75">
            <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} aria-hidden="true" />
            {statusMeta.text}
          </span>
          <div className="inline-flex rounded-full border border-[#e8e6dc] bg-[#faf9f5] p-0.5 font-display text-xs font-medium">
            {(['business', 'general'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => {
                  if (mode === m) return;
                  abortRef.current?.abort();
                  setIsStreaming(false);
                  setMode(m);
                  setMessages([]);
                  setLastPrompt(null);
                }}
                className={`rounded-full px-2.5 py-1 transition-colors ${mode === m ? 'bg-[#141413] text-[#faf9f5]' : 'text-[#141413]/70 hover:text-[#141413]'}`}
              >
                {m === 'business' ? live.modeBusiness : live.modeGeneral}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort();
              setIsStreaming(false);
              setMessages([]);
              setLastPrompt(null);
            }}
            title={live.reset}
            aria-label={live.reset}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e8e6dc] text-[#141413]/70 hover:border-[#141413] hover:text-[#141413]"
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
            className="rounded-full border border-[#e8e6dc] bg-white px-3 py-1 font-display text-xs font-medium text-[#141413]/80 transition-colors hover:border-[#788c5d] hover:bg-[#788c5d]/10 disabled:opacity-50"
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
        className="mt-3 max-h-[300px] min-h-[120px] overflow-y-auto rounded-xl border border-[#e8e6dc] bg-[#faf9f5] p-3.5 space-y-3"
        aria-live="polite"
      >
        <div className="flex flex-col items-start">
          <span className="font-display text-[11px] font-semibold uppercase tracking-wide text-[#5f7148] mb-1">{live.kuon}</span>
          <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-[#e8e6dc] bg-white px-3.5 py-2.5 text-[15px] text-[#141413]">
            {welcomeText}
          </div>
        </div>

        {messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <span className={`font-display text-[11px] font-semibold uppercase tracking-wide mb-1 ${msg.role === 'user' ? 'text-[#141413]/55' : 'text-[#5f7148]'}`}>
              {msg.role === 'user' ? live.you : live.kuon}
            </span>
            <div
              className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[15px] break-words ${
                msg.role === 'user'
                  ? 'rounded-tr-sm bg-[#141413] text-[#faf9f5] whitespace-pre-wrap'
                  : msg.errorCode
                    ? 'rounded-tl-sm border border-[#d97757]/50 bg-[#d97757]/10 text-[#141413]'
                    : 'rounded-tl-sm border border-[#e8e6dc] bg-white text-[#141413]'
              }`}
            >
              {msg.role === 'assistant' && msg.content ? renderFormattedContent(msg.content) : msg.content || (msg.streaming ? '…' : '')}
              {msg.streaming && <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-[#788c5d] align-middle" aria-hidden="true" />}
              {msg.notes && <NotesDisclosure label={live.notesLabel} notes={msg.notes} />}
              {msg.sources && msg.sources.some((src) => Boolean(src.url)) && (
                <div className="mt-2 border-t border-[#e8e6dc] pt-2">
                  <p className="font-display text-[11px] font-semibold uppercase text-[#141413]/55">{live.sourcesLabel}</p>
                  <ul className="mt-1 space-y-1">
                    {msg.sources.filter((src) => Boolean(src.url)).map((src, idx) => (
                      <li key={`${src.url}-${idx}`} className="text-xs">
                        <a href={src.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-display text-[#5f7148] hover:text-[#98482f] underline">
                          <span>[{idx + 1}] {src.title}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {msg.errorCode && lastPrompt && (
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={() => sendMessage(lastPrompt, true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#141413] px-3 py-1 font-display text-xs font-semibold text-[#faf9f5] hover:bg-[#d97757]"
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
          className="field min-w-0 !min-h-[50px] !py-2 !text-[15px] resize-none flex-1"
        />
        {isStreaming ? (
          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort();
              setIsStreaming(false);
            }}
            className="inline-flex h-[50px] items-center justify-center gap-1.5 rounded-xl bg-[#d97757] px-4 font-display text-sm font-semibold text-[#faf9f5] hover:bg-[#141413] shrink-0"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            <span className="hidden sm:inline">{live.stop}</span>
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            className="inline-flex h-[50px] items-center justify-center gap-1.5 rounded-xl bg-[#141413] px-4 font-display text-sm font-semibold text-[#faf9f5] hover:bg-[#788c5d] disabled:opacity-40 shrink-0"
          >
            <ArrowUp className="h-4 w-4" />
            <span className="hidden sm:inline">{live.send}</span>
          </button>
        )}
      </form>
    </div>
  );
}

type ApprovalState = 'waiting' | 'approved' | 'revised' | 'rejected';

const AgenticSandbox = ({ standalone = false }: { standalone?: boolean }) => {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const [tab, setTab] = useState(0);
  const [stepDone, setStepDone] = useState(0);
  const [running, setRunning] = useState(false);
  const [selectedStep, setSelectedStep] = useState(0);
  const [view, setView] = useState<'kuon' | 'compare'>('kuon');
  const [approval, setApproval] = useState<ApprovalState>('waiting');
  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState(() => COPY.id.scenarios[0].draft);
  const [editText, setEditText] = useState('');
  const [lastLog, setLastLog] = useState('');
  const [showScores, setShowScores] = useState(false);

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
      setView('kuon');
      setApproval('waiting');
      setEditing(false);
      setLastLog('');

      const finish = () => {
        setRunning(false);
        setSelectedStep(scenario.steps.length - 1);
        setLastLog(`${nowTime()} · ${c.logHold}`);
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
          setSelectedStep(i);
          if (i === scenario.steps.length - 1) finish();
        }, 400 * (i + 1));
        timersRef.current.push(id);
      });
    },
    [c, clearTimers]
  );

  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);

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
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, lang]);

  useEffect(() => clearTimers, [clearTimers]);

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
        <Heading className="mt-3 font-display font-bold text-[clamp(1.75rem,4vw,2.6rem)] text-[#141413] max-w-2xl">
          {c.title}
        </Heading>
        <p className="mt-3 text-lg text-[#141413]/70">{c.body}</p>
        {standalone && (
          <p className="mt-3">
            <Link to="/" className="font-display font-semibold text-[15px] text-[#98482f] hover:text-[#141413]">
              &larr; {c.standaloneBack}
            </Link>
          </p>
        )}

        {/* 4 compact tabs */}
        <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label={c.traceTitle}>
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
          <div className="mt-5">
            {/* Compact 2-column workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Question + 4 animated steps */}
              <div className="lg:col-span-5 card-studio !p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display font-semibold text-sm text-[#141413]">{s.title}</p>
                  <button
                    type="button"
                    onClick={() => startTrace(tab)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#b0aea5] bg-white px-2.5 py-1 font-display text-xs font-semibold text-[#141413] hover:border-[#141413]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    {c.replay}
                  </button>
                </div>

                <p className="mt-3 rounded-xl bg-[#faf9f5] border border-[#e8e6dc] px-3.5 py-2.5 text-sm text-[#141413]">
                  {s.question}
                </p>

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
                          className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
                            isSelected ? 'border-[#141413] bg-[#faf9f5]' : 'border-[#e8e6dc] bg-white hover:border-[#b0aea5]'
                          }`}
                        >
                          <span
                            className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-bold ${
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
                            {done ? <Check className="h-3 w-3" /> : active ? <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse-dot" /> : i + 1}
                          </span>
                          <span className="min-w-0 flex-1 truncate font-display text-sm font-semibold text-[#141413]">
                            {step.label}
                          </span>
                          <span className="font-mono text-[11px] text-[#141413]/55 shrink-0">{step.ms}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>

                <div className="mt-3 rounded-xl bg-[#faf9f5] border border-[#e8e6dc] px-3.5 py-2.5 text-xs text-[#141413]/80" aria-live="polite">
                  <span className="font-mono font-semibold text-[#5f7148]">{selected.tool}</span> — {selected.detail}
                </div>
              </div>

              {/* Right: Answer + Compare toggle + Interactive Approval */}
              <div className="lg:col-span-7 card-studio !p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-full border border-[#e8e6dc] bg-[#faf9f5] p-0.5 font-display text-xs font-semibold">
                    <button
                      type="button"
                      aria-pressed={view === 'kuon'}
                      onClick={() => setView('kuon')}
                      className={`rounded-full px-3 py-1 transition-colors ${view === 'kuon' ? 'bg-[#141413] text-[#faf9f5]' : 'text-[#141413]/70 hover:text-[#141413]'}`}
                    >
                      {c.viewKuon}
                    </button>
                    <button
                      type="button"
                      aria-pressed={view === 'compare'}
                      onClick={() => setView('compare')}
                      className={`rounded-full px-3 py-1 transition-colors ${view === 'compare' ? 'bg-[#141413] text-[#faf9f5]' : 'text-[#141413]/70 hover:text-[#141413]'}`}
                    >
                      {c.viewCompare}
                    </button>
                  </div>

                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-display text-xs font-semibold ${
                    running ? 'bg-[#6a9bcc]/10 border-[#6a9bcc]/40 text-[#3f6f9f]' : 'bg-[#d97757]/10 border-[#d97757]/40 text-[#b4532f]'
                  }`}>
                    <span className={`h-2 w-2 rounded-full ${running ? 'bg-[#6a9bcc] animate-pulse-dot' : 'bg-[#d97757]'}`} aria-hidden="true" />
                    {running ? c.running : c.doneHeld}
                  </span>
                </div>

                {!completed ? (
                  <div className="mt-4 rounded-xl border border-dashed border-[#e8e6dc] bg-[#faf9f5] p-6 text-center text-sm text-[#141413]/60">
                    {c.running}
                  </div>
                ) : view === 'compare' ? (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 animate-rise">
                    <div className="rounded-xl border border-[#d97757]/50 bg-[#d97757]/5 p-4">
                      <p className="font-display text-xs font-bold uppercase text-[#b4532f]">{c.genericLabel}</p>
                      <p className="mt-2 text-sm text-[#141413]/85">{s.genericAnswer}</p>
                      <ul className="mt-3 space-y-1">
                        {s.genericErrors.map((err) => (
                          <li key={err} className="flex gap-1.5 text-xs text-[#b4532f]">
                            <X className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                            <span>{err}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-[#788c5d]/50 bg-[#788c5d]/5 p-4">
                      <p className="font-display text-xs font-bold uppercase text-[#5f7148]">{c.kuonLabel}</p>
                      <p className="mt-2 text-sm text-[#141413]/85">{s.kuonAnswer}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {s.citations.map((cite) => (
                          <span key={cite} className="rounded-full bg-white border border-[#788c5d]/50 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#5f7148]">
                            {cite}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 animate-rise">
                    <div className="rounded-xl border border-[#788c5d]/45 bg-[#788c5d]/5 p-4">
                      <p className="text-[15px] text-[#141413]">{s.kuonAnswer}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="font-display text-xs font-semibold text-[#5f7148]">{c.sourcesLabel}:</span>
                        {s.citations.map((cite) => (
                          <span key={cite} className="rounded-full bg-white border border-[#788c5d]/50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#5f7148]">
                            {cite}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Interactive Staff Approval */}
                    <div className="mt-4 rounded-xl border border-[#e8e6dc] bg-[#faf9f5] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-xs font-bold uppercase tracking-wide text-[#141413]/65">
                          {c.approvalTitle}
                        </p>
                        <ShieldCheck className="h-4 w-4 text-[#5f7148]" aria-hidden="true" />
                      </div>

                      {editing ? (
                        <div className="mt-2.5">
                          <textarea
                            rows={3}
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="field !min-h-[80px] !text-sm resize-y"
                          />
                          <div className="mt-2 flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setDraftText(editText);
                                setEditing(false);
                                setApproval('revised');
                                setLastLog(`${nowTime()} · ${c.logEdited}`);
                              }}
                              className="px-3.5 py-1.5 rounded-full bg-[#141413] text-[#faf9f5] font-display text-xs font-semibold hover:bg-[#788c5d]"
                            >
                              {c.saveEdit}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(false);
                                setEditText(draftText);
                              }}
                              className="px-3.5 py-1.5 rounded-full border border-[#b0aea5] bg-white font-display text-xs font-semibold text-[#141413]"
                            >
                              {c.cancelEdit}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-2 rounded-lg bg-white border border-[#e8e6dc] px-3 py-2.5 text-sm text-[#141413]">
                          {draftText}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-2" aria-live="polite">
                        {!editing && (
                          <>
                            <button
                              type="button"
                              disabled={finalState}
                              onClick={() => {
                                setApproval('approved');
                                setLastLog(`${nowTime()} · ${c.logApproved}`);
                              }}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#141413] text-[#faf9f5] font-display text-xs font-semibold hover:bg-[#788c5d] disabled:opacity-40"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              {c.approve}
                            </button>
                            <button
                              type="button"
                              disabled={finalState}
                              onClick={() => {
                                setEditText(draftText);
                                setEditing(true);
                              }}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-[#b0aea5] bg-white font-display text-xs font-semibold text-[#141413] hover:border-[#141413] disabled:opacity-40"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              {c.edit}
                            </button>
                            <button
                              type="button"
                              disabled={finalState}
                              onClick={() => {
                                setApproval('rejected');
                                setLastLog(`${nowTime()} · ${c.logRejected}`);
                              }}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-[#d97757]/60 bg-white font-display text-xs font-semibold text-[#b4532f] hover:bg-[#d97757]/10 disabled:opacity-40"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              {c.reject}
                            </button>
                          </>
                        )}
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-display text-xs font-semibold ${statusMeta.cls}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} aria-hidden="true" />
                          {statusMeta.text}
                        </span>
                      </div>

                      {lastLog && (
                        <p className="mt-2 font-mono text-[11px] text-[#141413]/55">Log: {lastLog}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Optional collapsible scorecard so screen stays uncluttered */}
            {completed && (
              <div className="mt-4">
                <button
                  type="button"
                  aria-expanded={showScores}
                  onClick={() => setShowScores((v) => !v)}
                  className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-[#141413]/75 hover:text-[#141413]"
                >
                  <span>{c.scoreToggle}</span>
                  {showScores ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
                {showScores && (
                  <div className="mt-3 card-studio !p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {c.metrics.map((label, i) => (
                      <div key={label}>
                        <p className="font-display text-xs font-semibold text-[#141413]">{label}</p>
                        <div className="mt-2 space-y-1.5">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="w-16 text-[#141413]/60">{c.genericLabel}</span>
                            <div className="flex-1 h-2 rounded-full bg-[#e8e6dc] overflow-hidden">
                              <div className="h-full rounded-full bg-[#d97757]" style={{ width: `${s.scores.generic[i]}%` }} />
                            </div>
                            <span className="w-7 text-right font-semibold">{s.scores.generic[i]}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="w-16 text-[#141413]/60">{c.kuonLabel}</span>
                            <div className="flex-1 h-2 rounded-full bg-[#e8e6dc] overflow-hidden">
                              <div className="h-full rounded-full bg-[#788c5d]" style={{ width: `${s.scores.kuon[i]}%` }} />
                            </div>
                            <span className="w-7 text-right font-semibold">{s.scores.kuon[i]}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Clean single footer row */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-5 border-t border-[#e8e6dc]">
          <p className="text-sm text-[#141413]/60">{c.footnote}</p>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link to="/research" className="font-display text-sm font-semibold text-[#141413]/75 hover:text-[#141413]">
              {c.ctaResearch} &rarr;
            </Link>
            <a
              href={waLink(c.ctaPilotText(c.tabs[tab]))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary !px-5 !py-2.5 !text-sm"
            >
              {c.ctaPilot}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AgenticSandbox;
