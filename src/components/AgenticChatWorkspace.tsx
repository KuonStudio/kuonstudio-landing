import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle, ArrowUp, BarChart3, BookOpen, Bot, Building2, Calculator, Check, ChevronDown, ClipboardCheck, Copy,
  Download, History, Loader2, MessageCircle, MessageSquare, RotateCcw, Scissors, ChefHat, ShoppingBag, Sparkles, Star, Upload, X,
  type LucideIcon,
} from 'lucide-react';
import { useCopy, useLang } from '@/lib/i18n';
import {
  approveChatQuote, cancelChatDraft, cancelChatQuote, chatArtifactUrl, ChatServerUnavailableError, ChatSessionExpiredError,
  createChatSession, decideChatApproval, fetchChatSession, formatRupiah, postChatAction, postChatMessageStream, quoteDownloadUrl, quoteWaLink,
  resetChatSession, reviseChatDraft, reviseChatQuote, saveChatDraft, setChatContext,
  type CaseId, type ChatContext, type ChatStateView, type ChatStreamStageEvent, type DraftFieldsPayload,
} from '@/lib/agenticChat';
import { AgenticMessageText } from '@/components/AgenticMessageText';
import { AgenticDetailPanel, AgenticKateringPanel, enUnit, locDayText } from '@/components/AgenticSidePanels';
import {
  ADMIN_CHAT_CASES, AgenticAuditLogPanel, AgenticBackOfficeCanvas, BACK_OFFICE_CASES, modeForContext,
  type WorkspaceMode,
} from '@/components/AgenticBackOfficePanels';

const COPY = {
  id: {
    assistantName: 'Kuon · Asisten bisnis',
    assistantSub: 'Asisten berbasis aturan',
    catalogTab: 'Katalog',
    chatTab: 'Chat',
    reset: 'Reset sesi',
    resetConfirm: 'Reset katalog & chat sesi ini saja?',
    yes: 'Ya, reset',
    no: 'Batal',
    catalogSearch: 'Cari menu…',
    searchLabel: 'Cari menu di katalog',
    demoLabel: 'Toko demo · data contoh',
    itemsCount: (n: number) => `${n} menu`,
    newInSession: (n: number) => `${n} baru di sesi ini`,
    minLabel: (n: number, u: string) => `min. ${n} ${u}`,
    newBadge: 'Baru',
    composerPlaceholder: 'Tulis pesan untuk Kuon…',
    composerLabel: 'Pesan untuk Kuon',
    send: 'Kirim',
    sending: 'Mengirim…',
    traceTitle: (n: number) => `Lihat ${n} langkah Kuon`,
    draftTitle: 'Draf menu baru',
    draftReady: 'Siap disimpan',
    draftCollecting: 'Masih dilengkapi',
    fName: 'Nama menu',
    fPrice: 'Harga per satuan (Rp)',
    fMin: 'Minimum pesanan',
    fUnit: 'Satuan',
    fCategory: 'Kategori (saran)',
    fDesc: 'Deskripsi (boleh kosong)',
    descHint: 'Contoh: tersedia pilihan sambal',
    saveDraft: 'Simpan ke katalog',
    reviseDraft: 'Periksa ulang',
    cancel: 'Batalkan',
    saving: 'Menyimpan…',
    checksTitle: 'Hasil pemeriksaan katalog',
    duplicateWarn: (d: string) => `Nama ini sudah ada: ${d}. Ganti nama sebelum bisa disimpan.`,
    quoteTitle: 'Rincian harga untuk pelanggan',
    quoteReadyNote: 'Tekan “Perbarui rincian” untuk memeriksa perubahan ini.',
    qTooSmall: (qty: number, u: string, min: number, added: number) => `Minimum menu ini ${min} ${u} — pelanggan minta ${qty} ${u}.`,
    qTooSmallAlt: (day: string, left: number, u: string, min: number) => `${day} tersisa ${left} ${u}, belum cukup untuk minimum ${min} ${u} hari itu.`,
    qTooSmallNone: (qty: number, u: string, min: number) => `Belum cukup: ${qty} ${u}. Minimum menu ini ${min} ${u}, dan tidak ada hari dengan sisa dapur sebesar itu.`,
    qNoFit: (day: string, left: number, u: string, qty: number) => `${day} tersisa ${left} ${u} — ${qty} ${u} tidak muat hari itu.`,
    qNoFitNone: (day: string, left: number, u: string, qty: number) => `${day} tersisa ${left} ${u} — ${qty} ${u} tidak muat hari itu. Belum ada hari lain yang cukup.`,
    qStockShort: (qty: number, u: string, nama: string) => `Stok bahan di database demo kurang untuk ${qty} ${u} ${nama}. Menu ini tidak dijanjikan tersedia — pilih menu lain atau tanya pelanggan dulu.`,
    changeToQty: (qty: number, u: string) => `Ubah ke ${qty} ${u}`,
    moveToDay: (day: string) => `Pindah ke ${day}`,
    proposalDetail: (qty: number, u: string, day: string, total: string) => `${qty} ${u} untuk ${day} · Total ${total}`,
    manualEdit: 'Atau pilih jumlah dan hari lain',
    approveHelper: 'Satu persetujuan memfinalkan draf WA ini. Bukan pesanan jadi, belum terkirim — admin yang mengirim.',
    approveOfferHelper: 'Satu persetujuan memfinalkan draf balasan ini. Bukan pesanan jadi, belum terkirim — admin yang mengirim.',
    stockLine: (label: string, avail: string, unit: string, required: number, enough: boolean) => `${label}: tersedia ${avail} ${unit}, butuh ${required} — ${enough ? 'cukup' : 'kurang'}.`,
    qProduct: 'Menu',
    qQty: 'Jumlah',
    qDay: 'Hari',
    qUnitPrice: 'Harga satuan',
    qTotal: 'Total',
    qCapacity: (day: string, left: number, cap: number) => `${day} · sisa dapur ${left} dari ${cap} kotak`,
    updateQuote: 'Perbarui rincian',
    approveQuote: 'Setujui & siapkan draf WA',
    approveOffer: 'Setujui draf balasan',
    draftPreviewLabel: 'Pratinjau draf balasan untuk pelanggan',
    editDisclosureTitle: 'Ubah jumlah, menu, atau hari dulu',
    altMenuButton: (qty: number, u: string) => `Tetap ${qty} ${u} — pakai menu lain`,
    askCustomerButton: 'Tanya pelanggan dulu',
    cancelQuote: 'Batalkan rincian',
    downloadMd: 'Unduh rincian (teks)',
    downloadCsv: 'Unduh CSV',
    waPreviewLabel: 'Draf pesan untuk pelanggan',
    waOpen: 'Buka draf di WhatsApp',
    waOpenNote: 'Admin pilih penerima di WhatsApp, lalu tekan Kirim. Draf ini belum terkirim dan bukan pesanan jadi.',
    serverOffTitle: 'Server demo belum menyala',
    serverOffBody: 'Ruang kerja ini membaca katalog langsung dari server sandbox lokal. Jalankan perintah ini di terminal, lalu tekan “Coba lagi”:',
    serverOffBodyProd: 'Server demo Agentic Flow sedang tidak tersedia. Silakan coba lagi nanti — atau hubungi Kuon Studio bila Anda ingin melihat demo ini untuk bisnis Anda.',
    retry: 'Coba lagi',
    loading: 'Memuat ruang kerja…',
    sessionNote: 'Semua data contoh demo · hasil hanya di sesi ini.',
  },
  en: {
    assistantName: 'Kuon · Business assistant',
    assistantSub: 'Rule-based assistant',
    catalogTab: 'Catalog',
    chatTab: 'Chat',
    reset: 'Reset session',
    resetConfirm: 'Reset this session catalog & chat only?',
    yes: 'Yes, reset',
    no: 'Cancel',
    catalogSearch: 'Search items…',
    searchLabel: 'Search the catalog',
    demoLabel: 'Demo shop · sample data',
    itemsCount: (n: number) => `${n} items`,
    newInSession: (n: number) => `${n} new in this session`,
    minLabel: (n: number, u: string) => `min. ${n} ${u}`,
    newBadge: 'New in this session',
    composerPlaceholder: 'Message Kuon…',
    composerLabel: 'Message for Kuon',
    send: 'Send',
    sending: 'Sending…',
    traceTitle: (n: number) => `View ${n} steps`,
    draftTitle: 'New menu draft',
    draftReady: 'Ready to save',
    draftCollecting: 'Still collecting',
    fName: 'Menu name',
    fPrice: 'Price per unit (Rp)',
    fMin: 'Minimum order',
    fUnit: 'Unit',
    fCategory: 'Category (suggestion)',
    fDesc: 'Description (may be empty)',
    descHint: 'Leave empty if you do not want one — we never invent ingredients or contents.',
    saveDraft: 'Save to catalog',
    reviseDraft: 'Re-check',
    cancel: 'Cancel',
    saving: 'Saving…',
    checksTitle: 'Server check results',
    duplicateWarn: (d: string) => `This name already exists: ${d}. Rename it before saving.`,
    quoteTitle: 'Price breakdown for the customer',
    quoteReadyNote: 'Press “Update breakdown” to check your changes.',
    qTooSmall: (qty: number, u: string, min: number, added: number) => `This menu's minimum is ${min} ${u} — the customer asked for ${qty} ${u}.`,
    qTooSmallAlt: (day: string, left: number, u: string, min: number) => `${day} has ${left} ${u} left — not enough for the ${min} ${u} minimum that day.`,
    qTooSmallNone: (qty: number, u: string, min: number) => `Not enough yet: ${qty} ${u}. This menu's minimum is ${min} ${u}, and no day has that much kitchen capacity left.`,
    qNoFit: (day: string, left: number, u: string, qty: number) => `${day} has ${left} ${u} left — ${qty} ${u} does not fit that day.`,
    qNoFitNone: (day: string, left: number, u: string, qty: number) => `${day} has ${left} ${u} left — ${qty} ${u} does not fit that day. No other day fits either.`,
    qStockShort: (qty: number, u: string, nama: string) => `Demo-database ingredient stock is short for ${qty} ${u} of ${nama}. This menu is not promised as available — pick another menu or ask the customer first.`,
    changeToQty: (qty: number, u: string) => `Change to ${qty} ${u}`,
    moveToDay: (day: string) => `Move to ${day}`,
    proposalDetail: (qty: number, u: string, day: string, total: string) => `${qty} ${u} for ${day} · Total ${total}`,
    manualEdit: 'Or change the quantity or day yourself',
    approveHelper: 'One approval finalizes this WhatsApp draft. Not a confirmed order, not sent yet — the admin sends it.',
    approveOfferHelper: 'One approval finalizes this reply draft. Not a confirmed order, not sent yet — the admin sends it.',
    stockLine: (label: string, avail: string, unit: string, required: number, enough: boolean) => `${label}: ${avail} ${unit} available, ${required} needed — ${enough ? 'enough' : 'short'}.`,
    qProduct: 'Item',
    qQty: 'Quantity',
    qDay: 'Day',
    qUnitPrice: 'Unit price',
    qTotal: 'Total',
    qCapacity: (day: string, left: number, cap: number) => `Remaining ${day} capacity: ${left} of ${cap} boxes`,
    updateQuote: 'Update breakdown',
    approveQuote: 'Approve & prepare WhatsApp draft',
    approveOffer: 'Approve the reply draft',
    draftPreviewLabel: 'Preview of the reply draft for the customer',
    editDisclosureTitle: 'Change quantity, menu, or day first',
    altMenuButton: (qty: number, u: string) => `Stay at ${qty} ${u} — use another menu`,
    askCustomerButton: 'Ask the customer first',
    cancelQuote: 'Cancel breakdown',
    downloadMd: 'Download breakdown (text)',
    downloadCsv: 'Download CSV',
    waPreviewLabel: 'Message preview for your customer',
    waOpen: 'Open draft in WhatsApp',
    waOpenNote: 'The admin picks a recipient in WhatsApp, then taps Send. This draft is not sent yet and is not a confirmed order.',
    serverOffTitle: 'Demo server is not on',
    serverOffBody: 'This workspace reads the catalog live from the local sandbox server. Run this command in a terminal, then press “Try again”:',
    serverOffBodyProd: 'The Agentic Flow demo server is unavailable right now. Please try again later — or contact Kuon Studio if you would like a walkthrough for your business.',
    retry: 'Try again',
    loading: 'Loading workspace…',
    sessionNote: 'All demo sample data · results stay in this session.',
  },
};

