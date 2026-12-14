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
  | 'pengadaan-restoran' | 'tutup-buku-gl' | 'food-cost-fnb' | 'evaluasi-rfq'
  | 'ulasan-kedai-kopi' | 'tanya-sdm' | 'purchase-request' | 'goods-receipt'
  | 'production-order' | 'sales-pos' | 'budget-control' | 'fixed-assets';
export type ChatContext = CaseId | 'all';

export interface GlJournalRowView {
  journalId: string;
  postingDate: string;
  postingTime: string;
  outlet: string;
  accountCode: string;
  accountName: string;
  counterpartCode: string;
  amount: number;
  amountLabel: string;
  status: 'anomaly' | 'missing_evidence' | 'clean';
  flagReason: string;
  memo: string;
  reviewed: boolean;
}

export interface GlPanelView {
  periodLabel: string;
  hppCompareLabel: string;
  total: number;
  anomalyCount: number;
  missingEvidenceCount: number;
  cleanCount: number;
  reviewedCount: number;
  rows: GlJournalRowView[];
}

export interface FoodCostRowView {
  rowId: string;
  outlet: string;
  ingredient: string;
  unit: string;
  portionsSold: number;
  theoreticalQty: number;
  actualQty: number;
  varianceQty: number;
  variancePct: number;
  unitCost: number;
  varianceIdr: number;
  varianceIdrLabel: string;
  recordedWaste: number;
  status: 'over' | 'ok';
  reviewed: boolean;
}

export interface FoodCostPanelView {
  periodLabel: string;
  tolerancePct: number;
  totalVarianceLabel: string;
  overCount: number;
  topOutlet: string;
  outlets: string[];
  rows: FoodCostRowView[];
}

export interface RfqQuoteRowView {
  quoteId: string;
  vendor: string;
  item: string;
  qty: number;
  unitPrice: number;
  unitPriceLabel: string;
  taxIncluded: boolean;
  shippingIdr: number;
  shippingLabel: string;
  landedTotal: number;
  landedLabel: string;
  leadTimeDays: number;
  paymentTerms: string;
  certCompliant: boolean;
  complianceNote: string;
  recommended: boolean;
  selected: boolean;
}

export interface RfqPanelView {
  rfqId: string;
  itemLabel: string;
  qtyLabel: string;
  recommendedQuoteId: string;
  recommendedVendor: string;
  selectedQuoteId: string | null;
  savingsLabel: string;
  compliantCount: number;
  nonCompliantCount: number;
  rows: RfqQuoteRowView[];
}

export interface PrInventoryRowView {
  sku: string;
  itemName: string;
  unit: string;
  stockQty: number;
  minStock: number;
  unitPrice: number;
  unitPriceLabel: string;
  preferredVendor: string;
  warehouse: string;
  updatedAt: string;
  lowStock: boolean;
  stockLabel: string;
}

export interface PrRequestRowView {
  prId: string;
  requester: string;
  outlet: string;
  itemName: string;
  sku: string;
  qty: number;
  unit: string;
  qtyLabel: string;
  unitPrice: number;
  unitPriceLabel: string;
  estTotal: number;
  estTotalLabel: string;
  vendor: string;
  status: string;
  approvalLevel: string;
  note: string;
  isNew: boolean;
  createdAt: string;
}

export interface PrPanelView {
  lowStockCount: number;
  openPrCount: number;
  totalBudgetLabel: string;
  budgetLimitIdr: number;
  inventory: PrInventoryRowView[];
  requests: PrRequestRowView[];
}

export interface GrRowView {
  docId: string;
  docType: 'PO_OPEN' | 'GR' | 'GD';
  refPo: string;
  counterparty: string;
  itemName: string;
  sku: string;
  orderedQty: number;
  receivedQty: number;
  unit: string;
  status: string;
  note: string;
  isNew: boolean;
  qtyLabel: string;
}

export interface GrPanelView {
  openPoCount: number;
  grCount: number;
  gdCount: number;
  discrepancyCount: number;
  rows: GrRowView[];
}

