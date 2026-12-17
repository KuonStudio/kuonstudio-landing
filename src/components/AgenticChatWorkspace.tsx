import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle, ArrowUp, BarChart3, BookOpen, Bot, Building2, Calculator, Check, ChevronDown, ClipboardCheck, ClipboardList, Copy,
  Download, Factory, History, Landmark, Loader2, MessageCircle, MessageSquare, Receipt, RotateCcw, Scissors, ChefHat, ShoppingBag, Sparkles, Star, Truck, Upload, Wallet, X,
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
    assistantSub: 'Asisten untuk usaha Anda',
    catalogTab: 'Katalog',
    chatTab: 'Chat',
    reset: 'Mulai dari awal',
    resetConfirm: 'Mulai dari awal? Menu dan chat di sesi ini dihapus.',
    yes: 'Ya, mulai dari awal',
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
    draftTitle: 'Usulan menu baru',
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
    checksTitle: 'Hasil pengecekan menu',
    duplicateWarn: (d: string) => `Nama ini sudah ada: ${d}. Ganti nama sebelum bisa disimpan.`,
    quoteTitle: 'Rincian harga untuk pelanggan',
    quoteReadyNote: 'Tekan “Perbarui rincian” untuk memeriksa perubahan ini.',
    qTooSmall: (qty: number, u: string, min: number, added: number) => `Minimum menu ini ${min} ${u} — pelanggan minta ${qty} ${u}.`,
    qTooSmallAlt: (day: string, left: number, u: string, min: number) => `${day} tersisa ${left} ${u}, belum cukup untuk minimum ${min} ${u} hari itu.`,
    qTooSmallNone: (qty: number, u: string, min: number) => `Belum cukup: ${qty} ${u}. Minimum menu ini ${min} ${u}, dan tidak ada hari dengan sisa dapur sebesar itu.`,
    qNoFit: (day: string, left: number, u: string, qty: number) => `${day} tersisa ${left} ${u} — ${qty} ${u} tidak muat hari itu.`,
    qNoFitNone: (day: string, left: number, u: string, qty: number) => `${day} tersisa ${left} ${u} — ${qty} ${u} tidak muat hari itu. Belum ada hari lain yang cukup.`,
    qStockShort: (qty: number, u: string, nama: string) => `Stok bahan di data contoh kurang untuk ${qty} ${u} ${nama}. Menu ini tidak dijanjikan tersedia — pilih menu lain atau tanya pelanggan dulu.`,
    changeToQty: (qty: number, u: string) => `Ubah ke ${qty} ${u}`,
    moveToDay: (day: string) => `Pindah ke ${day}`,
    proposalDetail: (qty: number, u: string, day: string, total: string) => `${qty} ${u} untuk ${day} · Total ${total}`,
    manualEdit: 'Atau pilih jumlah dan hari lain',
    approveHelper: 'Tidak ada yang terkirim sebelum Anda setuju. Persetujuan Anda hanya menyiapkan usulan pesan WhatsApp ini — admin yang mengirimnya.',
    approveOfferHelper: 'Tidak ada yang terkirim sebelum Anda setuju. Persetujuan Anda hanya menyiapkan usulan balasan ini — admin yang mengirimnya.',
    stockLine: (label: string, avail: string, unit: string, required: number, enough: boolean) => `${label}: tersedia ${avail} ${unit}, butuh ${required} — ${enough ? 'cukup' : 'kurang'}.`,
    qProduct: 'Menu',
    qQty: 'Jumlah',
    qDay: 'Hari',
    qUnitPrice: 'Harga satuan',
    qTotal: 'Total',
    qCapacity: (day: string, left: number, cap: number) => `${day} · sisa dapur ${left} dari ${cap} kotak`,
    updateQuote: 'Perbarui rincian',
    approveQuote: 'Setujui & siapkan kirim',
    approveOffer: 'Setujui & siapkan kirim',
    draftPreviewLabel: 'Isi usulan balasan untuk pelanggan',
    editDisclosureTitle: 'Ubah jumlah, menu, atau hari dulu',
    altMenuButton: (qty: number, u: string) => `Tetap ${qty} ${u} — pakai menu lain`,
    askCustomerButton: 'Tanya pelanggan dulu',
    cancelQuote: 'Batalkan rincian',
    downloadMd: 'Unduh rincian (teks)',
    downloadCsv: 'Unduh file Excel/CSV',
    waPreviewLabel: 'Usulan pesan untuk pelanggan',
    waOpen: 'Buka usulan di WhatsApp',
    waOpenNote: 'Admin pilih penerima di WhatsApp, lalu tekan Kirim. Usulan ini belum terkirim dan bukan pesanan jadi.',
    serverOffTitle: 'Server demo belum menyala',
    serverOffBody: 'Ruang kerja ini membaca katalog langsung dari server demo di komputer ini. Jalankan perintah ini di terminal, lalu tekan “Coba lagi”:',
    serverOffBodyProd: 'Server demo Agentic Flow sedang tidak tersedia. Silakan coba lagi nanti — atau hubungi Kuon Studio bila Anda ingin melihat demo ini untuk bisnis Anda.',
    retry: 'Coba lagi',
    loading: 'Memuat ruang kerja…',
    sessionNote: 'Semua data hanya contoh · hasil hanya di sesi ini.',
  },
  en: {
    assistantName: 'Kuon · Business assistant',
    assistantSub: 'Assistant for your business',
    catalogTab: 'Catalog',
    chatTab: 'Chat',
    reset: 'Start over',
    resetConfirm: 'Start over? This session’s menu and chat will be cleared.',
    yes: 'Yes, start over',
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
    draftTitle: 'Proposed new menu',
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
    checksTitle: 'Menu check results',
    duplicateWarn: (d: string) => `This name already exists: ${d}. Rename it before saving.`,
    quoteTitle: 'Price breakdown for the customer',
    quoteReadyNote: 'Press “Update breakdown” to check your changes.',
    qTooSmall: (qty: number, u: string, min: number, added: number) => `This menu's minimum is ${min} ${u} — the customer asked for ${qty} ${u}.`,
    qTooSmallAlt: (day: string, left: number, u: string, min: number) => `${day} has ${left} ${u} left — not enough for the ${min} ${u} minimum that day.`,
    qTooSmallNone: (qty: number, u: string, min: number) => `Not enough yet: ${qty} ${u}. This menu's minimum is ${min} ${u}, and no day has that much kitchen capacity left.`,
    qNoFit: (day: string, left: number, u: string, qty: number) => `${day} has ${left} ${u} left — ${qty} ${u} does not fit that day.`,
    qNoFitNone: (day: string, left: number, u: string, qty: number) => `${day} has ${left} ${u} left — ${qty} ${u} does not fit that day. No other day fits either.`,
    qStockShort: (qty: number, u: string, nama: string) => `Sample ingredient stock is short for ${qty} ${u} of ${nama}. This menu is not promised as available — pick another menu or ask the customer first.`,
    changeToQty: (qty: number, u: string) => `Change to ${qty} ${u}`,
    moveToDay: (day: string) => `Move to ${day}`,
    proposalDetail: (qty: number, u: string, day: string, total: string) => `${qty} ${u} for ${day} · Total ${total}`,
    manualEdit: 'Or change the quantity or day yourself',
    approveHelper: 'Nothing is sent before you approve. Your approval only prepares this proposed WhatsApp message — the admin sends it.',
    approveOfferHelper: 'Nothing is sent before you approve. Your approval only prepares this proposed reply — the admin sends it.',
    stockLine: (label: string, avail: string, unit: string, required: number, enough: boolean) => `${label}: ${avail} ${unit} available, ${required} needed — ${enough ? 'enough' : 'short'}.`,
    qProduct: 'Item',
    qQty: 'Quantity',
    qDay: 'Day',
    qUnitPrice: 'Unit price',
    qTotal: 'Total',
    qCapacity: (day: string, left: number, cap: number) => `Remaining ${day} capacity: ${left} of ${cap} boxes`,
    updateQuote: 'Update breakdown',
    approveQuote: 'Approve & prepare to send',
    approveOffer: 'Approve & prepare to send',
    draftPreviewLabel: 'Text of the proposed reply for the customer',
    editDisclosureTitle: 'Change quantity, menu, or day first',
    altMenuButton: (qty: number, u: string) => `Stay at ${qty} ${u} — use another menu`,
    askCustomerButton: 'Ask the customer first',
    cancelQuote: 'Cancel breakdown',
    downloadMd: 'Download breakdown (text)',
    downloadCsv: 'Download Excel/CSV file',
    waPreviewLabel: 'Message preview for your customer',
    waOpen: 'Open proposal in WhatsApp',
    waOpenNote: 'The admin picks a recipient in WhatsApp, then taps Send. This proposal is not sent yet and is not a confirmed order.',
    serverOffTitle: 'Demo server is not on',
    serverOffBody: 'This workspace reads the catalog live from the local demo server on this computer. Run this command in a terminal, then press “Try again”:',
    serverOffBodyProd: 'The Agentic Flow demo server is unavailable right now. Please try again later — or contact Kuon Studio if you would like a walkthrough for your business.',
    retry: 'Try again',
    loading: 'Loading workspace…',
    sessionNote: 'All sample data · results stay in this session.',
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
  'purchase-request': ClipboardList,
  'goods-receipt': Truck,
  'production-order': Factory,
  'sales-pos': Receipt,
  'budget-control': Wallet,
  'fixed-assets': Landmark,
};