const SESSION_KEY = 'kuon_demo_chat_session';
const UNITS = ['kotak', 'box', 'porsi', 'paket', 'pax', 'cup', 'orang'];
const CATEGORIES = ['Nasi kotak', 'Snack box', 'Prasmanan', 'Tumpeng', 'Paket meeting', 'Bento anak', 'Salad & buah', 'Bubur & sarapan', 'Paket nasi'];
const SERVER_CMD = 'cd /home/esb/project/kuon-agent-demo && PORT=8790 npm run dev';
const IS_PROD = import.meta.env.PROD;

const CASE_ICONS: Record<CaseId, LucideIcon> = {
  'chat-katering': ChefHat,
  'keluhan-toko-online': ShoppingBag,
  'reservasi-salon': Scissors,
  'pengadaan-restoran': ClipboardCheck,
  'tutup-buku-gl': Calculator,
  'food-cost-fnb': BarChart3,
  'evaluasi-rfq': Building2,
  'ulasan-kedai-kopi': Star,
  'tanya-sdm': BookOpen,
};

const ALL_VALID_CASES: readonly CaseId[] = [...BACK_OFFICE_CASES, ...ADMIN_CHAT_CASES];

const CASE_SHORT_LABELS: Record<CaseId, { id: string; en: string }> = {
  'pengadaan-restoran': { id: '3-Way Match AP', en: 'AP 3-Way Match' },
  'tutup-buku-gl': { id: 'Tutup Buku GL', en: 'GL Close' },
  'food-cost-fnb': { id: 'Food Cost F&B', en: 'Food Cost' },
  'evaluasi-rfq': { id: 'Evaluasi RFQ', en: 'RFQ Matrix' },
  'ulasan-kedai-kopi': { id: 'Ulasan Cabang', en: 'Reviews' },
  'tanya-sdm': { id: 'SOP & SDM', en: 'SOP & HR' },
  'chat-katering': { id: 'Katering', en: 'Catering' },
  'keluhan-toko-online': { id: 'Toko Online', en: 'Online Store' },
  'reservasi-salon': { id: 'Salon', en: 'Salon' },
};

function urlRequestedCase(): CaseId | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('case');
  return raw && ALL_VALID_CASES.includes(raw as CaseId) ? (raw as CaseId) : null;
}

