import type { Lang } from '@/lib/i18n';

/**
 * Klien ruang kerja chat utama (/demo-agentic).
 * Server sandbox (kuon-agent-demo) adalah satu-satunya sumber kebenaran:
 * katalog sesi, draf produk, dan penawaran hanya berubah lewat respons
 * endpoint chat ini. Frontend tidak pernah mengarang hasil.
 */

export interface SessionCatalogItemView {
  id: string;
  nama: string;
  harga: number;
  minOrder: number;
  satuan: string;
  kategori: string;
  deskripsi: string;
  isNew?: boolean;
}

export interface ChatTraceView {
  tool: string;
  summary: string;
  detail?: unknown;
  sql?: string;
}

export interface ChatMessageView {
  id: string;
  context?: ChatContext;
  role: 'user' | 'assistant';
  text: string;
  ts: string;
  trace?: ChatTraceView[];
  aiReply?: boolean;
}

export interface ProductDraftView {
  id: string;
  version: number;
  nama: string;
  harga: number | null;
  minOrder: number | null;
  satuan: string;
  kategori: string;
  deskripsi: string;
  status: 'collecting' | 'ready';
  missing: Array<'harga' | 'minOrder'>;
  duplicateOf: { id: string; nama: string; harga: number; minOrder: number; satuan: string } | null;
  checks: string[];
}

export interface QuoteView {
  id: string;
  messageId?: string;
  itemId: string;
  nama: string;
  satuan?: string;
  harga: number;
  qty: number;
  day: string;
  total: number;
  minOrder: number;
  meetsMinimum: boolean;
  capacity: number;
  booked: number;
  remaining: number;
  fits: boolean;
  stockOk?: boolean;
  stockUnknown?: boolean;
  stockRows?: Array<{ stockId: string; label: string; unit: string; perUnit: number; required: number; available: number | null; enough: boolean }>;
  minQtyStockOk?: boolean;
  altItemId?: string | null;
  altNama?: string | null;
  altHarga?: number | null;
  altTotal?: number | null;
  status: 'ready' | 'needs_attention' | 'approved';
  alternatives: Array<{ day: string; remaining: number }>;
  waText: string;
}

export interface ProductionDayView {
  day: string;
  capacity: number;
  booked: number;
  remaining: number;
}

export type CaseId =
  | 'chat-katering' | 'keluhan-toko-online' | 'reservasi-salon'
  | 'pengadaan-restoran' | 'ulasan-kedai-kopi' | 'tanya-sdm';
export type ChatContext = CaseId | 'all';

export interface RecommendationView {
  id: string;
  label: string;
  detail: string;
  scenarioId: CaseId;
  actionId: string;
}

export interface PendingApprovalView {
  id: string;
  kind: string;
  title: string;
  text: string;
  approveLabel: string;
  scenarioId: CaseId;
}

export interface CaseFactView {
  id: CaseId;
  title: Record<Lang, string>;
  fact: Record<Lang, string>;
}

export interface ChatPanelsView {
  toko?: {
    total: number; lateCount: number; deliveredCount: number; asOf: string;
    lateOrders: Array<{ orderId: string; pelanggan: string; barang: string; status: string; kurir: string; kota: string; lateDays: number; checked: boolean }>;
  };
  salon?: {
    requests: number; conflicts: number;
    bookings: Array<{ bookingId: string; slotLabel: string; staff: string; customer: string; service: string }>;
    focusStaff: string; focusDay: string;
    freeSlots: Array<{ id: string; label: string }>;
    conflictRequests: Array<{ nama: string; staf: string; hari: string; jam: string; layanan: string }>;
  };
  pengadaan?: {
    poId: string; sjId: string; invoiceId: string; supplier: string; item: string;
    billedLabel: string; correctLabel: string; gapLabel: string; hasGap: boolean;
    receivedQty: number; orderedQty: number; priceVariancePct: number;
  };
  ulasan?: {
    total: number; avg: number; lowCount: number; branch: string | null;
    branches: Array<{ name: string; count: number; low: number; avg: number }>;
    topThemeLabel: string | null;
    samples: Array<{ cabang: string; rating: number; teks: string; tanggal: string }>;
  };
  sdm?: {
    sections: Array<{ id: string; title: string }>;
    questions: Array<{ index: number; text: string; answered: boolean; sectionTitle: string | null }>;
  };
}

export interface ChatStateView {
  welcome?: Record<Lang, { text: string; suggestions: string[] }>;
  ok?: boolean;
  message?: string;
  sessionId: string;
  lang: Lang;
  engine: 'kuon-1' | 'rule-based';
  dbEngine?: 'sqlite' | 'memory';
  shop: { name: string; tagline: Record<Lang, string> };
  catalog: SessionCatalogItemView[];
  production: ProductionDayView[];
  messages: ChatMessageView[];
  draftProduct: ProductDraftView | null;
  quote: QuoteView | null;
  suggestions: string[];
  recommendations?: RecommendationView[];
  activeContext?: ChatContext;
  contextMeta?: { title: Record<Lang, string>; greeting: Record<Lang, string> };
  cases?: CaseFactView[];
  panels?: ChatPanelsView;
  pendingApproval?: PendingApprovalView | null;
  lastArtifact?: { kind: string; label: string; text?: string } | null;
  artifacts?: string[];
  expiresAt: string;
}