export interface ProductionRowView {
  woId: string;
  productName: string;
  targetQty: number;
  unit: string;
  ingredientSku: string;
  ingredientName: string;
  ingredientPerUnit: number;
  ingredientUnit: string;
  requiredQty: number;
  requiredLabel: string;
  targetLabel: string;
  estCogsTotal: number;
  estCogsLabel: string;
  outlet: string;
  status: string;
  note: string;
  isNew: boolean;
  createdAt: string;
}

export interface ProductionPanelView {
  total: number;
  completedCount: number;
  waitingCount: number;
  scheduledCount: number;
  rows: ProductionRowView[];
}

export interface SalesRowView {
  shiftId: string;
  shiftDate: string;
  outlet: string;
  posTotal: number;
  posLabel: string;
  cashExpected: number;
  cashExpectedLabel: string;
  cashActual: number;
  cashActualLabel: string;
  qrisTotal: number;
  qrisLabel: string;
  voidCount: number;
  voidIdr: number;
  voidLabel: string;
  varianceIdr: number;
  varianceLabel: string;
  status: string;
  note: string;
  reconciled: boolean;
  createdAt: string;
}

export interface SalesPanelView {
  totalPosIdr: number;
  totalPosLabel: string;
  selisihCount: number;
  reconciledCount: number;
  openCount: number;
  rows: SalesRowView[];
}

export interface BudgetRowView {
  budgetId: string;
  department: string;
  category: string;
  periodLabel: string;
  allocatedIdr: number;
  allocatedLabel: string;
  spentIdr: number;
  spentLabel: string;
  remainingIdr: number;
  remainingLabel: string;
  utilizationPct: number;
  utilizationLabel: string;
  status: string;
  lastTransferNote: string;
  updatedAt: string;
}

export interface BudgetPanelView {
  periodLabel: string;
  totalAllocatedLabel: string;
  totalSpentLabel: string;
  alertCount: number;
  overCount: number;
  rows: BudgetRowView[];
}

export interface FixedAssetRowView {
  assetId: string;
  assetName: string;
  location: string;
  acquireDate: string;
  costIdr: number;
  costLabel: string;
  usefulLifeMonths: number;
  monthlyDeprIdr: number;
  monthlyDeprLabel: string;
  bookValueIdr: number;
  bookValueLabel: string;
  maintenanceDue: boolean;
  deprPosted: boolean;
  status: string;
  updatedAt: string;
}

export interface FixedAssetsPanelView {
  total: number;
  activeCount: number;
  serviceCount: number;
  postedCount: number;
  unpostedCount: number;
  totalMonthlyDeprIdr: number;
  totalMonthlyDeprLabel: string;
  totalBookValueLabel: string;
  rows: FixedAssetRowView[];
}

export interface ChatAuditEntryView {
  id: number;
  context: string;
  tool: string;
  sql: string;
  summary: string;
  actor: string;
  createdAt: string;
}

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
  gl?: GlPanelView;
  foodCost?: FoodCostPanelView;
  rfq?: RfqPanelView;
  pr?: PrPanelView;
  gr?: GrPanelView;
  production?: ProductionPanelView;
  sales?: SalesPanelView;
  budget?: BudgetPanelView;
  assets?: FixedAssetsPanelView;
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
  auditLog?: ChatAuditEntryView[];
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

const CLIENT_REQUEST_TIMEOUT_MS = 40000;
const CLIENT_STREAM_TIMEOUT_MS = 45000;

async function chatRequest<T extends ChatStateView>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    // Harus lebih panjang dari KUON_TIMEOUT_MS Worker (24 detik) + cold start & overhead jaringan,
    // supaya browser tidak memutus koneksi sebelum Kuon 1 / fallback selesai menjawab.
    res = await fetch(path, { ...init, signal: AbortSignal.timeout(CLIENT_REQUEST_TIMEOUT_MS) });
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

export interface ChatStreamStageEvent {
  stage: 'db_done';
  traceCount: number;
  tools: string[];
  engine: 'kuon-1' | 'rule-based';
}

export interface PostChatMessageStreamCallbacks {
  onStage?: (stage: ChatStreamStageEvent) => void;
  onToken?: (delta: string) => void;
  signal?: AbortSignal;
}