function formatIdNumber(value: string): string {
  const digits = value.replace(/[^\d]/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

const AgenticChatWorkspace = ({ onShowOtherCases }: { onShowOtherCases: () => void }) => {
  const { lang } = useLang();
  const c = useCopy(COPY);
  const [state, setState] = useState<ChatStateView | null>(null);
  const [loading, setLoading] = useState(true);
  const [serverOff, setServerOff] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [mobileTab, setMobileTab] = useState<'chat' | 'catalog'>('catalog');
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('back-office');
  const [canvasTab, setCanvasTab] = useState<'data' | 'audit'>('data');
  const lastContextByModeRef = useRef<Record<WorkspaceMode, CaseId>>({
    'back-office': 'pengadaan-restoran',
    'admin-chat': 'chat-katering',
  });
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [draftForm, setDraftForm] = useState<DraftFieldsPayload>({ nama: '', harga: '', minOrder: '', satuan: 'kotak', kategori: '', deskripsi: '' });
  const [quoteQty, setQuoteQty] = useState('');
  const [quoteDay, setQuoteDay] = useState('');
  const [pendingUserText, setPendingUserText] = useState<string | null>(null);
  const [streamingText, setStreamingText] = useState('');
  const [streamStage, setStreamStage] = useState<ChatStreamStageEvent | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const streamAbortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLInputElement>(null);
  const draftCardRef = useRef<HTMLElement>(null);
  const quoteCardRef = useRef<HTMLElement>(null);
  const catalogPanelRef = useRef<HTMLDivElement>(null);

  const applyState = (next: ChatStateView, opts?: { focusComposer?: boolean }) => {
    setState(next);
    setServerOff(false);
    try { sessionStorage.setItem(SESSION_KEY, next.sessionId); } catch { /* storage may be blocked */ }
    if (next.message && next.ok === false) setNotice(next.message);
    if (opts?.focusComposer) composerRef.current?.focus();
  };

  const init = async (forceNew = false) => {
    setLoading(true);
    setServerOff(false);
    try {
      const requestedCase = urlRequestedCase();
      let sessionState: ChatStateView | null = null;
      const stored = !forceNew ? (() => { try { return sessionStorage.getItem(SESSION_KEY); } catch { return null; } })() : null;
      if (stored) {
        try {
          sessionState = await fetchChatSession(stored);
        } catch (err) {
          if (!(err instanceof ChatSessionExpiredError)) throw err;
          // expired: fall through to a fresh session
        }
      }
      if (!sessionState) {
        sessionState = await createChatSession(lang);
      }
      const targetContext: CaseId = requestedCase
        ?? (sessionState.activeContext && sessionState.activeContext !== 'all'
          ? (sessionState.activeContext as CaseId)
          : 'pengadaan-restoran');
      const nextMode = modeForContext(targetContext);
      lastContextByModeRef.current[nextMode] = targetContext;
      setWorkspaceMode(nextMode);
      setMobileTab(nextMode === 'back-office' ? 'catalog' : 'chat');
      if (sessionState.activeContext !== targetContext) {
        sessionState = await setChatContext(sessionState.sessionId, targetContext, lang);
      }
      applyState(sessionState);
    } catch (err) {
      if (err instanceof ChatServerUnavailableError) setServerOff(true);
      else setNotice(err instanceof Error ? err.message : null);
      setServerOff((prev) => prev || err instanceof ChatServerUnavailableError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!busy) {
      setElapsedSec(0);
      return;
    }
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [busy]);

  useEffect(() => () => {
    streamAbortRef.current?.abort();
  }, []);

  const context: ChatContext = state?.activeContext ?? 'all';
  const messages = state?.messages.filter(m => context === 'all' || !m.context || m.context === context) ?? [];
  const draft = state?.draftProduct ?? null;
  const draftKey = draft ? `${draft.id}:${draft.version}` : null;
  useEffect(() => {
    if (!draft) return;
    setDraftForm({
      nama: draft.nama,
      harga: draft.harga !== null ? formatIdNumber(String(draft.harga)) : '',
      minOrder: draft.minOrder !== null ? String(draft.minOrder) : '',
      satuan: draft.satuan,
      kategori: draft.kategori,
      deskripsi: draft.deskripsi,
    });
    // Sync only when a new draft/version arrives from the server.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

  const quote = state?.quote ?? null;
  const quoteChanged = !!quote && (quoteQty !== String(quote.qty) || quoteDay !== quote.day);
  const quoteKey = quote ? `${quote.id}:${quote.status}` : null;
  useEffect(() => {
    if (!quote) return;
    setQuoteQty(String(quote.qty));
    setQuoteDay(quote.day);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteKey]);

  const lastMessageId = messages.at(-1)?.id;
  useEffect(() => {
    const el = messagesRef.current;
    if (!el) return;
    if (pendingUserText !== null || streamingText !== '' || streamStage) {
      el.scrollTop = el.scrollHeight;
      return;
    }
    if (!busy) el.scrollTop = messages.length === 1 ? 0 : el.scrollHeight;
  }, [lastMessageId, messages.length, context, mobileTab, busy, draftKey, quoteKey, pendingUserText, streamingText, streamStage]);

  // Gulir HANYA kontainer dalam (halaman luar tidak ikut meloncat):
  // draf siap/penawaran siap → tombolnya terlihat; draf masih dilengkapi → kolom isonya terlihat.
  const scrollCardInContainer = (card: HTMLElement | null, align: 'start' | 'end' | 'center') => {
    const container = messagesRef.current;
    if (!container || !card) return;
    const cRect = container.getBoundingClientRect();
    const r = card.getBoundingClientRect();
    let delta = r.top - cRect.top;
    // 'end' sungguh menempelkan bawah kartu ke bawah kontainer, juga saat kartu
    // lebih tinggi dari kontainer — tombol utama kartu tidak terpotong composer.
    if (align === 'end') delta -= container.clientHeight - card.offsetHeight;
    if (align === 'center') delta -= Math.max(0, (container.clientHeight - card.offsetHeight) / 2);
    container.scrollTop += delta - (align === 'start' ? 8 : 0);
  };

  useEffect(() => {
    if (draft?.status === 'ready') scrollCardInContainer(draftCardRef.current, 'end');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);
  useEffect(() => {
    // Tunggu busy selesai dan field kartu tersinkron dari server (quoteChanged
    // false): sebelum itu kartu masih ter-render dalam layout "berubah" yang
    // lebih pendek, sehingga pengukuran gulirnya meleset.
    if (busy || quoteChanged || !quote || quote.messageId !== lastMessageId) return;
    // Urutan kartu: ringkasan cek → pratinjau draf → tombol setuju utama. Mulai dari atas agar ketiganya terlihat.
    scrollCardInContainer(quoteCardRef.current, quote.status === 'approved' ? 'end' : 'start');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteKey, busy, quoteQty, quoteDay, lastMessageId, mobileTab]);

  useEffect(() => {
    catalogPanelRef.current?.scrollTo({ top: 0 });
  }, [state?.catalog.length, query]);

  const runChat = async (fn: () => Promise<ChatStateView>, opts?: { after?: (s: ChatStateView) => void; onError?: (err: unknown) => void }) => {
    if (busy || !state) return;
    setBusy(true);
    setNotice(null);
    try {
      const next = await fn();
      applyState(next, { focusComposer: true });
      opts?.after?.(next);
    } catch (err) {
      opts?.onError?.(err);
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (err instanceof ChatSessionExpiredError) {
        try {
          const created = await createChatSession(lang);
          applyState(created);
          setNotice(lang === 'id' ? 'Sesi sebelumnya berakhir. Sesi demo baru dibuat — ulangi permintaan terakhir.' : 'Your previous session expired. A new demo session was created — please repeat your last request.');
        } catch {
          setServerOff(true);
        }
      } else if (err instanceof ChatServerUnavailableError) {
        setNotice(lang === 'id' ? 'Koneksi terputus. Muat ulang untuk memeriksa hasil terakhir.' : 'Connection lost. Reload to check the latest result.');
      } else {
        setNotice(err instanceof Error ? err.message : null);
      }
    } finally {
      setBusy(false);
    }
  };

  const sendText = (raw: string) => {
    const text = raw.trim();
    if (!text || !state || busy) return;
    const fromComposer = raw === input;
    setMobileTab('chat');
    setPendingUserText(text);
    setStreamingText('');
    setStreamStage(null);
    if (fromComposer) setInput('');
    const controller = new AbortController();
    streamAbortRef.current = controller;
    void runChat(
      () => postChatMessageStream(state.sessionId, text, lang, {
        signal: controller.signal,
        onStage: setStreamStage,
        onToken: (delta) => setStreamingText((prev) => prev + delta),
      }),
      {
        after: () => {
          setPendingUserText(null);
          setStreamingText('');
          setStreamStage(null);
          streamAbortRef.current = null;
        },
        onError: () => {
          if (!controller.signal.aborted && fromComposer) setInput(raw);
        },
      },
    ).finally(() => {
      setPendingUserText(null);
      setStreamingText('');
      setStreamStage(null);
      streamAbortRef.current = null;
    });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendText(input);
  };

  const onSaveDraft = () => {
    if (!state || !draft || busy) return;
    void runChat(() => saveChatDraft(state.sessionId, draft.id, draft.version, draftForm), {
      after: (next) => {
        if (next.ok) {
          setQuery('');
          setMobileTab('catalog');
        }
      },
    });
  };

  const onReviseDraft = () => {
    if (!state || !draft || busy) return;
    void runChat(() => reviseChatDraft(state.sessionId, draft.id, draft.version, draftForm));
  };

  const onCancelDraft = () => {
    if (!state || busy) return;
    void runChat(() => cancelChatDraft(state.sessionId));
  };

  const onUpdateQuote = () => {
    if (!state || !quote || busy) return;
    const qty = Number(quoteQty);
    if (!/^\d{1,6}$/.test(quoteQty) || qty < 1) {
      setNotice(lang === 'id' ? 'Jumlah rincian wajib angka bulat positif.' : 'Breakdown quantity must be a positive whole number.');
      return;
    }
    void runChat(() => reviseChatQuote(state.sessionId, quote.id, qty, quoteDay));
  };

  // Usulan perbaikan dari kartu: revisi draf yang sama di server, tidak menyetujui,
  // dan tidak menambah pesan perintah buatan ke riwayat chat.
  const onApplyProposal = (qty: number, day: string, itemId?: string) => {
    if (!state || !quote || busy || quoteChanged || quote.status === 'approved') return;
    void runChat(() => reviseChatQuote(state.sessionId, quote.id, qty, day, itemId));
  };

  const onAskCustomer = () => {
    if (!state || !quote || busy || quote.status === 'approved') return;
    sendText(lang === 'id'
      ? `Siapkan pesan untuk tanya pelanggan soal ${quote.qty} ${quote.satuan ?? 'kotak'} ${quote.nama}`
      : `Prepare a message asking the customer about ${quote.qty} ${enUnit(quote.satuan ?? 'kotak')} of ${quote.nama}`);
  };

  const onApproveQuote = () => {
    if (!state || !quote || quoteChanged || busy) return;
    void runChat(() => approveChatQuote(state.sessionId, quote.id));
  };

  const onCancelQuote = () => {
    if (!state || busy) return;
    void runChat(() => cancelChatQuote(state.sessionId));
  };

  const onReset = () => {
    if (!state || busy) return;
    const defaultCtx: CaseId = workspaceMode === 'back-office' ? 'pengadaan-restoran' : 'chat-katering';
    lastContextByModeRef.current[workspaceMode] = defaultCtx;
    void runChat(async () => {
      const resetted = await resetChatSession(state.sessionId, lang);
      return setChatContext(resetted.sessionId, defaultCtx, lang);
    }, {
      after: () => {
        setConfirmReset(false);
        setQuery('');
        setInput('');
        setCanvasTab('data');
        setMobileTab(workspaceMode === 'back-office' ? 'catalog' : 'chat');
      },
    });
  };

  useEffect(() => {
    if (state && state.lang !== lang && !busy && !loading && !notice) {
      void runChat(() => setChatContext(state.sessionId, context, lang));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, state?.lang, busy, loading, notice]);

  const selectContext = (ctx: ChatContext) => {
    if (!state || busy || ctx === context) return;
    const nextMode = ctx === 'all' ? workspaceMode : modeForContext(ctx);
    if (ctx !== 'all') lastContextByModeRef.current[nextMode] = ctx;
    setWorkspaceMode(nextMode);
    setCanvasTab('data');
    setMobileTab(nextMode === 'back-office' ? 'catalog' : 'chat');
    void runChat(() => setChatContext(state.sessionId, ctx, lang));
  };

  const switchMode = (nextMode: WorkspaceMode) => {
    if (!state || busy || nextMode === workspaceMode) return;
    if (context !== 'all') lastContextByModeRef.current[workspaceMode] = context;
    const nextCtx = lastContextByModeRef.current[nextMode]
      ?? (nextMode === 'back-office' ? 'pengadaan-restoran' : 'chat-katering');
    setWorkspaceMode(nextMode);
    setCanvasTab('data');
    setMobileTab(nextMode === 'back-office' ? 'catalog' : 'chat');
    if (nextCtx !== context) {
      void runChat(() => setChatContext(state.sessionId, nextCtx, lang));
    }
  };

  const onRecommendation = (actionId: string) => {
    if (!state || busy) return;
    setMobileTab('chat');
    void runChat(() => postChatAction(state.sessionId, actionId, lang));
  };

  const onDecideApproval = (decision: 'approve' | 'reject') => {
    if (!state || busy || !state.pendingApproval) return;
    void runChat(() => decideChatApproval(state.sessionId, state.pendingApproval!.id, decision));
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 2000);
  };

  const renderPendingCard = () => {
    const pa = state?.pendingApproval;
    if (!pa) return null;
    const copied = copiedKey === pa.id;
    return (
      <section aria-labelledby="pending-approval-title" className="scroll-mt-2 min-w-0 rounded-2xl border-2 border-[#d97706] bg-white p-3.5 shadow-[0_8px_24px_rgba(217,119,6,0.10)] sm:p-4" data-testid="pending-approval-card">
        <h3 id="pending-approval-title" className="break-words text-base font-bold text-[#0f172a]">{pa.title}</h3>
        <pre className="mt-2 max-h-56 max-w-full overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-[#fbfaf7] px-3 py-2.5 font-sans text-[13px] leading-relaxed text-[#0f172a]" data-testid="pending-approval-text">{pa.text}</pre>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <button type="button" data-testid="pending-approve-button" onClick={() => onDecideApproval('approve')} disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#b45309] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#92400e] disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
            {pa.approveLabel}
          </button>
          <button type="button" data-testid="pending-copy-button" onClick={() => void copyText(pa.text, pa.id)} disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#0f766e] bg-white px-4 py-2.5 text-sm font-bold text-[#0f766e] transition-colors hover:bg-teal-50 disabled:opacity-50">
            {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            {copied ? (lang === 'id' ? 'Tersalin' : 'Copied') : (lang === 'id' ? 'Salin teks' : 'Copy text')}
          </button>
          <button type="button" data-testid="pending-reject-button" onClick={() => onDecideApproval('reject')} disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-bold text-[#0f172a]/70 transition-colors hover:text-red-700 disabled:opacity-50">
            <X size={15} aria-hidden="true" /> {lang === 'id' ? 'Tolak draf' : 'Reject draft'}
          </button>
        </div>
      </section>
    );
  };


  const catalog = state?.catalog ?? [];
  const panelTabLabel = context === 'all'
    ? (lang === 'id' ? 'Kasus' : 'Cases')
    : context === 'chat-katering'
      ? `${c.catalogTab} (${catalog.length})`
      : context === 'keluhan-toko-online' ? (lang === 'id' ? 'Pesanan' : 'Orders')
      : context === 'reservasi-salon' ? (lang === 'id' ? 'Jadwal' : 'Schedule')
      : context === 'pengadaan-restoran' ? (lang === 'id' ? '3-Way Match' : '3-Way Match')
      : context === 'tutup-buku-gl' ? (lang === 'id' ? 'Buku Besar GL' : 'GL Ledger')
      : context === 'food-cost-fnb' ? (lang === 'id' ? 'Varians Stok' : 'Food Cost')
      : context === 'evaluasi-rfq' ? (lang === 'id' ? 'Matriks RFQ' : 'RFQ Matrix')
      : context === 'ulasan-kedai-kopi' ? (lang === 'id' ? 'Ulasan' : 'Reviews')
      : (lang === 'id' ? 'Panduan' : 'Guide');

  const welcome = state?.welcome?.[lang];
  const busyStatusText = (() => {
    let text: string;
    if (streamingText !== '') {
      text = lang === 'id' ? 'Kuon 1 sedang menulis…' : 'Kuon 1 is writing…';
    } else if (streamStage?.stage === 'db_done') {
      if (streamStage.engine === 'kuon-1') {
        text = streamStage.traceCount > 0
          ? (lang === 'id' ? `Data dicek (${streamStage.traceCount} langkah) · Kuon 1 menyusun jawaban…` : `Data checked (${streamStage.traceCount} steps) · Kuon 1 is composing…`)
          : (lang === 'id' ? 'Kuon 1 menyusun jawaban…' : 'Kuon 1 is composing…');
      } else {
        text = lang === 'id' ? 'Menyiapkan jawaban…' : 'Preparing reply…';
      }
    } else if (pendingUserText !== null) {
      text = lang === 'id' ? 'Mengecek data…' : 'Checking data…';
    } else {
      text = lang === 'id' ? 'Kuon memeriksa…' : 'Kuon is checking…';
    }
    if (elapsedSec >= 2) text += lang === 'id' ? ` (${elapsedSec} dtk)` : ` (${elapsedSec}s)`;
    return text;
  })();
  const suggestions = state?.suggestions ?? [];
  const newCount = catalog.filter((i) => i.isNew).length;
  const q = query.trim().toLowerCase();
  const visibleCatalog = [...catalog.filter(i => i.isNew).reverse(), ...catalog.filter(i => !i.isNew)]
    .filter(i => `${i.nama} ${i.kategori}`.toLowerCase().includes(q));

  const renderMessage = (msg: ChatStateView['messages'][number], idx: number) => {
    if (msg.role === 'user') {
      return (
        <div key={msg.id} className="flex justify-end">
          <p className="min-w-0 max-w-[86%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-[#0f766e] px-3.5 py-2.5 text-[15px] leading-relaxed text-white shadow-sm [@media(max-height:700px)]:py-2 [@media(max-height:700px)]:text-[13.5px] [@media(max-height:700px)]:leading-snug">
            {msg.text}
          </p>
        </div>
      );
    }
    const isWelcomeMsg = idx === 0 && !msg.context;
    const displayText = isWelcomeMsg
      ? (context !== 'all'
          ? (state?.contextMeta?.greeting[lang] ?? msg.text)
          : (welcome?.text ?? msg.text))
      : msg.text;
    return (
      <div key={msg.id} className="flex items-start gap-2.5">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0f766e] text-white" aria-hidden="true">
          <Bot size={16} />
        </span>
        <div className="min-w-0 max-w-[92%] flex-1 rounded-2xl rounded-tl-md border border-[#e7e2d9] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
          <AgenticMessageText text={displayText} />
          {msg.aiReply && (
            <p className="mt-2">
              <span className="inline-flex items-center rounded-full bg-[#0f172a] px-2 py-0.5 text-[10px] font-bold leading-none text-white">Kuon 1</span>
            </p>
          )}
          {msg.trace && msg.trace.length > 0 && (
            <details className="mt-2.5 border-t border-[#eef2f7] pt-2">
              <summary className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 py-1 text-xs font-bold text-[#0f766e]">
                <ChevronDown size={13} aria-hidden="true" /> {c.traceTitle(msg.trace.length)}
              </summary>
              <ul className="mt-2 space-y-2">
                {msg.trace.map((step, i) => (
                  <li key={i} className="min-w-0">
                    <p className="break-words text-xs leading-relaxed text-[#0f172a]/80">
                      <code className="break-all rounded bg-[#0f172a] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">{step.tool}</code>{' '}
                      {step.summary}
                    </p>
                    {step.sql && (
                      <pre className="mt-1 max-h-36 max-w-full overflow-x-auto overflow-y-auto whitespace-pre rounded-lg bg-slate-100 p-2 font-mono text-[11px] leading-relaxed text-[#0f172a]/80" data-testid="chat-trace-sql">{step.sql}</pre>
                    )}
                    {step.detail !== undefined && (
                      <pre className="mt-1 max-h-36 max-w-full overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-2 font-mono text-[10.5px] leading-relaxed text-[#0f172a]/70">
                        {JSON.stringify(step.detail, null, 2)}
                      </pre>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    );
  };

  const fieldCls = 'mt-1 min-h-[44px] w-full min-w-0 max-w-full rounded-xl border border-[#d8dee9] bg-white px-3 py-2.5 text-base text-[#0f172a] placeholder:text-[#64748b] sm:text-sm';
  const labelCls = 'block text-xs font-bold text-[#0f172a]/70';

  const renderDraftCard = () => {
    if (!draft || draft.status === 'collecting' && !draft.duplicateOf && state?.ok !== false) return null;
    return (
      <section ref={draftCardRef} aria-labelledby="draf-menu-title" className="scroll-mt-2 min-w-0 rounded-2xl border-2 border-[#0f766e] bg-white p-3.5 shadow-[0_8px_24px_rgba(15,118,110,0.12)] sm:p-4" data-testid="draft-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="draf-menu-title" className="text-base font-bold text-[#0f172a]">{c.draftTitle}</h3>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${draft.status === 'ready' ? 'bg-teal-100 text-[#0f766e]' : 'bg-amber-100 text-amber-900'}`}>
            {draft.status === 'ready' ? c.draftReady : c.draftCollecting}
          </span>
        </div>
        {draft.duplicateOf && (
          <p role="alert" className="mt-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
            {c.duplicateWarn(`“${draft.duplicateOf.nama}” — ${formatRupiah(draft.duplicateOf.harga)}`)}
          </p>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="col-span-2">
            <label htmlFor="draft-nama" className={labelCls}>{c.fName}</label>
            <input id="draft-nama" data-testid="draft-nama" className={fieldCls} value={draftForm.nama} disabled={busy}
              onChange={(e) => setDraftForm({ ...draftForm, nama: e.target.value })} />
          </div>
          <div>
            <label htmlFor="draft-harga" className={labelCls}>{c.fPrice}</label>
            <input id="draft-harga" data-testid="draft-harga" inputMode="numeric" className={fieldCls} value={draftForm.harga} disabled={busy}
              onChange={(e) => setDraftForm({ ...draftForm, harga: e.target.value })} />
          </div>
          <div>
            <label htmlFor="draft-min" className={labelCls}>{c.fMin}</label>
            <input id="draft-min" data-testid="draft-min" inputMode="numeric" className={fieldCls} value={draftForm.minOrder} disabled={busy}
              onChange={(e) => setDraftForm({ ...draftForm, minOrder: e.target.value })} />
          </div>
        </div>
        <details className="mt-3">
          <summary className="inline-flex min-h-[40px] cursor-pointer items-center break-words text-[13px] font-semibold text-[#0f766e]">
            {draftForm.kategori} · {draftForm.satuan} · {lang === 'id' ? 'Edit detail' : 'Edit details'}
          </summary>
          <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="draft-satuan" className={labelCls}>{c.fUnit}</label>
            <select id="draft-satuan" data-testid="draft-satuan" className={fieldCls} value={draftForm.satuan} disabled={busy}
              onChange={(e) => setDraftForm({ ...draftForm, satuan: e.target.value })}>
              {UNITS.map((u) => <option key={u} value={u}>{lang === 'id' ? u : enUnit(u)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="draft-kategori" className={labelCls}>{c.fCategory}</label>
            <input id="draft-kategori" data-testid="draft-kategori" className={fieldCls} list="kategori-saran" value={draftForm.kategori} disabled={busy}
              onChange={(e) => setDraftForm({ ...draftForm, kategori: e.target.value })} />
            <datalist id="kategori-saran">
              {CATEGORIES.map((kat) => <option key={kat} value={kat} />)}
            </datalist>
          </div>
          <div className="col-span-2">
            <label htmlFor="draft-deskripsi" className={labelCls}>{c.fDesc}</label>
            <input id="draft-deskripsi" data-testid="draft-deskripsi" className={fieldCls} value={draftForm.deskripsi} disabled={busy}
              placeholder={c.descHint}
              onChange={(e) => setDraftForm({ ...draftForm, deskripsi: e.target.value })} />
          </div>
          </div>
        {draft.checks.length > 0 && (
          <div className="mt-3 rounded-xl bg-[#f4f1ea] px-3 py-2.5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#0f172a]/55">{c.checksTitle}</p>
            <ul className="mt-1.5 space-y-1">
              {draft.checks.map((chk, i) => (
                <li key={i} className="flex items-start gap-1.5 text-[13px] leading-relaxed text-[#0f172a]/80">
                  <span className="break-words">{chk}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        </details>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <button type="button" data-testid="save-draft-button" onClick={onSaveDraft} disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0f766e] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#115e59] disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
            {busy ? c.saving : c.saveDraft}
          </button>
          {draft.status !== 'ready' && (
            <button type="button" data-testid="revise-draft-button" onClick={onReviseDraft} disabled={busy}
              className="inline-flex min-h-[44px] items-center rounded-full border border-[#0f766e] bg-white px-4 py-2.5 text-sm font-bold text-[#0f766e] transition-colors hover:bg-teal-50 disabled:opacity-50">
              {c.reviseDraft}
            </button>
          )}
          <button type="button" data-testid="cancel-draft-button" onClick={onCancelDraft} disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-bold text-[#0f172a]/70 transition-colors hover:text-red-700 disabled:opacity-50">
            <X size={15} aria-hidden="true" /> {c.cancel}
          </button>
        </div>
      </section>
    );
  };

  const renderQuoteCard = () => {
    if (!quote || !state) return null;
    const unitRaw = quote.satuan ?? catalog.find(item => item.id === quote.itemId)?.satuan ?? 'kotak';
    const unit = lang === 'id' ? unitRaw : enUnit(unitRaw);
    const needsFix = quote.status === 'needs_attention' && !quoteChanged;
    // Usulan perbaikan hanya dari data server aktual: jumlah minimum diminta
    // (atau jumlah diminta bila sudah memenuhi minimum) harus muat di hari itu.
    const neededQty = quote.meetsMinimum ? quote.qty : quote.minOrder;
    const altDays = needsFix
      ? state.production
        .filter(p => p.day !== quote.day && p.remaining >= neededQty)
        .sort((a, b) => b.remaining - a.remaining || state.production.indexOf(a) - state.production.indexOf(b))
      : [];
    const proposalDay = needsFix ? (quote.remaining >= neededQty ? quote.day : altDays[0]?.day ?? null) : null;
    const stockOkForProposal = neededQty === quote.qty ? quote.stockOk !== false : quote.minQtyStockOk !== false;
    const proposal = proposalDay && stockOkForProposal ? { qty: neededQty, day: proposalDay, total: quote.harga * neededQty } : null;
    const stockShort = needsFix && quote.meetsMinimum && quote.fits && quote.stockOk === false;
    const issue = !needsFix ? null
      : !quote.meetsMinimum
        ? (proposal && proposal.day === quote.day
          ? c.qTooSmall(quote.qty, unit, quote.minOrder, quote.minOrder - quote.qty)
          : proposal
            ? c.qTooSmallAlt(locDayText(lang, quote.day), quote.remaining, unit, quote.minOrder)
            : c.qTooSmallNone(quote.qty, unit, quote.minOrder))
        : stockShort
          ? c.qStockShort(quote.qty, unit, quote.nama)
          : (proposal
            ? c.qNoFit(locDayText(lang, quote.day), quote.remaining, unit, quote.qty)
            : c.qNoFitNone(locDayText(lang, quote.day), quote.remaining, unit, quote.qty));
    const altMenu = needsFix && quote.altItemId && quote.altNama && quote.altTotal !== null
      ? { itemId: quote.altItemId, nama: quote.altNama, total: quote.altTotal }
      : null;
    // Tombol setuju draf hanya bila ada opsi valid di draf (naik minimum / menu lain / pindah hari).
    const canApproveOffer = Boolean(proposal || altMenu || altDays.length > 0);
    const stockRow = (() => {
      const rows = quote.stockRows ?? [];
      let best: (typeof rows)[number] | null = null;
      let bestRatio = Infinity;
      for (const r of rows) {
        const ratio = r.available === null ? -1 : r.required > 0 ? r.available / r.required : Infinity;
        if (ratio < bestRatio) { bestRatio = ratio; best = r; }
      }
      return best;
    })();
    const cancelButton = (
      <button type="button" data-testid="cancel-quote-button" onClick={onCancelQuote} disabled={busy}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-bold text-[#0f172a]/70 transition-colors hover:text-red-700 disabled:opacity-50">
        <X size={15} aria-hidden="true" /> {c.cancel}
      </button>
    );
    return (
      <section ref={quoteCardRef} aria-labelledby="penawaran-title" className="scroll-mt-2 min-w-0 rounded-2xl border-2 border-[#d97706] bg-white p-3.5 shadow-[0_8px_24px_rgba(217,119,6,0.10)] sm:p-4" data-testid="quote-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="penawaran-title" className="text-base font-bold text-[#0f172a]">{c.quoteTitle}</h3>
          {quote.status === 'approved' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-1 text-[11px] font-bold text-[#0f766e]">
              <Check size={13} aria-hidden="true" /> {lang === 'id' ? 'Draf disetujui admin' : 'Draft approved by admin'}
            </span>
          )}
        </div>
        {issue && (
          <p role="alert" data-testid="quote-issue" className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm leading-relaxed text-amber-950">
            {issue}
          </p>
        )}
        {quote.status !== 'approved' && <p className="mt-1 break-words text-sm text-[#0f172a]/70">{c.qProduct}: <strong className="text-[#0f172a]">{quote.nama}</strong></p>}
        {quote.status !== 'approved' && <dl className="mt-2 space-y-1 text-sm text-[#0f172a]/80">
          <div className="flex min-w-0 justify-between gap-3"><dt className="min-w-0 break-words">{c.qUnitPrice}</dt><dd className="shrink-0 font-bold text-[#0f172a]">{formatRupiah(quote.harga)}</dd></div>
          {!quoteChanged && <div className="flex min-w-0 justify-between gap-3"><dt className="min-w-0 break-words">{c.qCapacity(locDayText(lang, quote.day), quote.remaining, quote.capacity)}</dt><dd className="shrink-0 whitespace-nowrap font-semibold">min. {quote.minOrder}</dd></div>}
          {!quoteChanged && quote.status === 'ready' && (
            <div className="flex min-w-0 items-baseline justify-between gap-3 border-t border-[#eef2f7] pt-2">
              <dt className="font-bold text-[#0f172a]">{c.qTotal}</dt>
              <dd className="shrink-0 text-lg font-bold text-[#0f766e]" data-testid="quote-total">{formatRupiah(quote.total)}</dd>
            </div>
          )}
        </dl>}
        {stockRow && !quoteChanged && quote.status !== 'approved' && (
          <p className="mt-1.5 text-[12px] font-semibold text-slate-600" data-testid="quote-stock-line">
            {c.stockLine(stockRow.label.replace(/\s—\s.*?(?=\s*\()/, ' ').replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+/g, ' ').trim(), stockRow.available === null ? '?' : stockRow.available.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US'), stockRow.unit, stockRow.required, stockRow.enough)}
          </p>
        )}
        {quote.status !== 'approved' && !quoteChanged && (
          <div className="mt-2" data-testid="quote-draft-preview-wrap">
            <p className="text-sm font-semibold text-[#0f172a]">{c.draftPreviewLabel}</p>
            <pre data-testid="quote-draft-preview" className="mt-1.5 max-h-[80px] max-w-full overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-[#e7e2d9] bg-[#fbfaf7] px-3 py-2.5 font-sans text-[13px] leading-relaxed text-[#0f172a] sm:max-h-[154px]">{quote.waText}</pre>
          </div>
        )}
        {quote.status !== 'approved' && quoteChanged && (
          <p className="mt-3 text-[13px] text-[#0f172a]/65">{c.quoteReadyNote}</p>
        )}
        {quote.status === 'ready' && !quoteChanged && (
          <>
            <p className="mt-3 hidden text-[13px] leading-relaxed text-[#0f172a]/70 sm:block">{c.approveHelper}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button type="button" data-testid="approve-quote-button" onClick={onApproveQuote} disabled={busy}
                className="inline-flex min-h-[44px] w-full max-w-full items-center justify-center gap-2 rounded-full bg-[#b45309] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-[#92400e] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
                <Check size={18} aria-hidden="true" /> {c.approveQuote}
              </button>
              {cancelButton}
            </div>
          </>
        )}
        {quote.status === 'needs_attention' && !quoteChanged && !quote.meetsMinimum && canApproveOffer && (
          <>
            <p className="mt-3 hidden text-[13px] leading-relaxed text-[#0f172a]/70 sm:block">{c.approveOfferHelper}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button type="button" data-testid="approve-quote-button" onClick={onApproveQuote} disabled={busy}
                className="inline-flex min-h-[44px] w-full max-w-full items-center justify-center gap-2 rounded-full bg-[#b45309] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-[#92400e] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
                <Check size={18} aria-hidden="true" /> {c.approveOffer}
              </button>
              {cancelButton}
            </div>
          </>
        )}
        {quote.status === 'needs_attention' && !quoteChanged && (quote.meetsMinimum || !canApproveOffer) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">{cancelButton}</div>
        )}
        {quote.status !== 'approved' && quoteChanged && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button type="button" data-testid="update-quote-button" onClick={onUpdateQuote} disabled={busy}
              className="inline-flex min-h-[44px] items-center rounded-full border border-[#d97706] bg-white px-4 py-2.5 text-sm font-bold text-[#92400e] transition-colors hover:bg-amber-50 disabled:opacity-50">
              {c.updateQuote}
            </button>
            {cancelButton}
          </div>
        )}
        {quote.status !== 'approved' && (
          <details className="mt-3 border-t border-[#eef2f7] pt-2" data-testid="quote-edit-details">
            <summary className="inline-flex min-h-[40px] cursor-pointer items-center break-words text-[13px] font-bold text-[#92400e]">{c.editDisclosureTitle}</summary>
        {proposal && (
          <div className="mt-3" data-testid="quote-proposal">
            <button type="button" data-testid="quote-proposal-button" onClick={() => onApplyProposal(proposal.qty, proposal.day)} disabled={busy}
              className="inline-flex min-h-[44px] w-full max-w-full items-center justify-center gap-2 rounded-full bg-[#b45309] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#92400e] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
              <Check size={16} aria-hidden="true" />
              {quote.meetsMinimum ? c.moveToDay(locDayText(lang, proposal.day)) : proposal.day === quote.day ? `${c.changeToQty(proposal.qty, unit)} — ${lang === 'id' ? 'bila pelanggan setuju' : 'only if the customer agrees'}` : `${c.changeToQty(proposal.qty, unit)} · ${locDayText(lang, proposal.day)}`}
            </button>
            <p className="mt-1.5 min-w-0 break-words text-[13px] font-semibold text-[#92400e]">{c.proposalDetail(proposal.qty, unit, locDayText(lang, proposal.day), formatRupiah(proposal.total))}</p>
          </div>
        )}
        {altMenu && (
          <div className="mt-2" data-testid="quote-alt">
            <button type="button" data-testid="quote-alt-button" onClick={() => onApplyProposal(quote.qty, quote.day, altMenu.itemId)} disabled={busy}
              className="inline-flex min-h-[44px] w-full max-w-full items-center justify-center gap-2 rounded-full border border-[#0f766e] bg-white px-5 py-2.5 text-sm font-bold text-[#0f766e] transition-colors hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
              <Check size={16} aria-hidden="true" />
              {c.altMenuButton(quote.qty, unit)}: {altMenu.nama}
            </button>
            <p className="mt-1.5 min-w-0 break-words text-[13px] font-semibold text-[#0f766e]">{c.proposalDetail(quote.qty, unit, locDayText(lang, quote.day), formatRupiah(altMenu.total))}</p>
          </div>
        )}
        {needsFix && (
          <div className="mt-2">
            <button type="button" data-testid="quote-ask-button" onClick={onAskCustomer} disabled={busy}
              className="inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-full border border-[#d8dee9] bg-white px-4 py-2 text-sm font-bold text-[#0f172a]/80 transition-colors hover:border-[#0f766e] hover:text-[#0f766e] disabled:opacity-50">
              <MessageCircle size={15} aria-hidden="true" /> {c.askCustomerButton}
            </button>
          </div>
        )}
        {needsFix && <p className="mt-3 text-xs font-semibold text-slate-600">{c.manualEdit}</p>}
        <div className="mt-2 grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="quote-qty" className={labelCls}>{c.qQty}</label>
            <input id="quote-qty" data-testid="quote-qty" inputMode="numeric" className={fieldCls} value={quoteQty} disabled={busy}
              onChange={(e) => setQuoteQty(e.target.value)} />
          </div>
          <div>
            <label htmlFor="quote-day" className={labelCls}>{c.qDay}</label>
            <select id="quote-day" data-testid="quote-day" className={fieldCls} value={quoteDay} disabled={busy}
              onChange={(e) => setQuoteDay(e.target.value)}>
              {state.production.map((p) => <option key={p.day} value={p.day}>{locDayText(lang, p.day)}</option>)}
            </select>
          </div>
        </div>
          </details>
        )}
        {quote.status === 'approved' && (
          <div className="mt-3 min-w-0 rounded-xl border border-teal-200 bg-teal-50 p-3" data-testid="quote-downloads">
            <p className="break-words text-sm font-semibold text-teal-900">{c.waPreviewLabel}</p>
            <pre data-testid="quote-wa-preview" className="mt-1.5 max-w-full whitespace-pre-wrap break-words rounded-xl border border-teal-200 bg-white px-3 py-2.5 font-sans text-[13px] leading-relaxed text-[#0f172a]">{quote.waText}</pre>
            <a href={quoteWaLink(quote.waText)} target="_blank" rel="noreferrer" data-testid="quote-wa-link"
              className="mt-2.5 inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-full bg-[#0f766e] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#115e59]">
              <MessageCircle size={16} aria-hidden="true" /> {c.waOpen}
            </a>
            <p className="mt-1.5 text-xs leading-relaxed text-teal-950/80">{c.waOpenNote}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <a href={quoteDownloadUrl(state.sessionId, 'md')} data-testid="quote-download-md"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#0f766e] bg-white px-3 py-1.5 text-xs font-bold text-[#0f766e] hover:bg-teal-50">
                <Download size={13} aria-hidden="true" /> {c.downloadMd}
              </a>
              <a href={quoteDownloadUrl(state.sessionId, 'csv')} data-testid="quote-download-csv"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#0f766e] bg-white px-3 py-1.5 text-xs font-bold text-[#0f766e] hover:bg-teal-50">
                <Download size={13} aria-hidden="true" /> {c.downloadCsv}
              </a>
            </div>
          </div>
        )}
      </section>
    );
  };

  const renderCaseCards = () => (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 py-3 sm:px-5 sm:py-4 [@media(max-height:700px)]:py-2.5" data-testid="cases-panel">
      <p className="text-sm leading-relaxed text-[#0f172a]/70 [@media(max-height:700px)]:hidden">
        {lang === 'id'
          ? 'Pilih pekerjaan untuk mulai. Ketuk satu kartu, lalu ikuti draf yang disiapkan Kuon di chat. Anda bisa pindah kapan saja dan melanjutkan draf saat kembali.'
          : 'Pick a job to start. Tap a card, then follow the draft Kuon prepares in chat. Switch anytime and continue your draft when you return.'}
      </p>
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 [@media(max-height:700px)]:mt-2 [@media(max-height:700px)]:gap-2">
        {(state?.cases ?? []).map((cs) => {
          const Icon = CASE_ICONS[cs.id];
          return (
            <li key={cs.id}>
              <button type="button" data-testid={`case-card-${cs.id}`} onClick={() => selectContext(cs.id)} disabled={busy}
                className="flex min-h-[56px] w-full min-w-0 items-start gap-3 rounded-2xl border border-[#e7e2d9] bg-white p-3.5 text-left transition-colors hover:border-[#0f766e] hover:bg-teal-50/50 disabled:opacity-50 [@media(max-height:700px)]:p-2.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fdf3e3] text-[#b45309] [@media(max-height:700px)]:h-8 [@media(max-height:700px)]:w-8" aria-hidden="true"><Icon size={20} /></span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-bold text-[#0f172a]">{cs.title[lang]}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-[#0f172a]/65 [@media(max-height:700px)]:truncate">{cs.fact[lang]}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs leading-relaxed text-[#0f172a]/55 [@media(max-height:700px)]:mt-2 [@media(max-height:700px)]:hidden">
        {lang === 'id' ? 'Setiap kartu membuka contoh pesan pelanggan atau staf. Kuon mengecek data contoh dan menyiapkan draf; admin yang memeriksa, menyetujui, dan mengirim.' : 'Each card opens a sample customer or staff message. Kuon checks the sample data and prepares a draft; the admin reviews, approves, and sends.'}
      </p>
      <button type="button" onClick={onShowOtherCases}
        className="mx-auto mt-2 inline-flex min-h-[44px] items-center text-sm font-semibold text-[#0f766e] underline underline-offset-2">
        {lang === 'id' ? 'Pakai data sendiri & kasus lanjutan ↓' : 'Use your own data & advanced cases ↓'}
      </button>
    </div>
  );

  // Strip berkas hanya dirender sekali di kolom chat — mudah ditemukan setelah persetujuan di semua ukuran layar.
  const renderArtifactStrip = () => {
    const art = state?.lastArtifact;
    if (!art || !state) return null;
    const copied = copiedKey === `artifact-${art.kind}`;
    const copyArtifact = async () => {
      const text = art.text && art.text.trim() !== '' ? art.text : await fetch(chatArtifactUrl(state.sessionId, art.kind)).then((r) => r.text()).catch(() => '');
      if (text) void copyText(text, `artifact-${art.kind}`);
    };
    return (
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-3.5 py-2.5" data-testid="chat-artifact-strip">
        <p className="min-w-0 text-sm font-semibold text-teal-950">{art.label}</p>
        <span className="flex shrink-0 items-center gap-1.5">
          <button type="button" data-testid="chat-artifact-copy" onClick={() => void copyArtifact()} disabled={busy}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#0f766e] bg-white px-3 py-1.5 text-xs font-bold text-[#0f766e] hover:bg-teal-50 disabled:opacity-50">
            {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
            {copied ? (lang === 'id' ? 'Tersalin' : 'Copied') : (lang === 'id' ? 'Salin' : 'Copy')}
          </button>
          <a href={chatArtifactUrl(state.sessionId, art.kind)} data-testid="chat-artifact-download"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#0f766e] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#115e59]">
            <Download size={13} aria-hidden="true" /> {lang === 'id' ? 'Unduh' : 'Download'}
          </a>
        </span>
      </div>
    );
  };

  const renderPanel = () => {
    if (context === 'all') return renderCaseCards();
    if (context === 'chat-katering') {
      return (
        <AgenticKateringPanel
          state={state}
          catalog={catalog}
          visibleCatalog={visibleCatalog}
          newCount={newCount}
          lang={lang}
          busy={busy}
          query={query}
          onQueryChange={(value) => setQuery(value)}
          catalogPanelRef={catalogPanelRef}
          onShowOtherCases={onShowOtherCases}
          copy={{
            demoLabel: c.demoLabel,
            itemsCount: c.itemsCount,
            newInSession: c.newInSession,
            searchLabel: c.searchLabel,
            catalogSearch: c.catalogSearch,
            newBadge: c.newBadge,
            minLabel: c.minLabel,
          }}
          onSendText={sendText}
        />
      );
    }
    return (
      <AgenticBackOfficeCanvas
        state={state}
        context={context}
        lang={lang}
        busy={busy}
        assistantName={c.assistantName}
        onSendText={sendText}
      />
    );
  };

  const renderRecommendations = (inline: boolean) => {
    const recs = state?.recommendations ?? [];
    if (!state || recs.length === 0) return null;
    const isWelcome = messages.length <= 1;
    const heading = lang === 'id'
      ? (isWelcome ? 'Contoh pekerjaan — ketuk untuk mulai' : 'Langkah berikutnya')
      : (isWelcome ? 'Sample jobs — tap to start' : 'Next steps');
    const ariaLabel = lang === 'id' ? 'Rekomendasi dari data contoh' : 'Recommendations from sample data';
    if (inline) {
      return (
        <div className="mt-4 flex min-w-0 flex-col gap-2" data-testid="chat-recommendations" aria-label={ariaLabel}>
          <p className="text-xs font-bold text-slate-600">{heading}</p>
          {recs.map((r2, i) => (
            <button key={r2.id} type="button" data-testid="chat-recommendation" onClick={() => onRecommendation(r2.actionId)} disabled={busy}
              className={`flex min-h-[44px] w-full min-w-0 max-w-full flex-col justify-center rounded-xl border px-3 py-2 text-left transition-colors disabled:opacity-50 ${i === 0 ? 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800' : 'border-teal-700/30 bg-white text-teal-800 hover:bg-teal-50'}`}>
              <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-bold"><Sparkles size={13} className="shrink-0" aria-hidden="true" /><span className="min-w-0 break-words">{r2.label}</span></span>
              {r2.detail && <span className={`mt-0.5 line-clamp-1 pl-[19px] text-xs leading-snug lg:line-clamp-2 ${i === 0 ? 'text-teal-50' : 'text-slate-600'}`}>{r2.detail}</span>}
            </button>
          ))}
        </div>
      );
    }
    return (
      <div className="min-w-0 border-t border-[#e7e2d9] bg-[#fbfaf7] px-3.5 py-2 sm:px-4 lg:max-h-[31%] lg:overflow-y-auto lg:border-t-0 lg:bg-transparent lg:py-0 lg:pb-2" data-testid="chat-recommendations" aria-label={ariaLabel}>
        <p className="sr-only text-xs font-bold text-slate-600 lg:not-sr-only lg:mb-1.5">{heading}</p>
        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 lg:flex-wrap lg:overflow-x-visible lg:pb-0">
          {recs.map((r2, i) => (
            <button key={r2.id} type="button" data-testid="chat-recommendation" onClick={() => onRecommendation(r2.actionId)} disabled={busy}
              className={`flex min-h-[40px] max-w-[85vw] shrink-0 flex-col justify-center rounded-full border px-3 py-2 text-left transition-colors disabled:opacity-50 lg:min-h-11 lg:w-full lg:max-w-full lg:rounded-xl ${i === 0 && isWelcome ? 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800' : 'border-teal-700/30 bg-white text-teal-800 hover:bg-teal-50'}`}>
              <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-bold"><Sparkles size={13} className="shrink-0" aria-hidden="true" /><span className="max-w-[62vw] truncate lg:max-w-none lg:whitespace-normal lg:break-words">{r2.label}</span></span>
              {r2.detail && <span className="mt-0.5 hidden pl-[19px] text-xs leading-snug text-slate-600 lg:block lg:line-clamp-2">{r2.detail}</span>}
            </button>
          ))}
        </div>
      </div>
    );
  };

  if (loading && !state) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center border-b border-[#e7e2d9] bg-white px-4 sm:rounded-3xl sm:border sm:shadow-[0_16px_48px_rgba(15,23,42,0.08)]" role="status">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#0f172a]/70">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" /> {c.loading}
        </p>
      </div>
    );
  }

  if (serverOff && !state) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center border-b border-amber-300 bg-amber-50 p-4 sm:rounded-3xl sm:border sm:p-6 sm:shadow-[0_16px_48px_rgba(15,23,42,0.08)]" role="alert">
        <div className="w-full min-w-0 max-w-md text-center">
          <AlertTriangle size={28} className="mx-auto text-amber-700" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-amber-950">{c.serverOffTitle}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-amber-950/85">{IS_PROD ? c.serverOffBodyProd : c.serverOffBody}</p>
          {!IS_PROD && <code className="mt-3 block max-w-full overflow-x-auto whitespace-nowrap rounded-lg bg-white px-3 py-2 font-mono text-[13px] text-[#0f172a]">{SERVER_CMD}</code>}
          <button type="button" onClick={() => void init(true)} className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-[#0f766e] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#115e59]">
            {c.retry}
          </button>
        </div>
      </div>
    );
  }

  const visibleModeCases = (workspaceMode === 'back-office' ? BACK_OFFICE_CASES : ADMIN_CHAT_CASES)
    .map((id) => state?.cases?.find((cs) => cs.id === id))
    .filter((cs): cs is NonNullable<typeof cs> => Boolean(cs));
  const auditCount = state?.auditLog?.length ?? 0;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-none border-x-0 border-t-0 border-b border-[#e7e2d9] bg-white shadow-none sm:rounded-3xl sm:border sm:shadow-[0_16px_48px_rgba(15,23,42,0.08)]" data-testid="chat-workspace">
      {/* Toolbar Dual-Mode Workspace (Back-Office & Dokumen vs Admin Chat & CS) */}
      <div className="border-b border-[#e7e2d9] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef2f7] px-3 py-2 sm:px-4">
          <div className="inline-flex min-w-0 rounded-full border border-[#e7e2d9] bg-[#fbfaf7] p-0.5" role="tablist" aria-label={lang === 'id' ? 'Mode ruang kerja' : 'Workspace mode'}>
            <button
              type="button"
              role="tab"
              aria-selected={workspaceMode === 'back-office'}
              data-testid="mode-back-office"
              disabled={busy}
              onClick={() => switchMode('back-office')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-colors disabled:opacity-50 ${workspaceMode === 'back-office' ? 'bg-[#0f172a] text-white shadow-sm' : 'text-[#0f172a]/70 hover:text-[#0f766e]'}`}
            >
              <Building2 size={13} aria-hidden="true" />
              <span>{lang === 'id' ? 'Back-Office & Dokumen' : 'Back-Office & Docs'}</span>
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${workspaceMode === 'back-office' ? 'bg-white/20 text-white' : 'bg-[#e7e2d9] text-[#0f172a]/75'}`}>
                {BACK_OFFICE_CASES.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workspaceMode === 'admin-chat'}
              data-testid="mode-admin-chat"
              disabled={busy}
              onClick={() => switchMode('admin-chat')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-colors disabled:opacity-50 ${workspaceMode === 'admin-chat' ? 'bg-[#0f172a] text-white shadow-sm' : 'text-[#0f172a]/70 hover:text-[#0f766e]'}`}
            >
              <MessageSquare size={13} aria-hidden="true" />
              <span>{lang === 'id' ? 'Admin Chat & CS' : 'Customer Chat & CS'}</span>
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${workspaceMode === 'admin-chat' ? 'bg-white/20 text-white' : 'bg-[#e7e2d9] text-[#0f172a]/75'}`}>
                {ADMIN_CHAT_CASES.length}
              </span>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              data-testid="toolbar-upload-csv"
              onClick={onShowOtherCases}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#d8dee9] bg-white px-3 py-1 text-xs font-bold text-[#0f766e] transition-colors hover:border-[#0f766e] hover:bg-teal-50"
            >
              <Upload size={13} aria-hidden="true" />
              <span className="hidden sm:inline">{lang === 'id' ? 'Pakai CSV sendiri' : 'Use own CSV'}</span>
              <span className="sm:hidden">CSV</span>
            </button>
            {confirmReset ? (
              <span className="flex shrink-0 items-center gap-1 text-xs font-bold">
                <button type="button" data-testid="reset-confirm-button" onClick={onReset} disabled={busy} className="inline-flex min-h-[36px] items-center rounded-full bg-red-700 px-2.5 py-1 text-white disabled:opacity-50">{c.yes}</button>
                <button type="button" onClick={() => setConfirmReset(false)} className="inline-flex min-h-[36px] items-center rounded-full border border-[#cbd5e1] bg-white px-2.5 py-1 text-[#0f172a]">{c.no}</button>
              </span>
            ) : (
              <button type="button" aria-label={c.reset} data-testid="chat-reset-button" onClick={() => setConfirmReset(true)} disabled={busy}
                className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#d8dee9] bg-white px-2.5 py-1 text-xs font-bold text-[#0f172a]/75 transition-colors hover:border-[#0f766e] hover:text-[#0f766e] disabled:opacity-50 sm:px-3">
                <RotateCcw size={13} aria-hidden="true" /> <span className="hidden sm:inline">{c.reset}</span>
              </button>
            )}
          </div>
        </div>

        <div className="relative">
          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto px-3 py-1.5 sm:px-4 lg:flex-wrap lg:overflow-x-visible" data-testid="context-chips" aria-label={lang === 'id' ? 'Pilih kasus bisnis' : 'Choose a business case'}>
            {visibleModeCases.map((cs) => {
              const Icon = CASE_ICONS[cs.id];
              const shortLabel = CASE_SHORT_LABELS[cs.id]?.[lang] ?? cs.title[lang];
              return (
                <button key={cs.id} type="button" data-testid={`context-chip-${cs.id}`} aria-pressed={context === cs.id} onClick={() => selectContext(cs.id)} disabled={busy}
                  aria-label={cs.title[lang]}
                  className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold transition-colors disabled:opacity-50 ${context === cs.id ? 'bg-[#0f766e] text-white' : 'border border-[#e7e2d9] bg-[#fbfaf7] text-[#0f172a]/80 hover:border-[#0f766e] hover:bg-teal-50 hover:text-[#0f766e]'}`}>
                  <Icon size={13} aria-hidden="true" />
                  <span>{shortLabel}</span>
                </button>
              );
            })}
          </div>
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent lg:hidden" />
        </div>
      </div>

      {/* Tab mobile: menyesuaikan mode aktif */}
      <div className="grid grid-cols-2 border-b border-[#e7e2d9] bg-[#fbfaf7] lg:hidden" role="tablist" aria-label={`${c.chatTab} / ${panelTabLabel}`}>
        {workspaceMode === 'back-office' ? (
          <>
            <button type="button" role="tab" aria-selected={mobileTab === 'catalog'} data-testid="mobile-tab-catalog"
              onClick={() => setMobileTab('catalog')}
              className={`inline-flex min-h-[44px] items-center justify-center px-4 py-2 text-sm font-bold ${mobileTab === 'catalog' ? 'bg-white text-[#0f766e] shadow-[inset_0_-2px_0_#0f766e]' : 'text-[#0f172a]/65'}`}>
              {lang === 'id' ? 'Data & Audit' : 'Data & Audit'}
            </button>
            <button type="button" role="tab" aria-selected={mobileTab === 'chat'} data-testid="mobile-tab-chat"
              onClick={() => setMobileTab('chat')}
              className={`inline-flex min-h-[44px] items-center justify-center px-4 py-2 text-sm font-bold ${mobileTab === 'chat' ? 'bg-white text-[#0f766e] shadow-[inset_0_-2px_0_#0f766e]' : 'text-[#0f172a]/65'}`}>
              Kuon Copilot
            </button>
          </>
        ) : (
          <>
            <button type="button" role="tab" aria-selected={mobileTab === 'chat'} data-testid="mobile-tab-chat"
              onClick={() => setMobileTab('chat')}
              className={`inline-flex min-h-[44px] items-center justify-center px-4 py-2 text-sm font-bold ${mobileTab === 'chat' ? 'bg-white text-[#0f766e] shadow-[inset_0_-2px_0_#0f766e]' : 'text-[#0f172a]/65'}`}>
              {c.chatTab}
            </button>
            <button type="button" role="tab" aria-selected={mobileTab === 'catalog'} data-testid="mobile-tab-catalog"
              onClick={() => setMobileTab('catalog')}
              className={`inline-flex min-h-[44px] items-center justify-center px-4 py-2 text-sm font-bold ${mobileTab === 'catalog' ? 'bg-white text-[#0f766e] shadow-[inset_0_-2px_0_#0f766e]' : 'text-[#0f172a]/65'}`}>
              {panelTabLabel}
            </button>
          </>
        )}
      </div>

      <div className={`grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] ${workspaceMode === 'back-office' ? 'lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_430px]' : 'lg:grid-cols-[430px_minmax(0,1fr)] xl:grid-cols-[470px_minmax(0,1fr)]'}`}>
        {/* Kolom asisten: di KANAN pada mode Back-Office, di KIRI pada mode Admin Chat */}
        <section
          aria-label={workspaceMode === 'back-office' ? 'Kuon Copilot' : c.assistantName}
          className={`min-h-0 min-w-0 flex-col border-[#e7e2d9] bg-[#fbfaf7] lg:flex ${workspaceMode === 'back-office' ? 'lg:order-2 lg:border-l' : 'lg:order-1 lg:border-r'} ${mobileTab === 'chat' ? 'flex' : 'hidden'}`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#e7e2d9] bg-white px-3 py-2 sm:px-4 sm:py-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0f766e] text-white" aria-hidden="true">
                <Bot size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold leading-tight text-[#0f172a]">
                  {workspaceMode === 'back-office' ? 'Kuon Copilot' : (state?.contextMeta?.title[lang] ?? c.assistantName)}
                </p>
                <p className="truncate text-[11px] leading-tight text-[#0f172a]/65">
                  {context === 'all' ? state?.contextMeta?.greeting[lang] : state?.cases?.find(cs => cs.id === context)?.fact[lang]}
                </p>
              </div>
            </div>
          </div>

          <div ref={messagesRef} className="min-h-0 min-w-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3 sm:space-y-3 sm:px-4 sm:py-4 [@media(max-height:700px)]:space-y-2 [@media(max-height:700px)]:py-2.5" data-testid="chat-messages" aria-live="polite">
            {messages.map((msg, idx) => (
              <Fragment key={msg.id}>
                {renderMessage(msg, idx)}
                {context === 'chat-katering' && quote?.messageId === msg.id && renderQuoteCard()}
              </Fragment>
            ))}
            {renderPendingCard()}
            {context === 'chat-katering' && renderDraftCard()}
            {context === 'chat-katering' && quote && !messages.some(msg => msg.id === quote.messageId) && renderQuoteCard()}
            {state?.lastArtifact && !state.pendingApproval && renderArtifactStrip()}
            {messages.length <= 1 && renderRecommendations(true)}
            {pendingUserText !== null && (
              <div className="flex justify-end" data-testid="optimistic-user-message">
                <p className="min-w-0 max-w-[86%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-[#0f766e] px-3.5 py-2.5 text-[15px] leading-relaxed text-white shadow-sm [@media(max-height:700px)]:py-2 [@media(max-height:700px)]:text-[13.5px] [@media(max-height:700px)]:leading-snug">
                  {pendingUserText}
                </p>
              </div>
            )}
            {streamingText !== '' && (
              <div className="flex items-start gap-2.5" data-testid="streaming-assistant-message">
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0f766e] text-white" aria-hidden="true">
                  <Bot size={16} />
                </span>
                <div className="min-w-0 max-w-[92%] flex-1 rounded-2xl rounded-tl-md border border-[#e7e2d9] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
                  <AgenticMessageText text={streamingText} streaming />
                </div>
              </div>
            )}
            {busy && (
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#0f172a]/60" role="status">
                <Loader2 size={15} className="animate-spin" aria-hidden="true" /> {busyStatusText}
              </p>
            )}
          </div>

          {notice && (
            <p role="status" className="mx-3.5 mb-2 break-words rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-950 sm:mx-4">
              {notice}
            </p>
          )}

          {messages.length > 1 && renderRecommendations(false)}
          {state && (state.recommendations?.length ?? 0) === 0 && suggestions.length > 0 && (
            <div className="no-scrollbar flex max-w-full flex-nowrap gap-1.5 overflow-x-auto px-3.5 py-2 sm:px-4 lg:max-h-[36%] lg:flex-wrap lg:overflow-x-visible lg:overflow-y-auto lg:pb-3" data-testid="chat-suggestions" aria-label={lang === 'id' ? 'Pilihan berikutnya' : 'Next choices'}>
              {suggestions.map((sug) => (
                <button key={sug} type="button" data-testid="chat-suggestion" onClick={() => sendText(sug)} disabled={busy}
                  className="inline-flex min-h-[40px] max-w-[85vw] shrink-0 items-center gap-1.5 rounded-full border border-teal-700/30 bg-white px-3 py-2 text-left text-[13px] font-semibold text-teal-800 transition-colors hover:bg-teal-50 disabled:opacity-50 lg:max-w-full lg:rounded-2xl">
                  <Sparkles size={13} className="shrink-0" aria-hidden="true" /> <span className="max-w-[62vw] truncate lg:max-w-none lg:whitespace-normal lg:break-words">{sug}</span>
                </button>
              ))}
            </div>
          )}

          <form onSubmit={onSubmit} className="shrink-0 border-t border-[#e7e2d9] bg-white px-3.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2.5 sm:px-4 sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]" data-testid="chat-composer">
            <div className="flex items-center gap-2">
              <label htmlFor="chat-input" className="sr-only">{c.composerLabel}</label>
              <input
                id="chat-input"
                ref={composerRef}
                data-testid="chat-input"
                className="min-h-[44px] min-w-0 flex-1 rounded-full border border-[#d8dee9] bg-[#fbfaf7] px-4 py-2.5 text-base text-[#0f172a] placeholder:text-[#64748b] sm:text-sm"
                value={input}
                disabled={busy}
                placeholder={c.composerPlaceholder}
                onChange={(e) => setInput(e.target.value)}
              />
              <button type="submit" data-testid="chat-send-button" disabled={busy || input.trim() === ''}
                aria-label={c.send}
                className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-[#0f766e] text-white transition-colors hover:bg-[#115e59] disabled:cursor-not-allowed disabled:opacity-40">
                {busy ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <ArrowUp size={18} aria-hidden="true" />}
              </button>
            </div>
            <p className="mt-1.5 hidden text-[11px] leading-relaxed text-slate-600 sm:block [@media(max-height:700px)]:hidden">{c.sessionNote}</p>
          </form>
        </section>

        {/* Kanvas Bisnis / Panel Live + Tab Audit Log */}
        <section
          aria-label={panelTabLabel}
          className={`min-h-0 min-w-0 flex-col bg-white lg:flex ${workspaceMode === 'back-office' ? 'lg:order-1' : 'lg:order-2'} ${mobileTab === 'catalog' ? 'flex' : 'hidden'}`}
          data-testid="side-panel"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#e7e2d9] bg-[#fbfaf7] px-3 py-1.5 sm:px-5" role="tablist" aria-label={lang === 'id' ? 'Tampilan kanvas' : 'Canvas view'}>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                role="tab"
                aria-selected={canvasTab === 'data'}
                data-testid="canvas-tab-data"
                onClick={() => setCanvasTab('data')}
                className={`inline-flex min-h-[34px] items-center rounded-full px-3 py-1 text-xs font-bold transition-colors ${canvasTab === 'data' ? 'bg-white text-[#0f766e] shadow-sm ring-1 ring-[#e7e2d9]' : 'text-[#0f172a]/65 hover:text-[#0f172a]'}`}
              >
                {workspaceMode === 'back-office'
                  ? (lang === 'id' ? 'Data & Temuan' : 'Data & Findings')
                  : (lang === 'id' ? 'Data Live' : 'Live Data')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={canvasTab === 'audit'}
                data-testid="canvas-tab-audit"
                onClick={() => setCanvasTab('audit')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-colors ${canvasTab === 'audit' ? 'bg-white text-[#0f766e] shadow-sm ring-1 ring-[#e7e2d9]' : 'text-[#0f172a]/65 hover:text-[#0f172a]'}`}
              >
                <History size={12} aria-hidden="true" />
                <span>Audit Log</span>
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${auditCount > 0 ? 'bg-teal-100 text-[#0f766e]' : 'bg-[#e7e2d9] text-[#0f172a]/70'}`}>
                  {auditCount}
                </span>
              </button>
            </div>
            <span className="hidden text-[11px] font-medium text-[#0f172a]/50 sm:inline">
              {workspaceMode === 'back-office'
                ? (lang === 'id' ? 'Klik baris untuk mengaudit lewat Kuon' : 'Click a row to audit with Kuon')
                : (lang === 'id' ? 'Data langsung sesi ini' : 'Live session data')}
            </span>
          </div>

          {canvasTab === 'audit'
            ? <AgenticAuditLogPanel auditLog={state?.auditLog ?? []} lang={lang} />
            : renderPanel()}
        </section>
      </div>
    </div>
  );
};

export default AgenticChatWorkspace;