const ALL_VALID_CASES: readonly CaseId[] = [...BACK_OFFICE_CASES, ...ADMIN_CHAT_CASES];

const CASE_SHORT_LABELS: Record<CaseId, { id: string; en: string }> = {
  'purchase-request': { id: 'Minta Beli (PR)', en: 'Purchase Req' },
  'goods-receipt': { id: 'Terima / Kirim', en: 'Goods Receipt' },
  'production-order': { id: 'Produksi Dapur', en: 'Kitchen Prod.' },
  'sales-pos': { id: 'Kasir & Omzet', en: 'Sales & Cash' },
  'budget-control': { id: 'Anggaran', en: 'Budget' },
  'fixed-assets': { id: 'Aset & Alat', en: 'Assets' },
  'pengadaan-restoran': { id: 'Cek Tagihan', en: 'Supplier Bill' },
  'tutup-buku-gl': { id: 'Pembukuan', en: 'Month-End' },
  'food-cost-fnb': { id: 'Bahan & Stok', en: 'Food Cost' },
  'evaluasi-rfq': { id: 'Penawaran', en: 'Offers (RFQ)' },
  'ulasan-kedai-kopi': { id: 'Ulasan Cabang', en: 'Reviews' },
  'tanya-sdm': { id: 'Aturan Kerja', en: 'Work Rules' },
  'chat-katering': { id: 'Katering', en: 'Catering' },
  'keluhan-toko-online': { id: 'Toko online', en: 'Online store' },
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

interface AgenticChatWorkspaceProps {
  onShowOtherCases: () => void;
  focused?: boolean;
  initialCaseId?: CaseId | null;
  onCaseChange?: (caseId: CaseId) => void;
}

const AgenticChatWorkspace = ({
  onShowOtherCases,
  focused = false,
  initialCaseId = null,
  onCaseChange,
}: AgenticChatWorkspaceProps) => {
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
  const [copilotOpen, setCopilotOpen] = useState(true);
  const lastContextByModeRef = useRef<Record<WorkspaceMode, CaseId>>({
    'back-office': 'purchase-request',
    'admin-chat': 'chat-katering',
  });
  const [confirmReset, setConfirmReset] = useState(false);
  const [showAllCases, setShowAllCases] = useState(false);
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
      const requestedCase =
        (initialCaseId && ALL_VALID_CASES.includes(initialCaseId) ? initialCaseId : null) ?? urlRequestedCase();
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
          : 'purchase-request');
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
    const defaultCtx: CaseId = workspaceMode === 'back-office' ? 'purchase-request' : 'chat-katering';
    lastContextByModeRef.current[workspaceMode] = defaultCtx;
    onCaseChange?.(defaultCtx);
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
    if (ctx !== 'all') {
      lastContextByModeRef.current[nextMode] = ctx;
      onCaseChange?.(ctx);
    }
    setWorkspaceMode(nextMode);
    setCanvasTab('data');
    setMobileTab(nextMode === 'back-office' ? 'catalog' : 'chat');
    void runChat(() => setChatContext(state.sessionId, ctx, lang));
  };

  const switchMode = (nextMode: WorkspaceMode) => {
    if (!state || busy || nextMode === workspaceMode) return;
    if (context !== 'all') lastContextByModeRef.current[workspaceMode] = context;
    const nextCtx = lastContextByModeRef.current[nextMode]
      ?? (nextMode === 'back-office' ? 'purchase-request' : 'chat-katering');
    setWorkspaceMode(nextMode);
    setCanvasTab('data');
    setMobileTab(nextMode === 'back-office' ? 'catalog' : 'chat');
    if (nextCtx !== context) {
      onCaseChange?.(nextCtx);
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
      <section aria-labelledby="pending-approval-title" className="scroll-mt-2 min-w-0 rounded-[1.32rem] border-2 border-[var(--warn)] bg-[var(--card)] p-3.5 shadow-[0_8px_24px_rgba(33,22,9,0.10)] sm:p-4" data-testid="pending-approval-card">
        <h3 id="pending-approval-title" className="break-words text-base font-bold text-[var(--ink)]">{pa.title}</h3>
        <pre className="mt-2 max-h-56 max-w-full overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-[var(--soft)] px-3 py-2.5 font-sans text-[15px] leading-relaxed text-[var(--ink)]" data-testid="pending-approval-text">{pa.text}</pre>
        {(pa.scenarioId === 'purchase-request' || pa.scenarioId === 'goods-receipt' || pa.scenarioId === 'production-order' || pa.scenarioId === 'sales-pos' || pa.scenarioId === 'budget-control' || pa.scenarioId === 'fixed-assets') && (
          <p className="mt-2 text-sm font-bold text-[var(--warn)]" data-testid="pending-erp-guardrail">
            {lang === 'id' ? 'Tidak ada data ERP yang berubah sebelum Anda setuju.' : 'No ERP data changes before you approve.'}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <button type="button" data-testid="pending-approve-button" onClick={() => onDecideApproval('approve')} disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--deep)] px-5 py-2.5 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--burnt)] disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
            {pa.approveLabel}
          </button>
          <button type="button" data-testid="pending-copy-button" onClick={() => void copyText(pa.text, pa.id)} disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--burnt)] bg-[var(--card)] px-4 py-2.5 text-sm font-bold text-[var(--burnt)] transition-colors hover:bg-[var(--tint)] disabled:opacity-50">
            {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            {copied ? (lang === 'id' ? 'Tersalin' : 'Copied') : (lang === 'id' ? 'Salin teks' : 'Copy text')}
          </button>
          <button type="button" data-testid="pending-reject-button" onClick={() => onDecideApproval('reject')} disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-bold text-[var(--muted)] transition-colors hover:text-[var(--danger)] disabled:opacity-50">
            <X size={15} aria-hidden="true" /> {lang === 'id' ? 'Jangan dipakai' : 'Do not use'}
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
      : context === 'purchase-request' ? (lang === 'id' ? 'Permintaan Beli (PR)' : 'Purchase Request (PR)')
      : context === 'goods-receipt' ? (lang === 'id' ? 'Terima & Kirim (GR/GD)' : 'Receipt & Dispatch (GR/GD)')
      : context === 'production-order' ? (lang === 'id' ? 'Produksi Dapur (WO)' : 'Kitchen Production (WO)')
      : context === 'sales-pos' ? (lang === 'id' ? 'Penjualan & Kasir (POS)' : 'Sales & POS Recon')
      : context === 'budget-control' ? (lang === 'id' ? 'Anggaran & Realisasi' : 'Budget & Transfer')
      : context === 'fixed-assets' ? (lang === 'id' ? 'Aset Tetap' : 'Fixed Assets')
      : context === 'pengadaan-restoran' ? (lang === 'id' ? 'Tagihan pemasok' : 'Supplier bill')
      : context === 'tutup-buku-gl' ? (lang === 'id' ? 'Pembukuan' : 'Books')
      : context === 'food-cost-fnb' ? (lang === 'id' ? 'Bahan baku' : 'Ingredients')
      : context === 'evaluasi-rfq' ? (lang === 'id' ? 'Penawaran harga' : 'Price offers')
      : context === 'ulasan-kedai-kopi' ? (lang === 'id' ? 'Ulasan' : 'Reviews')
      : (lang === 'id' ? 'Panduan' : 'Guide');

  const welcome = state?.welcome?.[lang];
  const busyStatusText = (() => {
    let text: string;
    if (streamingText !== '') {
      text = lang === 'id' ? 'Kuon sedang menulis…' : 'Kuon is writing…';
    } else if (streamStage?.stage === 'db_done') {
      if (streamStage.engine === 'kuon-1') {
        text = streamStage.traceCount > 0
          ? (lang === 'id' ? 'Data sudah dicek · Kuon menyusun jawaban…' : 'Data checked · Kuon is composing…')
          : (lang === 'id' ? 'Kuon menyusun jawaban…' : 'Kuon is composing…');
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
          <p className="min-w-0 max-w-[86%] whitespace-pre-wrap break-words rounded-[1.32rem] rounded-br-md bg-[var(--ink)] px-3.5 py-2.5 text-[15px] leading-relaxed text-[var(--card)] shadow-sm [@media(max-height:700px)]:py-2 [@media(max-height:700px)]:text-[15px] [@media(max-height:700px)]:leading-snug">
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
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--card)]" aria-hidden="true">
          <Bot size={16} />
        </span>
        <div className="min-w-0 max-w-[92%] flex-1 rounded-[1.32rem] rounded-tl-md border border-[var(--line)] bg-[var(--card)] px-3.5 py-3 shadow-[0_1px_2px_rgba(33, 22, 9,0.05)]">
          <AgenticMessageText text={displayText} />
          {msg.trace && msg.trace.length > 0 && (
            <details className="mt-2.5 border-t border-[var(--line)] pt-2">
              <summary className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 py-1 text-sm font-bold text-[var(--burnt)]">
                <ChevronDown size={13} aria-hidden="true" /> {c.traceTitle(msg.trace.length)}
              </summary>
              <ul className="mt-2 space-y-2">
                {msg.trace.map((step, i) => (
                  <li key={i} className="min-w-0">
                    <p className="break-words text-sm leading-relaxed text-[var(--muted)]">
                      <code className="hidden break-all rounded bg-[var(--ink)] px-1.5 py-0.5 font-mono text-sm font-bold text-[var(--card)]">{step.tool}</code>{' '}
                      {step.summary}
                    </p>
                    {step.sql && (
                      <pre className="hidden mt-1 max-h-36 max-w-full overflow-x-auto overflow-y-auto whitespace-pre rounded-lg bg-[var(--soft)] p-2 font-mono text-sm leading-relaxed text-[var(--muted)]" data-testid="chat-trace-sql">{step.sql}</pre>
                    )}
                    {step.detail !== undefined && (
                      <pre className="hidden mt-1 max-h-36 max-w-full overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[var(--soft)] p-2 font-mono text-sm leading-relaxed text-[var(--muted)]">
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

  const fieldCls = 'mt-1 min-h-[44px] w-full min-w-0 max-w-full rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2.5 text-base text-[var(--ink)] placeholder:text-[var(--muted)] sm:text-sm';
  const labelCls = 'block text-sm font-bold text-[var(--muted)]';

  const renderDraftCard = () => {
    if (!draft || draft.status === 'collecting' && !draft.duplicateOf && state?.ok !== false) return null;
    return (
      <section ref={draftCardRef} aria-labelledby="draf-menu-title" className="scroll-mt-2 min-w-0 rounded-[1.32rem] border-2 border-[var(--burnt)] bg-[var(--card)] p-3.5 shadow-[0_8px_24px_rgba(33, 22, 9,0.12)] sm:p-4" data-testid="draft-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="draf-menu-title" className="text-base font-bold text-[var(--ink)]">{c.draftTitle}</h3>
          <span className={`rounded-full px-2.5 py-1 text-sm font-bold ${draft.status === 'ready' ? 'bg-[var(--tint)] text-[var(--burnt)]' : 'bg-[var(--warn-soft)] text-[var(--warn)]'}`}>
            {draft.status === 'ready' ? c.draftReady : c.draftCollecting}
          </span>
        </div>
        {draft.duplicateOf && (
          <p role="alert" className="mt-2.5 rounded-xl border border-[var(--hot)] bg-[var(--warn-soft)] px-3 py-2 text-sm text-[var(--warn)]">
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
          <summary className="inline-flex min-h-[44px] cursor-pointer items-center break-words text-[15px] font-semibold text-[var(--burnt)]">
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
          <div className="mt-3 rounded-xl bg-[var(--soft)] px-3 py-2.5">
            <p className="text-sm font-bold uppercase tracking-wide text-[var(--muted)]">{c.checksTitle}</p>
            <ul className="mt-1.5 space-y-1">
              {draft.checks.map((chk, i) => (
                <li key={i} className="flex items-start gap-1.5 text-[15px] leading-relaxed text-[var(--muted)]">
                  <span className="break-words">{chk}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        </details>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <button type="button" data-testid="save-draft-button" onClick={onSaveDraft} disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
            {busy ? c.saving : c.saveDraft}
          </button>
          {draft.status !== 'ready' && (
            <button type="button" data-testid="revise-draft-button" onClick={onReviseDraft} disabled={busy}
              className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--burnt)] bg-[var(--card)] px-4 py-2.5 text-sm font-bold text-[var(--burnt)] transition-colors hover:bg-[var(--tint)] disabled:opacity-50">
              {c.reviseDraft}
            </button>
          )}
          <button type="button" data-testid="cancel-draft-button" onClick={onCancelDraft} disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-bold text-[var(--muted)] transition-colors hover:text-[var(--danger)] disabled:opacity-50">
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
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-bold text-[var(--muted)] transition-colors hover:text-[var(--danger)] disabled:opacity-50">
        <X size={15} aria-hidden="true" /> {c.cancel}
      </button>
    );
    return (
      <section ref={quoteCardRef} aria-labelledby="penawaran-title" className="scroll-mt-2 min-w-0 rounded-[1.32rem] border-2 border-[var(--warn)] bg-[var(--card)] p-3.5 shadow-[0_8px_24px_rgba(33,22,9,0.10)] sm:p-4" data-testid="quote-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="penawaran-title" className="text-base font-bold text-[var(--ink)]">{c.quoteTitle}</h3>
          {quote.status === 'approved' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-2.5 py-1 text-sm font-bold text-[var(--burnt)]">
              <Check size={13} aria-hidden="true" /> {lang === 'id' ? 'Usulan sudah disetujui' : 'Proposal approved'}
            </span>
          )}
        </div>
        {issue && (
          <p role="alert" data-testid="quote-issue" className="mt-2 rounded-xl border border-[var(--hot)] bg-[var(--warn-soft)] px-3 py-2 text-sm leading-relaxed text-[var(--warn)]">
            {issue}
          </p>
        )}
        {quote.status !== 'approved' && <p className="mt-1 break-words text-sm text-[var(--muted)]">{c.qProduct}: <strong className="text-[var(--ink)]">{quote.nama}</strong></p>}
        {quote.status !== 'approved' && <dl className="mt-2 space-y-1 text-sm text-[var(--muted)]">
          <div className="flex min-w-0 justify-between gap-3"><dt className="min-w-0 break-words">{c.qUnitPrice}</dt><dd className="shrink-0 font-bold text-[var(--ink)]">{formatRupiah(quote.harga)}</dd></div>
          {!quoteChanged && <div className="flex min-w-0 justify-between gap-3"><dt className="min-w-0 break-words">{c.qCapacity(locDayText(lang, quote.day), quote.remaining, quote.capacity)}</dt><dd className="shrink-0 whitespace-nowrap font-semibold">min. {quote.minOrder}</dd></div>}
          {!quoteChanged && quote.status === 'ready' && (
            <div className="flex min-w-0 items-baseline justify-between gap-3 border-t border-[var(--line)] pt-2">
              <dt className="font-bold text-[var(--ink)]">{c.qTotal}</dt>
              <dd className="shrink-0 text-lg font-bold text-[var(--burnt)]" data-testid="quote-total">{formatRupiah(quote.total)}</dd>
            </div>
          )}
        </dl>}
        {stockRow && !quoteChanged && quote.status !== 'approved' && (
          <p className="mt-1.5 text-sm font-semibold text-[var(--muted)]" data-testid="quote-stock-line">
            {c.stockLine(stockRow.label.replace(/\s—\s.*?(?=\s*\()/, ' ').replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+/g, ' ').trim(), stockRow.available === null ? '?' : stockRow.available.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US'), stockRow.unit, stockRow.required, stockRow.enough)}
          </p>
        )}
        {quote.status !== 'approved' && !quoteChanged && (
          <div className="mt-2" data-testid="quote-draft-preview-wrap">
            <p className="text-sm font-semibold text-[var(--ink)]">{c.draftPreviewLabel}</p>
            <pre data-testid="quote-draft-preview" className="mt-1.5 max-h-[80px] max-w-full overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3 py-2.5 font-sans text-[15px] leading-relaxed text-[var(--ink)] sm:max-h-[154px]">{quote.waText}</pre>
          </div>
        )}
        {quote.status !== 'approved' && quoteChanged && (
          <p className="mt-3 text-[15px] text-[var(--muted)]">{c.quoteReadyNote}</p>
        )}
        {quote.status === 'ready' && !quoteChanged && (
          <>
            <p className="mt-3 hidden text-[15px] leading-relaxed text-[var(--muted)] sm:block">{c.approveHelper}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button type="button" data-testid="approve-quote-button" onClick={onApproveQuote} disabled={busy}
                className="inline-flex min-h-[44px] w-full max-w-full items-center justify-center gap-2 rounded-full bg-[var(--deep)] px-5 py-3 text-base font-bold text-[var(--card)] transition-colors hover:bg-[var(--burnt)] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
                <Check size={18} aria-hidden="true" /> {c.approveQuote}
              </button>
              {cancelButton}
            </div>
          </>
        )}
        {quote.status === 'needs_attention' && !quoteChanged && !quote.meetsMinimum && canApproveOffer && (
          <>
            <p className="mt-3 hidden text-[15px] leading-relaxed text-[var(--muted)] sm:block">{c.approveOfferHelper}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button type="button" data-testid="approve-quote-button" onClick={onApproveQuote} disabled={busy}
                className="inline-flex min-h-[44px] w-full max-w-full items-center justify-center gap-2 rounded-full bg-[var(--deep)] px-5 py-3 text-base font-bold text-[var(--card)] transition-colors hover:bg-[var(--burnt)] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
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
              className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--warn)] bg-[var(--card)] px-4 py-2.5 text-sm font-bold text-[var(--danger)] transition-colors hover:bg-[var(--warn-soft)] disabled:opacity-50">
              {c.updateQuote}
            </button>
            {cancelButton}
          </div>
        )}
        {quote.status !== 'approved' && (
          <details className="mt-3 border-t border-[var(--line)] pt-2" data-testid="quote-edit-details">
            <summary className="inline-flex min-h-[44px] cursor-pointer items-center break-words text-[15px] font-bold text-[var(--danger)]">{c.editDisclosureTitle}</summary>
        {proposal && (
          <div className="mt-3" data-testid="quote-proposal">
            <button type="button" data-testid="quote-proposal-button" onClick={() => onApplyProposal(proposal.qty, proposal.day)} disabled={busy}
              className="inline-flex min-h-[44px] w-full max-w-full items-center justify-center gap-2 rounded-full bg-[var(--deep)] px-5 py-2.5 text-sm font-bold text-[var(--card)] transition-colors hover:bg-[var(--burnt)] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
              <Check size={16} aria-hidden="true" />
              {quote.meetsMinimum ? c.moveToDay(locDayText(lang, proposal.day)) : proposal.day === quote.day ? `${c.changeToQty(proposal.qty, unit)} — ${lang === 'id' ? 'bila pelanggan setuju' : 'only if the customer agrees'}` : `${c.changeToQty(proposal.qty, unit)} · ${locDayText(lang, proposal.day)}`}
            </button>
            <p className="mt-1.5 min-w-0 break-words text-[15px] font-semibold text-[var(--danger)]">{c.proposalDetail(proposal.qty, unit, locDayText(lang, proposal.day), formatRupiah(proposal.total))}</p>
          </div>
        )}
        {altMenu && (
          <div className="mt-2" data-testid="quote-alt">
            <button type="button" data-testid="quote-alt-button" onClick={() => onApplyProposal(quote.qty, quote.day, altMenu.itemId)} disabled={busy}
              className="inline-flex min-h-[44px] w-full max-w-full items-center justify-center gap-2 rounded-full border border-[var(--burnt)] bg-[var(--card)] px-5 py-2.5 text-sm font-bold text-[var(--burnt)] transition-colors hover:bg-[var(--tint)] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
              <Check size={16} aria-hidden="true" />
              {c.altMenuButton(quote.qty, unit)}: {altMenu.nama}
            </button>
            <p className="mt-1.5 min-w-0 break-words text-[15px] font-semibold text-[var(--burnt)]">{c.proposalDetail(quote.qty, unit, locDayText(lang, quote.day), formatRupiah(altMenu.total))}</p>
          </div>
        )}
        {needsFix && (
          <div className="mt-2">
            <button type="button" data-testid="quote-ask-button" onClick={onAskCustomer} disabled={busy}
              className="inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--card)] px-4 py-2 text-sm font-bold text-[var(--muted)] transition-colors hover:border-[var(--burnt)] hover:text-[var(--burnt)] disabled:opacity-50">
              <MessageCircle size={15} aria-hidden="true" /> {c.askCustomerButton}
            </button>
          </div>
        )}
        {needsFix && <p className="mt-3 text-sm font-semibold text-[var(--muted)]">{c.manualEdit}</p>}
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
          <div className="mt-3 min-w-0 rounded-xl border border-[var(--line)] bg-[var(--tint)] p-3" data-testid="quote-downloads">
            <p className="break-words text-sm font-semibold text-[var(--ink)]">{c.waPreviewLabel}</p>
            <pre data-testid="quote-wa-preview" className="mt-1.5 max-w-full whitespace-pre-wrap break-words rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2.5 font-sans text-[15px] leading-relaxed text-[var(--ink)]">{quote.waText}</pre>
            <a href={quoteWaLink(quote.waText)} target="_blank" rel="noreferrer" data-testid="quote-wa-link"
              className="mt-2.5 inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 py-2.5 text-sm font-bold text-[var(--card)] hover:bg-[var(--ink-hover)]">
              <MessageCircle size={16} aria-hidden="true" /> {c.waOpen}
            </a>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{c.waOpenNote}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <a href={quoteDownloadUrl(state.sessionId, 'md')} data-testid="quote-download-md"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--burnt)] bg-[var(--card)] px-3 py-1.5 text-sm font-bold text-[var(--burnt)] hover:bg-[var(--tint)]">
                <Download size={13} aria-hidden="true" /> {c.downloadMd}
              </a>
              <a href={quoteDownloadUrl(state.sessionId, 'csv')} data-testid="quote-download-csv"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--burnt)] bg-[var(--card)] px-3 py-1.5 text-sm font-bold text-[var(--burnt)] hover:bg-[var(--tint)]">
                <Download size={13} aria-hidden="true" /> {c.downloadCsv}
              </a>
            </div>
          </div>
        )}
      </section>
    );
  };

  const renderCaseCards = () => {
    const featuredIds: CaseId[] = ['chat-katering', 'keluhan-toko-online', 'reservasi-salon'];
    const allCases = state?.cases ?? [];
    const featured = featuredIds
      .map((id) => allCases.find((cs) => cs.id === id))
      .filter((cs): cs is NonNullable<typeof cs> => Boolean(cs));
    const otherCases = allCases.filter((cs) => !featuredIds.includes(cs.id));
    const caseCard = (cs: (typeof allCases)[number], big: boolean) => {
      const Icon = CASE_ICONS[cs.id];
      return (
        <li key={cs.id}>
          <button type="button" data-testid={`case-card-${cs.id}`} onClick={() => selectContext(cs.id)} disabled={busy}
            className={`flex w-full min-w-0 items-start gap-3 rounded-[1.32rem] border bg-[var(--card)] text-left transition-colors disabled:opacity-50 ${big ? 'min-h-[72px] border-[var(--burnt)] p-4 shadow-[0_8px_24px_rgba(33, 22, 9,0.12)] hover:bg-[var(--tint)]' : 'min-h-[56px] border-[var(--line)] p-3.5 hover:border-[var(--burnt)] hover:bg-[var(--tint)]'}`}>
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--warn-soft)] text-[var(--warn)]" aria-hidden="true"><Icon size={22} /></span>
            <span className="min-w-0">
              <span className={`block font-bold text-[var(--ink)] ${big ? 'text-base' : 'text-[15px]'}`}>{cs.title[lang]}</span>
              <span className="mt-0.5 block text-[15px] leading-snug text-[var(--muted)]">{cs.fact[lang]}</span>
              {big && (
                <span className="mt-2 inline-flex min-h-[44px] items-center rounded-full bg-[var(--ink)] px-4 py-2 text-sm font-bold text-[var(--card)]">
                  {lang === 'id' ? 'Coba contoh' : 'Try a sample'}
                </span>
              )}
            </span>
          </button>
        </li>
      );
    };
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 py-3 sm:px-5 sm:py-4" data-testid="cases-panel">
        <p className="text-base leading-relaxed text-[var(--muted)]">
          {lang === 'id'
            ? 'Tiga contoh ini paling mudah dicoba. Ketuk “Coba contoh” — Kuon yang mengecek dan menyiapkan usulan jawaban, Anda tinggal memeriksa dan menyetujui. Tidak ada yang terkirim sebelum Anda setuju.'
            : 'These three samples are the easiest to try. Tap “Try a sample” — Kuon checks the data and prepares a proposed reply, and you just review and approve. Nothing is sent before you approve.'}
        </p>
        <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {featured.map((cs) => caseCard(cs, true))}
        </ul>
        <button type="button" data-testid="toggle-all-cases" aria-expanded={showAllCases} onClick={() => setShowAllCases((v) => !v)} disabled={busy}
          className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-full border border-[var(--burnt)] bg-[var(--card)] px-4 py-2 text-sm font-bold text-[var(--burnt)] transition-colors hover:bg-[var(--tint)] disabled:opacity-50">
          {showAllCases
            ? (lang === 'id' ? 'Sembunyikan kasus lain' : 'Hide other cases')
            : (lang === 'id' ? 'Lihat kasus lain' : 'See other cases')}
          <ChevronDown size={16} aria-hidden="true" className={showAllCases ? 'rotate-180' : ''} />
        </button>
        {showAllCases && (
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {otherCases.map((cs) => caseCard(cs, false))}
          </ul>
        )}
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
          {lang === 'id' ? 'Setiap kartu membuka contoh pesan pelanggan atau staf. Kuon mengecek data contoh dan menyiapkan usulan jawaban; admin yang memeriksa, menyetujui, dan mengirim.' : 'Each card opens a sample customer or staff message. Kuon checks the sample data and prepares a proposed reply; the admin reviews, approves, and sends.'}
        </p>
      </div>
    );
  };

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
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[1.32rem] border border-[var(--line)] bg-[var(--tint)] px-3.5 py-2.5" data-testid="chat-artifact-strip">
        <p className="min-w-0 text-sm font-semibold text-[var(--ink)]">{art.label}</p>
        <span className="flex shrink-0 items-center gap-1.5">
          <button type="button" data-testid="chat-artifact-copy" onClick={() => void copyArtifact()} disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--burnt)] bg-[var(--card)] px-3 py-1.5 text-sm font-bold text-[var(--burnt)] hover:bg-[var(--tint)] disabled:opacity-50">
            {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
            {copied ? (lang === 'id' ? 'Tersalin' : 'Copied') : (lang === 'id' ? 'Salin' : 'Copy')}
          </button>
          <a href={chatArtifactUrl(state.sessionId, art.kind)} data-testid="chat-artifact-download"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--ink)] px-3 py-1.5 text-sm font-bold text-[var(--card)] hover:bg-[var(--ink-hover)]">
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
          <p className="text-sm font-bold text-[var(--muted)]">{heading}</p>
          {recs.map((r2, i) => (
            <button key={r2.id} type="button" data-testid="chat-recommendation" onClick={() => onRecommendation(r2.actionId)} disabled={busy}
              className={`flex min-h-[44px] w-full min-w-0 max-w-full flex-col justify-center rounded-xl border px-3 py-2 text-left transition-colors disabled:opacity-50 ${i === 0 ? 'border-[var(--burnt)] bg-[var(--ink)] text-[var(--card)] hover:bg-[var(--ink-hover)]' : 'border-[var(--burnt)] bg-[var(--card)] text-[var(--burnt)] hover:bg-[var(--tint)]'}`}>
              <span className="flex min-w-0 items-center gap-1.5 text-[15px] font-bold"><Sparkles size={13} className="shrink-0" aria-hidden="true" /><span className="min-w-0 break-words">{r2.label}</span></span>
              {r2.detail && <span className={`mt-0.5 line-clamp-1 pl-[19px] text-sm leading-snug lg:line-clamp-2 ${i === 0 ? 'text-[var(--card)]' : 'text-[var(--muted)]'}`}>{r2.detail}</span>}
            </button>
          ))}
        </div>
      );
    }
    return (
      <div className="min-w-0 border-t border-[var(--line)] bg-[var(--soft)] px-3.5 py-2 sm:px-4 lg:max-h-[31%] lg:overflow-y-auto lg:border-t-0 lg:bg-transparent lg:py-0 lg:pb-2" data-testid="chat-recommendations" aria-label={ariaLabel}>
        <p className="sr-only text-sm font-bold text-[var(--muted)] lg:not-sr-only lg:mb-1.5">{heading}</p>
        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 lg:flex-wrap lg:overflow-x-visible lg:pb-0">
          {recs.map((r2, i) => (
            <button key={r2.id} type="button" data-testid="chat-recommendation" onClick={() => onRecommendation(r2.actionId)} disabled={busy}
              className={`flex min-h-[44px] max-w-[85vw] shrink-0 flex-col justify-center rounded-full border px-3 py-2 text-left transition-colors disabled:opacity-50 lg:min-h-11 lg:w-full lg:max-w-full lg:rounded-xl ${i === 0 && isWelcome ? 'border-[var(--burnt)] bg-[var(--ink)] text-[var(--card)] hover:bg-[var(--ink-hover)]' : 'border-[var(--burnt)] bg-[var(--card)] text-[var(--burnt)] hover:bg-[var(--tint)]'}`}>
              <span className="flex min-w-0 items-center gap-1.5 text-[15px] font-bold"><Sparkles size={13} className="shrink-0" aria-hidden="true" /><span className="max-w-[62vw] truncate lg:max-w-none lg:whitespace-normal lg:break-words">{r2.label}</span></span>
              {r2.detail && <span className="mt-0.5 hidden pl-[19px] text-sm leading-snug text-[var(--muted)] lg:block lg:line-clamp-2">{r2.detail}</span>}
            </button>
          ))}
        </div>
      </div>
    );
  };

  if (loading && !state) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center border-b border-[var(--line)] bg-[var(--card)] px-4 sm:rounded-3xl sm:border sm:shadow-[0_16px_48px_rgba(33, 22, 9,0.08)]" role="status">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--muted)]">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" /> {c.loading}
        </p>
      </div>
    );
  }

  if (serverOff && !state) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center border-b border-[var(--line)] bg-[var(--card)] p-4 sm:rounded-[1.32rem] sm:border sm:p-6 sm:shadow-[0_16px_48px_rgba(33, 22, 9,0.08)]" role="alert">
        <div className="w-full min-w-0 max-w-md text-center">
          <AlertTriangle size={28} className="mx-auto text-[var(--warn)]" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-[var(--warn)]">{c.serverOffTitle}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--warn)]">{IS_PROD ? c.serverOffBodyProd : c.serverOffBody}</p>
          {!IS_PROD && <code className="mt-3 block max-w-full overflow-x-auto whitespace-nowrap rounded-lg bg-[var(--card)] px-3 py-2 font-mono text-[15px] text-[var(--ink)]">{SERVER_CMD}</code>}
          <button type="button" onClick={() => void init(true)} className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-bold text-[var(--card)] hover:bg-[var(--ink-hover)]">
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
  const erpGroups: Array<{ heading: Record<'id' | 'en', string>; ids: CaseId[] }> = [
    { heading: { id: 'Pembelian', en: 'Purchasing' }, ids: ['purchase-request', 'evaluasi-rfq', 'pengadaan-restoran'] },
    { heading: { id: 'Gudang & Produksi', en: 'Warehouse & Production' }, ids: ['goods-receipt', 'production-order', 'food-cost-fnb'] },
    { heading: { id: 'Penjualan & Keuangan', en: 'Sales & Finance' }, ids: ['sales-pos', 'tutup-buku-gl', 'budget-control', 'fixed-assets'] },
    { heading: { id: 'Operasional & Tim', en: 'Operations & Team' }, ids: ['ulasan-kedai-kopi', 'tanya-sdm'] },
  ];
  const isErp = workspaceMode === 'back-office';
  const switchGroups: Array<{ heading: string; ids: CaseId[] }> = [
    ...erpGroups.map((group) => ({ heading: group.heading[lang], ids: group.ids })),
    { heading: lang === 'id' ? 'Chat pelanggan' : 'Customer chat', ids: ADMIN_CHAT_CASES },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-none border-x-0 border-t-0 border-b border-[var(--line)] bg-[var(--card)] shadow-none sm:rounded-[1.32rem] sm:border sm:shadow-[0_12px_36px_rgba(33, 22, 9,0.07)]" data-testid="chat-workspace">
      {/* Satu bar utama terpadu: identitas ERP + mode switcher + Riwayat + Reset + toggle Kuon */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-1.5 sm:px-4 ${isErp ? 'border-[var(--deep)] bg-[var(--ink)] text-[var(--card)]' : 'border-[var(--line)] bg-[var(--card)] text-[var(--ink)]'}`}
        data-testid={isErp ? 'erp-app-header' : 'chat-app-header'}
      >
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {isErp && (
            <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold tracking-tight text-[var(--card)] sm:text-base">
              <Building2 size={15} className="text-[var(--hot)]" aria-hidden="true" />
              <span className="sm:hidden">Nusa Rasa</span>
              <span className="hidden sm:inline">Nusa Rasa ERP</span>
            </span>
          )}
          {!isErp && focused && (
            <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-[var(--ink)]">
              <Bot size={14} aria-hidden="true" /> {lang === 'id' ? 'Ruang kerja chat' : 'Chat workspace'}
            </span>
          )}
          <div
            className={`${focused ? 'hidden' : 'inline-flex'} shrink-0 rounded-full p-0.5 ${isErp ? 'bg-white/10' : 'border border-[var(--line)] bg-[var(--soft)]'}`}
            role="tablist"
            aria-label={lang === 'id' ? 'Mode ruang kerja' : 'Workspace mode'}
          >
            <button
              type="button"
              role="tab"
              aria-selected={isErp}
              data-testid="mode-back-office"
              disabled={busy}
              onClick={() => switchMode('back-office')}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold transition-colors disabled:opacity-50 sm:min-h-[36px] sm:gap-1.5 sm:px-3 ${isErp ? 'bg-[var(--card)] text-[var(--ink)] shadow-sm' : 'text-[var(--muted)] hover:text-[var(--burnt)]'}`}
            >
              <span>ERP</span>
              <span className={`hidden rounded-full px-1.5 py-0.5 text-sm leading-none sm:inline ${isErp ? 'bg-[var(--soft)] text-[var(--ink)]' : 'bg-[var(--soft)] text-[var(--muted)]'}`}>
                {BACK_OFFICE_CASES.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isErp}
              data-testid="mode-admin-chat"
              disabled={busy}
              onClick={() => switchMode('admin-chat')}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold transition-colors disabled:opacity-50 sm:min-h-[36px] sm:gap-1.5 sm:px-3 ${!isErp ? 'bg-[var(--ink)] text-[var(--card)] shadow-sm' : 'text-white/80 hover:text-[var(--card)]'}`}
            >
              <span>Chat</span>
              <span className={`hidden rounded-full px-1.5 py-0.5 text-sm leading-none sm:inline ${!isErp ? 'bg-white/20 text-[var(--card)]' : 'bg-white/15 text-[var(--card)]'}`}>
                {ADMIN_CHAT_CASES.length}
              </span>
            </button>
          </div>
          {isErp && !focused && (
            <span className="hidden rounded-full bg-white/10 px-2.5 py-1 text-sm font-semibold text-[var(--hot)] xl:inline-flex">
              {lang === 'id' ? 'Manajer Operasional · data contoh' : 'Operations Manager · sample data'}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Desktop toggle Riwayat keputusan langsung di top bar (menghapus 1 bar ekstra) */}
          <button
            type="button"
            data-testid="canvas-tab-audit"
            aria-pressed={canvasTab === 'audit'}
            onClick={() => setCanvasTab((t) => (t === 'audit' ? 'data' : 'audit'))}
            className={`hidden min-h-[36px] items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold transition-colors lg:inline-flex ${
              canvasTab === 'audit'
                ? 'bg-[var(--ink)] text-[var(--card)]'
                : isErp
                  ? 'bg-white/10 text-[var(--card)] hover:bg-white/20'
                  : 'border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--burnt)]'
            }`}
          >
            <History size={14} aria-hidden="true" />
            <span>{lang === 'id' ? 'Riwayat' : 'History'}</span>
            <span className={`rounded-full px-1.5 py-0.5 text-sm leading-none ${canvasTab === 'audit' ? 'bg-white/20 text-[var(--card)]' : isErp ? 'bg-white/15 text-[var(--hot)]' : 'bg-[var(--soft)] text-[var(--ink)]'}`}>
              {auditCount}
            </span>
          </button>

          {confirmReset ? (
            <span className="flex shrink-0 items-center gap-1 text-sm font-bold">
              <button type="button" data-testid="reset-confirm-button" onClick={onReset} disabled={busy} className="inline-flex min-h-[36px] items-center rounded-full bg-[var(--danger)] px-3 py-1 text-[var(--card)] disabled:opacity-50">{c.yes}</button>
              <button type="button" onClick={() => setConfirmReset(false)} className="inline-flex min-h-[36px] items-center rounded-full bg-[var(--card)] px-2.5 py-1 text-[var(--ink)]">{c.no}</button>
            </span>
          ) : (
            <button
              type="button"
              aria-label={c.reset}
              title={c.reset}
              data-testid="chat-reset-button"
              onClick={() => setConfirmReset(true)}
              disabled={busy}
              className={`inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-bold transition-colors disabled:opacity-50 ${
                isErp
                  ? 'bg-white/10 text-white/90 hover:bg-white/20'
                  : 'border border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--burnt)] hover:text-[var(--burnt)]'
              }`}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span className="hidden md:inline">{lang === 'id' ? 'Reset' : 'Reset'}</span>
            </button>
          )}

          {isErp && (
            <button
              type="button"
              data-testid="toggle-copilot"
              aria-pressed={copilotOpen}
              onClick={() => setCopilotOpen((v) => !v)}
              className={`hidden min-h-[36px] items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold transition-colors lg:inline-flex ${
                copilotOpen
                  ? 'bg-[var(--ink)] text-[var(--card)] hover:bg-[var(--ink-hover)]'
                  : 'bg-[var(--card)] text-[var(--ink)] hover:bg-[var(--tint)]'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${copilotOpen ? 'bg-[var(--soft-hover)]' : 'bg-[var(--ink)]'}`} aria-hidden="true" />
              <span data-testid="erp-kuon-active">{copilotOpen ? (lang === 'id' ? 'Kuon aktif' : 'Kuon on') : (lang === 'id' ? 'Buka Kuon' : 'Open Kuon')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Pemilih modul ringkas: satu baris select di mode fokus, atau modul/chip seperti semula */}
      {focused ? (
        <div className="flex items-center gap-2 border-b border-[var(--line)] bg-[var(--soft)] px-3 py-1.5 sm:px-4">
          <label htmlFor="focused-case-select" className="shrink-0 text-sm font-bold text-[var(--muted)]">
            {lang === 'id' ? 'Ganti alur:' : 'Switch workflow:'}
          </label>
          <select
            id="focused-case-select"
            data-testid="focused-case-select"
            value={context === 'all' ? 'purchase-request' : context}
            disabled={busy}
            onChange={(e) => selectContext(e.target.value as CaseId)}
            className="min-h-[36px] min-w-0 flex-1 rounded-full border border-[var(--line)] bg-[var(--card)] px-3 py-1 text-sm font-bold text-[var(--ink)]"
          >
            {switchGroups.map((group) => (
              <optgroup key={group.heading} label={group.heading}>
                {group.ids.map((id) => (
                  <option key={id} value={id}>{CASE_SHORT_LABELS[id]?.[lang] ?? id}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      ) : isErp ? (
        <div className="flex items-center gap-2 border-b border-[var(--line)] bg-[var(--soft)] px-3 py-1.5 xl:hidden">
          <label htmlFor="erp-module-select" className="shrink-0 text-sm font-bold text-[var(--muted)]">
            {lang === 'id' ? 'Modul:' : 'Module:'}
          </label>
          <select
            id="erp-module-select"
            data-testid="erp-module-select"
            value={context === 'all' ? 'purchase-request' : context}
            disabled={busy}
            onChange={(e) => selectContext(e.target.value as CaseId)}
            className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-1.5 text-sm font-bold text-[var(--ink)]"
          >
            {erpGroups.map((group) => (
              <optgroup key={group.heading.id} label={group.heading[lang]}>
                {group.ids.map((id) => (
                  <option key={id} value={id}>{CASE_SHORT_LABELS[id][lang]}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      ) : (
        <div className="border-b border-[var(--line)] bg-[var(--soft)] px-3 py-1.5 sm:px-4">
          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto" data-testid="context-chips" aria-label={lang === 'id' ? 'Pilih kasus chat' : 'Choose a chat case'}>
            {visibleModeCases.map((cs) => {
              const Icon = CASE_ICONS[cs.id];
              const shortLabel = CASE_SHORT_LABELS[cs.id]?.[lang] ?? cs.title[lang];
              return (
                <button key={cs.id} type="button" data-testid={`context-chip-${cs.id}`} aria-pressed={context === cs.id} onClick={() => selectContext(cs.id)} disabled={busy}
                  aria-label={cs.title[lang]}
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-sm font-bold transition-colors disabled:opacity-50 ${context === cs.id ? 'bg-[var(--ink)] text-[var(--card)]' : 'border border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--burnt)] hover:text-[var(--burnt)]'}`}>
                  <Icon size={14} aria-hidden="true" />
                  <span>{shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Satu baris tab mobile (<lg): Data | Kuon | Riwayat (tidak ada tab berlapis) */}
      <div className="grid grid-cols-3 border-b border-[var(--line)] bg-[var(--card)] lg:hidden" role="tablist" aria-label="Navigasi tampilan">
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'catalog' && canvasTab === 'data'}
          data-testid="mobile-tab-catalog"
          onClick={() => { setMobileTab('catalog'); setCanvasTab('data'); }}
          className={`inline-flex min-h-[42px] items-center justify-center px-2 py-1.5 text-sm font-bold ${mobileTab === 'catalog' && canvasTab === 'data' ? 'text-[var(--burnt)] shadow-[inset_0_-2px_0_var(--burnt)]' : 'text-[var(--muted)]'}`}
        >
          {isErp ? (lang === 'id' ? 'Data ERP' : 'ERP Data') : (lang === 'id' ? 'Data' : 'Data')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'chat'}
          data-testid="mobile-tab-chat"
          onClick={() => setMobileTab('chat')}
          className={`inline-flex min-h-[42px] items-center justify-center px-2 py-1.5 text-sm font-bold ${mobileTab === 'chat' ? 'text-[var(--burnt)] shadow-[inset_0_-2px_0_var(--burnt)]' : 'text-[var(--muted)]'}`}
        >
          Kuon
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'catalog' && canvasTab === 'audit'}
          data-testid="mobile-tab-audit"
          onClick={() => { setMobileTab('catalog'); setCanvasTab('audit'); }}
          className={`inline-flex min-h-[42px] items-center justify-center gap-1 px-2 py-1.5 text-sm font-bold ${mobileTab === 'catalog' && canvasTab === 'audit' ? 'text-[var(--burnt)] shadow-[inset_0_-2px_0_var(--burnt)]' : 'text-[var(--muted)]'}`}
        >
          <span>{lang === 'id' ? 'Riwayat' : 'History'}</span>
          <span className="rounded-full bg-[var(--soft)] px-1.5 text-sm leading-none">{auditCount}</span>
        </button>
      </div>

      <div className={`grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] ${isErp ? (copilotOpen ? 'lg:grid-cols-[minmax(0,1fr)_350px] xl:grid-cols-[minmax(0,1fr)_370px]' : 'lg:grid-cols-[minmax(0,1fr)]') : 'lg:grid-cols-[410px_minmax(0,1fr)] xl:grid-cols-[440px_minmax(0,1fr)]'}`}>
        {/* Kolom asisten: di KANAN pada mode ERP, di KIRI pada mode Chat */}
        <section
          aria-label={isErp ? 'Kuon' : c.assistantName}
          className={`min-h-0 min-w-0 flex-col border-[var(--line)] bg-[var(--soft)] ${isErp && !copilotOpen ? 'lg:hidden' : 'lg:flex'} ${isErp ? 'lg:order-2 lg:border-l' : 'lg:order-1 lg:border-r'} ${mobileTab === 'chat' ? 'flex' : 'hidden'}`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--card)] px-3 py-2 sm:px-3.5">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--card)]" aria-hidden="true">
                <Bot size={15} />
              </span>
              <p className="min-w-0 truncate text-sm font-bold text-[var(--ink)]" data-testid="copilot-context-badge">
                {isErp
                  ? `Kuon · ${context !== 'all' ? (CASE_SHORT_LABELS[context as CaseId]?.[lang] ?? context) : 'ERP'}`
                  : (state?.contextMeta?.title[lang] ?? c.assistantName)}
              </p>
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
                <p className="min-w-0 max-w-[86%] whitespace-pre-wrap break-words rounded-[1.32rem] rounded-br-md bg-[var(--ink)] px-3.5 py-2.5 text-[15px] leading-relaxed text-[var(--card)] shadow-sm [@media(max-height:700px)]:py-2 [@media(max-height:700px)]:text-[15px] [@media(max-height:700px)]:leading-snug">
                  {pendingUserText}
                </p>
              </div>
            )}
            {streamingText !== '' && (
              <div className="flex items-start gap-2.5" data-testid="streaming-assistant-message">
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--card)]" aria-hidden="true">
                  <Bot size={16} />
                </span>
                <div className="min-w-0 max-w-[92%] flex-1 rounded-[1.32rem] rounded-tl-md border border-[var(--line)] bg-[var(--card)] px-3.5 py-3 shadow-[0_1px_2px_rgba(33, 22, 9,0.05)]">
                  <AgenticMessageText text={streamingText} streaming />
                </div>
              </div>
            )}
            {busy && (
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--muted)]" role="status">
                <Loader2 size={15} className="animate-spin" aria-hidden="true" /> {busyStatusText}
              </p>
            )}
          </div>

          {notice && (
            <p role="status" className="mx-3.5 mb-2 break-words rounded-xl border border-[var(--hot)] bg-[var(--warn-soft)] px-3 py-2 text-[15px] text-[var(--warn)] sm:mx-4">
              {notice}
            </p>
          )}

          {messages.length > 1 && renderRecommendations(false)}
          {state && (state.recommendations?.length ?? 0) === 0 && suggestions.length > 0 && (
            <div className="no-scrollbar flex max-w-full flex-nowrap gap-1.5 overflow-x-auto px-3.5 py-2 sm:px-4 lg:max-h-[36%] lg:flex-wrap lg:overflow-x-visible lg:overflow-y-auto lg:pb-3" data-testid="chat-suggestions" aria-label={lang === 'id' ? 'Pilihan berikutnya' : 'Next choices'}>
              {suggestions.map((sug) => (
                <button key={sug} type="button" data-testid="chat-suggestion" onClick={() => sendText(sug)} disabled={busy}
                  className="inline-flex min-h-[44px] max-w-[85vw] shrink-0 items-center gap-1.5 rounded-full border border-[var(--burnt)] bg-[var(--card)] px-3 py-2 text-left text-[15px] font-semibold text-[var(--burnt)] transition-colors hover:bg-[var(--tint)] disabled:opacity-50 lg:max-w-full lg:rounded-[1.32rem]">
                  <Sparkles size={13} className="shrink-0" aria-hidden="true" /> <span className="max-w-[62vw] truncate lg:max-w-none lg:whitespace-normal lg:break-words">{sug}</span>
                </button>
              ))}
            </div>
          )}

          <form onSubmit={onSubmit} className="shrink-0 border-t border-[var(--line)] bg-[var(--card)] px-3.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2.5 sm:px-4 sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]" data-testid="chat-composer">
            <div className="flex items-center gap-2">
              <label htmlFor="chat-input" className="sr-only">{c.composerLabel}</label>
              <input
                id="chat-input"
                ref={composerRef}
                data-testid="chat-input"
                className="min-h-[44px] min-w-0 flex-1 rounded-full border border-[var(--line)] bg-[var(--soft)] px-4 py-2.5 text-base text-[var(--ink)] placeholder:text-[var(--muted)] sm:text-sm"
                value={input}
                disabled={busy}
                placeholder={c.composerPlaceholder}
                onChange={(e) => setInput(e.target.value)}
              />
              <button type="submit" data-testid="chat-send-button" disabled={busy || input.trim() === ''}
                aria-label={c.send}
                className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:cursor-not-allowed disabled:opacity-40">
                {busy ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <ArrowUp size={18} aria-hidden="true" />}
              </button>
            </div>
            <p className="mt-1.5 hidden text-sm leading-relaxed text-[var(--muted)] sm:block [@media(max-height:700px)]:hidden">{c.sessionNote}</p>
          </form>
        </section>

        {/* Panel data ERP / sidebar kiri (xl:) — tanpa sub-bar tambahan */}
        <section
          aria-label={panelTabLabel}
          className={`min-h-0 min-w-0 flex-col bg-[var(--card)] lg:flex xl:flex-row ${isErp ? 'lg:order-1' : 'lg:order-2'} ${mobileTab === 'catalog' ? 'flex' : 'hidden'}`}
          data-testid="side-panel"
        >
          {isErp && (
            <nav className="hidden w-[198px] shrink-0 flex-col gap-3 overflow-y-auto border-r border-[var(--line)] bg-[var(--soft)] px-2.5 py-2.5 xl:flex" aria-label={lang === 'id' ? 'Modul ERP Nusa Rasa' : 'Nusa Rasa ERP modules'} data-testid="erp-module-sidebar">
              {erpGroups.map((group) => (
                <div key={group.heading.id}>
                  <p className="px-2 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">{group.heading[lang]}</p>
                  <div className="mt-1 flex flex-col gap-0.5">
                    {group.ids.map((id) => {
                      const cs = state?.cases?.find((item) => item.id === id);
                      const Icon = CASE_ICONS[id];
                      const badge = id === 'purchase-request'
                        ? state?.panels?.pr?.lowStockCount
                        : id === 'goods-receipt'
                          ? state?.panels?.gr?.openPoCount
                          : id === 'production-order'
                            ? (state?.panels?.production?.waitingCount ?? 0) + (state?.panels?.production?.scheduledCount ?? 0)
                            : id === 'sales-pos'
                              ? state?.panels?.sales?.selisihCount
                              : id === 'budget-control'
                                ? state?.panels?.budget?.alertCount
                                : id === 'fixed-assets'
                                  ? state?.panels?.assets?.serviceCount
                                  : id === 'food-cost-fnb'
                                    ? state?.panels?.foodCost?.overCount
                                    : id === 'tutup-buku-gl'
                                      ? (state?.panels?.gl?.anomalyCount ?? 0) + (state?.panels?.gl?.missingEvidenceCount ?? 0)
                                      : id === 'ulasan-kedai-kopi'
                                        ? state?.panels?.ulasan?.lowCount
                                        : undefined;
                      return (
                        <button key={id} type="button" data-testid={`context-chip-${id}`} aria-pressed={context === id} aria-label={cs?.title[lang] ?? CASE_SHORT_LABELS[id][lang]}
                          onClick={() => { setCanvasTab('data'); selectContext(id); }} disabled={busy}
                          className={`inline-flex min-h-[36px] w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-semibold transition-colors disabled:opacity-50 ${context === id ? 'bg-[var(--ink)] font-bold text-[var(--card)]' : 'text-[var(--muted)] hover:bg-[var(--tint)] hover:text-[var(--burnt)]'}`}>
                          <Icon size={15} className="shrink-0" aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate">{CASE_SHORT_LABELS[id][lang]}</span>
                          {badge !== undefined && badge > 0 && (
                            <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-sm font-bold leading-none ${context === id ? 'bg-white/25 text-[var(--card)]' : 'bg-[var(--warn-soft)] text-[var(--warn)]'}`}>{badge}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          )}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            {canvasTab === 'audit'
              ? <AgenticAuditLogPanel auditLog={state?.auditLog ?? []} lang={lang} onBack={() => setCanvasTab('data')} />
              : renderPanel()}
          </div>
        </section>
      </div>
    </div>
  );
};

export default AgenticChatWorkspace;