export async function postChatMessageStream(
  sessionId: string,
  text: string,
  lang: Lang,
  callbacks?: PostChatMessageStreamCallbacks,
): Promise<ChatStateView> {
  const controller = new AbortController();
  const externalSignal = callbacks?.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  const timeoutId = setTimeout(() => controller.abort(), CLIENT_STREAM_TIMEOUT_MS);
  try {
    let res: Response;
    try {
      res = await fetch(`/api/demo/chat/sessions/${sessionId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream, application/json' },
        body: JSON.stringify({ text, lang, stream: true }),
        signal: controller.signal,
      });
    } catch (err) {
      if (callbacks?.signal?.aborted) throw err;
      throw new ChatServerUnavailableError();
    }

    const contentType = res.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const payload = (await res.json().catch(() => null)) as (ChatStateView & { error?: { code?: string; message?: string } }) | null;
      if (!payload) throw new ChatServerUnavailableError();
      if (typeof payload.sessionId === 'string' && Array.isArray(payload.catalog)) {
        return payload;
      }
      if (payload.error?.code === 'chat_session_not_found') throw new ChatSessionExpiredError();
      if (payload.error?.code === 'demo_unavailable') throw new ChatServerUnavailableError();
      throw new Error(payload.error?.message ?? `HTTP ${res.status}`);
    }

    if (contentType.includes('text/event-stream') && res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalState: ChatStateView | null = null;

      const parseBlock = (block: string) => {
        let eventName = 'message';
        const dataLines: string[] = [];
        for (const line of block.split('\n')) {
          if (line.startsWith(':')) continue;
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            let value = line.slice(5);
            if (value.startsWith(' ')) value = value.slice(1);
            dataLines.push(value);
          }
        }
        if (dataLines.length === 0) return;
        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;
        } catch {
          return;
        }
        if (!parsed || typeof parsed !== 'object') return;

        if (eventName === 'stage') {
          if (
            parsed.stage === 'db_done' &&
            typeof parsed.traceCount === 'number' &&
            Array.isArray(parsed.tools) &&
            parsed.tools.every((tool) => typeof tool === 'string') &&
            (parsed.engine === 'kuon-1' || parsed.engine === 'rule-based')
          ) {
            callbacks?.onStage?.(parsed as unknown as ChatStreamStageEvent);
          }
          return;
        }
        if (eventName === 'token') {
          if (typeof parsed.delta === 'string' && parsed.delta) {
            callbacks?.onToken?.(parsed.delta);
          }
          return;
        }
        if (eventName === 'done') {
          if (typeof parsed.sessionId === 'string' && Array.isArray(parsed.catalog)) {
            finalState = parsed as unknown as ChatStateView;
          }
          return;
        }
        if (eventName === 'error') {
          if (typeof parsed.sessionId === 'string' && Array.isArray(parsed.catalog)) {
            finalState = parsed as unknown as ChatStateView;
            return;
          }
          if (parsed.code === 'chat_session_not_found') throw new ChatSessionExpiredError();
          if (parsed.code === 'demo_unavailable') throw new ChatServerUnavailableError();
          throw new Error(typeof parsed.message === 'string' ? parsed.message : 'Request failed');
        }
      };

      try {
        while (true) {
          let done = false;
          let value: Uint8Array | undefined;
          try {
            const chunk = await reader.read();
            done = chunk.done;
            value = chunk.value;
          } catch (err) {
            if (callbacks?.signal?.aborted) throw err;
            throw new ChatServerUnavailableError();
          }
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          buffer = buffer.replace(/\r\n/g, '\n');
          let sepIndex: number;
          while ((sepIndex = buffer.indexOf('\n\n')) !== -1) {
            const block = buffer.slice(0, sepIndex);
            buffer = buffer.slice(sepIndex + 2);
            parseBlock(block);
          }
        }
        buffer += decoder.decode();
        buffer = buffer.replace(/\r\n/g, '\n');
        let sepIndex: number;
        while ((sepIndex = buffer.indexOf('\n\n')) !== -1) {
          const block = buffer.slice(0, sepIndex);
          buffer = buffer.slice(sepIndex + 2);
          parseBlock(block);
        }
        if (buffer.trim()) {
          parseBlock(buffer);
        }
      } finally {
        try {
          reader.releaseLock();
        } catch {
          // ignore if already released
        }
      }

      if (finalState) return finalState;
      throw new ChatServerUnavailableError();
    }

    throw new ChatServerUnavailableError();
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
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