export class ChatServerUnavailableError extends Error {
  constructor() {
    super('server_unavailable');
    this.name = 'ChatServerUnavailableError';
  }
}

export class ChatSessionExpiredError extends Error {
  constructor() {
    super('session_expired');
    this.name = 'ChatSessionExpiredError';
  }
}

async function chatRequest<T extends ChatStateView>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    // Harus lebih panjang dari KUON_TIMEOUT_MS Worker (18 detik) + overhead jaringan,
    // supaya browser tidak memutus koneksi sebelum Kuon 1 / fallback selesai menjawab.
    res = await fetch(path, { ...init, signal: AbortSignal.timeout(30000) });
  } catch {
    throw new ChatServerUnavailableError();
  }
  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new ChatServerUnavailableError();
  }
  const payload = (await res.json().catch(() => null)) as (T & { error?: { code?: string; message?: string } }) | null;
  if (!payload) throw new ChatServerUnavailableError();
  // Body state (termasuk 400 validasi / 409 basi) tetap dipakai frontend apa adanya.
  if (typeof payload.sessionId === 'string' && Array.isArray(payload.catalog)) {
    return payload;
  }
  if (payload.error?.code === 'chat_session_not_found') throw new ChatSessionExpiredError();
  if (payload.error?.code === 'demo_unavailable') throw new ChatServerUnavailableError();
  throw new Error(payload.error?.message ?? `HTTP ${res.status}`);
}

function jsonInit(body: unknown): RequestInit {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

export function createChatSession(lang: Lang): Promise<ChatStateView> {
  return chatRequest('/api/demo/chat/sessions', jsonInit({ lang }));
}

export function fetchChatSession(sessionId: string): Promise<ChatStateView> {
  return chatRequest(`/api/demo/chat/sessions/${sessionId}`);
}

export function postChatMessage(sessionId: string, text: string, lang: Lang): Promise<ChatStateView> {
  return chatRequest(`/api/demo/chat/sessions/${sessionId}/messages`, jsonInit({ text, lang }));
}

export interface DraftFieldsPayload {
  nama: string;
  harga: string;
  minOrder: string;
  satuan: string;
  kategori: string;
  deskripsi: string;
}

export function reviseChatDraft(sessionId: string, draftId: string, version: number, fields: DraftFieldsPayload): Promise<ChatStateView> {
  return chatRequest(`/api/demo/chat/sessions/${sessionId}/draft`, jsonInit({ action: 'revise', draftId, version, fields }));
}

export function saveChatDraft(sessionId: string, draftId: string, version: number, fields: DraftFieldsPayload): Promise<ChatStateView> {
  return chatRequest(`/api/demo/chat/sessions/${sessionId}/draft`, jsonInit({ action: 'save', draftId, version, fields }));
}

export function cancelChatDraft(sessionId: string): Promise<ChatStateView> {
  return chatRequest(`/api/demo/chat/sessions/${sessionId}/draft`, jsonInit({ action: 'cancel' }));
}

export function reviseChatQuote(sessionId: string, quoteId: string, qty: number, day: string, itemId?: string): Promise<ChatStateView> {
  return chatRequest(`/api/demo/chat/sessions/${sessionId}/quote`, jsonInit(itemId ? { action: 'revise', quoteId, qty, day, itemId } : { action: 'revise', quoteId, qty, day }));
}

export function approveChatQuote(sessionId: string, quoteId: string): Promise<ChatStateView> {
  return chatRequest(`/api/demo/chat/sessions/${sessionId}/quote`, jsonInit({ action: 'approve', quoteId }));
}

export function cancelChatQuote(sessionId: string): Promise<ChatStateView> {
  return chatRequest(`/api/demo/chat/sessions/${sessionId}/quote`, jsonInit({ action: 'cancel' }));
}

export function resetChatSession(sessionId: string, lang: Lang): Promise<ChatStateView> {
  return chatRequest(`/api/demo/chat/sessions/${sessionId}/reset`, jsonInit({ lang }));
}

export function postChatAction(sessionId: string, actionId: string, lang: Lang): Promise<ChatStateView> {
  return chatRequest(`/api/demo/chat/sessions/${sessionId}/action`, jsonInit({ actionId, lang }));
}

export function decideChatApproval(sessionId: string, approvalId: string, decision: 'approve' | 'reject'): Promise<ChatStateView> {
  return chatRequest(`/api/demo/chat/sessions/${sessionId}/approval`, jsonInit({ approvalId, decision }));
}

export function setChatContext(sessionId: string, context: ChatContext, lang: Lang): Promise<ChatStateView> {
  return chatRequest(`/api/demo/chat/sessions/${sessionId}/context`, jsonInit({ context, lang }));
}

export function chatArtifactUrl(sessionId: string, kind: string): string {
  return `/api/demo/chat/sessions/${sessionId}/artifact?kind=${encodeURIComponent(kind)}`;
}

export function quoteDownloadUrl(sessionId: string, kind: 'md' | 'csv'): string {
  return `/api/demo/chat/sessions/${sessionId}/quote/download?kind=${kind}`;
}

export function quoteWaLink(waText: string): string {
  return `https://wa.me/?text=${encodeURIComponent(waText)}`;
}

export function formatRupiah(n: number): string {
  return `Rp${n.toLocaleString('id-ID')}`;
}
