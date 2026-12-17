const randomUUID = (): string => crypto.randomUUID();
import { z } from 'zod';
import { getTool } from './tools';
import type { Lang } from './types';
import { cekStokBahan, formatRupiah, seedStock, MENU_RECIPES, type StockNeed, type Store } from './store';
import { formatTimeMin, parseNumberId, slugify, type CatalogRow, type ScenarioDataset } from './datasets';
import { tryLoadPackDataset } from './packs';
import {
  datasetAsOf, evaluateSalonRequest, freeSlotsFor, guideMatch, isDeliveredStatus, isLateOrder,
  keluhanCheck, parseChatRequest, pengadaanCheck, productionForDay, reviewThemes,
  sdmCheck, slotLabel, ulasanCheck,
} from './checks';
import { attachSandboxDb, sandboxDbFor, SQL, type SandboxDB, type SandboxSeed } from './db';
import { generateGroundedTurn, generateGroundedTurnStream, isKuonConfigured, type KuonResponderEnv } from './kuonResponder';
import {
  approvalLevelFor,
  buildFoodCostPanel,
  buildGlPanel,
  buildGrPanel,
  buildPrPanel,
  buildRfqPanel,
  evaluateFoodCostQuery,
  evaluateGlQuery,
  evaluateGrQuery,
  evaluatePrQuery,
  evaluateRfqQuery,
  seedErpInventory,
  seedFoodCost,
  seedGlJournals,
  seedGoodsReceipts,
  seedPurchaseRequests,
  seedRfqQuotes,
  type ErpInventorySeedRow,
  type FoodCostPanelView,
  type GlPanelView,
  type GoodsReceiptSeedRow,
  type GrAction,
  type GrPanelView,
  type PrDraftLine,
  type PrPanelView,
  type PurchaseRequestSeedRow,
  type RfqPanelView,
  type HargaPasarSnapshotView,
  type ReputasiVendorSnapshotView,
} from './backOfficeData';
import {
  buildBudgetPanel,
  buildFixedAssetsPanel,
  buildProductionPanel,
  buildSalesPanel,
  budgetStatusFor,
  evaluateBudgetQuery,
  evaluateFixedAssetQuery,
  evaluateProductionQuery,
  evaluateSalesQuery,
  seedBudgets,
  seedFixedAssets,
  seedProductionOrders,
  seedSalesDaily,
  type AssetDeprAction,
  type BudgetPanelView,
  type BudgetSeedRow,
  type BudgetTransferAction,
  type FixedAssetSeedRow,
  type FixedAssetsPanelView,
  type ProductionAction,
  type ProductionOrderSeedRow,
  type ProductionPanelView,
  type SalesAction,
  type SalesDailySeedRow,
  type SalesPanelView,
} from './erpSuiteData';

/**
 * Percakapan chat sesi untuk ruang kerja utama /demo-agentic.
 *
 * Satu sesi = satu katalog sandbox di memori server (salinan 15 menu pack
 * chat-katering + produk baru sesi ini), satu usulan produk, satu usulan
 * penawaran. Tulis hanya terjadi lewat tombol Simpan/Setujui di UI yang
 * memanggil endpoint keputusan server; server menerbitkan approval token
 * satu kali yang terikat (sessionId, draftId, version) lalu memanggil
 * tool `simpan_menu_katalog` internal. Teks chat biasa ("setuju") dan
 * panggilan MCP langsung tanpa token sama-sama ditolak untuk menulis.
 *
 * Jalur percakapan ini berbasis aturan deterministik di server (bukan
 * model Kuon 1 live): setiap langkah memilih tool berdasarkan hasil tool
 * sebelumnya dan jejaknya disimpan apa adanya di pesan asisten.
 */

export type { Lang };

export interface SessionCatalogItem extends CatalogRow {
  kategori: string;
  deskripsi: string;
  isNew?: boolean;
}

export interface ChatTraceStep {
  tool: string;
  summary: string;
  detail?: unknown;
  /** Query basis data sesi yang benar-benar dijalankan langkah ini. */
  sql?: string;
}

export interface ChatMessage {
  id: string;
  context?: ChatContext;
  role: 'user' | 'assistant';
  text: string;
  ts: string;
  trace?: ChatTraceStep[];
  /** True bila teks balasan dihasilkan ulang Kuon 1 dari fakta terverifikasi. */
  aiReply?: boolean;
}

export interface ProductDraft {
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

export interface QuoteDraft {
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
  /** Hasil cek stok bahan di data contoh untuk qty yang diminta. */
  stockOk: boolean;
  stockUnknown: boolean;
  stockRows: StockNeed[];
  /** Apakah stok cukup bila jumlah dinaikkan ke minimum menu ini. */
  minQtyStockOk: boolean;
  /** Menu alternatif katalog yang muat pada jumlah yang sama (minimum, kapasitas, stok), bila ada. */
  altItemId: string | null;
  altNama: string | null;
  altHarga: number | null;
  altTotal: number | null;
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

export const CASE_IDS = [
  'chat-katering', 'keluhan-toko-online', 'reservasi-salon',
  'pengadaan-restoran', 'tutup-buku-gl', 'food-cost-fnb', 'evaluasi-rfq',
  'ulasan-kedai-kopi', 'tanya-sdm', 'purchase-request', 'goods-receipt',
  'production-order', 'sales-pos', 'budget-control', 'fixed-assets',
] as const;
export type CaseId = (typeof CASE_IDS)[number];
export type ChatContext = CaseId | 'all';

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

export interface ChatSessionView {
  welcome?: Record<Lang, { text: string; suggestions: string[] }>;
  sessionId: string;
  lang: Lang;
  engine: 'rule-based' | 'kuon-1';
  dbEngine: 'sqlite' | 'memory';
  shop: { name: string; tagline: Record<Lang, string> };
  catalog: SessionCatalogItem[];
  production: ProductionDayView[];
  messages: ChatMessage[];
  draftProduct: ProductDraft | null;
  quote: QuoteDraft | null;
  suggestions: string[];
  recommendations: RecommendationView[];
  activeContext: ChatContext;
  contextMeta: { title: Record<Lang, string>; greeting: Record<Lang, string> };
  cases: CaseFactView[];
  panels: ChatPanelsView;
  pendingApproval: PendingApprovalView | null;
  lastArtifact: { kind: string; label: string; text?: string } | null;
  artifacts: string[];
  auditLog: ChatAuditEntryView[];
  expiresAt: string;
}

export interface SalonBookingRec {
  bookingId: string; slotId: string; slotLabel: string; staff: string;
  customer: string; service: string;
}

export interface PendingApprovalState {
  id: string;
  kind: 'toko-tiket' | 'salon-booking' | 'pengadaan-klarifikasi' | 'ulasan-response' | 'sdm-answer' | 'sdm-hr' | 'katering-tanya' | 'gl-checklist' | 'food-cost-action' | 'rfq-award' | 'erp-pr' | 'erp-gr' | 'erp-gd' | 'erp-wo' | 'erp-sales' | 'erp-budget' | 'erp-asset-depr';
  scenarioId: CaseId;
  title: Record<Lang, string>;
  text: string;
  approveLabel: Record<Lang, string>;
  orderId?: string;
  slotId?: string;
  slotLabel?: string;
  staff?: string;
  customer?: string;
  service?: string;
  branch?: string;
  question?: string;
  targetIds?: string[];
  prItems?: PrDraftLine[];
  prOutlet?: string;
  grAction?: GrAction;
  productionAction?: ProductionAction;
  salesAction?: SalesAction;
  budgetAction?: BudgetTransferAction;
  assetAction?: AssetDeprAction;
}

export interface ChatSession {
  id: string;
  lang: Lang;
  createdAt: number;
  expiresAt: number;
  catalog: SessionCatalogItem[];
  production: Record<string, { capacity: number; booked: number }>;
  messages: ChatMessage[];
  draftProduct: ProductDraft | null;
  quote: QuoteDraft | null;
  pendingQuote: { itemId: string | null; qty: number | null; day: string | null } | null;
  suggestions: string[];
  suggestionsManual: boolean;
  lastCreatedId: string | null;
  activeContext: ChatContext;
  recommendations: RecommendationView[];
  offeredActions: Map<string, string>;
  paused: Map<ChatContext, Pick<ChatSession, 'pendingApproval' | 'suggestionsManual' | 'suggestions' | 'recommendations' | 'lastArtifact'>>;
  waitingForMenu: boolean;
  waitingForStaffDay: string | null;
  salonAwaitDay: string | null;
  tokoAwaitingNumber: boolean;
  lateListViewed: boolean;
  pendingApproval: PendingApprovalState | null;
  lastArtifact: { kind: string; label: string } | null;
  artifacts: string[];
  artifactTexts: Record<string, string>;
  // State per kasus — hanya milik sesi ini (tidak menyentuh store global).
  tokoChecked: string[];
  tokoLastOrderId: string | null;
  tokoLastDelayed: boolean;
  tokoTickets: Array<{ ticketId: string; orderId: string }>;
  salonBookings: SalonBookingRec[];
  salonCheckedKeys: string[];
  salonPending: { staff: string; hari: string; jamMin: number; durasiMenit: number; nama: string; layanan: string; options: Array<{ id: string; label: string }> } | null;
  salonSeq: number;
  pengadaanViewed: boolean;
  pengadaanApproved: boolean;
  ulasanBranch: string | null;
  ulasanRespondedBranches: string[];
  sdmLastIndex: number | null;
  sdmHandledIndexes: number[];
  glReviewedIds: string[];
  foodCostReviewedIds: string[];
  rfqSelectedQuoteId: string | null;
  /** Cadangan memori untuk ERP PR/GR bila SQLite tidak terikat (dbEngine memory). */
  erpPrCreated: PurchaseRequestSeedRow[];
  erpGrCreated: GoodsReceiptSeedRow[];
  erpInventoryDelta: Record<string, number>;
  erpPoUpdates: Record<string, { receivedQty: number; status: string; note: string }>;
  /** Cadangan memori 4 modul ERP lanjutan bila SQLite tidak terikat (dbEngine memory). */
  erpWoCreated: ProductionOrderSeedRow[];
  erpWoCompleted: string[];
  erpSalesUpdates: Record<string, { status: string; reconciled: boolean }>;
  erpBudgetDelta: Record<string, number>;
  erpBudgetNotes: Record<string, string>;
  erpAssetPostedIds: string[];
  auditTrail: ChatAuditEntryView[];
  lastIntentKind: string | null;
  /** Engine balasan terakhir sesi ini; kosong = rule-based. */
  engine?: 'kuon-1' | 'rule-based';
}

const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_SESSIONS = 500;
const MAX_MESSAGE_CHARS = 1000;
const MAX_MESSAGES = 200;
const MAX_NEW_PRODUCTS = 50;
const WEEK_ORDER = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const DAY_ALIASES: Record<string, string> = {
  senin: 'Senin', monday: 'Senin', selasa: 'Selasa', tuesday: 'Selasa', rabu: 'Rabu',
  wednesday: 'Rabu', kamis: 'Kamis', thursday: 'Kamis', jumat: 'Jumat', friday: 'Jumat',
  sabtu: 'Sabtu', saturday: 'Sabtu', minggu: 'Minggu', sunday: 'Minggu',
};
const UNITS = ['kotak', 'box', 'porsi', 'paket', 'pax', 'cup', 'orang'];
const QUOTE_WORDS = new Set([
  ...UNITS, ...Object.keys(DAY_ALIASES), 'boxes', 'menu', 'produk', 'untuk', 'hari', 'ini', 'itu', 'yang', 'dan',
  'dengan', 'order', 'pesan', 'buat', 'buatkan', 'penawaran', 'estimasi', 'hitung', 'harga', 'tolong',
  'ganti', 'ubah', 'jadi', 'ke', 'saja', 'aja', 'tadi', 'baru', 'jumlah', 'jumlahnya', 'ya', 'kalau',
  'make', 'a', 'quote', 'quotation', 'for', 'on', 'the', 'of', 'please', 'change', 'to', 'item', 'new', 'instead',
  'portions', 'packages', 'people', 'cups',
  // Kata wajar pesan pelanggan ("Kak, Selasa bisa pesan 20 nasi kotak rendang? Berapa totalnya?")
  // tidak boleh ikut menjadi kata kunci nama menu.
  'kak', 'bisa', 'berapa', 'totalnya', 'total', 'rincian', 'nasi', 'rice', 'how', 'much', 'in', 'hi', 'hello',
  'can', 'i', 'want', 'have', 'get', 'some', 'me', 'would', 'like',
]);

const L = (lang: Lang, id: string, en: string) => (lang === 'id' ? id : en);
const nowIso = () => new Date().toISOString();
const trunc = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function suggestKategori(nama: string): string {
  const n = nama.toLowerCase();
  if (/snack|kue/.test(n)) return 'Snack box';
  if (/prasmanan|buffet/.test(n)) return 'Prasmanan';
  if (/tumpeng/.test(n)) return 'Tumpeng';
  if (/salad|buah/.test(n)) return 'Salad & buah';
  if (/bubur/.test(n)) return 'Bubur & sarapan';
  if (/kopi|roti|meeting/.test(n)) return 'Paket meeting';
  if (/bento/.test(n)) return 'Bento anak';
  if (/liwet/.test(n)) return 'Paket nasi';
  return 'Nasi kotak';
}

/** Normalisasi nama untuk deteksi duplikat: kecil, tanpa tanda baca, tanpa awalan "Paket X —". */
export function normalizeMenuName(nama: string): string {
  let s = nama.toLowerCase().replace(/&/g, ' dan ');
  s = s.replace(/[^a-z0-9]+/g, ' ').trim();
  s = s.replace(/^paket [a-z0-9] /, '');
  return s.replace(/\s+/g, ' ');
}

function tokenSet(s: string): Set<string> {
  return new Set(normalizeMenuName(s).split(' ').filter(Boolean));
}

export function findDuplicate(catalog: SessionCatalogItem[], nama: string): SessionCatalogItem | null {
  const target = normalizeMenuName(nama);
  if (!target) return null;
  const byEqual = catalog.find((c) => normalizeMenuName(c.nama) === target);
  if (byEqual) return byEqual;
  const targetTokens = tokenSet(nama);
  if (targetTokens.size < 2) return null;
  return catalog.find((c) => {
    const ts = tokenSet(c.nama);
    return ts.size === targetTokens.size && [...targetTokens].every((t) => ts.has(t));
  }) ?? null;
}

/** Baca harga Indonesia: Rp35.000, 35rb, 35k, 35 ribu, 37,5rb, 35000. Mengembalikan rupiah bulat atau null. */
export function parsePriceId(text: string): number | null {
  const t = text.toLowerCase();
  const clean = (n: number) => (Number.isFinite(n) && n >= 1000 && n <= 20_000_000 ? Math.round(n) : null);
  // 37,5rb / 35 rb / 35k / 35 ribu
  const suffix = t.match(/(\d+(?:[.,]\d+)?)\s*(rb|ribu|k)\b/);
  if (suffix) {
    const raw = suffix[1].replace(/\./g, '').replace(',', '.');
    const v = clean(Number(raw) * 1000);
    if (v !== null) return v;
  }
  // Rp35.000 atau angka ribuan bertitik 35.000
  const dotted = t.match(/(\d{1,3}(?:\.\d{3})+)/);
  if (dotted) {
    const v = clean(Number(dotted[1].replace(/\./g, '')));
    if (v !== null) return v;
  }
  // rp35000 / Rp 35000
  const rpPlain = t.match(/rp\s*(\d{3,})/);
  if (rpPlain) {
    const v = clean(Number(rpPlain[1]));
    if (v !== null) return v;
  }
  // 35000 telanjang (hanya dipakai bila konteksnya memang harga)
  const plain = t.match(/\b(\d{4,8})\b/);
  if (plain) {
    const v = clean(Number(plain[1]));
    if (v !== null) return v;
  }
  return null;
}

export function parseFieldPrice(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 1000 && value <= 20_000_000 ? Math.round(value) : null;
  }
  if (typeof value !== 'string') return null;
  const direct = parseNumberId(value);
  if (Number.isFinite(direct) && direct >= 1000) {
    // "35rb" dibaca parseNumberId sebagai 35; suffix rb/k/ribu berarti ribuan.
    if (/\d\s*(rb|ribu|k)\b/i.test(value) && direct < 1000) return cleanThousands(direct);
    return direct <= 20_000_000 ? Math.round(direct) : null;
  }
  return parsePriceId(value);
}

function cleanThousands(n: number): number | null {
  const v = n * 1000;
  return v >= 1000 && v <= 20_000_000 ? v : null;
}

export function parseMinOrder(text: string): { qty: number; unit: string | null } | null {
  const m = text.toLowerCase().match(/(?:minimal|minimum|min\.?)\s*(?:pesanan\s*)?(\d+)\s*(kotak|box|porsi|paket|pax|cup|orang)?/);
  if (!m) return null;
  const qty = Number(m[1]);
  if (!Number.isInteger(qty) || qty < 1 || qty > 100_000) return null;
  return { qty, unit: m[2] ?? null };
}

export function parseDay(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [alias, canonical] of Object.entries(DAY_ALIASES)) {
    if (new RegExp(`\\b${alias}\\b`).test(lower)) return canonical;
  }
  return null;
}

function parseQty(text: string): number | null {
  const m = text.match(/(\d{1,6})\s*(kotak|box|porsi|paket|pax|cup|orang)?\b/i);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

/** Ekstrak nama menu dari perintah buat/tambah. Mengembalikan nama bersih atau null. */
export function extractMenuName(text: string): string | null {
  const raw = text.trim();
  const quoted = raw.match(/(?:menu|produk|item)["'\u201C\u201D]?\s*["'\u201C]([^"'\u201D]{3,80})["'\u201D]/i)
    ?? raw.match(/["'\u201C]([^"'\u201D]{3,80})["'\u201D]/);
  let name = quoted?.[1]?.trim();
  if (!name) {
    const pattern = /(?:buatkan|buat|tambahkan|tambah|add|create|make)(?:\s+menu|\s+produk|\s+item|\s+menu item)?(?:\s+baru)?(?:\s+menu|\s+produk)?\s*[:\-]?\s+(.+)/i;
    const m = raw.match(pattern);
    if (!m) return null;
    name = m[1].trim();
  }
  // Potong klausa harga/minimum yang menempel pada nama.
  name = name
    .replace(/\s+(?:seharga|dengan harga|harga|price|sebesar|rp\s*\d.*|minimal\s*\d.*|minimum\s*\d.*|min\.?\s*\d.*)$/i, '')
    .replace(/,?\s*(?:seharga|dengan harga|harga|price|sebesar)\s+.*$/i, '')
    .replace(/,?\s*(?:minimal|minimum|min\.?)\s+\d+.*$/i, '')
    .replace(/\s+(?:rp|idr)\s*[\d.,]+.*$/i, '')
    .replace(/\s+\d+(?:[.,]\d+)?\s*(?:rb|ribu|k)\b.*$/i, '')
    .replace(/\s+(?:\d{4,8}|\d{1,3}(?:\.\d{3})+)$/, '')
    .replace(/[\s,;:.]+$/u, '')
    .trim();
  // "Buat menu Ayam ... untuk Jumat" pada konteks produk: potong keterangan hari bila jelas keterangan.
  name = name.replace(/\s+(?:untuk|for)\s+(?:senin|selasa|rabu|kamis|jumat|sabtu|minggu|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b.*$/i, '').trim();
  if (name.length < 3 || name.length > 80) return null;
  if (/^(menu|produk|item|baru)$/i.test(name)) return null;
  return name;
}

function isCreateIntent(text: string): boolean {
  return /\b(?:buat|buatkan|tambahkan|tambah|bikin|add|create|make)\s+(?:kan\s+)?(?:satu\s+|sebuah\s+|a\s+|new\s+)?(?:menu|produk|item)\b/i.test(text)
    || (/\b(?:menu|produk|item)\s+baru\b/i.test(text) && !/^\s*(?:ada|apa|apakah|adakah|cari|lihat|rekomendasi|list|show)\b/i.test(text));
}

function isQuoteIntent(text: string): boolean {
  return /\b(penawaran|quote|quotation|estimasi\s*harga|hitung\s*harga|rincian\s*harga|berapa\s*totalnya|berapa\s*total|price\s*breakdown)\b/i.test(text)
    || /\bbuat(?:kan)?\s+penawaran\b/i.test(text)
    || /\bhow\s+much\b/i.test(text);
}

/** Nama hari tampilan EN (nilai internal tetap nama hari ID). */
const DAY_EN: Record<string, string> = {
  Senin: 'Monday', Selasa: 'Tuesday', Rabu: 'Wednesday', Kamis: 'Thursday',
  Jumat: 'Friday', Sabtu: 'Saturday', Minggu: 'Sunday',
};
export function locDay(lang: Lang, text: string): string {
  if (lang === 'id') return text;
  return text.replace(/\b(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu)\b/g, (m) => DAY_EN[m] ?? m);
}

export function baseCatalogFromPack(): SessionCatalogItem[] {
  const ds = tryLoadPackDataset('chat-katering');
  if (!ds || ds.kind !== 'katering') throw new Error('Pack katering tidak terbaca di server demo.');
  return ds.catalog.map((c) => ({
    ...c,
    kategori: suggestKategori(c.nama),
    deskripsi: '',
  }));
}

function baseProductionFromPack(): Record<string, { capacity: number; booked: number }> {
  const ds = tryLoadPackDataset('chat-katering');
  if (!ds || ds.kind !== 'katering') throw new Error('Pack katering tidak terbaca di server demo.');
  return structuredClone(ds.production);
}

/** Ikat DB sandbox ke objek sesi (runtime saja; tidak ikut snapshot JSON). */
export function bindSessionSandbox(session: ChatSession, db: SandboxDB | null): void {
  attachSandboxDb(session, db);
}

function resolveSandboxDb(session?: ChatSession | null, store?: Store | null): SandboxDB | null {
  return sandboxDbFor(session, store);
}

/** Seed sandbox SQLite untuk satu sesi: katalog sesi + pack enam kasus. */
export function buildSandboxSeed(session: ChatSession): SandboxSeed {
  const kel = keluhanDataset();
  const sal = salonDataset();
  const pen = pengadaanDataset();
  const ula = ulasanDataset();
  const sdm = sdmDataset();
  const orders: SandboxSeed['orders'] = [];
  if (kel?.kind === 'keluhan') {
    const asOf = datasetAsOf(kel.orders);
    for (const o of kel.orders) {
      const delayedDays = isLateOrder(o, asOf) ? daysLateOf(o.tglJanjiKirim, asOf) : 0;
      orders.push({
        orderId: o.orderId, customerName: o.pelanggan, channel: 'toko-online', status: o.statusTerakhir,
        promisedDate: o.tglJanjiKirim, courier: o.kurir, trackingNo: o.orderId,
        delayedDays, rawJson: JSON.stringify(o),
      });
    }
  }
  const bookings: SandboxSeed['bookings'] = [];
  if (sal) {
    for (const s of sal.schedule) {
      if (s.status === 'free') continue;
      bookings.push({
        slotId: s.id, staff: s.staff, day: s.hari, timeLabel: slotLabel(s),
        customer: s.holder || (s.status === 'blocked' ? 'Istirahat' : 'Pelanggan lain'),
        service: '', status: s.status === 'blocked' ? 'blocked' : 'seed_booked',
      });
    }
  }
  const stock: SandboxSeed['stock'] = seedStock().map((row) => {
    const recipe: Record<string, number> = {};
    for (const [menuId, recs] of Object.entries(MENU_RECIPES)) {
      const hit = recs.find((r) => r.stockId === row.id);
      if (hit) recipe[menuId] = hit.perUnit;
    }
    return { stockId: row.id, label: row.label, unit: row.unit, available: row.qty, recipeJson: JSON.stringify(recipe) };
  });
  return {
    catalog: session.catalog.map((c) => ({ id: c.id, nama: c.nama, harga: c.harga, minOrder: c.minOrder, satuan: c.satuan, kategori: c.kategori, deskripsi: c.deskripsi, isNew: Boolean(c.isNew) })),
    stock,
    production: Object.entries(session.production).map(([day, p]) => ({ day, capacity: p.capacity, booked: p.booked })),
    orders,
    bookings,
    procurement: pen ? [{
      poId: pen.po.id, supplier: pen.po.supplier, item: pen.po.item, orderedQty: pen.po.qty,
      receivedQty: pen.sj.qtyDiterima, poPrice: pen.po.hargaSatuan, billedPrice: pen.invoice.hargaSatuan,
      sjId: pen.sj.id, invoiceId: pen.invoice.id,
    }] : [],
    reviews: ula ? ula.reviews.map((r, idx) => ({
      reviewId: `rev-${idx + 1}`, branch: r.cabang, rating: r.rating, theme: reviewThemes(r.teks).join(','), text: r.teks,
    })) : [],
    hrDocs: sdm ? sdm.sections.map((s) => ({ sectionId: s.id, title: s.title, content: s.body })) : [],
  };
}

/** Catat aksi yang sudah disetujui manusia ke memori sesi & sandbox_audit_log. */
function logApprovalAudit(session: ChatSession, store: Store | null, context: string, toolName: string, summary: string): void {
  const createdAt = nowIso();
  const db = resolveSandboxDb(session, store);
  session.auditTrail = session.auditTrail ?? [];
  session.auditTrail.push({
    id: session.auditTrail.length + 1,
    context,
    tool: toolName,
    sql: db ? SQL.auditInsert : '',
    summary,
    actor: 'manusia',
    createdAt,
  });
  if (!db) return;
  try {
    db.insertAudit(session.id, { context, toolName, sqlPreview: SQL.auditInsert, summary, actor: 'manusia', createdAt });
  } catch { /* audit adalah jejak tambahan; balasan demo tetap jalan */ }
}

function welcomeText(lang: Lang): string {
  return lang === 'id'
    ? 'Halo, saya Kuon — asisten untuk usaha Anda. Semua di sini hanya contoh, bukan data sungguhan. Ketuk satu contoh di bawah: Kuon yang mengecek, lalu menyiapkan usulan jawaban. Anda tinggal memeriksa dan menyetujui. Tidak ada yang terkirim sebelum Anda setuju.'
    : 'Hi, I’m Kuon — an assistant for your business. Everything here is just an example, not real data. Tap a sample below: Kuon checks the data, then prepares a proposed reply. You only need to review and approve it. Nothing is sent before you approve.';
}

export const CONTEXT_META: Record<ChatContext, { title: Record<Lang, string>; greeting: Record<Lang, string> }> = {
  all: {
    title: { id: 'Kuon · Asisten untuk usaha Anda', en: 'Kuon · Assistant for your business' },
    greeting: {
      id: 'Mau mulai dari mana? Pilih contoh di bawah — semua hanya data contoh.',
      en: 'Where would you like to start? Pick a sample below — everything is sample data.',
    },
  },
  'chat-katering': {
    title: { id: 'Kuon · Katering', en: 'Kuon · Catering' },
    greeting: {
      id: 'Pelanggan tanya harga pesanan. Kuon cek menunya, hitung totalnya, lalu siapkan usulan balasan.',
      en: 'A customer asks for the price of an order. Kuon checks the menu, adds up the total, and prepares a proposed reply.',
    },
  },
  'keluhan-toko-online': {
    title: { id: 'Kuon · Toko online', en: 'Kuon · Online store' },
    greeting: {
      id: 'Pelanggan tanya paket yang belum sampai. Kuon cek pesanannya dan siapkan usulan balasan.',
      en: 'A customer asks about a parcel that has not arrived. Kuon checks the order and prepares a proposed reply.',
    },
  },
  'reservasi-salon': {
    title: { id: 'Kuon · Salon', en: 'Kuon · Salon' },
    greeting: {
      id: 'Pelanggan minta jadwal. Kuon cek jam yang kosong dan yang sudah terisi.',
      en: 'A customer asks for an appointment. Kuon checks which times are free and which clash.',
    },
  },
  'pengadaan-restoran': {
    title: { id: 'Kuon · Cek tagihan pemasok', en: 'Kuon · Check the supplier bill' },
    greeting: {
      id: 'Tagihan beras lebih besar dari pesanan dan bukti terima barang. Kuon cek selisihnya sebelum Anda bayar.',
      en: 'The rice bill is higher than the order and the delivery proof. Kuon checks the difference before you pay.',
    },
  },
  'tutup-buku-gl': {
    title: { id: 'Kuon · Rapikan pembukuan akhir bulan', en: 'Kuon · Tidy up the month-end books' },
    greeting: {
      id: 'Ada biaya bahan yang naiknya tidak wajar dan catatan yang belum lengkap. Kuon bantu rapikan sebelum bulan ditutup.',
      en: 'Ingredient costs rose unusually and some records are incomplete. Kuon helps tidy them before the month is closed.',
    },
  },
  'food-cost-fnb': {
    title: { id: 'Kuon · Cek bahan baku yang boros', en: 'Kuon · Check wasted ingredients' },
    greeting: {
      id: 'Kuon bandingkan bahan yang seharusnya terpakai menurut resep dengan yang benar-benar terpakai di dapur.',
      en: 'Kuon compares the ingredients the recipe calls for with what the kitchen actually used.',
    },
  },
  'evaluasi-rfq': {
    title: { id: 'Kuon · Bandingkan harga penawaran', en: 'Kuon · Compare supplier offers' },
    greeting: {
      id: 'Kuon bandingkan harga dari beberapa pemasok, termasuk ongkir dan pajak, supaya Anda pilih yang paling murah dan aman.',
      en: 'Kuon compares prices from several suppliers, including shipping and tax, so you can pick the cheapest safe one.',
    },
  },
  'ulasan-kedai-kopi': {
    title: { id: 'Kuon · Kedai kopi', en: 'Kuon · Coffee shops' },
    greeting: {
      id: 'Lihat keluhan pelanggan per cabang dan siapkan usulan balasan.',
      en: 'See customer complaints by branch and prepare a proposed reply.',
    },
  },
  'tanya-sdm': {
    title: { id: 'Kuon · Tanya aturan kerja', en: 'Kuon · Ask about work rules' },
    greeting: {
      id: 'Tanya soal aturan kerja. Kuon jawab hanya dari panduan contoh.',
      en: 'Ask about work rules. Kuon answers only from the sample guide.',
    },
  },
  'purchase-request': {
    title: { id: 'Kuon · Permintaan Beli (PR)', en: 'Kuon · Purchase Request (PR)' },
    greeting: {
      id: 'Lihat stok gudang di ERP, lalu minta Kuon siapkan PR. PR baru masuk ERP setelah Anda menyetujuinya.',
      en: 'See warehouse stock in the ERP, then ask Kuon to prepare a PR. A new PR enters the ERP only after you approve it.',
    },
  },
  'goods-receipt': {
    title: { id: 'Kuon · Terima & Kirim Barang (GR/GD)', en: 'Kuon · Goods Receipt & Dispatch (GR/GD)' },
    greeting: {
      id: 'Catat barang yang datang dan kirim ke outlet lewat Kuon. Stok gudang berubah setelah Anda menyetujuinya.',
      en: 'Record arriving goods and dispatch to outlets through Kuon. Warehouse stock changes after you approve it.',
    },
  },
  'production-order': {
    title: { id: 'Kuon · Produksi Dapur (WO)', en: 'Kuon · Kitchen Production (WO)' },
    greeting: {
      id: 'Buat perintah produksi dan catat hasilnya lewat Kuon. Bahan gudang dipotong setelah Anda menyetujuinya.',
      en: 'Create production orders and record their results through Kuon. Warehouse ingredients are deducted after you approve it.',
    },
  },
  'sales-pos': {
    title: { id: 'Kuon · Penjualan & Kasir (POS)', en: 'Kuon · Sales & POS Recon' },
    greeting: {
      id: 'Cek selisih setoran kas dan void tiap shift cabang. Shift ditandai beres setelah Anda menyetujuinya.',
      en: 'Check cash deposit variances and voids for each branch shift. A shift is marked done after you approve it.',
    },
  },
  'budget-control': {
    title: { id: 'Kuon · Anggaran & Realisasi', en: 'Kuon · Budget & Transfer' },
    greeting: {
      id: 'Lihat pos anggaran yang hampir habis atau melebihi batas, lalu geser anggarannya lewat Kuon setelah Anda setuju.',
      en: 'See budget lines that are almost out or over the limit, then move budget through Kuon after you approve it.',
    },
  },
  'fixed-assets': {
    title: { id: 'Kuon · Aset Tetap & Penyusutan', en: 'Kuon · Fixed Assets & Depreciation' },
    greeting: {
      id: 'Hitung penyusutan bulanan aset dan siapkan jurnalnya lewat Kuon. Nilai buku berubah setelah Anda menyetujuinya.',
      en: 'Calculate monthly asset depreciation and prepare its journal through Kuon. Book values change after you approve it.',
    },
  },
};

interface ApprovalGrant {
  sessionId: string;
  draftId: string;
  version: number;
  expiresAt: number;
}

export class ChatSessions {
  private sessions = new Map<string, ChatSession>();
  private grants = new Map<string, ApprovalGrant>();
  sandboxDb: SandboxDB | null = null;
  kuonEnv?: KuonResponderEnv;

  /** Ikat DB sandbox + env Kuon 1 ke registry sesi ini (runtime, tidak dipersistensikan). */
  attachSandbox(db: SandboxDB | null, kuonEnv?: KuonResponderEnv): void {
    this.sandboxDb = db;
    if (kuonEnv) this.kuonEnv = kuonEnv;
    if (!db) return;
    for (const s of this.sessions.values()) attachSandboxDb(s, db);
  }

  seedAllSessions(): void {
    if (!this.sandboxDb) return;
    for (const s of this.sessions.values()) this.ensureSessionSeed(s);
  }

  ensureSessionSeed(session: ChatSession): void {
    if (!this.sandboxDb) return;
    attachSandboxDb(session, this.sandboxDb);
    try {
      this.sandboxDb.ensureSession(session.id, buildSandboxSeed(session));
    } catch { /* DB gagal -> sesi tetap jalan dari memori */ }
  }

  sweep(): void {
    const now = Date.now();
    for (const [id, s] of this.sessions) {
      if (s.expiresAt <= now) this.sessions.delete(id);
    }
    for (const [token, g] of this.grants) {
      if (g.expiresAt <= now) this.grants.delete(token);
    }
  }

  create(lang: Lang): ChatSession {
    this.sweep();
    if (this.sessions.size >= MAX_SESSIONS) {
      const oldest = [...this.sessions.values()].sort((a, b) => a.createdAt - b.createdAt)[0];
      if (oldest) this.sessions.delete(oldest.id);
    }
    const session: ChatSession = {
      id: randomUUID(),
      lang,
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL_MS,
      catalog: baseCatalogFromPack(),
      production: baseProductionFromPack(),
      messages: [],
      draftProduct: null,
      quote: null,
      pendingQuote: null,
      suggestions: [],
      suggestionsManual: false,
      lastCreatedId: null,
      activeContext: 'all',
      recommendations: [],
      offeredActions: new Map(),
      paused: new Map(),
      waitingForMenu: false,
      waitingForStaffDay: null,
      salonAwaitDay: null,
      tokoAwaitingNumber: false,
      lateListViewed: false,
      pendingApproval: null,
      lastArtifact: null,
      artifacts: [],
      artifactTexts: {},
      tokoChecked: [],
      tokoLastOrderId: null,
      tokoLastDelayed: false,
      tokoTickets: [],
      salonBookings: [],
      salonCheckedKeys: [],
      salonPending: null,
      salonSeq: 0,
      pengadaanViewed: false,
      pengadaanApproved: false,
      ulasanBranch: null,
      ulasanRespondedBranches: [],
      sdmLastIndex: null,
      sdmHandledIndexes: [],
      glReviewedIds: [],
      foodCostReviewedIds: [],
      rfqSelectedQuoteId: null,
      erpPrCreated: [],
      erpGrCreated: [],
      erpInventoryDelta: {},
      erpPoUpdates: {},
      erpWoCreated: [],
      erpWoCompleted: [],
      erpSalesUpdates: {},
      erpBudgetDelta: {},
      erpBudgetNotes: {},
      erpAssetPostedIds: [],
      auditTrail: [],
      lastIntentKind: null,
    };
    session.messages.push({
      id: randomUUID(),
      role: 'assistant',
      text: welcomeText(lang),
      ts: nowIso(),
    });
    finalizeRecommendations(session);
    this.sessions.set(session.id, session);
    this.ensureSessionSeed(session);
    return session;
  }

  get(id: string): ChatSession | null {
    this.sweep();
    const s = this.sessions.get(id);
    if (!s) return null;
    s.expiresAt = Date.now() + SESSION_TTL_MS;
    this.ensureSessionSeed(s);
    return s;
  }

  reset(id: string): ChatSession | null {
    const s = this.get(id);
    if (!s) return null;
    s.catalog = baseCatalogFromPack();
    s.production = baseProductionFromPack();
    s.draftProduct = null;
    s.quote = null;
    s.pendingQuote = null;
    s.lastCreatedId = null;
    s.messages = [{ id: randomUUID(), role: 'assistant', text: welcomeText(s.lang), ts: nowIso() }];
    s.suggestions = [];
    s.suggestionsManual = false;
    s.activeContext = 'all';
    s.paused.clear();
    s.waitingForMenu = false;
    s.waitingForStaffDay = null;
    s.salonAwaitDay = null;
    s.tokoAwaitingNumber = false;
    s.lateListViewed = false;
    s.salonSeq = 0;
    s.pendingApproval = null;
    s.lastArtifact = null;
    s.artifacts = [];
    s.artifactTexts = {};
    s.tokoChecked = [];
    s.tokoLastOrderId = null;
    s.tokoLastDelayed = false;
    s.tokoTickets = [];
    s.salonBookings = [];
    s.salonCheckedKeys = [];
    s.salonPending = null;
    s.pengadaanViewed = false;
    s.pengadaanApproved = false;
    s.ulasanBranch = null;
    s.ulasanRespondedBranches = [];
    s.sdmLastIndex = null;
    s.sdmHandledIndexes = [];
    s.glReviewedIds = [];
    s.foodCostReviewedIds = [];
    s.rfqSelectedQuoteId = null;
    s.erpPrCreated = [];
    s.erpGrCreated = [];
    s.erpInventoryDelta = {};
    s.erpPoUpdates = {};
    s.erpWoCreated = [];
    s.erpWoCompleted = [];
    s.erpSalesUpdates = {};
    s.erpBudgetDelta = {};
    s.erpBudgetNotes = {};
    s.erpAssetPostedIds = [];
    s.auditTrail = [];
    s.lastIntentKind = null;
    s.engine = undefined;
    finalizeRecommendations(s);
    for (const [token, g] of this.grants) {
      if (g.sessionId === id) this.grants.delete(token);
    }
    if (this.sandboxDb) {
      try {
        this.sandboxDb.resetSession(s.id, buildSandboxSeed(s));
      } catch { /* reset memori tetap berlaku */ }
    }
    return s;
  }

  issueGrant(sessionId: string, draftId: string, version: number): string {
    const token = randomUUID();
    this.grants.set(token, { sessionId, draftId, version, expiresAt: Date.now() + 60_000 });
    return token;
  }

  consumeGrant(token: string, sessionId: string, draftId: string, version: number): boolean {
    const g = this.grants.get(token);
    if (!g) return false;
    this.grants.delete(token);
    return g.sessionId === sessionId && g.draftId === draftId && g.version === version && g.expiresAt > Date.now();
  }

  /** Snapshot JSON-safe untuk persistensi Durable Object (grant kedaluwarsa sengaja dibuang). */
  snapshotSessions(): unknown[] {
    return [...this.sessions.values()].map((s) => ({
      ...s,
      offeredActions: [...s.offeredActions.entries()],
      paused: [...s.paused.entries()],
    }));
  }

  restoreSessions(data: unknown[]): void {
    this.sessions.clear();
    for (const raw of data) {
      const s = raw as ChatSession & { offeredActions: Array<[string, string]>; paused: Array<[string, ChatSession['paused'] extends Map<string, infer V> ? V : never]> };
      this.sessions.set(s.id, {
        ...s,
        glReviewedIds: Array.isArray(s.glReviewedIds) ? s.glReviewedIds : [],
        foodCostReviewedIds: Array.isArray(s.foodCostReviewedIds) ? s.foodCostReviewedIds : [],
        rfqSelectedQuoteId: s.rfqSelectedQuoteId ?? null,
        erpPrCreated: Array.isArray(s.erpPrCreated) ? s.erpPrCreated : [],
        erpGrCreated: Array.isArray(s.erpGrCreated) ? s.erpGrCreated : [],
        erpInventoryDelta: s.erpInventoryDelta && typeof s.erpInventoryDelta === 'object' ? s.erpInventoryDelta : {},
        erpPoUpdates: s.erpPoUpdates && typeof s.erpPoUpdates === 'object' ? s.erpPoUpdates : {},
        erpWoCreated: Array.isArray(s.erpWoCreated) ? s.erpWoCreated : [],
        erpWoCompleted: Array.isArray(s.erpWoCompleted) ? s.erpWoCompleted : [],
        erpSalesUpdates: s.erpSalesUpdates && typeof s.erpSalesUpdates === 'object' ? s.erpSalesUpdates : {},
        erpBudgetDelta: s.erpBudgetDelta && typeof s.erpBudgetDelta === 'object' ? s.erpBudgetDelta : {},
        erpBudgetNotes: s.erpBudgetNotes && typeof s.erpBudgetNotes === 'object' ? s.erpBudgetNotes : {},
        erpAssetPostedIds: Array.isArray(s.erpAssetPostedIds) ? s.erpAssetPostedIds : [],
        auditTrail: Array.isArray(s.auditTrail) ? s.auditTrail : [],
        offeredActions: new Map(s.offeredActions ?? []),
        paused: new Map(s.paused ?? []) as ChatSession['paused'],
      });
    }
    this.seedAllSessions();
  }

  view(session: ChatSession): ChatSessionView {
    finalizeRecommendations(session);
    const production: ProductionDayView[] = WEEK_ORDER
      .filter((d) => session.production[d])
      .map((d) => {
        const p = session.production[d];
        return { day: d, capacity: p.capacity, booked: p.booked, remaining: p.capacity - p.booked };
      });
    for (const day of Object.keys(session.production)) {
      if (!production.some((p) => p.day === day)) {
        const p = session.production[day];
        production.push({ day, capacity: p.capacity, booked: p.booked, remaining: p.capacity - p.booked });
      }
    }
    return {
      sessionId: session.id,
      welcome: session.messages.length === 1 ? {
        id: { text: welcomeText('id'), suggestions: computeRecommendations(session, 'id').map((r) => r.label) },
        en: { text: welcomeText('en'), suggestions: computeRecommendations(session, 'en').map((r) => r.label) },
      } : undefined,
      lang: session.lang,
      engine: session.engine ?? 'rule-based',
      dbEngine: this.sandboxDb || sandboxDbFor(session) ? 'sqlite' : 'memory',
      shop: {
        name: 'Dapur Nusantara',
        tagline: {
          id: 'Katering & nasi kotak untuk rapat dan acara',
          en: 'Catering & boxed meals for meetings and events',
        },
      },
      catalog: session.catalog.map((c) => ({ ...c })),
      production,
      messages: session.messages.map((m) => ({ ...m })),
      draftProduct: session.draftProduct ? { ...session.draftProduct, checks: [...session.draftProduct.checks] } : null,
      quote: session.quote ? { ...session.quote, alternatives: [...session.quote.alternatives] } : null,
      suggestions: [...session.suggestions],
      recommendations: session.recommendations.map((r) => ({ ...r })),
      activeContext: session.activeContext,
      contextMeta: CONTEXT_META[session.activeContext],
      cases: computeCases(session),
      panels: computePanels(session),
      pendingApproval: session.pendingApproval ? {
        id: session.pendingApproval.id,
        kind: session.pendingApproval.kind,
        title: session.pendingApproval.title[session.lang],
        text: session.pendingApproval.text,
        approveLabel: session.pendingApproval.approveLabel[session.lang],
        scenarioId: session.pendingApproval.scenarioId,
      } : null,
      lastArtifact: session.lastArtifact ? { ...session.lastArtifact, text: session.artifactTexts[session.lastArtifact.kind] ?? '' } : null,
      artifacts: [...session.artifacts],
      auditLog: (() => {
        const db = this.sandboxDb || sandboxDbFor(session);
        if (db) {
          try {
            return db.listAuditLog(session.id).reverse().map((a) => ({
              id: a.id,
              context: a.context,
              tool: a.tool_name,
              sql: a.sql_preview,
              summary: a.summary,
              actor: a.actor,
              createdAt: a.created_at,
            }));
          } catch { /* fallback ke memori sesi */ }
        }
        return [...(session.auditTrail ?? [])].reverse();
      })(),
      expiresAt: new Date(session.expiresAt).toISOString(),
    };
  }
}

function sessionDataset(session: ChatSession): ScenarioDataset {
  return {
    kind: 'katering',
    catalog: session.catalog.map((c) => ({ id: c.id, nama: c.nama, harga: c.harga, minOrder: c.minOrder, satuan: c.satuan })),
    chats: [],
    production: session.production,
  };
}

function keluhanDataset(): ScenarioDataset | undefined {
  return tryLoadPackDataset('keluhan-toko-online');
}

function callReadTool(store: Store, dataset: ScenarioDataset | undefined, name: string, args: Record<string, unknown>, session?: ChatSession): Record<string, unknown> {
  const tool = getTool(name);
  const db = resolveSandboxDb(session, store);
  return tool.handler({ store, run: null, dataset, sandbox: db, sessionId: session?.id }, args) as Record<string, unknown>;
}

/* ============ Enam kasus: fakta, panel, rekomendasi, aksi ============ */

type KeluhanPack = Extract<ScenarioDataset, { kind: 'keluhan' }>;
type SalonPack = Extract<ScenarioDataset, { kind: 'salon' }>;
type PengadaanPack = Extract<ScenarioDataset, { kind: 'pengadaan' }>;
type UlasanPack = Extract<ScenarioDataset, { kind: 'ulasan' }>;
type SdmPack = Extract<ScenarioDataset, { kind: 'sdm' }>;

function salonDataset(): SalonPack | undefined {
  const ds = tryLoadPackDataset('reservasi-salon');
  return ds?.kind === 'salon' ? ds : undefined;
}
function pengadaanDataset(): PengadaanPack | undefined {
  const ds = tryLoadPackDataset('pengadaan-restoran');
  return ds?.kind === 'pengadaan' ? ds : undefined;
}
function ulasanDataset(): UlasanPack | undefined {
  const ds = tryLoadPackDataset('ulasan-kedai-kopi');
  return ds?.kind === 'ulasan' ? ds : undefined;
}
function sdmDataset(): SdmPack | undefined {
  const ds = tryLoadPackDataset('tanya-sdm');
  return ds?.kind === 'sdm' ? ds : undefined;
}
function kateringPackChats(): string[] {
  const ds = tryLoadPackDataset('chat-katering');
  return ds?.kind === 'katering' ? ds.chats : [];
}

/** Slot yang sudah dibooking sesi ini dihitung terisi — sesi lain tidak tercemar. Termasuk baris sandbox_bookings sesi ini. */
function salonTaken(session: ChatSession): (id: string) => boolean {
  const mine = new Set(session.salonBookings.map((b) => b.slotId));
  const db = resolveSandboxDb(session, null);
  let dbTaken = new Set<string>();
  if (db) {
    try { dbTaken = db.bookedSlotIds(session.id); } catch { dbTaken = new Set<string>(); }
  }
  return (id: string) => mine.has(id) || dbTaken.has(id);
}

/** Ulasan dari sandbox_reviews sesi ini bila DB terikat; selain itu pack lama. */
function ulasanSource(session: ChatSession): UlasanPack | undefined {
  const db = resolveSandboxDb(session, null);
  if (db) {
    try {
      const rows = db.listReviews(session.id);
      if (rows.length > 0) {
        return { kind: 'ulasan', reviews: rows.map((r) => ({ platform: '', cabang: r.branch, rating: r.rating, teks: r.text, tanggal: '' })) };
      }
    } catch { /* jatuh ke pack */ }
  }
  return ulasanDataset();
}

/**
 * Permintaan asli yang masih bentrok dan belum diselesaikan booking sesi ini.
 * Satu perhitungan dipakai kartu kasus, panel, dan rekomendasi: bentrok dinilai
 * terhadap jadwal contoh asli, lalu permintaan yang sudah terbooking (pelanggan +
 * staf + layanan sama) dikeluarkan — booking tidak menciptakan bentrok baru.
 */
function unresolvedSalonConflictRequests(session: ChatSession, sal: SalonPack) {
  return sal.requests.filter((r) => !session.salonBookings.some((b) => b.customer === r.nama && b.staff === r.staf && b.service === r.layanan)
    && !evaluateSalonRequest(sal, r).available);
}

function daysLateOf(janji: string, asOf: string): number {
  const diff = Date.parse(`${asOf}T00:00:00Z`) - Date.parse(`${janji}T00:00:00Z`);
  return Number.isFinite(diff) ? Math.max(0, Math.round(diff / 86_400_000)) : 0;
}

interface BranchStat { name: string; count: number; low: number; avg: number }
function branchStats(ds: UlasanPack, branch?: string | null): BranchStat[] {
  const rows = branch ? ds.reviews.filter((r) => r.cabang.toLowerCase() === branch.toLowerCase()) : ds.reviews;
  const map = new Map<string, { count: number; sum: number; low: number }>();
  for (const r of rows) {
    if (!Number.isFinite(r.rating)) continue;
    const name = r.cabang || '-';
    const cur = map.get(name) ?? { count: 0, sum: 0, low: 0 };
    cur.count += 1; cur.sum += r.rating; if (r.rating <= 2) cur.low += 1;
    map.set(name, cur);
  }
  return [...map.entries()]
    .map(([name, v]) => ({ name, count: v.count, low: v.low, avg: v.count ? Math.round((v.sum / v.count) * 10) / 10 : 0 }))
    .sort((a, b) => b.low - a.low || a.avg - b.avg || b.count - a.count);
}

export function computeCases(session: ChatSession): CaseFactView[] {
  const kel = keluhanDataset();
  const sal = salonDataset();
  const pen = pengadaanDataset();
  const ula = ulasanDataset();
  const sdm = sdmDataset();
  const kelCheck = kel?.kind === 'keluhan' ? keluhanCheck(kel, session.lang) : null;
  const salConflicts = sal ? unresolvedSalonConflictRequests(session, sal).length : 0;
  const penCalc = pen ? pengadaanCheck(pen, session.lang).calc : null;
  const ulaCheck = ula ? ulasanCheck(ula, session.lang) : null;
  const sdmAnswered = sdm ? sdmCheck(sdm, session.lang).answeredCount : 0;
  const chatCount = kateringPackChats().length;
  return [
    {
      id: 'chat-katering',
      title: { id: 'Katering — hitung harga pesanan', en: 'Catering — price an order' },
      fact: {
        id: `Pelanggan tanya total 20 kotak rendang untuk Selasa · ada ${session.catalog.length} menu`,
        en: `A customer asks the total for 20 rendang boxes for Tuesday · ${session.catalog.length} menu items`,
      },
    },
    {
      id: 'keluhan-toko-online',
      title: { id: 'Toko online — paket belum sampai', en: 'Online store — parcel not arrived' },
      fact: (() => {
        const p = kelCheck?.primary;
        const first = p ? (p.pelanggan.trim().split(/\s+/)[0] ?? '') : '';
        return {
          id: kelCheck && p ? `Bu ${first} tanya paket #${p.orderId} yang belum sampai` : 'Data contoh belum terbaca',
          en: kelCheck && p ? `Bu ${first} asks about parcel #${p.orderId} that has not arrived` : 'Sample data unavailable',
        };
      })(),
    },
    {
      id: 'reservasi-salon',
      title: { id: 'Salon — atur jadwal pelanggan', en: 'Salon — arrange customer visits' },
      fact: (() => {
        const r = sal ? unresolvedSalonConflictRequests(session, sal)[0] : undefined;
        const first = r?.nama ? r.nama.trim().split(/\s+/)[0] : '';
        return {
          id: sal && r ? `${first} minta ${r.layanan.toLowerCase()} dengan ${r.staf} ${r.hari} ${formatTimeMin(r.jamMin)} — jam itu sudah terisi` : 'Data contoh belum terbaca',
          en: sal && r ? `${first} asked for ${r.layanan.toLowerCase()} with ${r.staf} on ${locDay('en', r.hari)} at ${formatTimeMin(r.jamMin)} — that time is taken` : 'Sample data unavailable',
        };
      })(),
    },
    {
      id: 'pengadaan-restoran',
      title: { id: 'Cek tagihan pemasok', en: 'Check the supplier bill' },
      fact: penCalc ? {
        id: penCalc.hasGap ? `Tagihan beras lebih ${formatRupiah(penCalc.gap)} — cek dulu sebelum dibayar` : 'Pesanan, bukti terima barang, dan tagihan cocok',
        en: penCalc.hasGap ? `The rice bill is ${formatRupiah(penCalc.gap)} too high — check it before paying` : 'Order, delivery proof, and bill all match',
      } : { id: 'Data contoh belum terbaca', en: 'Sample data unavailable' },
    },
    {
      id: 'purchase-request',
      title: { id: 'Permintaan Beli (PR)', en: 'Purchase Request (PR)' },
      fact: {
        id: '3 bahan di bawah batas aman di Gudang Pusat — Kuon siapkan draf PR, Anda setujui dulu sebelum masuk ERP',
        en: '3 items below the safe limit at the central warehouse — Kuon prepares a PR draft, you approve it before it enters the ERP',
      },
    },
    {
      id: 'goods-receipt',
      title: { id: 'Terima & Kirim Barang (GR/GD)', en: 'Goods Receipt & Dispatch (GR/GD)' },
      fact: {
        id: '2 PO menunggu barang datang — catat terima barang dan kirim ke outlet lewat Kuon, stok berubah setelah Anda setuju',
        en: '2 POs waiting for goods — record receipts and outlet dispatches through Kuon, stock changes after you approve',
      },
    },
    {
      id: 'production-order',
      title: { id: 'Produksi Dapur (WO)', en: 'Kitchen Production (WO)' },
      fact: {
        id: 'Ada perintah yang terjadwal dan yang menunggu bahan — buat perintah baru dan bahan gudang dipotong setelah Anda setuju',
        en: 'A scheduled order and one waiting for ingredients — create a new order and warehouse ingredients are deducted after you approve',
      },
    },
    {
      id: 'sales-pos',
      title: { id: 'Penjualan & Kasir (POS)', en: 'Sales & POS Recon' },
      fact: {
        id: 'Selisih kas terbesar Rp480.000 di Outlet Sudirman dengan 9 void — cek shiftnya sebelum dinyatakan beres',
        en: 'Largest cash variance Rp480,000 at Outlet Sudirman with 9 voids — check its shift before marking it done',
      },
    },
    {
      id: 'budget-control',
      title: { id: 'Anggaran & Realisasi', en: 'Budget & Transfer' },
      fact: {
        id: 'Pemeliharaan & Servis Dapur sudah 112,5% terpakai — geser anggaran dari pos yang masih punya sisa setelah Anda setuju',
        en: 'Kitchen Maintenance & Service is already 112.5% spent — move budget from a line with room left after you approve',
      },
    },
    {
      id: 'fixed-assets',
      title: { id: 'Aset Tetap & Penyusutan', en: 'Fixed Assets & Depreciation' },
      fact: {
        id: 'Penyusutan Mei 2026 empat aset total Rp4.000.000 dan dua aset perlu servis — posting jurnalnya setelah Anda setuju',
        en: 'May 2026 depreciation for four assets totals Rp4,000,000 and two assets need servicing — post its journal after you approve',
      },
    },
    {
      id: 'tutup-buku-gl',
      title: { id: 'Rapikan pembukuan akhir bulan', en: 'Tidy up the month-end books' },
      fact: {
        id: 'Biaya bahan Outlet A naik 21%, padahal penjualan hanya naik 4% — ada catatan yang perlu dicek dulu',
        en: 'Outlet A ingredient costs rose 21% while sales rose only 4% — some records need checking first',
      },
    },
    {
      id: 'food-cost-fnb',
      title: { id: 'Cek bahan baku yang boros', en: 'Check wasted ingredients' },
      fact: {
        id: 'Bahan terpakai lebih dari resep: selisih total Rp762.000, paling besar di Sudirman',
        en: 'Ingredients used more than the recipe calls for: Rp762,000 extra in total, most at Sudirman',
      },
    },
    {
      id: 'evaluasi-rfq',
      title: { id: 'Bandingkan harga penawaran', en: 'Compare supplier offers' },
      fact: {
        id: 'Empat pemasok menawarkan kemasan yang sama — paling murah dan aman dipakai: PT Mitra Box Nusantara (Rp1.290.000)',
        en: 'Four suppliers offer the same packaging — cheapest and safe to use: PT Mitra Box Nusantara (Rp1,290,000)',
      },
    },
    {
      id: 'ulasan-kedai-kopi',
      title: { id: 'Baca ulasan pelanggan', en: 'Read customer reviews' },
      fact: ulaCheck ? (() => {
        const top = ula ? branchStats(ula)[0] : undefined;
        return {
          id: top ? `Di ${top.name} ada ${top.low} ulasan bintang 1–2 — baca keluhannya, siapkan usulan balasan` : `${ulaCheck.lowCount} ulasan bintang 1–2`,
          en: top ? `${top.name} has ${top.low} reviews rated 1–2 — read the complaints, prepare a proposed reply` : `${ulaCheck.lowCount} reviews rated 1–2`,
        };
      })() : { id: 'Data contoh belum terbaca', en: 'Sample data unavailable' },
    },
    {
      id: 'tanya-sdm',
      title: { id: 'Tanya aturan kerja', en: 'Ask about work rules' },
      fact: sdm ? {
        id: `Staf tanya soal cuti sakit — ${sdmAnswered} dari ${sdm.questions.length} pertanyaan ada jawabannya di panduan`,
        en: `Staff ask about sick leave — ${sdmAnswered} of ${sdm.questions.length} questions can be answered from the guide`,
      } : { id: 'Data contoh belum terbaca', en: 'Sample data unavailable' },
    },
  ];
}

/** Stok gudang ERP sesi ini: dari SQLite bila terikat, selain itu seed + perubahan memori sesi. */
function erpInventoryFor(session: ChatSession, store?: Store | null): ErpInventorySeedRow[] {
  const db = resolveSandboxDb(session, store ?? null);
  if (db) {
    try { const rows = db.listErpInventory(session.id); if (rows.length > 0) return rows; } catch { /* jatuh ke seed */ }
    return seedErpInventory();
  }
  const delta = session.erpInventoryDelta ?? {};
  return seedErpInventory().map((r) => ({ ...r, stockQty: r.stockQty + (delta[r.sku] ?? 0) }));
}

function purchaseRequestsFor(session: ChatSession, store?: Store | null): PurchaseRequestSeedRow[] {
  const db = resolveSandboxDb(session, store ?? null);
  if (db) {
    try { const rows = db.listPurchaseRequests(session.id); if (rows.length > 0) return rows; } catch { /* jatuh ke seed */ }
    return [...seedPurchaseRequests(), ...(session.erpPrCreated ?? [])];
  }
  return [...seedPurchaseRequests(), ...(session.erpPrCreated ?? [])];
}

function goodsReceiptsFor(session: ChatSession, store?: Store | null): GoodsReceiptSeedRow[] {
  const db = resolveSandboxDb(session, store ?? null);
  let base: GoodsReceiptSeedRow[];
  if (db) {
    try { const rows = db.listGoodsReceipts(session.id); base = rows.length > 0 ? rows : [...seedGoodsReceipts(), ...(session.erpGrCreated ?? [])]; }
    catch { base = [...seedGoodsReceipts(), ...(session.erpGrCreated ?? [])]; }
  } else {
    base = [...seedGoodsReceipts(), ...(session.erpGrCreated ?? [])];
  }
  if (db) return base;
  const updates = session.erpPoUpdates ?? {};
  return base.map((r) => {
    const upd = updates[r.docId];
    return upd ? { ...r, receivedQty: upd.receivedQty, status: upd.status, note: upd.note } : r;
  });
}

/** Perintah produksi sesi ini: dari tabel sesi bila terikat, selain itu seed + perubahan memori sesi. */
function productionOrdersFor(session: ChatSession, store?: Store | null): ProductionOrderSeedRow[] {
  const db = resolveSandboxDb(session, store ?? null);
  if (db) {
    try { const rows = db.listProductionOrders(session.id); if (rows.length > 0) return rows; } catch { /* jatuh ke seed */ }
    return [...seedProductionOrders(), ...(session.erpWoCreated ?? [])];
  }
  const completed = new Set(session.erpWoCompleted ?? []);
  const base = [...seedProductionOrders(), ...(session.erpWoCreated ?? [])];
  return base.map((r) => (completed.has(r.woId) ? { ...r, status: 'Selesai diproduksi', isNew: true } : r));
}

function salesFor(session: ChatSession, store?: Store | null): SalesDailySeedRow[] {
  const db = resolveSandboxDb(session, store ?? null);
  if (db) {
    try { const rows = db.listSalesDaily(session.id); if (rows.length > 0) return rows; } catch { /* jatuh ke seed */ }
    return seedSalesDaily();
  }
  const updates = session.erpSalesUpdates ?? {};
  return seedSalesDaily().map((r) => {
    const upd = updates[r.shiftId];
    return upd ? { ...r, status: upd.status, reconciled: upd.reconciled } : r;
  });
}

function budgetsFor(session: ChatSession, store?: Store | null): BudgetSeedRow[] {
  const db = resolveSandboxDb(session, store ?? null);
  if (db) {
    try { const rows = db.listBudgets(session.id); if (rows.length > 0) return rows; } catch { /* jatuh ke seed */ }
    return seedBudgets();
  }
  const delta = session.erpBudgetDelta ?? {};
  const notes = session.erpBudgetNotes ?? {};
  return seedBudgets().map((r) => {
    const allocatedIdr = r.allocatedIdr + (delta[r.budgetId] ?? 0);
    return {
      ...r, allocatedIdr,
      status: budgetStatusFor(allocatedIdr, r.spentIdr),
      lastTransferNote: notes[r.budgetId] ?? r.lastTransferNote,
    };
  });
}

function fixedAssetsFor(session: ChatSession, store?: Store | null): FixedAssetSeedRow[] {
  const db = resolveSandboxDb(session, store ?? null);
  if (db) {
    try { const rows = db.listFixedAssets(session.id); if (rows.length > 0) return rows; } catch { /* jatuh ke seed */ }
    return seedFixedAssets();
  }
  const posted = new Set(session.erpAssetPostedIds ?? []);
  return seedFixedAssets().map((r) => (posted.has(r.assetId)
    ? { ...r, deprPosted: true, bookValueIdr: Math.max(0, r.bookValueIdr - r.monthlyDeprIdr) }
    : r));
}

function nextSequentialId(ids: string[], prefix: string): string {
  let max = 0;
  for (const id of ids) {
    if (!id.startsWith(prefix)) continue;
    const n = Number(id.slice(prefix.length));
    if (Number.isInteger(n) && n > max) max = n;
  }
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

export function computePanels(session: ChatSession): ChatPanelsView {
  const panels: ChatPanelsView = {};
  const kel = keluhanDataset();
  if (kel?.kind === 'keluhan') {
    const check = keluhanCheck(kel, session.lang);
    const asOf = datasetAsOf(kel.orders);
    panels.toko = {
      total: kel.orders.length,
      lateCount: check.lateCount,
      deliveredCount: check.deliveredCount,
      asOf,
      lateOrders: kel.orders
        .filter((o) => isLateOrder(o, asOf))
        .sort((a, b) => a.orderId.localeCompare(b.orderId, 'en', { numeric: true }))
        .map((o) => ({
          orderId: o.orderId, pelanggan: o.pelanggan, barang: o.barang, status: o.statusTerakhir,
          kurir: o.kurir, kota: o.kota, lateDays: daysLateOf(o.tglJanjiKirim, asOf),
          checked: session.tokoChecked.includes(o.orderId),
        })),
    };
  }
  const sal = salonDataset();
  if (sal) {
    const taken = salonTaken(session);
    const conflicts = unresolvedSalonConflictRequests(session, sal);
    const pending = session.salonPending;
    const focusStaff = pending?.staff ?? conflicts.find((r) => !session.salonCheckedKeys.includes(`${r.staf}|${r.hari}|${r.jamMin}`))?.staf ?? conflicts[0]?.staf ?? sal.requests.find((r) => !session.salonCheckedKeys.includes(`${r.staf}|${r.hari}|${r.jamMin}`))?.staf ?? [...new Set(sal.schedule.map((s) => s.staff))][0] ?? 'Rani';
    const focusDay = pending?.hari ?? sal.requests.find((r) => r.staf === focusStaff)?.hari ?? 'Sabtu';
    const focusReq = sal.requests.find((r) => r.staf.toLowerCase() === focusStaff.toLowerCase());
    panels.salon = {
      requests: sal.requests.length,
      conflicts: conflicts.length,
      bookings: session.salonBookings.map((b) => ({ bookingId: b.bookingId, slotLabel: b.slotLabel, staff: b.staff, customer: b.customer, service: b.service })),
      focusStaff, focusDay,
      freeSlots: freeSlotsFor(sal, focusStaff, focusReq?.durasiMenit ?? 45, { hari: focusDay, taken, limit: 4 }).map((s) => ({ id: s.id, label: slotLabel(s) })),
      conflictRequests: conflicts.map(r => ({ nama: r.nama || '-', staf: r.staf, hari: r.hari || '-', jam: formatTimeMin(r.jamMin), layanan: r.layanan || '-' })),
    };
  }
  const pen = pengadaanDataset();
  if (pen) {
    const c = pengadaanCheck(pen, session.lang).calc;
    panels.pengadaan = {
      poId: pen.po.id, sjId: pen.sj.id, invoiceId: pen.invoice.id, supplier: pen.po.supplier, item: pen.po.item,
      billedLabel: formatRupiah(c.billedAmount), correctLabel: formatRupiah(c.correctAmount), gapLabel: formatRupiah(c.gap),
      hasGap: c.hasGap, receivedQty: pen.sj.qtyDiterima, orderedQty: pen.po.qty, priceVariancePct: c.priceVariancePct,
    };
  }
  const ula = ulasanDataset();
  if (ula) {
    const check = ulasanCheck(ula, session.lang);
    const branch = session.ulasanBranch;
    const scoped = branch ? ula.reviews.filter((r) => r.cabang.toLowerCase() === branch.toLowerCase()) : ula.reviews;
    const scopedCheck = ulasanCheck({ kind: 'ulasan', reviews: scoped }, session.lang);
    panels.ulasan = {
      total: scoped.length,
      avg: scopedCheck.avgRating,
      lowCount: scoped.filter((r) => Number.isFinite(r.rating) && r.rating <= 2).length,
      branch,
      branches: branchStats(ula),
      topThemeLabel: (branch ? scopedCheck.topTheme : check.topTheme)?.label[session.lang] ?? null,
      samples: scoped
        .filter((r) => Number.isFinite(r.rating) && r.rating <= 2)
        .slice(0, 3)
        .map((r) => ({ cabang: r.cabang, rating: r.rating, teks: trunc(r.teks, 110), tanggal: r.tanggal || '-' })),
    };
  }
  const sdm = sdmDataset();
  if (sdm) {
    panels.sdm = {
      sections: sdm.sections.map((s) => ({ id: s.id, title: s.title })),
      questions: sdm.questions.map((q, index) => {
        const sec = guideMatch(sdm.sections, q);
        return { index, text: q, answered: sec !== null, sectionTitle: sec?.title ?? null };
      }),
    };
  }
  const db = resolveSandboxDb(session, null);
  const glRows = db ? db.listGlJournals(session.id) : seedGlJournals();
  const fcRows = db ? db.listFoodCost(session.id) : seedFoodCost();
  const rfqRows = db ? db.listRfqQuotes(session.id) : seedRfqQuotes();
  panels.gl = buildGlPanel(glRows, session.glReviewedIds ?? []);
  panels.foodCost = buildFoodCostPanel(fcRows, session.foodCostReviewedIds ?? []);
  panels.rfq = buildRfqPanel(rfqRows, session.rfqSelectedQuoteId ?? null);
  panels.pr = buildPrPanel(erpInventoryFor(session), purchaseRequestsFor(session));
  panels.gr = buildGrPanel(goodsReceiptsFor(session));
  panels.production = buildProductionPanel(productionOrdersFor(session));
  panels.sales = buildSalesPanel(salesFor(session));
  panels.budget = buildBudgetPanel(budgetsFor(session));
  panels.assets = buildFixedAssetsPanel(fixedAssetsFor(session));
  return panels;
}

function rec(id: string, scenarioId: CaseId, actionId: string, label: string, detail: string): RecommendationView {
  return { id, label, detail, scenarioId, actionId };
}

/** Rekomendasi dinamis: dihitung dari data pack + state sesi. Nol kandidat = tanpa saran. */
export function computeRecommendations(session: ChatSession, lang: Lang): RecommendationView[] {
  const ll = (id: string, en: string) => (lang === 'id' ? id : en);
  if (session.pendingApproval) return [];
  const perCase = (caseId: CaseId): RecommendationView[] => {
    if (session.paused.get(caseId)?.pendingApproval) return [];
    if (caseId === 'chat-katering' && (session.quote || session.draftProduct || session.pendingQuote || session.waitingForMenu)) return [];
    if (caseId === 'keluhan-toko-online') {
      const kel = keluhanDataset();
      if (!kel || kel.kind !== 'keluhan') return [];
      const check = keluhanCheck(kel, lang);
      const locked = session.tokoLastOrderId;
      const lockedTicketed = locked ? session.tokoTickets.some((t) => t.orderId === locked) : false;
      const out: RecommendationView[] = [];
      if (locked && session.tokoLastDelayed && !lockedTicketed) {
        out.push(rec(`toko-tiket-${locked}`, caseId, `toko:ticket:${locked}`,
          ll(`Siapkan catatan untuk kurir #${locked}`, `Prepare a note for the courier on #${locked}`),
          ll('Catatan tindak lanjut internal — kurir belum dihubungi di demo ini', 'Internal follow-up note — the courier is not contacted in this demo')));
      }
      // Prioritaskan pesanan dari komplain pelanggan yang pertama (primary) bila terlambat:
      // itulah kasus nyata yang terlihat pelanggan, bukan baris CSV pertama yang kebetulan lewat janji.
      const primary = check.primary && isLateOrder(check.primary, check.asOf) && !session.tokoChecked.includes(check.primary.orderId) && check.primary.orderId !== locked
        ? check.primary
        : null;
      const nextLate = primary ?? (check.findings.rows.length ? kel.orders.find((o) => isLateOrder(o, check.asOf) && !session.tokoChecked.includes(o.orderId) && o.orderId !== locked) : undefined);
      if (nextLate) {
        const firstName = nextLate.pelanggan.trim().split(/\s+/)[0] ?? '';
        const isPrimary = check.primary?.orderId === nextLate.orderId;
        out.push(rec(`toko-cek-${nextLate.orderId}`, caseId, `toko:check:${nextLate.orderId}`,
          isPrimary
            ? ll(`Contoh pesan Bu ${firstName}: “Kak, paket #${nextLate.orderId} belum sampai. Bisa dicek?”`, `Sample message from Bu ${firstName}: “Hi, parcel #${nextLate.orderId} has not arrived. Can you check?”`)
            : ll(`Contoh pesan pelanggan: “Kak, paket #${nextLate.orderId} belum sampai. Bisa dicek?”`, `Sample customer message: “Hi, parcel #${nextLate.orderId} has not arrived. Can you check?”`),
          ll(`Kuon cek catatan pesanan #${nextLate.orderId} (${nextLate.kurir}, ${nextLate.kota}), lalu siapkan usulan balasan${isPrimary ? ` untuk Bu ${firstName}` : ''} dan catatan tindak lanjut kurir sekaligus.`,
            `Kuon checks the notes for order #${nextLate.orderId} (${nextLate.kurir}, ${nextLate.kota}), then prepares a proposed reply${isPrimary ? ` for Bu ${firstName}` : ''} and a courier follow-up note together.`)));
      }
      if (check.lateCount > 0 && !session.lateListViewed) {
        out.push(rec('toko-late-list', caseId, 'toko:late-list',
          ll('Lihat pesanan yang lewat janji kirim', 'View orders past their promised date'),
          ll(`${check.lateCount} pesanan lewat janji per ${check.asOf}. Pilih satu untuk dicek.`, `${check.lateCount} orders are past their promised date as of ${check.asOf}. Pick one to check.`)));
      }
      return out.slice(0, 3);
    }
    if (caseId === 'reservasi-salon') {
      const sal = salonDataset();
      if (!sal) return [];
      const out: RecommendationView[] = [];
      for (const r of unresolvedSalonConflictRequests(session, sal)) {
        const key = `${r.staf}|${r.hari}|${r.jamMin}`;
        if (session.salonCheckedKeys.includes(key)) continue;
        const first = (r.nama || 'Pelanggan').trim().split(/\s+/)[0] ?? 'Pelanggan';
        const serviceLc = (r.layanan || 'layanan').toLowerCase();
        const label = ll(
          `Contoh pesan ${first}: “Kak, ${r.hari || ''} ${formatTimeMin(r.jamMin)} bisa ${serviceLc} dengan ${r.staf}?”`,
          `Sample message from ${first}: “Hi, can I have ${serviceLc} with ${r.staf} on ${locDay('en', r.hari || '')} at ${formatTimeMin(r.jamMin)}?”`,
        );
        out.push(rec(`salon-${key}`, caseId, `salon:check:${encodeURIComponent(key)}`, label,
          ll(`Jam itu sudah terisi untuk ${r.staf}. Kuon cari jam kosongnya; admin tawarkan ke ${first}, janji dicatat setelah ${first} setuju.`,
            `That time is taken for ${r.staf}. Kuon finds free slots; the admin offers them to ${first}, and the appointment is recorded only after ${first} agrees.`)));
        if (out.length >= 2) break;
      }
      return out.slice(0, 3);
    }
    if (caseId === 'pengadaan-restoran') {
      if (session.pengadaanApproved) return [];
      const pen = pengadaanDataset();
      if (!pen) return [];
      const c = pengadaanCheck(pen, lang).calc;
      if (!c.hasGap) return [];
      return [rec('pengadaan-match', caseId, 'pengadaan:match',
        ll(`Tagihan beras selisih ${formatRupiah(c.gap)} — cek sebelum dibayar`, `Rice invoice is ${formatRupiah(c.gap)} over — check before paying`),
        ll(`${pen.po.supplier}: pesan ${pen.po.qty}, diterima ${pen.sj.qtyDiterima}; harga di tagihan naik ${c.priceVariancePct}% dari PO.`, `${pen.po.supplier}: ordered ${pen.po.qty}, received ${pen.sj.qtyDiterima}; the billed price is ${c.priceVariancePct}% above the PO.`))];
    }
    if (caseId === 'tutup-buku-gl') {
      return [
        rec('gl-audit', caseId, 'gl:audit',
          ll('Cek pembukuan Mei: biaya bahan yang naik', 'Check the May books: rising ingredient costs'),
          ll('Periksa J-5519 (posting 23:47 tanpa memo), akun 9-9999 menggantung, dan J-5521 abstain bukti kurang.', 'Check J-5519 (23:47 un-memoed posting), hanging 9-9999, and J-5521 missing approval.')),
        rec('gl-check-5519', caseId, 'gl:check:J-5519',
          ll('Periksa jurnal malam J-5519 (Outlet A Rp18,5jt)', 'Inspect night journal J-5519 (Outlet A Rp18.5M)'),
          ll('Terposting 23:47 ke lawan akun tidak lazim 7-1100.', 'Posted 23:47 to unusual counterpart 7-1100.')),
      ];
    }
    if (caseId === 'food-cost-fnb') {
      return [
        rec('fc-audit', caseId, 'food-cost:audit',
          ll('Cek bahan boros di 3 outlet', 'Check wasted ingredients at 3 outlets'),
          ll('Bandingkan pemakaian teoretis resep POS dengan kartu stok aktual (batas 2%).', 'Compare theoretical POS recipe usage against actual stock cards (2% tolerance).')),
        rec('fc-sudirman', caseId, 'food-cost:outlet:Outlet%20Sudirman',
          ll('Fokus Outlet Sudirman (selisih Rp627.000)', 'Focus Outlet Sudirman (Rp627,000 variance)'),
          ll('Ayam fillet +11,3%, Beras +10,0%, Cabai +29,0% dengan waste Rp0.', 'Chicken fillet +11.3%, Rice +10.0%, Chili +29.0% with Rp0 waste logged.')),
      ];
    }
    if (caseId === 'evaluasi-rfq') {
      return [
        rec('rfq-compare', caseId, 'rfq:compare',
          ll('Bandingkan harga 4 penawaran pemasok', 'Compare prices of 4 supplier offers'),
          ll('Normalisasi harga satuan + PPN 11% + ongkir + status sertifikat food-grade.', 'Normalize unit price + 11% VAT + shipping + food-grade certificate compliance.')),
        rec('rfq-check-04', caseId, 'rfq:check:RFQ-04',
          ll('Cek kenapa UD Sentosa Pack (harga satuan termurah) ditolak', 'Check why UD Sentosa Pack (lowest unit price) fails'),
          ll('Sertifikatnya habis dan totalnya kalah dari Mitra Box setelah ongkir & pajak dihitung.', 'Its certificate expired and its total loses to Mitra Box once shipping and tax are counted.')),
      ];
    }
    if (caseId === 'ulasan-kedai-kopi') {
      const ula = ulasanDataset();
      if (!ula) return [];
      const branches = branchStats(ula);
      const out: RecommendationView[] = [];
      const viewed = session.ulasanBranch;
      if (!viewed) {
        const top = branches[0];
        if (top && top.low > 0) {
          out.push(rec(`ulasan-${top.name}`, caseId, `ulasan:branch:${encodeURIComponent(top.name)}`,
            ll(`Baca keluhan pelanggan di ${top.name}`, `Read customer complaints in ${top.name}`),
            ll(`${top.low} dari ${top.count} ulasan bintang 1–2. Kuon siapkan juga usulan balasan untuk satu ulasan rendah.`, `${top.low} of ${top.count} reviews rated 1–2. Kuon also prepares a proposed reply for one low review.`)));
        }
      } else {
        const stat = branches.find((b) => b.name.toLowerCase() === viewed.toLowerCase());
        if (stat && stat.low > 0 && !session.ulasanRespondedBranches.some((b) => b.toLowerCase() === viewed.toLowerCase())) {
          out.push(rec(`ulasan-respond-${viewed}`, caseId, `ulasan:respond:${encodeURIComponent(viewed)}`,
            ll(`Siapkan usulan balasan ${viewed}`, `Prepare a proposed reply for ${viewed}`),
            ll(`Untuk satu ulasan bintang rendah di ${viewed}. Admin yang menempelkannya nanti.`, `For one low review in ${viewed}. The admin posts it later.`)));
        }
        const next = branches.find((b) => b.name.toLowerCase() !== viewed.toLowerCase() && b.low > 0 && !session.ulasanRespondedBranches.some((x) => x.toLowerCase() === b.name.toLowerCase()));
        if (next) {
          out.push(rec(`ulasan-next-${next.name}`, caseId, `ulasan:branch:${encodeURIComponent(next.name)}`,
            ll(`Baca keluhan pelanggan di ${next.name}`, `Read customer complaints in ${next.name}`),
            ll(`${next.count} ulasan · ${next.low} bintang 1–2`, `${next.count} reviews · ${next.low} rated 1–2`)));
        }
      }
      return out.slice(0, 3);
    }
    if (caseId === 'tanya-sdm') {
      const sdm = sdmDataset();
      if (!sdm) return [];
      const out: RecommendationView[] = [];
      sdm.questions.forEach((q, index) => {
        if (out.length >= 1 || session.sdmHandledIndexes.includes(index) || index === session.sdmLastIndex) return;
        const section = guideMatch(sdm.sections, q);
        if (section) {
          out.push(rec(`sdm-${index}`, caseId, `sdm:ask:${index}`,
            ll(`Staf tanya: ${section.title}`, `Staff question: ${section.title}`),
            ll(`“${trunc(q, 72)}” — dijawab dari bab ini, bukan karangan.`, `“${trunc(q, 72)}” — answered from this chapter, not invented.`)));
        }
      });
      sdm.questions.forEach((q, index) => {
        if (out.length >= 3 || session.sdmHandledIndexes.includes(index)) return;
        const sec = guideMatch(sdm.sections, q);
        if (!sec) {
          out.push(rec(`sdm-hr-${index}`, caseId, `sdm:ask:${index}`,
            ll('Belum diatur di panduan — siapkan usulan pertanyaan untuk HRDD', 'Not covered in the guide — prepare a question for HR'),
            ll(`“${trunc(q, 72)}”`, `“${trunc(q, 72)}”`)));
        }
      });
      return out.slice(0, 3);
    }
    if (caseId === 'purchase-request') {
      return [
        rec('pr-bulk', caseId, 'pr:bulk',
          ll('Siapkan draf PR untuk semua bahan yang stoknya menipis', 'Prepare a PR draft for all low-stock items'),
          ll('Kuon hitung jumlah tambahan sampai batas aman dari stok Gudang Pusat di ERP, lalu siapkan draf PR-nya.', 'Kuon calculates the top-up to the safe limit from central warehouse stock in the ERP, then prepares the PR draft.')),
        rec('pr-beras', caseId, 'pr:single:SKU-BRS-25:20',
          ll('Buat PR Beras Pandan Wangi 20 sak untuk Outlet Sudirman', 'Create a PR for Pandan Wangi Rice 20 sacks for Outlet Sudirman'),
          ll('Total Rp7.700.000 — dalam batas ACC Manajer Operasional.', 'Total Rp7,700,000 — within the Operations Manager limit.')),
      ];
    }
    if (caseId === 'goods-receipt') {
      return [
        rec('gr-partial', caseId, 'gr:partial:PO-2026-118:92',
          ll('Catat terima sebagian PO-2026-118 (92/100 sak)', 'Record partial receipt PO-2026-118 (92/100 sacks)'),
          ll('Datang 92 dari 100 sak — selisih 8 sak ditahan dan stok gudang bertambah setelah Anda setuju.', 'Arrived 92 of 100 sacks — the 8-sack gap is held and warehouse stock rises after you approve.')),
        rec('gr-full', caseId, 'gr:full:PO-2026-120',
          ll('Catat terima penuh PO-2026-120 (25 jerigen)', 'Record full receipt PO-2026-120 (25 jerrycans)'),
          ll('Minyak Goreng masuk penuh — stok gudang bertambah setelah Anda setuju.', 'Cooking Oil arrives in full — warehouse stock rises after you approve.')),
        rec('gd-beras', caseId, 'gd:dispatch:SKU-BRS-25:5:Outlet%20Bintaro',
          ll('Catat kirim 5 sak beras ke Outlet Bintaro', 'Record dispatch of 5 sacks of rice to Outlet Bintaro'),
          ll('Cek stok gudang dulu — pengiriman ditahan bila jumlahnya melebihi stok.', 'Warehouse stock is checked first — dispatch is held if it exceeds stock.')),
      ];
    }
    if (caseId === 'production-order') {
      return [
        rec('wo-create-150', caseId, 'wo:create',
          ll('Buat perintah produksi 150 porsi Nasi Liwet untuk Dapur Pusat', 'Create a production order for 150 portions of Nasi Liwet for the central kitchen'),
          ll('Butuh 3 sak beras — stok gudang 8 sak, jadi sisa 5 sak setelah bahannya dipotong.', 'Needs 3 sacks of rice — warehouse stock is 8 sacks, leaving 5 sacks after the ingredient is deducted.')),
        rec('wo-complete-033', caseId, 'wo:complete:WO-2026-033',
          ll('Catat hasil produksi WO-2026-033 selesai', 'Record production result WO-2026-033 as done'),
          ll('Nasi Liwet 100 porsi yang terjadwal — bahan berasnya dipotong setelah Anda setuju.', 'Scheduled Nasi Liwet 100 portions — its rice ingredient is deducted after you approve.')),
      ];
    }
    if (caseId === 'sales-pos') {
      return [
        rec('sales-audit-all', caseId, 'sales:audit',
          ll('Cek selisih penjualan & kasir semua cabang', 'Check sales and cashier variances at all branches'),
          ll('Total POS semua cabang dan selisih kas tiap shift — yang terbesar di Outlet Sudirman.', 'Total POS across all branches and each shift\'s cash variance — the largest is at Outlet Sudirman.')),
        rec('sales-audit-201', caseId, 'sales:shift:SHF-2026-201',
          ll('Audit shift SHF-2026-201 Outlet Sudirman', 'Audit shift SHF-2026-201 Outlet Sudirman'),
          ll('Selisih kas Rp480.000 dengan 9 void — tahan shiftnya untuk dicek kasirnya.', 'Cash variance Rp480,000 with 9 voids — hold the shift for cashier verification.')),
      ];
    }
    if (caseId === 'budget-control') {
      return [
        rec('budget-alerts', caseId, 'budget:alerts',
          ll('Pos anggaran mana yang hampir habis atau melebihi batas?', 'Which budget lines are almost out or over the limit?'),
          ll('Pemeliharaan & Servis Dapur 112,5% dan Bahan Baku Utama 93% — keduanya perlu diperhatikan.', 'Kitchen Maintenance & Service at 112.5% and Main Ingredients at 93% — both need attention.')),
        rec('budget-transfer-5jt', caseId, 'budget:transfer',
          ll('Geser anggaran Rp5.000.000 dari Promosi & Iklan ke Pemeliharaan & Servis Dapur', 'Move Rp5,000,000 from Promotion & Ads to Kitchen Maintenance & Service'),
          ll('Promosi & Iklan masih punya sisa Rp14.000.000 — setelah digeser, Servis Dapur kembali aman.', 'Promotion & Ads still has Rp14,000,000 left — after the move, Kitchen Service is safe again.')),
      ];
    }
    if (caseId === 'fixed-assets') {
      return [
        rec('asset-depr-may', caseId, 'asset:depr',
          ll('Hitung & siapkan jurnal penyusutan aset bulan Mei 2026', 'Calculate & prepare the May 2026 asset depreciation journal'),
          ll('Empat aset, total penyusutan Rp4.000.000 — postingnya menunggu persetujuan Anda.', 'Four assets, total depreciation Rp4,000,000 — posting it waits for your approval.')),
        rec('asset-service', caseId, 'asset:service',
          ll('Aset mana yang perlu servis?', 'Which assets need servicing?'),
          ll('AST-002 Chiller Dapur dan AST-004 Motor Box — jadwal servisnya diatur terpisah.', 'AST-002 kitchen chiller and AST-004 box motorcycle — their service schedules are arranged separately.')),
      ];
    }
    // katering
    const out: RecommendationView[] = [];
    const chats = kateringPackChats();
    let quoteRec: RecommendationView | null = null;
    for (const text of chats) {
      const p = parseChatRequest(text, session.catalog.map((c) => ({ id: c.id, nama: c.nama, harga: c.harga, minOrder: c.minOrder, satuan: c.satuan })));
      if (!p.item || p.qty === null || !p.day) continue;
      const prod = productionForDay({ kind: 'katering', catalog: [], chats: [], production: session.production }, p.day);
      const valid = p.qty >= p.item.minOrder && prod !== null && prod.remaining >= p.qty;
      if (!valid) continue;
      quoteRec = rec(`katering-chat-${slugify(p.item.id)}-${p.qty}-${p.day}`, 'chat-katering', `katering:quote-chat:${encodeURIComponent(text)}`,
        ll(`Dari contoh chat pelanggan: ${p.qty} ${p.item.satuan} ${p.item.nama} untuk ${locDay(lang, p.day)}`, `From a sample customer chat: ${p.qty} ${unitWord(lang, p.item.satuan)} of ${p.item.nama} for ${locDay(lang, p.day)}`),
        ll(`Stok bahan, minimum, dan sisa dapur hari itu dicek. Total ${formatRupiah(p.item.harga * p.qty)}.`, `Ingredient stock, minimum, and remaining kitchen capacity that day are checked. Total ${formatRupiah(p.item.harga * p.qty)}.`));
      break;
    }
    if (quoteRec) out.push(quoteRec);
    // Contoh konkret pertama (input, bukan hasil): permintaan penawaran di bawah minimum
    // katalog. Item & hari wajib ada di katalog/produksi sesi; minimum dan total baru
    // muncul dari buildQuote setelah pengguna memilihnya.
    if (!session.lastCreatedId) {
      const starterItem = session.catalog.find((c) => normalizeMenuName(c.nama).includes('rendang mini') && normalizeMenuName(c.nama).includes('hemat'));
      const starterDay = 'Selasa';
      const starterQty = 20;
      const prod = session.production[starterDay] ? session.production[starterDay].capacity - session.production[starterDay].booked : 0;
      if (starterItem && prod >= starterQty) {
        const chatText = `Buat penawaran ${starterQty} ${starterItem.satuan} ${starterItem.nama} untuk ${starterDay}`;
        out.unshift(rec('katering-rendang-selasa', 'chat-katering', `katering:quote-chat:${encodeURIComponent(chatText)}`,
          ll('Contoh pesan pelanggan: “Kak, Selasa bisa pesan 20 nasi kotak rendang? Berapa totalnya?”', 'Sample customer message: “Hi, can I order 20 rendang rice boxes for Tuesday? How much in total?”'),
          ll(`Kuon cek stok bahan di data contoh, minimum menu contoh ini, dan sisa dapur ${locDay(lang, starterDay)} — lalu siapkan satu usulan balasan berisi total dan pilihan untuk pelanggan. Owner cukup setujui sekali.`,
            `Kuon checks ingredient stock in the demo database, this sample menu's minimum, and remaining ${locDay(lang, starterDay)} kitchen capacity — then prepares one proposed reply with the total and options for the customer. The owner approves once.`)));
      }
    }
    if (session.lastCreatedId) {
      const item = session.catalog.find((c) => c.id === session.lastCreatedId);
      if (item) {
        const fitDay = WEEK_ORDER.map((d) => ({ day: d, remaining: session.production[d] ? session.production[d].capacity - session.production[d].booked : 0 }))
          .filter((x) => x.remaining >= item.minOrder)
          .sort((a, b) => b.remaining - a.remaining)[0];
        if (fitDay) {
          out.unshift(rec(`katering-new-${item.id}`, 'chat-katering', `katering:quote-new:${item.id}`,
            ll(`Hitung rincian harga ${item.nama} — ${item.minOrder} ${item.satuan} untuk ${locDay(lang, fitDay.day)}`, `Price breakdown for ${item.nama} — ${item.minOrder} ${unitWord(lang, item.satuan)} for ${locDay(lang, fitDay.day)}`),
            ll(`Menu baru sesi · total ${formatRupiah(item.harga * item.minOrder)} · sisa ${locDay(lang, fitDay.day)} ${fitDay.remaining}`, `New session item · total ${formatRupiah(item.harga * item.minOrder)} · ${locDay(lang, fitDay.day)} has ${fitDay.remaining} left`)));
        }
      }
    }
    out.push(rec('katering-create', 'chat-katering', 'katering:create',
      ll('Buat menu baru', 'Create a new menu item'),
      ll('Sebutkan nama dan harganya di chat', 'Tell me the name and price in chat')));
    return out.slice(0, 3);
  };
  if (session.activeContext !== 'all') return perCase(session.activeContext);
  const order: CaseId[] = ['keluhan-toko-online', 'reservasi-salon', 'chat-katering', 'ulasan-kedai-kopi', 'pengadaan-restoran', 'tanya-sdm'];
  const merged: RecommendationView[] = [];
  for (const c of order) {
    const first = perCase(c)[0];
    if (first) merged.push(first);
    if (merged.length >= 3) break;
  }
  return merged;
}

function finalizeRecommendations(session: ChatSession): void {
  if ((session.activeContext === 'chat-katering' && (session.quote || session.draftProduct)) || session.pendingApproval) {
    session.recommendations = [];
    session.offeredActions = new Map();
    if (!session.suggestionsManual) session.suggestions = [];
    return;
  }
  if (!session.suggestionsManual) {
    session.recommendations = computeRecommendations(session, session.lang);
    session.suggestions = session.recommendations.map((r) => r.label);
  }
  session.offeredActions = new Map(session.recommendations.map((r) => [r.actionId, r.scenarioId]));
}

function chips(session: ChatSession, labels: string[]): void {
  session.suggestions = labels;
  session.recommendations = [];
  session.suggestionsManual = true;
}

function tokoLateChips(session: ChatSession, includeLateListPrompt = false): string[] {
  const kel = keluhanDataset();
  if (!kel || kel.kind !== 'keluhan') return [];
  const asOf = datasetAsOf(kel.orders);
  const lateOrders = kel.orders
    .filter((o) => isLateOrder(o, asOf))
    .sort((a, b) => a.orderId.localeCompare(b.orderId, 'en', { numeric: true }));
  const unchecked = lateOrders.filter((o) => !session.tokoChecked.includes(o.orderId));
  const out: string[] = [];
  for (const o of unchecked.slice(0, 2)) {
    out.push(L(session.lang, `Cek pesanan #${o.orderId}`, `Check order #${o.orderId}`));
  }
  const unticketedChecked = lateOrders.find(
    (o) => session.tokoChecked.includes(o.orderId) && !session.tokoTickets.some((t) => t.orderId === o.orderId),
  );
  if (includeLateListPrompt) {
    out.push(L(session.lang, 'Pesanan mana yang telat?', 'Which orders are late?'));
  } else if (unticketedChecked) {
    out.push(L(session.lang, `Buat tiket kurir #${unticketedChecked.orderId}`, `Create courier ticket #${unticketedChecked.orderId}`));
  } else if (unchecked[2]) {
    out.push(L(session.lang, `Cek pesanan #${unchecked[2].orderId}`, `Check order #${unchecked[2].orderId}`));
  } else if (lateOrders[0]) {
    out.push(L(session.lang, `Cek pesanan #${lateOrders[0].orderId}`, `Check order #${lateOrders[0].orderId}`));
  }
  return [...new Set(out)].slice(0, 3);
}

function ulasanContextualChips(
  session: ChatSession,
  mode: 'summary' | 'branch' | 'reply' = 'summary',
  excludeBranch?: string,
): string[] {
  const ula = ulasanSource(session);
  if (!ula) return [];
  const all = branchStats(ula);
  const unresponded = all.filter(
    (b) => b.low > 0 && !session.ulasanRespondedBranches.some((r) => r.toLowerCase() === b.name.toLowerCase()),
  );
  const ordered = [...unresponded, ...all.filter((b) => !unresponded.includes(b))];
  const filtered = excludeBranch
    ? ordered.filter((b) => b.name.toLowerCase() !== excludeBranch.toLowerCase())
    : ordered;
  const pool = filtered.length > 0 ? filtered : ordered;
  if (mode === 'reply') {
    return pool.slice(0, 3).map((b) => L(session.lang, `Siapkan usulan balasan ${b.name}`, `Proposal reply for ${b.name}`));
  }
  if (mode === 'branch') {
    return pool.slice(0, 3).map((b) => L(session.lang, `Lihat ulasan cabang ${b.name}`, `View ${b.name} branch reviews`));
  }
  const out: string[] = [];
  for (const b of pool.slice(0, 2)) {
    out.push(L(session.lang, `Lihat ulasan cabang ${b.name}`, `View ${b.name} branch reviews`));
  }
  const draftTarget = unresponded[0] ?? pool[2];
  if (draftTarget) {
    if (unresponded.some((b) => b.name === draftTarget.name)) {
      out.push(L(session.lang, `Siapkan usulan balasan ${draftTarget.name}`, `Proposal reply for ${draftTarget.name}`));
    } else {
      out.push(L(session.lang, `Lihat ulasan cabang ${draftTarget.name}`, `View ${draftTarget.name} branch reviews`));
    }
  }
  return [...new Set(out)].slice(0, 3);
}

function salonOverviewChips(session: ChatSession): string[] {
  const sal = salonDataset();
  if (!sal) return [];
  const staffList = [...new Set(sal.schedule.map((s) => s.staff))];
  const allConflicts = unresolvedSalonConflictRequests(session, sal);
  const out: string[] = [];
  const usedStaff = new Set<string>();
  for (const r of allConflicts) {
    if (out.length >= 2) break;
    if (usedStaff.has(r.staf)) continue;
    usedStaff.add(r.staf);
    out.push(L(
      session.lang,
      `Cek jadwal ${r.staf} ${r.hari} ${formatTimeMin(r.jamMin)}`,
      `Check ${r.staf} ${locDay('en', r.hari)} ${formatTimeMin(r.jamMin)}`,
    ));
  }
  for (const staff of staffList) {
    if (out.length >= 3) break;
    if (usedStaff.has(staff)) continue;
    usedStaff.add(staff);
    out.push(L(session.lang, `Cek slot kosong ${staff}`, `Check ${staff} free slots`));
  }
  if (out.length < 3) {
    for (const staff of staffList) {
      if (out.length >= 3) break;
      const firstDay = sal.schedule.find((s) => s.staff === staff)?.hari ?? 'Sabtu';
      const label = L(session.lang, `Cek jadwal ${staff} ${firstDay}`, `Check ${staff} ${locDay('en', firstDay)}`);
      if (!out.includes(label)) out.push(label);
    }
  }
  return out.slice(0, 3);
}

function kateringOverviewChips(session: ChatSession, focus: 'stock' | 'production'): string[] {
  const out: string[] = [];
  if (session.lastCreatedId) {
    const created = session.catalog.find((c) => c.id === session.lastCreatedId);
    if (created) {
      out.push(L(session.lang, `Hitung harga “${created.nama}”`, `Price quote for “${created.nama}”`));
    }
  }
  if (focus === 'stock') {
    out.push(L(session.lang, 'Cek kapasitas dapur', 'Check kitchen capacity'));
    out.push(L(session.lang, 'Lihat semua menu katalog', 'View all catalog items'));
    if (out.length < 3) out.push(L(session.lang, 'Penawaran 20 kotak rendang Selasa', 'Quote 20 rendang boxes Tuesday'));
  } else {
    out.push(L(session.lang, 'Cek stok bahan katering', 'Check catering stock'));
    out.push(L(session.lang, 'Menu paling murah apa?', 'What is the cheapest menu?'));
    if (out.length < 3) out.push(L(session.lang, 'Penawaran 20 kotak rendang Selasa', 'Quote 20 rendang boxes Tuesday'));
  }
  return [...new Set(out)].slice(0, 3);
}

function sdmQuestionChip(q: string, lang: Lang): string {
  const lower = q.toLowerCase();
  if (lower.includes('cuti sakit') || lower.includes('sick')) {
    return L(lang, 'Cuti sakit 1 hari, perlu surat dokter?', 'Sick leave / annual leave rules?');
  }
  if (lower.includes('cuti')) {
    return L(lang, 'Aturan cuti tahunan & formulirnya?', 'Annual leave rules & form?');
  }
  if (lower.includes('reimburse')) {
    return L(lang, 'Batas waktu reimbursement kwitansi?', 'Receipt reimbursement deadline?');
  }
  if (lower.includes('lembur')) {
    return L(lang, 'Aturan lembur & perlu ACC siapa?', 'Overtime rules & who approves?');
  }
  if (lower.includes('kasbon')) {
    return L(lang, 'Syarat pengajuan kasbon karyawan?', 'Kasbon salary advance rules?');
  }
  if (lower.includes('parkir') || lower.includes('tunjangan')) {
    return L(lang, 'Apakah ada tunjangan parkir motor?', 'Motorcycle parking allowance?');
  }
  return q.length <= 42 ? q : `${q.slice(0, 39).trim()}…`;
}

function sdmUnhandledChips(session: ChatSession): string[] {
  const sdm = sdmDataset();
  if (!sdm) return [];
  const unhandled = sdm.questions
    .map((q, idx) => ({ q, idx }))
    .filter(({ idx }) => !session.sdmHandledIndexes.includes(idx) && idx !== session.sdmLastIndex);
  const pool = unhandled.length > 0 ? unhandled : sdm.questions.map((q, idx) => ({ q, idx }));
  return pool.slice(0, 3).map(({ q }) => sdmQuestionChip(q, session.lang));
}

function computeContextualSuggestions(session: ChatSession): string[] {
  if (session.pendingApproval) return [];
  const ctx = session.activeContext;
  if (ctx === 'reservasi-salon') return salonOverviewChips(session);
  if (ctx === 'chat-katering') {
    if (session.draftProduct?.duplicateOf) {
      const d = session.draftProduct;
      return [
        L(session.lang, `Ganti nama jadi ${d.nama} Spesial`, `Rename to ${d.nama} Spesial`),
        L(session.lang, `Ganti nama jadi ${d.nama} — Menu Baru`, `Rename to ${d.nama} — New Menu`),
      ];
    }
    if (session.draftProduct && (session.draftProduct.missing.includes('harga') || session.draftProduct.missing.includes('minOrder'))) {
      return draftChips(session, session.draftProduct);
    }
    if (session.pendingQuote) {
      const pq = session.pendingQuote;
      if (pq.itemId === null) {
        return session.catalog.slice(0, 3).map((item) => L(session.lang, `Pilih “${item.nama}”`, `Choose “${item.nama}”`));
      }
      const item = session.catalog.find((c) => c.id === pq.itemId);
      if (item && pq.qty === null) {
        return validQtyOptions(session, item).map((n) => L(session.lang, `Pesan ${n} ${unitWord(session.lang, item.satuan)}`, `Order ${n} ${unitWord(session.lang, item.satuan)}`));
      }
      if (item && pq.day === null) {
        return validDayOptions(session, Math.max(pq.qty ?? item.minOrder, item.minOrder)).map((x) => L(session.lang, `Untuk hari ${x.day}`, `For ${locDay('en', x.day)}`));
      }
    }
    return kateringOverviewChips(session, 'stock');
  }
  if (ctx === 'keluhan-toko-online') return tokoLateChips(session);
  if (ctx === 'pengadaan-restoran') {
    if (!session.pengadaanApproved) {
      return [
        L(session.lang, 'Cocokkan tagihan beras dengan PO', 'Match rice invoice with PO'),
        L(session.lang, 'Ada selisih tagihan apa?', 'What is the invoice gap?'),
      ];
    }
    return [
      L(session.lang, 'Pesanan mana yang telat?', 'Which orders are late?'),
      L(session.lang, 'Cek jadwal salon hari ini', 'Check salon schedule today'),
      L(session.lang, 'Lihat ulasan cabang Tebet', 'View Tebet branch reviews'),
    ];
  }
  if (ctx === 'ulasan-kedai-kopi') return ulasanContextualChips(session, 'summary');
  if (ctx === 'tanya-sdm') return sdmUnhandledChips(session);
  if (ctx === 'tutup-buku-gl') {
    return [
      L(session.lang, 'Cek catatan J-5519', 'Check record J-5519'),
      L(session.lang, 'Cek J-5521 bukti kurang', 'Check J-5521 missing evidence'),
      L(session.lang, 'Ringkas semua anomali tutup buku', 'Summarize all close anomalies'),
    ];
  }
  if (ctx === 'food-cost-fnb') {
    return [
      L(session.lang, 'Cek varians Outlet Sudirman', 'Check Outlet Sudirman variance'),
      L(session.lang, 'Cek varians Outlet Bintaro', 'Check Outlet Bintaro variance'),
      L(session.lang, 'Bandingkan dengan Outlet Kemang', 'Compare with Outlet Kemang'),
    ];
  }
  if (ctx === 'evaluasi-rfq') {
    return [
      L(session.lang, 'Bandingkan semua 4 penawaran', 'Compare all 4 offers'),
      L(session.lang, 'Evaluasi PT Mitra Box Nusantara', 'Evaluate PT Mitra Box Nusantara'),
      L(session.lang, 'Kenapa UD Sentosa Pack ditolak?', 'Why is UD Sentosa Pack rejected?'),
    ];
  }
  if (ctx === 'purchase-request') {
    return [
      L(session.lang, 'Stok apa saja yang menipis?', 'Which items are running low?'),
      L(session.lang, 'Buatkan PR untuk semua bahan yang stoknya menipis', 'Create a PR for all low-stock items'),
      L(session.lang, 'Cek daftar PR sekarang', 'Check the PR list now'),
    ];
  }
  if (ctx === 'goods-receipt') {
    return [
      L(session.lang, 'Catat terima sebagian PO-2026-118 (92/100)', 'Record partial receipt PO-2026-118 (92/100)'),
      L(session.lang, 'Catat terima penuh PO-2026-120', 'Record full receipt PO-2026-120'),
      L(session.lang, 'Catat kirim 5 sak beras ke Outlet Bintaro', 'Record dispatch of 5 sacks of rice to Outlet Bintaro'),
    ];
  }
  if (ctx === 'production-order') {
    return [
      L(session.lang, 'Buat perintah produksi 150 porsi Nasi Liwet untuk Dapur Pusat', 'Create a production order for 150 portions of Nasi Liwet for the central kitchen'),
      L(session.lang, 'Catat hasil produksi WO-2026-033 selesai', 'Record production result WO-2026-033 as done'),
      L(session.lang, 'Buat perintah produksi 40 kg Ayam Ungkep untuk Dapur Pusat', 'Create a production order for 40 kg of Ayam Ungkep for the central kitchen'),
    ];
  }
  if (ctx === 'sales-pos') {
    return [
      L(session.lang, 'Cek selisih penjualan & kasir semua cabang', 'Check sales and cashier variances at all branches'),
      L(session.lang, 'Audit shift SHF-2026-201 Outlet Sudirman', 'Audit shift SHF-2026-201 Outlet Sudirman'),
      L(session.lang, 'Tutup shift Outlet Kemang SHF-2026-202', 'Close the Outlet Kemang shift SHF-2026-202'),
    ];
  }
  if (ctx === 'budget-control') {
    return [
      L(session.lang, 'Pos anggaran mana yang hampir habis atau melebihi batas?', 'Which budget lines are almost out or over the limit?'),
      L(session.lang, 'Geser anggaran Rp5.000.000 dari Promosi & Iklan ke Pemeliharaan & Servis Dapur', 'Move Rp5,000,000 from Promotion & Ads to Kitchen Maintenance & Service'),
      L(session.lang, 'Relokasi Rp6.000.000 dari Pemasaran ke Bahan Baku Utama', 'Reallocate Rp6,000,000 from Marketing to Main Ingredients'),
    ];
  }
  if (ctx === 'fixed-assets') {
    return [
      L(session.lang, 'Hitung & siapkan jurnal penyusutan aset bulan Mei 2026', 'Calculate & prepare the May 2026 asset depreciation journal'),
      L(session.lang, 'Aset mana yang perlu servis?', 'Which assets need servicing?'),
      L(session.lang, 'Cek aset AST-002 Chiller Dapur 4 Pintu', 'Check asset AST-002 Chiller Dapur 4 Pintu'),
    ];
  }
  // Global exploratory ('all'): 3 fresh session-aware chips across cases.
  const out: string[] = [];
  const tokoChip = tokoLateChips(session)[0];
  if (tokoChip) out.push(tokoChip);
  const salonChip = salonOverviewChips(session)[0];
  if (salonChip) out.push(salonChip);
  const katChip = kateringOverviewChips(session, 'stock')[0];
  if (katChip) out.push(katChip);
  return out.slice(0, 3);
}

function markArtifact(session: ChatSession, kind: string, label: string, text?: string): void {
  if (!session.artifacts.includes(kind)) session.artifacts.push(kind);
  session.lastArtifact = { kind, label };
  if (text !== undefined) session.artifactTexts[kind] = text;
}

function newPending(session: ChatSession, p: Omit<PendingApprovalState, 'id'>): PendingApprovalState {
  const pending: PendingApprovalState = { ...p, id: `approval-${randomUUID()}` };
  session.pendingApproval = pending;
  session.suggestionsManual = false;
  return pending;
}

function doCheckOrder(session: ChatSession, store: Store, orderId: string): void {
  const ds = keluhanDataset();
  const orderCount = ds?.kind === 'keluhan' ? ds.orders.length : 0;
  session.lastIntentKind = 'toko';
  focusCase(session, 'keluhan-toko-online');
  session.pendingApproval = null;
  session.tokoAwaitingNumber = false;
  session.tokoLastOrderId = null;
  session.tokoLastDelayed = false;
  try {
    const status = callReadTool(store, ds, 'cek_status_order', { orderId }, session);
    const resi = callReadTool(store, ds, 'cek_resi', { orderId }, session);
    if (!session.tokoChecked.includes(orderId)) session.tokoChecked.push(orderId);
    session.tokoLastOrderId = orderId;
    session.tokoLastDelayed = Boolean(status.delayed);
    const db = resolveSandboxDb(session, store);
    const trace: ChatTraceStep[] = [
      {
        tool: 'cek_status_order',
        sql: db ? SQL.orderById : undefined,
        summary: L(session.lang, `Di catatan pesanan contoh, #${orderId} ditemukan: ${String(status.item ?? '')} untuk ${String(status.customer ?? '')}, status terakhir “${String(status.rawStatus ?? status.status ?? '')}”.`, `In the sample order notes, #${orderId} was found: ${String(status.item ?? '')} for ${String(status.customer ?? '')}, latest status “${String(status.rawStatus ?? status.status ?? '')}”.`),
        detail: status,
      },
      {
        tool: 'cek_resi',
        sql: db ? SQL.orderById : undefined,
        summary: L(session.lang, `Catatan terakhir di data contoh: kurir ${String(resi.kurir ?? '-')}, terakhir tercatat di ${String((resi.lastScan as Record<string, unknown>)?.place ?? '-')} (${String((resi.lastScan as Record<string, unknown>)?.when ?? '-')}), janji kirim ${String(resi.eta ?? '-')}${status.delayed ? ' — sudah lewat janji' : ''}. Ini catatan contoh, bukan pelacakan langsung.`, `Latest note in the sample data: courier ${String(resi.kurir ?? '-')}, last recorded in ${String((resi.lastScan as Record<string, unknown>)?.place ?? '-')} (${String((resi.lastScan as Record<string, unknown>)?.when ?? '-')}), promised by ${String(resi.eta ?? '-')}${status.delayed ? ' — past the promise' : ''}. Sample notes, not live tracking.`),
        detail: resi,
      },
    ];
    const firstName = String(status.customer ?? '').trim().split(/\s+/)[0] ?? '';
    const reply = status.delayed
      ? `Halo Bu ${firstName}, maaf paket #${orderId} (${String(status.item ?? '')}) belum sampai — janji kirimnya ${String(resi.eta ?? '-')}, terakhir tercatat di ${String(status.kota ?? '-')}${status.kurir ? ` lewat ${String(status.kurir)}` : ''}. Kami cek dulu catatan pengirimannya, lalu kabari Ibu lagi di chat ini hari ini.`
      : String(status.rawStatus ?? status.status ?? '').toLowerCase().includes('terkirim') || status.status === 'delivered'
        ? `Halo ${String(status.customer ?? '')}, kabar baik: pesanan #${orderId} (${String(status.item ?? '')}) sudah diterima. Terima kasih sudah berbelanja.`
        : `Halo ${String(status.customer ?? '')}, pesanan #${orderId} (${String(status.item ?? '')}) berstatus “${String(status.rawStatus ?? status.status ?? '')}” (janji kirim ${String(resi.eta ?? '-')}). Kami kabari lagi begitu ada perubahan.`;
    // Balasan pelanggan disimpan apa adanya agar bisa disalin/diunduh dari panel, termasuk yang sudah terkirim.
    markArtifact(session, 'toko-reply', L(session.lang, `Balasan pesanan #${orderId}`, `Reply for order #${orderId}`), reply);
    const complaint = ds?.kind === 'keluhan' ? ds.complaints.find((c) => c.orderId === orderId) : undefined;
    const ticketAlready = session.tokoTickets.some((t) => t.orderId === orderId);
    pushAssistant(session, L(session.lang,
      `Pesanan #${orderId} — ${String(status.item ?? '')} untuk ${String(status.customer ?? '')}.\n${complaint ? `Pesan pelanggan (contoh): “${trunc(complaint.text, 120)}”\n` : ''}Status terakhir di data contoh: “${String(status.rawStatus ?? status.status ?? '')}” · janji kirim ${String(resi.eta ?? '-')} · terakhir tercatat ${String((resi.lastScan as Record<string, unknown>)?.when ?? '-')} di ${String(status.kota ?? '-')}${status.kurir ? ` lewat ${String(status.kurir)}` : ''}.${status.delayed ? ' Paket ini sudah lewat janji kirim.' : ''}\n\nUsulan balasan untuk pelanggan (admin yang mengirim — belum dikirim):\n${reply}${status.delayed ? (ticketAlready ? '\n\nCatatan tindak lanjut kurir untuk pesanan ini sudah pernah dicatat di sesi ini.' : '\n\nCatatan tindak lanjut untuk kurir sudah saya siapkan di kartu bawah. Setujui sekali untuk mencatatnya di demo — kurir belum dihubungi.') : ''}`,
      `Order #${orderId} — ${String(status.item ?? '')} for ${String(status.customer ?? '')}.\n${complaint ? `Customer message (sample): “${trunc(complaint.text, 120)}”\n` : ''}Latest status in the sample data: “${String(status.rawStatus ?? status.status ?? '')}” · promised by ${String(resi.eta ?? '-')} · last recorded ${String((resi.lastScan as Record<string, unknown>)?.when ?? '-')} in ${String(status.kota ?? '-')}${status.kurir ? ` via ${String(status.kurir)}` : ''}.${status.delayed ? ' This parcel is past its promised date.' : ''}\n\nProposed reply for the customer (the admin sends it — not sent yet):\n${reply}${status.delayed ? (ticketAlready ? '\n\nA courier follow-up note for this order was already recorded in this session.' : '\n\nThe courier follow-up note is prepared on the card below. Approve once to record it in the demo — the courier has not been contacted.') : ''}`), trace);
    // Satu klik cek langsung menyiapkan balasan + catatan kurir; owner cukup approve sekali pada kartu catatan.
    if (status.delayed && !ticketAlready) prepareTokoTicket(session, orderId, true);
  } catch {
    // Pindah ke nomor tak dikenal tidak boleh menyisakan strip tiket/balasan pesanan sebelumnya.
    if (session.lastArtifact && (session.lastArtifact.kind === 'toko' || session.lastArtifact.kind === 'toko-reply')) session.lastArtifact = null;
    pushAssistant(session, L(session.lang,
      `Saya tidak menemukan #${orderId} di ${orderCount} pesanan contoh. Saya tidak mengarang statusnya — coba nomor lain dari panel Daftar terlambat.`,
      `Order #${orderId} was not found among the ${orderCount} sample orders. I will not invent its status — try another number from the late-orders panel.`), [
      { tool: 'cek_status_order', sql: resolveSandboxDb(session, store) ? SQL.orderById : undefined, summary: L(session.lang, `Pesanan #${orderId} tidak ada di dataset aktif (${orderCount} order).`, `Order #${orderId} is not in the active dataset (${orderCount} orders).`) },
    ]);
  }
  session.suggestionsManual = false;
}

/** Siapkan kartu catatan tindak lanjut kurir untuk satu pesanan terlambat yang sudah tervalidasi ke data contoh. */
function prepareTokoTicket(session: ChatSession, orderId: string, quiet = false): void {
  const kel = keluhanDataset();
  const order = kel?.kind === 'keluhan' ? kel.orders.find((o) => o.orderId === orderId) : undefined;
  focusCase(session, 'keluhan-toko-online');
  session.lastIntentKind = 'toko';
  // Ganti pesanan di kasus yang sama: kartu tiket/artifak pesanan lama tidak boleh tetap berlaku.
  if (session.pendingApproval?.kind === 'toko-tiket' && session.pendingApproval.orderId !== orderId) {
    session.pendingApproval = null;
    if (session.lastArtifact && (session.lastArtifact.kind === 'toko' || session.lastArtifact.kind === 'toko-reply')) session.lastArtifact = null;
  }
  if (!order || !kel || kel.kind !== 'keluhan') {
    session.tokoLastOrderId = null;
    session.tokoLastDelayed = false;
    if (session.lastArtifact && (session.lastArtifact.kind === 'toko' || session.lastArtifact.kind === 'toko-reply')) session.lastArtifact = null;
    pushAssistant(session, L(session.lang, `Saya tidak menemukan pesanan #${orderId} di data contoh, jadi tiket tidak dibuat.`, `Order #${orderId} was not found in the sample data, so no ticket was created.`));
    return;
  }
  if (!isLateOrder(order, datasetAsOf(kel.orders))) {
    session.tokoLastOrderId = orderId;
    session.tokoLastDelayed = false;
    pushAssistant(session, L(session.lang, `Pesanan #${orderId} tidak terlambat, jadi catatan untuk kurir tidak dibuat. Cek statusnya untuk usulan balasannya.`, `Order #${orderId} is not late, so no note for the courier was created. Check its status for a proposed reply.`));
    return;
  }
  if (session.tokoTickets.some((t) => t.orderId === orderId)) {
    pushAssistant(session, L(session.lang, `Catatan untuk kurir soal #${orderId} sudah pernah dicatat di sesi ini — tidak dibuat ganda.`, `A note for the courier about #${orderId} was already recorded in this session — no duplicate was made.`));
    return;
  }
  if (session.pendingApproval?.kind === 'toko-tiket' && session.pendingApproval.orderId === orderId) {
    if (!quiet) pushAssistant(session, L(session.lang, `Kartu catatan untuk #${orderId} sudah siap di bawah. Setujui kartunya untuk mencatatnya di demo.`, `The note card for #${orderId} is already ready below. Approve its card to record it in the demo.`));
    return;
  }
  newPending(session, {
    kind: 'toko-tiket', scenarioId: 'keluhan-toko-online',
    title: { id: 'Catatan untuk kurir soal pesanan ini', en: 'Note for the courier about this order' },
    text: L(session.lang,
      `Catatan internal admin — belum dikirim ke kurir.\nKurir: ${order.kurir}\nPesanan: #${orderId} untuk ${order.pelanggan} (${order.barang}, kota ${order.kota})\nStatus terakhir di catatan contoh: “${order.statusTerakhir}”, janji kirim ${order.tglJanjiKirim}.\nMinta ke kurir: estimasi tiba terbaru hari ini, untuk diteruskan ke pelanggan.`,
      `Internal admin note — not sent to the courier.\nCourier: ${order.kurir}\nOrder: #${orderId} for ${order.pelanggan} (${order.barang}, city ${order.kota})\nLatest status in the sample notes: “${order.statusTerakhir}”, promised ${order.tglJanjiKirim}.\nAsk the courier for: the latest delivery estimate today, to pass on to the customer.`),
    approveLabel: { id: 'Setujui & catat untuk kurir', en: 'Approve & note it for the courier' },
    orderId,
  });
  if (!quiet) pushAssistant(session, L(session.lang, `Catatan untuk kurir soal #${orderId} siap di kartu persetujuan. Setujui kartunya untuk mencatatnya di demo — kurir belum dihubungi.`, `The note for the courier about #${orderId} is ready on the approval card. Approve its card to record it in the demo — the courier has not been contacted.`));
}

/** Siapkan kartu usulan balasan ulasan untuk cabang yang sudah tervalidasi ke data contoh. */
function prepareUlasanResponse(session: ChatSession, branch: string, quiet = false): void {
  const ula = ulasanSource(session);
  focusCase(session, 'ulasan-kedai-kopi');
  session.lastIntentKind = 'ulasan';
  const canonical = ula ? branchStats(ula).find((b) => b.name.toLowerCase() === branch.toLowerCase())?.name : undefined;
  if (!ula || !canonical) {
    // Cabang tak dikenal: pending balasan cabang lain tidak boleh tertinggal.
    if (session.pendingApproval?.kind === 'ulasan-response') session.pendingApproval = null;
    session.ulasanBranch = null;
    if (session.lastArtifact?.kind === 'ulasan') session.lastArtifact = null;
    const names = ula ? branchStats(ula).map((b) => b.name).join(', ') : '-';
    pushAssistant(session, L(session.lang, `Cabang “${branch}” tidak ada di data contoh, jadi usulan balasan tidak dibuat. Cabang yang ada: ${names}.`, `Branch “${branch}” is not in the sample data, so no proposed reply was created. Available branches: ${names}.`));
    return;
  }
  session.ulasanBranch = canonical;
  // Ganti cabang di kasus yang sama: kartu balasan cabang lama tidak boleh tetap berlaku.
  if (session.pendingApproval?.kind === 'ulasan-response' && session.pendingApproval.branch?.toLowerCase() !== canonical.toLowerCase()) {
    session.pendingApproval = null;
    if (session.lastArtifact?.kind === 'ulasan') session.lastArtifact = null;
  }
  if (session.ulasanRespondedBranches.some((b) => b.toLowerCase() === canonical.toLowerCase())) {
    pushAssistant(session, L(session.lang, `Usulan balasan ${canonical} sudah disetujui sebelumnya di sesi ini.`, `The ${canonical} proposed reply was already approved earlier in this session.`));
    return;
  }
  if (session.pendingApproval?.kind === 'ulasan-response' && session.pendingApproval.branch?.toLowerCase() === canonical.toLowerCase()) {
    if (!quiet) pushAssistant(session, L(session.lang, `Kartu usulan balasan ${canonical} sudah siap di bawah.`, `The ${canonical} proposed reply card is already ready below.`));
    return;
  }
  const pick = ula.reviews.filter((r) => r.cabang.toLowerCase() === canonical.toLowerCase() && Number.isFinite(r.rating) && r.rating <= 2)
    .sort((a, b) => a.rating - b.rating)[0];
  if (!pick) {
    pushAssistant(session, L(session.lang, `Belum ada ulasan bintang 1–2 di ${canonical} untuk dibalas.`, `There is no 1–2 star review in ${canonical} to reply to yet.`));
    return;
  }
  const text = L(session.lang,
    `Halo, terima kasih sudah menulis pengalaman di cabang ${canonical}. Maaf soal “${trunc(pick.teks, 120)}” — itu bukan pengalaman yang kami inginkan. Keluhan ini kami teruskan ke kepala cabang untuk dicek dan diperbaiki. Bila berkenan, ceritakan lagi lewat pesan di profil cabang supaya kami tindak lanjuti langsung. Terima kasih.`,
    `Hi, thank you for sharing your experience at our ${canonical} branch. We are sorry about “${trunc(pick.teks, 120)}” — that is not the experience we want. We are passing this feedback to the branch manager to check and fix. If you are happy to, please tell us more via a message on the branch profile so we can follow up directly. Thank you.`);
  newPending(session, {
    kind: 'ulasan-response', scenarioId: 'ulasan-kedai-kopi',
    title: { id: `Usulan balasan ${canonical}`, en: `Proposed reply for ${canonical}` },
    text,
    approveLabel: { id: 'Setujui & siapkan kirim', en: 'Approve & prepare to send' },
    branch: canonical,
  });
  if (!quiet) pushAssistant(session, L(session.lang, `Usulan balasan untuk ulasan bintang ${pick.rating} di ${canonical} siap di kartu bawah.`, `A proposed reply for the ${pick.rating}-star review in ${canonical} is ready on the card below.`));
}

/** Usulan pesan tanya pelanggan untuk rincian yang belum memenuhi syarat (minimum/stok/kapasitas). */
function prepareKateringAsk(session: ChatSession): void {
  const q = session.quote;
  focusCase(session, 'chat-katering');
  session.lastIntentKind = 'katering';
  if (!q || q.status === 'approved') {
    pushAssistant(session, L(session.lang, 'Belum ada rincian harga aktif untuk ditanyakan ke pelanggan. Hitung rinciannya dulu dari katalog.', 'There is no active price breakdown to ask the customer about yet. Price it from the catalog first.'));
    return;
  }
  const item = session.catalog.find((c) => c.id === q.itemId);
  const unit = item ? unitWord(session.lang, item.satuan) : unitWord(session.lang, q.satuan ?? 'kotak');
  const day = locDay(session.lang, q.day);
  const text = L(session.lang,
    `Halo, terima kasih sudah tanya. Untuk ${day}, ${q.qty} ${unit} ${q.nama} (${formatRupiah(q.harga)} per ${unit}) belum bisa kami siapkan apa adanya${!q.meetsMinimum ? ` karena minimum menu ini ${q.minOrder} ${unit}` : ''}${!q.stockOk ? ' karena stok bahan kami kurang' : ''}${!q.fits ? ' karena dapur hari itu sudah penuh' : ''}.\nBoleh pilih salah satu ini?\n${!q.meetsMinimum && q.minQtyStockOk && q.remaining >= q.minOrder ? `• Naikkan ke ${q.minOrder} ${unit} — total ${formatRupiah(q.harga * q.minOrder)}\n` : ''}${q.altNama && q.altTotal !== null ? `• Tetap ${q.qty} ${unit} dengan ${q.altNama} — total ${formatRupiah(q.altTotal)}\n` : ''}${!q.fits && q.alternatives.length ? `• Pindah hari ke ${q.alternatives.map((a) => locDay(session.lang, a.day)).join(', ')}\n` : ''}Silakan balas pilihan Anda. Pesanan belum kami buat sebelum Anda memilih.`,
    `Hello, thank you for asking. For ${day}, ${q.qty} ${unit} of ${q.nama} (${formatRupiah(q.harga)} each) cannot be prepared as-is${!q.meetsMinimum ? ` because this menu's minimum is ${q.minOrder} ${unit}` : ''}${!q.stockOk ? ' because our ingredient stock is short' : ''}${!q.fits ? ' because the kitchen is full that day' : ''}.\nWould one of these work?\n${!q.meetsMinimum && q.minQtyStockOk && q.remaining >= q.minOrder ? `• Increase to ${q.minOrder} ${unit} — total ${formatRupiah(q.harga * q.minOrder)}\n` : ''}${q.altNama && q.altTotal !== null ? `• Stay at ${q.qty} ${unit} with ${q.altNama} — total ${formatRupiah(q.altTotal)}\n` : ''}${!q.fits && q.alternatives.length ? `• Move to ${q.alternatives.map((a) => locDay(session.lang, a.day)).join(', ')}\n` : ''}Please reply with your choice. We have not placed any order before you choose.`);
  newPending(session, {
    kind: 'katering-tanya', scenarioId: 'chat-katering',
    title: { id: 'Usulan pesan untuk tanya pelanggan', en: 'Proposed message asking the customer' },
    text,
    approveLabel: { id: 'Setujui & siapkan kirim', en: 'Approve & prepare to send' },
  });
  pushAssistant(session, L(session.lang, 'Usulan pesan untuk tanya pelanggan siap di kartu bawah. Setujui kartunya untuk menyiapkan teksnya — admin yang mengirim, dan ini bukan pesanan atau tagihan.', 'The proposed message asking the customer is ready on the card below. Approve its card to prepare the text — the admin sends it, and this is not an order or a bill.'));
}

function doUlasanBranch(session: ChatSession, store: Store, branch: string): void {
  const ula = ulasanSource(session);
  session.lastIntentKind = 'ulasan';
  focusCase(session, 'ulasan-kedai-kopi');
  session.pendingApproval = null;
  if (!ula) {
    pushAssistant(session, L(session.lang, 'Data ulasan contoh belum terbaca di server demo.', 'Review sample data is not loaded on the demo server.'));
    return;
  }
  const canonical = branchStats(ula).find((b) => b.name.toLowerCase() === branch.toLowerCase())?.name ?? branch;
  const scoped = ula.reviews.filter((r) => r.cabang.toLowerCase() === canonical.toLowerCase());
  if (scoped.length === 0) {
    // Cabang tak dikenal membersihkan cabang terpilih sebelumnya agar usulan balasan tidak memakai cabang basi.
    session.ulasanBranch = null;
    if (session.lastArtifact?.kind === 'ulasan') session.lastArtifact = null;
    const names = branchStats(ula).map((b) => b.name).join(', ');
    pushAssistant(session, L(session.lang,
      `Cabang “${branch}” tidak ada di data contoh. Cabang yang ada: ${names}.`,
      `Branch “${branch}” is not in the sample data. Available branches: ${names}.`));
    chips(session, ulasanContextualChips(session, 'branch'));
    return;
  }
  session.ulasanBranch = canonical;
  const check = ulasanCheck({ kind: 'ulasan', reviews: scoped }, session.lang);
  void store;
  const lowSamples = scoped.filter((r) => Number.isFinite(r.rating) && r.rating <= 2).slice(0, 3)
    .map((r) => `• bintang ${r.rating} — “${trunc(r.teks, 90)}”`).join('\n');
  const willDraft = check.lowCount > 0 && !session.ulasanRespondedBranches.some((b) => b.toLowerCase() === canonical.toLowerCase());
  pushAssistant(session, L(session.lang,
    `Di ${canonical} ada ${scoped.length} ulasan, rata-rata ${check.avgRating.toFixed(1)}. ${check.lowCount} di antaranya bintang 1–2${check.topTheme ? `, dan yang paling sering disebut: ${check.topTheme.label.id.toLowerCase()}` : ''}.\nContoh keluhan:\n${lowSamples || '(tidak ada)'}\n\nPanel samping menampilkan rinciannya.${willDraft ? '\nUsulan balasan untuk satu ulasan rendah sudah saya siapkan di kartu bawah — pemilik cukup setujui sekali, lalu tempelkan balasannya di platform ulasan.' : ''}`,
    `${canonical} has ${scoped.length} reviews, average ${check.avgRating.toFixed(1)}. ${check.lowCount} are rated 1–2${check.topTheme ? `, most often about ${check.topTheme.label.en.toLowerCase()}` : ''}.\nSample complaints:\n${lowSamples || '(none)'}\n\nThe side panel lists the full breakdown.${willDraft ? '\nA proposed reply for one low review is prepared on the card below — the owner approves once, then pastes the reply on the review platform.' : ''}`), [
    { tool: 'ringkas_ulasan', sql: resolveSandboxDb(session, store) ? SQL.reviewsByBranch : undefined, summary: L(session.lang, `Menghitung ${scoped.length} ulasan ${canonical} dari data contoh: ${check.lowCount} bintang 1–2, rata-rata ${check.avgRating.toFixed(1)}.`, `Counting ${scoped.length} ${canonical} reviews from the sample data: ${check.lowCount} rated 1–2, average ${check.avgRating.toFixed(1)}.`) },
  ]);
  if (willDraft) prepareUlasanResponse(session, canonical, true);
  else chips(session, ulasanContextualChips(session, 'branch', canonical));
}

function doUlasanSummary(session: ChatSession): void {
  const ula = ulasanSource(session);
  session.lastIntentKind = 'ulasan';
  focusCase(session, 'ulasan-kedai-kopi');
  session.pendingApproval = null;
  if (!ula) {
    pushAssistant(session, L(session.lang, 'Data ulasan contoh belum terbaca di server demo.', 'Review sample data is not loaded on the demo server.'));
    return;
  }
  session.ulasanBranch = null;
  const check = ulasanCheck(ula, session.lang);
  const branches = branchStats(ula);
  const weak = branches[0];
  pushAssistant(session, L(session.lang,
    `Dari ${ula.reviews.length} ulasan (rata-rata ${check.avgRating.toFixed(1)}), ${check.lowCount} bintang 1–2. Cabang yang paling perlu dibaca dulu: ${weak ? `${weak.name} (${weak.low} bintang rendah dari ${weak.count} ulasan, rata-rata ${weak.avg.toFixed(1)})` : '-'}${check.topTheme ? `. Keluhan yang paling sering disebut: ${check.topTheme.label.id.toLowerCase()} (${check.topTheme.count})` : ''}.\nSebutkan cabang — misalnya “Tebet” — atau ketuk rekomendasinya: keluhan cabang itu dibuka dan usulan balasannya disiapkan sekaligus.`,
    `Of ${ula.reviews.length} reviews (average ${check.avgRating.toFixed(1)}), ${check.lowCount} are rated 1–2. Branch to read first: ${weak ? `${weak.name} (${weak.low} low ratings out of ${weak.count} reviews, average ${weak.avg.toFixed(1)})` : '-'}${check.topTheme ? `. Most-mentioned complaint: ${check.topTheme.label.en.toLowerCase()} (${check.topTheme.count})` : ''}.\nName a branch — for example “Tebet” — or tap its recommendation: that branch's complaints open and a proposed reply is prepared at the same time.`), [
    { tool: 'ringkas_ulasan', sql: resolveSandboxDb(session, null) ? SQL.reviewStats : undefined, summary: L(session.lang, `Menghitung ${ula.reviews.length} ulasan dari data contoh: ${check.lowCount} bintang 1–2.`, `Counting ${ula.reviews.length} sample reviews: ${check.lowCount} rated 1–2.`) },
  ]);
  chips(session, ulasanContextualChips(session, 'summary'));
}

function doSalonCheck(session: ChatSession, store: Store, req: { staf: string; hari: string; jamMin: number; durasiMenit: number; nama: string; layanan: string }): void {
  const sal = salonDataset();
  session.lastIntentKind = 'salon';
  focusCase(session, 'reservasi-salon');
  session.pendingApproval = null;
  session.waitingForStaffDay = null;
  session.salonAwaitDay = null;
  if (!sal) {
    pushAssistant(session, L(session.lang, 'Data jadwal salon contoh belum terbaca di server demo.', 'Salon schedule sample data is not loaded on the demo server.'));
    return;
  }
  const taken = salonTaken(session);
  const db = resolveSandboxDb(session, store);
  const ev = evaluateSalonRequest(sal, { nama: req.nama, staf: req.staf, hari: req.hari, tanggal: '', jamMin: req.jamMin, durasiMenit: req.durasiMenit, layanan: req.layanan }, taken);
  const trace: ChatTraceStep[] = [{
    tool: 'cek_kalender',
    sql: db ? SQL.bookedSlotIds : undefined,
    summary: ev.available
      ? L(session.lang, `Di jadwal contoh, ${req.staf} hari ${req.hari} ${formatTimeMin(req.jamMin)} masih kosong.`, `In the sample schedule, ${req.staf} on ${locDay('en', req.hari)} at ${formatTimeMin(req.jamMin)} is still free.`)
      : L(session.lang, `Di jadwal contoh, ${req.staf} hari ${req.hari} ${formatTimeMin(req.jamMin)} sudah terisi${ev.holderLabel ? ` (${ev.holderLabel})` : ''}.`, `In the sample schedule, ${req.staf} on ${locDay('en', req.hari)} at ${formatTimeMin(req.jamMin)} is booked${ev.holderLabel ? ` (${ev.holderLabel})` : ''}.`),
  }];
  if (ev.available && ev.options[0]) {
    const slot = sal.schedule.find((s) => s.id === ev.options[0].id);
    void store;
    session.salonPending = { staff: req.staf, hari: req.hari, jamMin: req.jamMin, durasiMenit: req.durasiMenit, nama: req.nama || 'Pelanggan salon', layanan: req.layanan || 'Layanan salon', options: ev.options };
    newPending(session, {
      kind: 'salon-booking', scenarioId: 'reservasi-salon',
      title: { id: 'Catat janji salon ini?', en: 'Note this salon appointment?' },
      text: L(session.lang,
        `Janji untuk ${req.nama || 'pelanggan'}: ${req.layanan || 'layanan'} dengan ${req.staf}, hari ${req.hari} pukul ${formatTimeMin(req.jamMin)}.\nJam ini masih kosong di jadwal contoh. Pastikan pelanggannya sudah setuju jam ini dulu. Kalau Anda setujui kartu di bawah, janji ini dicatat di jadwal demo sesi ini — tidak ada pesan yang terkirim ke pelanggan.`,
        `Appointment for ${req.nama || 'the customer'}: ${req.layanan || 'the service'} with ${req.staf} on ${locDay('en', req.hari)} at ${formatTimeMin(req.jamMin)}.\nThis time is still free in the sample schedule. Make sure the customer has agreed to this time before you approve the card — your approval records the appointment in this session's demo schedule; it sends no message to the customer.`),
      approveLabel: { id: 'Setujui & catat janji', en: 'Approve & note the appointment' },
      slotId: ev.options[0].id, slotLabel: slot ? slotLabel(slot) : ev.options[0].label,
      staff: req.staf, customer: req.nama || 'Pelanggan salon', service: req.layanan || 'Layanan salon',
    });
    pushAssistant(session, L(session.lang,
      `${req.layanan || 'Layanan'} dengan ${req.staf} hari ${req.hari} pukul ${formatTimeMin(req.jamMin)}${req.nama ? ` untuk ${req.nama}` : ''} masih kosong di jadwal contoh.\nYang perlu Anda putuskan: pelanggan sudah setuju jam ini? Kalau ya, setujui kartu di bawah untuk mencatat janjinya. Tidak ada yang terkirim sebelum Anda setuju.`,
      `${req.layanan || 'The service'} with ${req.staf} on ${locDay('en', req.hari)} at ${formatTimeMin(req.jamMin)}${req.nama ? ` for ${req.nama}` : ''} is still free in the sample schedule.\nWhat you need to decide: has the customer agreed to this time? If yes, approve the card below to note the appointment. Nothing is sent before you approve.`), trace);
    return;
  }
  const options = ev.options;
  session.salonPending = { staff: req.staf, hari: req.hari, jamMin: req.jamMin, durasiMenit: req.durasiMenit, nama: req.nama || 'Pelanggan salon', layanan: req.layanan || 'Layanan salon', options };
  const key = `${req.staf}|${req.hari}|${req.jamMin}`;
  if (!session.salonCheckedKeys.includes(key)) session.salonCheckedKeys.push(key);
  if (options.length) {
    const freeRes = freeSlotsFor(sal, req.staf, req.durasiMenit, { hari: req.hari || undefined, taken, limit: 3 });
    trace.push({ tool: 'cari_slot_kosong', sql: db ? SQL.bookedSlotIds : undefined, summary: L(session.lang, `Slot kosong untuk ${req.staf}: ${freeRes.map((s) => slotLabel(s)).join(', ')}.`, `Free slots for ${req.staf}: ${freeRes.map((s) => slotLabel(s)).join(', ')}.`), detail: { slots: freeRes.map((s) => ({ id: s.id, label: slotLabel(s) })) } });
  }
  const exampleTime = options.length ? formatTimeMin(parseTimeMinRaw(options[0].label)) : null;
  pushAssistant(session, L(session.lang,
    `${req.nama ? `${req.nama} minta ${req.layanan || 'layanan'} dengan ${req.staf} hari ${req.hari} pukul ${formatTimeMin(req.jamMin)}. ` : ''}Di jadwal contoh, jam itu sudah terisi${ev.holderLabel ? ` (${ev.holderLabel})` : ''}.${options.length ? `\nJam kosong ${req.staf} hari itu: ${options.map((o) => locDay(session.lang, o.label)).join(', ')}.\nArtinya: pelanggan ini perlu ditawari jam lain.\nYang perlu Anda putuskan: jam kosong mana yang mau Anda tawarkan? Ketuk jam yang dipilih pelanggan di bawah — janji baru dicatat setelah pelanggan memilih dan Anda menyetujuinya.` : '\nHari itu ${req.staf} tidak punya jam kosong di jadwal contoh.\nYang perlu Anda putuskan: tawarkan hari lain ke pelanggan?'}`,
    `${req.nama ? `${req.nama} asked for ${req.layanan || 'a service'} with ${req.staf} on ${locDay('en', req.hari)} at ${formatTimeMin(req.jamMin)}. ` : ''}In the sample schedule, that time is taken${ev.holderLabel ? ` (${ev.holderLabel})` : ''}.${options.length ? `\nFree ${req.staf} times that day: ${options.map((o) => locDay(session.lang, o.label)).join(', ')}.\nWhat it means: this customer needs to be offered another time.\nWhat you need to decide: which free time will you offer? Tap the time the customer picks below — the appointment is only noted after the customer chooses and you approve it.` : '\nThat day ${req.staf} has no free time in the sample schedule.\nWhat you need to decide: offer the customer another day?'}`), trace);
  if (options.length) {
    chips(session, options.map((o) => L(session.lang, `Pilih ${locDay(session.lang, o.label)}`, `Choose ${locDay(session.lang, o.label)}`)));
    // Opsi slot juga diekspos sebagai aksi rekomendasi terstruktur lewat offeredActions manual:
    session.recommendations = options.map((o) => rec(`salon-pilih-${o.id}`, 'reservasi-salon', `salon:choose:${o.id}`, L(session.lang, `Tawarkan ${locDay(session.lang, o.label)} ke pelanggan`, `Offer ${locDay(session.lang, o.label)} to the customer`), L(session.lang, 'Pilih ini bila pelanggan memilih jam ini. Setelah itu ada kartu untuk Anda setujui.', 'Choose this if the customer picks this time. Next, a card appears for you to approve.')));
    session.offeredActions = new Map(session.recommendations.map((r) => [r.actionId, r.scenarioId]));
  }
  session.suggestionsManual = options.length > 0;
}

function salonStaffFreeSlots(
  sal: NonNullable<ReturnType<typeof salonDataset>>,
  staff: string,
  day: string | undefined,
  allConflicts: ReturnType<typeof unresolvedSalonConflictRequests>,
  taken: (id: string) => boolean,
  limit = 2,
): ReturnType<typeof freeSlotsFor> {
  const staffConflict = allConflicts.find((r) => r.staf.toLowerCase() === staff.toLowerCase());
  const dur = staffConflict?.durasiMenit ?? 45;
  let slots = freeSlotsFor(sal, staff, dur, { hari: day ?? staffConflict?.hari, taken, limit });
  if (slots.length === 0 && !day) slots = freeSlotsFor(sal, staff, dur, { taken, limit });
  if (slots.length === 0) slots = freeSlotsFor(sal, staff, 45, { taken, limit });
  return slots;
}

function doSalonOverview(session: ChatSession, store: Store, text: string): void {
  const sal = salonDataset();
  session.lastIntentKind = 'salon';
  focusCase(session, 'reservasi-salon');
  if (session.pendingApproval?.kind === 'salon-booking') {
    session.pendingApproval = null;
    if (session.lastArtifact?.kind === 'salon') session.lastArtifact = null;
  }
  session.salonPending = null;
  session.waitingForStaffDay = null;
  session.salonAwaitDay = null;
  if (!sal) {
    pushAssistant(session, L(session.lang, 'Data jadwal salon contoh belum terbaca di server demo.', 'Salon schedule sample data is not loaded on the demo server.'));
    return;
  }
  const db = resolveSandboxDb(session, store);
  const bookings = db ? db.listBookings(session.id) : [];
  const staffList = [...new Set(sal.schedule.map((s) => s.staff))];
  const day = parseDay(text);
  const askedToday = /\b(hari ini|today)\b/i.test(text) && !day;
  const taken = salonTaken(session);
  const allConflicts = unresolvedSalonConflictRequests(session, sal);
  const conflicts = day ? allConflicts.filter((r) => r.hari.toLowerCase() === day.toLowerCase()) : allConflicts;
  const shownConflicts = conflicts.length > 0 ? conflicts : allConflicts;

  const freePerStaff = staffList.map((staff) => {
    const slots = salonStaffFreeSlots(sal, staff, day ?? undefined, allConflicts, taken, 2);
    return { staff, slots: slots.map((s) => locDay(session.lang, slotLabel(s))) };
  });

  const trace: ChatTraceStep[] = [{
    tool: 'cek_kalender',
    sql: db ? SQL.bookingsBySession : undefined,
    summary: L(session.lang,
      `Membaca jadwal salon sesi (${bookings.length} baris slot di DB): ${allConflicts.length} permintaan di jam yang sudah terisi, ${session.salonBookings.length} booking terkonfirmasi.`,
      `Read session salon schedule (${bookings.length} slot rows in DB): ${allConflicts.length} conflicting requests, ${session.salonBookings.length} confirmed bookings.`),
    detail: {
      dayFilter: day,
      confirmedCount: session.salonBookings.length,
      conflicts: shownConflicts.map((r) => ({ nama: r.nama, staf: r.staf, hari: r.hari, jam: formatTimeMin(r.jamMin), layanan: r.layanan })),
      freePerStaff,
    },
  }];

  const lines: string[] = [];
  if (askedToday) {
    lines.push(L(session.lang,
      'Ini jadwal salon contohnya (disusun per hari: Sabtu, Minggu, Senin):',
      'Here is the sample salon schedule (set out by day: Saturday, Sunday, Monday):'));
  } else if (day) {
    lines.push(L(session.lang,
      `Jadwal salon hari ${day}:`,
      `Salon schedule for ${locDay('en', day)}:`));
  } else {
    lines.push(L(session.lang,
      'Ini jadwal salon contohnya saat ini:',
      'Here is the current sample salon schedule:'));
  }

  if (shownConflicts.length > 0) {
    const conflictText = shownConflicts
      .slice(0, 4)
      .map((r) => `${r.nama} (${r.staf}, ${locDay(session.lang, r.hari)} ${formatTimeMin(r.jamMin)} — ${r.layanan})`)
      .join('; ');
    lines.push(L(session.lang, `• Jam yang sudah terisi: ${conflictText}. Artinya jam yang diminta pelanggan itu sudah dipakai orang lain.`, `• Clashing requests: ${conflictText}. That means the time the customer asked for is already taken by someone else.`));
  }

  if (session.salonBookings.length > 0) {
    const confText = session.salonBookings.map((b) => `${b.customer} (${b.slotLabel})`).join('; ');
    lines.push(L(session.lang, `• Janji yang sudah dicatat di sesi ini: ${confText}.`, `• Appointments already noted in this session: ${confText}.`));
  }

  const freeText = freePerStaff
    .filter((f) => f.slots.length > 0)
    .map((f) => `${f.staff}: ${f.slots.join(', ')}`)
    .join(' | ');
  if (freeText) {
    lines.push(L(session.lang, `• Slot kosong terdekat: ${freeText}.`, `• Nearest free slots: ${freeText}.`));
  }
  lines.push(L(session.lang,
    `Yang perlu Anda putuskan: jam kosong mana yang mau ditawarkan ke pelanggan? Sebutkan nama stafnya (${staffList.join(', ')}) atau hari & jamnya untuk mengecek satu jadwal.`,
    `What you need to decide: which free time should we offer the customer? Name the staff member (${staffList.join(', ')}) or a day and time to check one schedule.`));

  pushAssistant(session, lines.join('\n'), trace);
  chips(session, salonOverviewChips(session));
}

function doKateringStockOverview(session: ChatSession, store: Store): void {
  focusCase(session, 'chat-katering');
  session.lastIntentKind = 'katering';
  const db = resolveSandboxDb(session, store);
  const stock = db
    ? db.listStock(session.id)
    : (store.stock.length ? store.stock : seedStock()).map((s) => ({
        stock_id: s.id, session_id: session.id, label: s.label, unit: s.unit, available: s.qty, recipe_json: '{}',
      }));
  const trace: ChatTraceStep[] = [{
    tool: 'cek_stok',
    sql: db ? SQL.stockBySession : undefined,
    summary: L(session.lang, `Membaca ${stock.length} bahan baku dari stok sesi.`, `Read ${stock.length} ingredient stock items for this session.`),
    detail: stock.map((s) => ({ stockId: s.stock_id, label: s.label, available: s.available, unit: s.unit })),
  }];
  if (stock.length === 0) {
    pushAssistant(session, L(session.lang, 'Data stok bahan belum terbaca di sesi ini.', 'Ingredient stock data is not loaded in this session.'), trace);
    return;
  }
  const shown = stock.map((s) => `• ${s.label}: ${s.available} ${s.unit}`).join('\n');
  pushAssistant(session, L(session.lang,
    `Stok bahan katering sesi ini (${stock.length} item):\n${shown}\nSebutkan menu, jumlah, dan hari bila ingin cek kecukupan stok untuk pesanan.`,
    `Current catering ingredient stock (${stock.length} items):\n${shown}\nName a menu item, quantity, and day if you want to check stock sufficiency for an order.`), trace);
  chips(session, kateringOverviewChips(session, 'stock'));
}

function doKateringProductionOverview(session: ChatSession, store: Store): void {
  focusCase(session, 'chat-katering');
  session.lastIntentKind = 'katering';
  const db = resolveSandboxDb(session, store);
  const prod = db ? db.listProduction(session.id) : WEEK_ORDER.filter((d) => session.production[d]).map((d) => ({ day: d, capacity: session.production[d].capacity, booked: session.production[d].booked }));
  const trace: ChatTraceStep[] = [{
    tool: 'cek_kapasitas_produksi',
    sql: db ? SQL.productionBySession : undefined,
    summary: L(session.lang, `Membaca kapasitas dapur (${prod.length} hari): ${productionText(session)}.`, `Read kitchen capacity (${prod.length} days): ${productionText(session)}.`),
    detail: prod.map((p) => ({ day: p.day, capacity: p.capacity, booked: p.booked, remaining: p.capacity - p.booked })),
  }];
  const lines = prod.map((p) => L(session.lang,
    `• ${p.day}: sisa ${p.capacity - p.booked} dari ${p.capacity} (terpakai ${p.booked})`,
    `• ${locDay('en', p.day)}: ${p.capacity - p.booked} left of ${p.capacity} (booked ${p.booked})`)).join('\n');
  pushAssistant(session, L(session.lang,
    `Kapasitas dapur katering per hari:\n${lines}`,
    `Catering kitchen capacity per day:\n${lines}`), trace);
  chips(session, kateringOverviewChips(session, 'production'));
}

function doSdmOverview(session: ChatSession, store: Store): void {
  const sdm = sdmDataset();
  session.lastIntentKind = 'sdm';
  focusCase(session, 'tanya-sdm');
  const db = resolveSandboxDb(session, store);
  const docs = db ? db.listHrDocs() : (sdm?.sections.map((s) => ({ section_id: s.id, title: s.title, content: s.body })) ?? []);
  const trace: ChatTraceStep[] = [{
    tool: 'cari_panduan',
    sql: db ? SQL.hrDocsList : undefined,
    summary: L(session.lang, `Membaca ${docs.length} bab panduan SDM.`, `Read ${docs.length} HR handbook chapters.`),
    detail: docs.map((d) => ({ id: d.section_id, title: d.title })),
  }];
  if (docs.length === 0) {
    pushAssistant(session, L(session.lang, 'Panduan SDM contoh belum terbaca di server demo.', 'HR guide sample data is not loaded on the demo server.'), trace);
    return;
  }
  const list = docs.map((d) => `• ${d.title}`).join('\n');
  pushAssistant(session, L(session.lang,
    `Topik di panduan karyawan (${docs.length} bab):\n${list}\nTanyakan topik spesifik (misalnya cuti sakit, lembur, atau reimburse) untuk melihat aturannya.`,
    `Topics in the employee handbook (${docs.length} chapters):\n${list}\nAsk about a specific topic (such as sick leave, overtime, or reimbursement) to see the rule.`), trace);
  chips(session, sdmUnhandledChips(session));
}

function doPengadaanHargaPasar(session: ChatSession, store: Store): void {
  const pen = pengadaanDataset();
  session.lastIntentKind = 'pengadaan';
  focusCase(session, 'pengadaan-restoran');
  if (!pen) {
    pushAssistant(session, L(session.lang, 'Data pengadaan contoh belum terbaca di server demo.', 'Procurement sample data is not loaded on the demo server.'));
    return;
  }
  session.pengadaanViewed = true;
  const snap = callReadTool(store, pen, 'cek_harga_pasar', {
    item: pen.po.item,
    agreedUnitPrice: pen.po.hargaSatuan,
    billedUnitPrice: pen.invoice.hargaSatuan,
  }, session) as unknown as HargaPasarSnapshotView;
  const lang = session.lang;
  const pct = (n: number | null): string => {
    if (n === null) return '-';
    const sign = n > 0 ? '+' : '';
    return `${sign}${n.toFixed(1).replace('.', lang === 'id' ? ',' : '.')}%`;
  };
  const agreedPct = snap.agreedUnitPrice === null
    ? null
    : Math.round(((snap.agreedUnitPrice - snap.medianPrice) / snap.medianPrice) * 1000) / 10;
  const comparatorLines = snap.comparators.map((c) => `• ${c.label}: ${c.priceLabel}`).join('\n');
  const dirId = snap.vsMedianDirection === 'above' ? 'di atas' : snap.vsMedianDirection === 'below' ? 'di bawah' : 'sama dengan';
  const dirEn = snap.vsMedianDirection === 'above' ? 'above' : snap.vsMedianDirection === 'below' ? 'below' : 'equal to';
  const text = L(lang,
    `Simulasi riset pasar · data pembanding untuk ${snap.item} (4 pembanding anonim, snapshot contoh):\n${comparatorLines}\n• Kisaran ${snap.minPriceLabel}–${snap.maxPriceLabel}; median ${snap.medianPriceLabel}.\n• Harga PO ${snap.agreedUnitPriceLabel ?? '-'} (${pct(agreedPct)} vs median); harga yang ditagih ${snap.billedUnitPriceLabel ?? '-'} (${pct(snap.vsMedianPct)} vs median).\nArtinya: harga yang ditagih berada ${dirId} median harga pasar contoh. Ini alat pendukung sebelum ACC, bukan keputusan harga otomatis.\nYang perlu Anda putuskan: minta pemasok mencocokkan harga ke median pasar, atau minta klarifikasi tertulis atas selisihnya?`,
    `Market research simulation · comparison data for ${snap.item} (4 anonymous comparators, sample snapshot):\n${comparatorLines}\n• Range ${snap.minPriceLabel}–${snap.maxPriceLabel}; median ${snap.medianPriceLabel}.\n• PO price ${snap.agreedUnitPriceLabel ?? '-'} (${pct(agreedPct)} vs median); billed price ${snap.billedUnitPriceLabel ?? '-'} (${pct(snap.vsMedianPct)} vs median).\nWhat it means: the billed price is ${dirEn} the sample market median. This is a pre-approval supporting tool, not an automatic price decision.\nWhat you need to decide: ask the supplier to align the price with the market median, or request a written clarification for the gap?`);
  pushAssistant(session, text, [{
    tool: 'cek_harga_pasar',
    summary: L(lang,
      `Riset harga pasar ${snap.item}: 4 pembanding anonim ${snap.minPriceLabel}–${snap.maxPriceLabel}, median ${snap.medianPriceLabel}; harga ditagih ${snap.billedUnitPriceLabel ?? '-'} (${pct(snap.vsMedianPct)} vs median). Snapshot contoh Rp 0, tanpa panggilan API eksternal.`,
      `Market research for ${snap.item}: 4 anonymous comparators ${snap.minPriceLabel}–${snap.maxPriceLabel}, median ${snap.medianPriceLabel}; billed price ${snap.billedUnitPriceLabel ?? '-'} (${pct(snap.vsMedianPct)} vs median). Rp 0 sample snapshot, no external API calls.`),
    detail: snap,
  }]);
  if (session.pendingApproval) session.suggestionsManual = false;
  else chips(session, computeContextualSuggestions(session));
}

function doPengadaanReputasi(session: ChatSession, store: Store): void {
  const pen = pengadaanDataset();
  session.lastIntentKind = 'pengadaan';
  focusCase(session, 'pengadaan-restoran');
  if (!pen) {
    pushAssistant(session, L(session.lang, 'Data pengadaan contoh belum terbaca di server demo.', 'Procurement sample data is not loaded on the demo server.'));
    return;
  }
  session.pengadaanViewed = true;
  const snap = callReadTool(store, pen, 'cek_reputasi_vendor', { vendorName: pen.po.supplier }, session) as unknown as ReputasiVendorSnapshotView;
  const lang = session.lang;
  const ratingText = snap.rating === null
    ? L(lang, 'belum ada rating di snapshot contoh', 'no rating in the sample snapshot')
    : `${snap.rating.toFixed(1).replace('.', lang === 'id' ? ',' : '.')}/5 (${snap.ratingCount} ${lang === 'id' ? 'ulasan contoh' : 'sample reviews'})`;
  const lateText = snap.deliveryTotal90d > 0
    ? L(lang, `${snap.lateDeliveries90d} dari ${snap.deliveryTotal90d} pengiriman`, `${snap.lateDeliveries90d} of ${snap.deliveryTotal90d} deliveries`)
    : L(lang, 'belum ada catatan pengiriman', 'no delivery records yet');
  const notes = lang === 'en' ? snap.notesEn : snap.notes;
  const flags = lang === 'en' ? snap.flagsEn : snap.flags;
  const recommendation = lang === 'en' ? snap.recommendationEn : snap.recommendation;
  const flagLines = flags.map((f) => `• ${f}`).join('\n');
  const noteLines = notes.map((n) => `• ${n}`).join('\n');
  const statusEn = snap.status === 'Perlu perhatian' ? ' (needs attention)' : snap.status === 'Netral' ? ' (neutral)' : '';
  const text = L(lang,
    `Simulasi riset vendor untuk ${snap.vendorName} (snapshot contoh):\n• Status: **${snap.status}**\n• Rating direktori: ${ratingText}\n• 90 hari terakhir: ${lateText} · ${snap.invoiceDiscrepancies90d} laporan selisih faktur\n${flagLines ? `Bendera risiko:\n${flagLines}\n` : ''}${noteLines}\nRekomendasi: ${recommendation}\nYang perlu Anda putuskan: cek ulang bukti terima barang dan harga PO sebelum menekan ACC?`,
    `Vendor research simulation for ${snap.vendorName} (sample snapshot):\n• Status: **${snap.status}**${statusEn}\n• Directory rating: ${ratingText}\n• Last 90 days: ${lateText} · ${snap.invoiceDiscrepancies90d} invoice discrepancy report(s)\n${flagLines ? `Risk flags:\n${flagLines}\n` : ''}${noteLines}\nRecommendation: ${recommendation}\nWhat you need to decide: recheck delivery proof and PO price before pressing ACC?`);
  pushAssistant(session, text, [{
    tool: 'cek_reputasi_vendor',
    summary: L(lang,
      `Riset reputasi ${snap.vendorName}: status ${snap.status}; rating direktori ${ratingText}; 90 hari terakhir ${lateText}, ${snap.invoiceDiscrepancies90d} laporan selisih faktur. Snapshot contoh Rp 0, tanpa panggilan API eksternal.`,
      `Vendor reputation research for ${snap.vendorName}: status ${snap.status}${statusEn}; directory rating ${ratingText}; last 90 days ${lateText}, ${snap.invoiceDiscrepancies90d} invoice discrepancy report(s). Rp 0 sample snapshot, no external API calls.`),
    detail: snap,
  }]);
  if (session.pendingApproval) session.suggestionsManual = false;
  else chips(session, computeContextualSuggestions(session));
}

function doPengadaan(session: ChatSession, store: Store): void {
  const pen = pengadaanDataset();
  session.lastIntentKind = 'pengadaan';
  focusCase(session, 'pengadaan-restoran');
  if (!pen) {
    pushAssistant(session, L(session.lang, 'Data pengadaan contoh belum terbaca di server demo.', 'Procurement sample data is not loaded on the demo server.'));
    return;
  }
  session.pengadaanViewed = true;
  const check = pengadaanCheck(pen, session.lang);
  const c = check.calc;
  const cocok = callReadTool(store, pen, 'cocokkan_dokumen', { docSetId: 'pack' }, session);
  const text = c.hasGap
    ? L(session.lang,
      `Halo ${pen.po.supplier}, kami cek tagihan ${pen.invoice.id} untuk ${pen.po.item}:\n• Pesanan ${pen.po.id}: ${pen.po.qty}, diterima ${pen.sj.qtyDiterima} (bukti terima ${pen.sj.id}), kurang ${c.missingQty}\n• Harga di PO ${formatRupiah(pen.po.hargaSatuan)}, di tagihan ${formatRupiah(pen.invoice.hargaSatuan)} — naik ${c.priceVariancePct}% (batas kami 2%)\n• Seharusnya dibayar ${formatRupiah(c.correctAmount)} (${pen.sj.qtyDiterima} × harga PO), tertagih ${formatRupiah(c.billedAmount)} — selisih ${formatRupiah(c.gap)}\nMohon revisi tagihan ${pen.invoice.id} menjadi ${formatRupiah(c.correctAmount)} sebelum kami bayar. Terima kasih.`,
      `Hi ${pen.po.supplier}, we checked invoice ${pen.invoice.id} for ${pen.po.item}:\n• Order ${pen.po.id}: ${pen.po.qty}, received ${pen.sj.qtyDiterima} (delivery proof ${pen.sj.id}), short ${c.missingQty}\n• Price on the PO ${formatRupiah(pen.po.hargaSatuan)}, on the invoice ${formatRupiah(pen.invoice.hargaSatuan)} — up ${c.priceVariancePct}% (our limit is 2%)\n• Amount that should be paid ${formatRupiah(c.correctAmount)} (${pen.sj.qtyDiterima} × PO price), billed ${formatRupiah(c.billedAmount)} — difference ${formatRupiah(c.gap)}\nPlease revise invoice ${pen.invoice.id} to ${formatRupiah(c.correctAmount)} before we pay. Thank you.`)
    : L(session.lang,
      `Pesanan ${pen.po.id}, bukti terima ${pen.sj.id}, dan tagihan ${pen.invoice.id} cocok: ${pen.sj.qtyDiterima} × harga PO = ${formatRupiah(c.correctAmount)}. Tidak ada selisih untuk diklarifikasi ke pemasok.`,
      `Order ${pen.po.id}, delivery proof ${pen.sj.id}, and invoice ${pen.invoice.id} match: ${pen.sj.qtyDiterima} × PO price = ${formatRupiah(c.correctAmount)}. There is no difference to clarify with the supplier.`);
  if (c.hasGap) {
    newPending(session, {
      kind: 'pengadaan-klarifikasi', scenarioId: 'pengadaan-restoran',
      title: { id: 'Usulan pesan ke pemasok', en: 'Proposed message to the supplier' },
      text,
      approveLabel: { id: 'Setujui & siapkan kirim', en: 'Approve & prepare to send' },
    });
  }
  pushAssistant(session, L(session.lang,
    `${pen.po.item} dari ${pen.po.supplier}: Anda pesan ${pen.po.qty}, yang diterima ${pen.sj.qtyDiterima} (bukti terima barang ${pen.sj.id}).\nHarga di pesanan ${formatRupiah(pen.po.hargaSatuan)}, di tagihan ${formatRupiah(pen.invoice.hargaSatuan)} — naik ${c.priceVariancePct}%, melewati batas wajar 2%.\nSeharusnya dibayar ${formatRupiah(c.correctAmount)}; yang ditagih ${formatRupiah(c.billedAmount)}. Selisih ${formatRupiah(c.gap)}.\nArtinya: tagihan ini lebih besar dari yang seharusnya. Usulan pesan ke pemasok sudah siap di kartu bawah.\nYang perlu Anda putuskan: minta pemasok perbaiki tagihan ${pen.invoice.id} ini dulu, atau terima selisihnya?\nTidak ada yang terkirim sebelum Anda setuju. Demo ini tidak membayar atau mengirim apa pun.`,
    `${pen.po.item} from ${pen.po.supplier}: you ordered ${pen.po.qty}, and ${pen.sj.qtyDiterima} arrived (delivery proof ${pen.sj.id}).\nPrice on the order ${formatRupiah(pen.po.hargaSatuan)}, on the bill ${formatRupiah(pen.invoice.hargaSatuan)} — up ${c.priceVariancePct}%, beyond the normal 2% limit.\nShould be paid ${formatRupiah(c.correctAmount)}; billed ${formatRupiah(c.billedAmount)}. Difference ${formatRupiah(c.gap)}.\nWhat it means: this bill is higher than it should be. A proposed message to the supplier is ready on the card below.\nWhat you need to decide: ask the supplier to fix bill ${pen.invoice.id} first, or accept the difference?\nNothing is sent before you approve. This demo pays and sends nothing.`), [
    { tool: 'cocokkan_dokumen', sql: resolveSandboxDb(session, store) ? SQL.procurementBySession : undefined, summary: L(session.lang, `Pesanan ${pen.po.id}, bukti terima ${pen.sj.id} (${pen.sj.qtyDiterima} diterima), tagihan ${pen.invoice.id} ${formatRupiah(c.billedAmount)}. Selisih ${formatRupiah(c.gap)}; harga naik ${c.priceVariancePct}% (batas wajar 2%).`, `Order ${pen.po.id}, delivery proof ${pen.sj.id} (${pen.sj.qtyDiterima} received), bill ${pen.invoice.id} ${formatRupiah(c.billedAmount)}. Difference ${formatRupiah(c.gap)}; price up ${c.priceVariancePct}% (normal limit 2%).`), detail: cocok },
  ]);
  if (c.hasGap) session.suggestionsManual = false;
  else chips(session, computeContextualSuggestions(session));
}

function doGlQuery(session: ChatSession, store: Store, queryText: string): void {
  focusCase(session, 'tutup-buku-gl');
  session.lastIntentKind = 'gl';
  const db = resolveSandboxDb(session, store);
  const rows = db ? db.listGlJournals(session.id) : seedGlJournals();
  const res = evaluateGlQuery(rows, queryText, session.lang);
  if (res.draftText && res.draftTitle && res.approveLabel) {
    newPending(session, {
      kind: 'gl-checklist',
      scenarioId: 'tutup-buku-gl',
      title: { id: res.draftTitle, en: res.draftTitle },
      text: res.draftText,
      approveLabel: { id: res.approveLabel, en: res.approveLabel },
      targetIds: res.targetIds,
    });
  }
  pushAssistant(session, res.text, [{
    tool: 'audit_jurnal_gl',
    sql: db ? (res.sqlKind === 'one' ? SQL.glById : SQL.glBySession) : undefined,
    summary: L(
      session.lang,
      res.focusId ? `Membaca jurnal ${res.focusId} dari GL Mei 2026.` : `Membaca ${rows.length} baris jurnal GL Mei 2026 (${rows.filter((r) => r.status !== 'clean').length} perlu tindak lanjut).`,
      res.focusId ? `Read journal ${res.focusId} from May 2026 GL.` : `Read ${rows.length} May 2026 GL journal rows (${rows.filter((r) => r.status !== 'clean').length} flagged).`,
    ),
    detail: res.detail,
  }]);
  if (session.pendingApproval) session.suggestionsManual = false;
  else chips(session, res.suggestions);
}

function doFoodCostQuery(session: ChatSession, store: Store, queryText: string): void {
  focusCase(session, 'food-cost-fnb');
  session.lastIntentKind = 'food-cost';
  const db = resolveSandboxDb(session, store);
  const allRows = db ? db.listFoodCost(session.id) : seedFoodCost();
  const res = evaluateFoodCostQuery(allRows, queryText, session.lang);
  if (db && res.focusOutlet) db.listFoodCost(session.id, res.focusOutlet);
  if (res.draftText && res.draftTitle && res.approveLabel) {
    newPending(session, {
      kind: 'food-cost-action',
      scenarioId: 'food-cost-fnb',
      title: { id: res.draftTitle, en: res.draftTitle },
      text: res.draftText,
      approveLabel: { id: res.approveLabel, en: res.approveLabel },
      targetIds: res.targetIds,
    });
  }
  pushAssistant(session, res.text, [{
    tool: 'audit_food_cost',
    sql: db ? (res.sqlKind === 'outlet' ? SQL.foodCostByOutlet : SQL.foodCostBySession) : undefined,
    summary: L(
      session.lang,
      res.focusOutlet ? `Membandingkan resep standar vs kartu stok untuk ${res.focusOutlet}.` : `Membandingkan pemakaian teoretis vs stok aktual di ${new Set(allRows.map((r) => r.outlet)).size} outlet.`,
      res.focusOutlet ? `Compared standard recipes vs stock cards for ${res.focusOutlet}.` : `Compared theoretical usage vs actual stock across ${new Set(allRows.map((r) => r.outlet)).size} outlets.`,
    ),
    detail: res.detail,
  }]);
  if (session.pendingApproval) session.suggestionsManual = false;
  else chips(session, res.suggestions);
}

function doRfqQuery(session: ChatSession, store: Store, queryText: string): void {
  focusCase(session, 'evaluasi-rfq');
  session.lastIntentKind = 'rfq';
  const db = resolveSandboxDb(session, store);
  const rows = db ? db.listRfqQuotes(session.id) : seedRfqQuotes();
  const res = evaluateRfqQuery(rows, queryText, session.lang);
  if (res.draftText && res.draftTitle && res.approveLabel) {
    newPending(session, {
      kind: 'rfq-award',
      scenarioId: 'evaluasi-rfq',
      title: { id: res.draftTitle, en: res.draftTitle },
      text: res.draftText,
      approveLabel: { id: res.approveLabel, en: res.approveLabel },
      targetIds: res.targetIds,
    });
  }
  pushAssistant(session, res.text, [{
    tool: 'evaluasi_rfq',
    sql: db ? (res.sqlKind === 'one' ? SQL.rfqById : SQL.rfqBySession) : undefined,
    summary: L(
      session.lang,
      res.sqlKind === 'one' ? `Membaca detail penawaran dari satu pemasok.` : `Menghitung ulang pajak 11%, ongkir, dan sertifikat dari ${rows.length} penawaran pemasok.`,
      res.sqlKind === 'one' ? `Reading the offer details from one supplier.` : `Recalculated 11% tax, shipping, and certificates for ${rows.length} supplier offers.`,
    ),
    detail: res.detail,
  }]);
  if (session.pendingApproval) session.suggestionsManual = false;
  else chips(session, res.suggestions);
}

function doPrQuery(session: ChatSession, store: Store, queryText: string): void {
  focusCase(session, 'purchase-request');
  session.lastIntentKind = 'pr';
  const db = resolveSandboxDb(session, store);
  const inventory = erpInventoryFor(session, store);
  const requests = purchaseRequestsFor(session, store);
  const res = evaluatePrQuery(inventory, requests, queryText, session.lang);
  if (res.prItems && res.draftText && res.draftTitle && res.approveLabel) {
    newPending(session, {
      kind: 'erp-pr',
      scenarioId: 'purchase-request',
      title: { id: res.draftTitle, en: res.draftTitle },
      text: res.draftText,
      approveLabel: { id: res.approveLabel, en: res.approveLabel },
      targetIds: res.targetIds,
      prItems: res.prItems,
      prOutlet: res.prOutlet,
    });
  }
  pushAssistant(session, res.text, [{
    tool: 'cek_pr_erp',
    sql: db ? SQL.purchaseRequestsBySession : undefined,
    summary: L(
      session.lang,
      res.prItems
        ? `Membaca stok gudang dan daftar PR di ERP untuk menyiapkan draf PR (${res.prItems.length} bahan).`
        : `Membaca stok gudang dan daftar PR di ERP sesi ini.`,
      res.prItems
        ? `Read warehouse stock and the PR list in the ERP to prepare a PR draft (${res.prItems.length} items).`
        : `Read warehouse stock and the PR list in this session's ERP.`,
    ),
    detail: res.detail,
  }]);
  if (session.pendingApproval) session.suggestionsManual = false;
  else chips(session, res.suggestions);
}

function doGrQuery(session: ChatSession, store: Store, queryText: string): void {
  focusCase(session, 'goods-receipt');
  session.lastIntentKind = 'gr';
  const db = resolveSandboxDb(session, store);
  const rows = goodsReceiptsFor(session, store);
  const inventory = erpInventoryFor(session, store);
  const res = evaluateGrQuery(rows, inventory, queryText, session.lang);
  if (res.grAction && res.draftText && res.draftTitle && res.approveLabel) {
    newPending(session, {
      kind: res.grAction.type === 'gd' ? 'erp-gd' : 'erp-gr',
      scenarioId: 'goods-receipt',
      title: { id: res.draftTitle, en: res.draftTitle },
      text: res.draftText,
      approveLabel: { id: res.approveLabel, en: res.approveLabel },
      targetIds: res.targetIds,
      grAction: res.grAction,
    });
  }
  pushAssistant(session, res.text, [{
    tool: res.grAction?.type === 'gd' ? 'cek_kirim_gudang' : 'cek_terima_barang',
    sql: db ? SQL.goodsReceiptsBySession : undefined,
    summary: L(
      session.lang,
      res.grAction
        ? `Membaca PO terbuka dan stok gudang di ERP untuk menyiapkan pencatatan ${res.grAction.type === 'gd' ? 'kirim barang' : 'terima barang'}.`
        : `Membaca PO terbuka dan stok gudang di ERP sesi ini.`,
      res.grAction
        ? `Read open POs and warehouse stock in the ERP to prepare a ${res.grAction.type === 'gd' ? 'dispatch' : 'goods receipt'} record.`
        : `Read open POs and warehouse stock in this session's ERP.`,
    ),
    detail: res.detail,
  }]);
  if (session.pendingApproval) session.suggestionsManual = false;
  else chips(session, res.suggestions);
}

function doProductionQuery(session: ChatSession, store: Store, queryText: string): void {
  focusCase(session, 'production-order');
  session.lastIntentKind = 'wo';
  const db = resolveSandboxDb(session, store);
  const rows = productionOrdersFor(session, store);
  const inventory = erpInventoryFor(session, store);
  const res = evaluateProductionQuery(rows, inventory, queryText, session.lang);
  if (res.productionAction && res.draftText && res.draftTitle && res.approveLabel) {
    newPending(session, {
      kind: 'erp-wo',
      scenarioId: 'production-order',
      title: { id: res.draftTitle, en: res.draftTitle },
      text: res.draftText,
      approveLabel: { id: res.approveLabel, en: res.approveLabel },
      targetIds: res.targetIds,
      productionAction: res.productionAction,
    });
  }
  pushAssistant(session, res.text, [{
    tool: 'cek_perintah_produksi',
    sql: db ? SQL.productionOrdersBySession : undefined,
    summary: L(
      session.lang,
      res.productionAction
        ? 'Membaca perintah produksi dan stok bahan utama di ERP untuk menyiapkan usulan produksi.'
        : 'Membaca perintah produksi dan stok bahan utama di ERP sesi ini.',
      res.productionAction
        ? 'Read production orders and main ingredient stock in the ERP to prepare the production proposal.'
        : 'Read production orders and main ingredient stock in this session\'s ERP.',
    ),
    detail: res.detail,
  }]);
  if (session.pendingApproval) session.suggestionsManual = false;
  else chips(session, res.suggestions);
}

function doSalesQuery(session: ChatSession, store: Store, queryText: string): void {
  focusCase(session, 'sales-pos');
  session.lastIntentKind = 'sales';
  const db = resolveSandboxDb(session, store);
  const rows = salesFor(session, store);
  const res = evaluateSalesQuery(rows, queryText, session.lang);
  if (res.salesAction && res.draftText && res.draftTitle && res.approveLabel) {
    newPending(session, {
      kind: 'erp-sales',
      scenarioId: 'sales-pos',
      title: { id: res.draftTitle, en: res.draftTitle },
      text: res.draftText,
      approveLabel: { id: res.approveLabel, en: res.approveLabel },
      targetIds: res.targetIds,
      salesAction: res.salesAction,
    });
  }
  pushAssistant(session, res.text, [{
    tool: 'cek_shift_pos',
    sql: db ? SQL.salesBySession : undefined,
    summary: L(
      session.lang,
      res.salesAction
        ? 'Membaca shift penjualan, setoran kas, QRIS, dan void di ERP untuk menyiapkan rekonsiliasi.'
        : 'Membaca shift penjualan, setoran kas, QRIS, dan void di ERP sesi ini.',
      res.salesAction
        ? 'Read sales shifts, cash deposits, QRIS, and voids in the ERP to prepare the reconciliation.'
        : 'Read sales shifts, cash deposits, QRIS, and voids in this session\'s ERP.',
    ),
    detail: res.detail,
  }]);
  if (session.pendingApproval) session.suggestionsManual = false;
  else chips(session, res.suggestions);
}

function doBudgetQuery(session: ChatSession, store: Store, queryText: string): void {
  focusCase(session, 'budget-control');
  session.lastIntentKind = 'budget';
  const db = resolveSandboxDb(session, store);
  const rows = budgetsFor(session, store);
  const res = evaluateBudgetQuery(rows, queryText, session.lang);
  if (res.budgetAction && res.draftText && res.draftTitle && res.approveLabel) {
    newPending(session, {
      kind: 'erp-budget',
      scenarioId: 'budget-control',
      title: { id: res.draftTitle, en: res.draftTitle },
      text: res.draftText,
      approveLabel: { id: res.approveLabel, en: res.approveLabel },
      targetIds: res.targetIds,
      budgetAction: res.budgetAction,
    });
  }
  pushAssistant(session, res.text, [{
    tool: 'cek_anggaran',
    sql: db ? SQL.budgetsBySession : undefined,
    summary: L(
      session.lang,
      res.budgetAction
        ? 'Membaca alokasi dan realisasi anggaran di ERP untuk menyiapkan geser anggaran.'
        : 'Membaca alokasi dan realisasi anggaran di ERP sesi ini.',
      res.budgetAction
        ? 'Read budget allocations and spending in the ERP to prepare the budget move.'
        : 'Read budget allocations and spending in this session\'s ERP.',
    ),
    detail: res.detail,
  }]);
  if (session.pendingApproval) session.suggestionsManual = false;
  else chips(session, res.suggestions);
}

function doFixedAssetQuery(session: ChatSession, store: Store, queryText: string): void {
  focusCase(session, 'fixed-assets');
  session.lastIntentKind = 'asset';
  const db = resolveSandboxDb(session, store);
  const rows = fixedAssetsFor(session, store);
  const res = evaluateFixedAssetQuery(rows, queryText, session.lang);
  if (res.assetAction && res.draftText && res.draftTitle && res.approveLabel) {
    newPending(session, {
      kind: 'erp-asset-depr',
      scenarioId: 'fixed-assets',
      title: { id: res.draftTitle, en: res.draftTitle },
      text: res.draftText,
      approveLabel: { id: res.approveLabel, en: res.approveLabel },
      targetIds: res.targetIds,
      assetAction: res.assetAction,
    });
  }
  pushAssistant(session, res.text, [{
    tool: 'cek_aset_penyusutan',
    sql: db ? SQL.fixedAssetsBySession : undefined,
    summary: L(
      session.lang,
      res.assetAction
        ? 'Membaca aset tetap dan penyusutan bulanannya di ERP untuk menyiapkan jurnal penyusutan.'
        : 'Membaca aset tetap dan penyusutan bulanannya di ERP sesi ini.',
      res.assetAction
        ? 'Read fixed assets and their monthly depreciation in the ERP to prepare the depreciation journal.'
        : 'Read fixed assets and their monthly depreciation in this session\'s ERP.',
    ),
    detail: res.detail,
  }]);
  if (session.pendingApproval) session.suggestionsManual = false;
  else chips(session, res.suggestions);
}

function doSdmQuestion(session: ChatSession, store: Store, question: string, index?: number): void {
  const sdm = sdmDataset();
  session.lastIntentKind = 'sdm';
  focusCase(session, 'tanya-sdm');
  if (!sdm) {
    pushAssistant(session, L(session.lang, 'Panduan SDM contoh belum terbaca di server demo.', 'HR guide sample data is not loaded on the demo server.'));
    return;
  }
  const idxByFull = sdm.questions.findIndex(q => q.toLowerCase() === question.toLowerCase());
  const idxByChip = idxByFull >= 0 ? idxByFull : sdm.questions.findIndex(q => sdmQuestionChip(q, session.lang).toLowerCase() === question.toLowerCase());
  const matchIndex = index ?? idxByChip;
  session.sdmLastIndex = matchIndex >= 0 ? matchIndex : null;
  const section = guideMatch(sdm.sections, question);
  const panduan = callReadTool(store, sdm, 'cari_panduan', { query: question }, session);
  if (section) {
    const text = L(session.lang,
      `Untuk “${trunc(question, 90)}”: menurut ${section.title} — ${section.body} Atasan/HRD tetap menyetujui pengajuan terkait bila ada.`,
      `For “${trunc(question, 90)}”: per ${section.title} — ${section.body} Your manager/HR still approves any related request.`);
    newPending(session, {
      kind: 'sdm-answer', scenarioId: 'tanya-sdm',
      title: { id: 'Jawaban panduan', en: 'Guide answer' },
      text,
      approveLabel: { id: 'Setujui & siapkan kirim', en: 'Approve & prepare to send' },
      question,
    });
    pushAssistant(session, L(session.lang,
      `Staf tanya: “${trunc(question, 90)}”\nMenurut ${section.title} di panduan contoh: ${section.body}\n\nKartu di bawah menyimpan jawaban ini untuk disalin admin ke staf. Belum ada yang terkirim.`,
      `Staff member asks: “${trunc(question, 90)}”\nPer ${section.title} in the sample guide: ${section.body}\n\nThe card below keeps this answer for the admin to copy to the staff member. Nothing has been sent.`), [
      { tool: 'cari_panduan', sql: resolveSandboxDb(session, store) ? SQL.hrDocsList : undefined, summary: L(session.lang, `Bab cocok: ${section.title}.`, `Matching chapter: ${section.title}.`), detail: panduan },
    ]);
  } else {
    const text = L(session.lang,
      `Halo HRD, saya ingin menanyakan: “${trunc(question, 120)}” Topik ini belum diatur di panduan karyawan yang terbaca, jadi saya belum berani menyimpulkan aturannya. Mohon arahan resminya. Terima kasih.`,
      `Hi HR team, I would like to ask: “${trunc(question, 120)}” This topic is not covered in the readable employee guide, so I am not drawing a conclusion about the rule. Could you please advise officially? Thank you.`);
    newPending(session, {
      kind: 'sdm-hr', scenarioId: 'tanya-sdm',
      title: { id: 'Usulan pertanyaan untuk HRD', en: 'Ask-HR draft' },
      text,
      approveLabel: { id: 'Setujui & siapkan kirim', en: 'Approve & prepare to send' },
      question,
    });
    pushAssistant(session, L(session.lang,
      `Staf tanya: “${trunc(question, 90)}”\nDi panduan contoh tidak ada aturan soal ini, jadi saya tidak menyimpulkannya. Yang bisa dilakukan admin: kirim usulan pertanyaan di kartu bawah ke HRD. Setujui kartunya untuk menyiapkan teksnya.`,
      `Staff member asks: “${trunc(question, 90)}”\nThe sample guide has no rule on this, so I am not drawing a conclusion. What the admin can do: send the proposed question on the card below to HR. Approve its card to prepare the text.`), [
      { tool: 'cari_panduan', sql: resolveSandboxDb(session, store) ? SQL.hrDocsList : undefined, summary: L(session.lang, 'Tidak ada bab panduan yang cocok dengan aman — tidak ada aturan yang dikarang.', 'No guide chapter matched safely — no rule was invented.'), detail: panduan },
    ]);
  }
  session.suggestionsManual = false;
}

function chooseSalonSlot(session: ChatSession, store: Store, slotId: string): void {
  const sal = salonDataset();
  const pending = session.salonPending;
  if (!sal || !pending) {
    pushAssistant(session, L(session.lang, 'Pilihan slot itu sudah tidak berlaku. Cek jadwalnya lagi lewat chat.', 'That slot choice is no longer valid. Please check the schedule again in chat.'));
    return;
  }
  const opt = pending.options.find((o) => o.id === slotId);
  const slot = sal.schedule.find((s) => s.id === slotId);
  if (!opt || !slot || slot.status !== 'free' || salonTaken(session)(slotId)) {
    session.salonPending = null;
    pushAssistant(session, L(session.lang,
      `Slot ${opt?.label ?? slotId} sudah tidak kosong di sesi ini. Saya bersihkan pilihan lama — sebutkan jadwal yang diinginkan lagi.`,
      `Slot ${opt?.label ?? slotId} is no longer free in this session. I cleared the stale choice — please name the schedule you want again.`));
    session.suggestionsManual = false;
    return;
  }
  newPending(session, {
    kind: 'salon-booking', scenarioId: 'reservasi-salon',
    title: { id: 'Catat janji salon ini?', en: 'Note this salon appointment?' },
    text: L(session.lang,
      `Janji untuk ${pending.nama}: ${pending.layanan} dengan ${pending.staff}, ${slotLabel(slot)} (${pending.durasiMenit} menit).\nPastikan pelanggan sudah setuju jam ini sebelum Anda menyetujui kartu. Persetujuan Anda mencatat janji di jadwal demo sesi ini — bukan pesan ke pelanggan.`,
      `Appointment for ${pending.nama}: ${pending.layanan} with ${pending.staff} on ${locDay('en', slotLabel(slot))} (${pending.durasiMenit} minutes).\nMake sure the customer has agreed to this time before you approve the card. Your approval records the appointment in this session's demo schedule — it is not a message to the customer.`),
    approveLabel: { id: 'Setujui & catat janji', en: 'Approve & note the appointment' },
    slotId, slotLabel: slotLabel(slot), staff: pending.staff, customer: pending.nama, service: pending.layanan,
  });
  pushAssistant(session, L(session.lang,
    `${slotLabel(slot)} diperiksa ulang: masih kosong. Bila pelanggan sudah setuju jam ini, setujui kartu di bawah untuk mencatat janjinya di jadwal demo.`,
    `${locDay('en', slotLabel(slot))} rechecked: still free. If the customer has agreed to this time, approve the card below to record the appointment in the demo schedule.`), [
    { tool: 'cek_kalender', sql: resolveSandboxDb(session, store) ? SQL.bookingBySlot : undefined, summary: L(session.lang, `${slotLabel(slot)} masih kosong untuk ${pending.staff}.`, `${locDay('en', slotLabel(slot))} is still free for ${pending.staff}.`), detail: { slotId, label: slotLabel(slot), busy: false } },
  ]);
  void store;
}

export function executeChatAction(session: ChatSession, store: Store, actionId: string): { ok: boolean; message: string; status: number } {
  if (!session.offeredActions.has(actionId)) {
    return { ok: false, status: 409, message: L(session.lang, 'Rekomendasi ini sudah tidak berlaku (mungkin sudah dikerjakan atau datanya berubah). Periksa rekomendasi terbaru di bawah.', 'This recommendation is no longer valid (it may already be done or the data changed). Please use the latest recommendations below.') };
  }
  const recommendation = session.recommendations.find(r => r.actionId === actionId);
  if (recommendation && session.messages.at(-1)?.role !== 'user') {
    session.messages.push({ id: randomUUID(), role: 'user', text: recommendation.label, ts: nowIso() });
  }
  if (recommendation) focusCase(session, recommendation.scenarioId);
  session.offeredActions.delete(actionId);
  session.suggestionsManual = false;
  const [ns, verb, restRaw] = [actionId.split(':')[0], actionId.split(':')[1], actionId.split(':').slice(2).join(':')];
  const rest = decodeURIComponent(restRaw ?? '');
  try {
    if (ns === 'toko' && verb === 'check') doCheckOrder(session, store, rest);
    else if (ns === 'toko' && verb === 'late-list') {
      const kel = keluhanDataset();
      focusCase(session, 'keluhan-toko-online');
      session.lateListViewed = true;
      session.tokoLastOrderId = null;
      session.lastIntentKind = 'toko';
      if (kel?.kind === 'keluhan') {
        const dbLate = resolveSandboxDb(session, store);
        if (dbLate) dbLate.listLateOrders(session.id);
        const check = keluhanCheck(kel, session.lang);
        const asOf = datasetAsOf(kel.orders);
        const lines = kel.orders.filter((o) => isLateOrder(o, asOf))
          .sort((a, b) => a.orderId.localeCompare(b.orderId, 'en', { numeric: true })).slice(0, 6)
          .map((o) => `• #${o.orderId} ${o.pelanggan} — ${o.barang} (${o.kurir}, ${o.kota}), terlambat ${daysLateOf(o.tglJanjiKirim, asOf)} hari`).join('\n');
        pushAssistant(session, L(session.lang,
          `${check.lateCount} dari ${kel.orders.length} order contoh melewati janji kirim per ${asOf}:\n${lines}\nSebutkan nomornya (mis. “Cek pesanan #842”) untuk detail dan usulan balasannya.`,
          `${check.lateCount} of ${kel.orders.length} sample orders are past their promised date as of ${asOf}:\n${lines}\nName a number (e.g. “Check order #842”) for details and a proposed reply.`), [
          { tool: 'cek_status_order', sql: resolveSandboxDb(session, store) ? SQL.lateOrders : undefined, summary: L(session.lang, `${check.lateCount} order terlambat dihitung dari orders.csv contoh.`, `${check.lateCount} late orders computed from the sample orders.csv.`) },
        ]);
        chips(session, tokoLateChips(session));
      }
    } else if (ns === 'toko' && verb === 'ticket') {
      prepareTokoTicket(session, rest);
    } else if (ns === 'salon' && verb === 'check') {
      const sal = salonDataset();
      const req = sal?.requests.find((r) => `${r.staf}|${r.hari}|${r.jamMin}` === rest);
      if (!req || !sal) pushAssistant(session, L(session.lang, 'Permintaan itu tidak ditemukan di data contoh.', 'That request was not found in the sample data.'));
      else doSalonCheck(session, store, { staf: req.staf, hari: req.hari, jamMin: req.jamMin, durasiMenit: req.durasiMenit, nama: req.nama, layanan: req.layanan });
    } else if (ns === 'salon' && verb === 'choose') {
      chooseSalonSlot(session, store, rest);
    } else if (ns === 'pengadaan' && verb === 'match') {
      doPengadaan(session, store);
    } else if (ns === 'gl' && verb === 'audit') {
      doGlQuery(session, store, 'Audit anomali tutup buku');
    } else if (ns === 'gl' && verb === 'check') {
      doGlQuery(session, store, `Audit jurnal ${rest}`);
    } else if (ns === 'food-cost' && verb === 'audit') {
      doFoodCostQuery(session, store, 'Audit varians food cost');
    } else if (ns === 'food-cost' && verb === 'outlet') {
      doFoodCostQuery(session, store, `Cek varians ${rest}`);
    } else if (ns === 'rfq' && verb === 'compare') {
      doRfqQuery(session, store, 'Bandingkan semua penawaran pemasok');
    } else if (ns === 'rfq' && verb === 'check') {
      doRfqQuery(session, store, `Evaluasi penawaran ${rest}`);
    } else if (ns === 'pr' && verb === 'bulk') {
      doPrQuery(session, store, session.lang === 'id' ? 'Buatkan PR untuk semua bahan yang stoknya menipis' : 'Create a PR for all low-stock items');
    } else if (ns === 'pr' && verb === 'single') {
      const parts = rest.split(':');
      const sku = parts[0] ?? '';
      const qty = Number(parts[1] ?? NaN);
      const item = erpInventoryFor(session, store).find((r) => r.sku === sku);
      if (!item) pushAssistant(session, L(session.lang, 'Bahan itu tidak ditemukan di stok gudang ERP.', 'That item was not found in ERP warehouse stock.'));
      else doPrQuery(session, store, session.lang === 'id'
        ? `Buat PR ${item.itemName} ${Number.isInteger(qty) && qty >= 1 ? qty : item.minStock - item.stockQty} ${item.unit} untuk Outlet Sudirman`
        : `Create a PR for ${item.itemName} ${Number.isInteger(qty) && qty >= 1 ? qty : item.minStock - item.stockQty} ${item.unit} for Outlet Sudirman`);
    } else if (ns === 'gr' && verb === 'partial') {
      const parts = rest.split(':');
      const poId = parts[0] ?? '';
      const qty = Number(parts[1] ?? NaN);
      doGrQuery(session, store, session.lang === 'id'
        ? `Catat terima sebagian ${poId} (${Number.isInteger(qty) ? qty : 0} dari 100)`
        : `Record partial receipt ${poId} (${Number.isInteger(qty) ? qty : 0} of 100)`);
    } else if (ns === 'gr' && verb === 'full') {
      doGrQuery(session, store, session.lang === 'id' ? `Catat terima penuh ${rest}` : `Record full receipt ${rest}`);
    } else if (ns === 'gd' && verb === 'dispatch') {
      const parts = rest.split(':');
      const sku = parts[0] ?? '';
      const qty = Number(parts[1] ?? NaN);
      const outlet = decodeURIComponent(parts.slice(2).join(':') || 'Outlet Bintaro');
      const item = erpInventoryFor(session, store).find((r) => r.sku === sku);
      if (!item) pushAssistant(session, L(session.lang, 'Bahan itu tidak ditemukan di stok gudang ERP.', 'That item was not found in ERP warehouse stock.'));
      else doGrQuery(session, store, session.lang === 'id'
        ? `Catat kirim ${Number.isInteger(qty) && qty >= 1 ? qty : 0} ${item.unit} ${item.itemName} ke ${outlet}`
        : `Record dispatch of ${Number.isInteger(qty) && qty >= 1 ? qty : 0} ${item.unit} of ${item.itemName} to ${outlet}`);
    } else if (ns === 'wo' && verb === 'create') {
      doProductionQuery(session, store, session.lang === 'id'
        ? 'Buat perintah produksi 150 porsi Nasi Liwet untuk Dapur Pusat'
        : 'Create a production order for 150 portions of Nasi Liwet for the central kitchen');
    } else if (ns === 'wo' && verb === 'complete') {
      doProductionQuery(session, store, session.lang === 'id'
        ? `Catat hasil produksi ${rest} selesai`
        : `Record production result ${rest} as done`);
    } else if (ns === 'sales' && verb === 'audit') {
      doSalesQuery(session, store, session.lang === 'id'
        ? 'Cek selisih penjualan & kasir semua cabang'
        : 'Check sales and cashier variances at all branches');
    } else if (ns === 'sales' && verb === 'shift') {
      doSalesQuery(session, store, session.lang === 'id' ? `Audit shift ${rest}` : `Audit shift ${rest}`);
    } else if (ns === 'budget' && verb === 'alerts') {
      doBudgetQuery(session, store, session.lang === 'id'
        ? 'Pos anggaran mana yang hampir habis atau melebihi batas?'
        : 'Which budget lines are almost out or over the limit?');
    } else if (ns === 'budget' && verb === 'transfer') {
      doBudgetQuery(session, store, session.lang === 'id'
        ? 'Geser anggaran Rp5.000.000 dari Promosi & Iklan ke Pemeliharaan & Servis Dapur'
        : 'Move Rp5,000,000 from Promotion & Ads to Kitchen Maintenance & Service');
    } else if (ns === 'asset' && verb === 'depr') {
      doFixedAssetQuery(session, store, session.lang === 'id'
        ? 'Hitung & siapkan jurnal penyusutan aset bulan Mei 2026'
        : 'Calculate & prepare the May 2026 asset depreciation journal');
    } else if (ns === 'asset' && verb === 'service') {
      doFixedAssetQuery(session, store, session.lang === 'id'
        ? 'Aset mana yang perlu servis?'
        : 'Which assets need servicing?');
    } else if (ns === 'ulasan' && verb === 'branch') {
      doUlasanBranch(session, store, rest);
    } else if (ns === 'ulasan' && verb === 'respond') {
      prepareUlasanResponse(session, rest);
    } else if (ns === 'sdm' && verb === 'ask') {
      const sdm = sdmDataset();
      const idx = Number(rest);
      const q = sdm?.questions[idx];
      if (!q) pushAssistant(session, L(session.lang, 'Pertanyaan itu tidak ditemukan di panduan contoh.', 'That question was not found in the sample guide.'));
      else doSdmQuestion(session, store, q, idx);
    } else if (ns === 'katering' && verb === 'create') {
      session.lastIntentKind = 'katering';
      session.waitingForMenu = true;
      pushAssistant(session, L(session.lang,
        'Apa nama menunya? Anda juga bisa langsung menulis harga, misalnya “Ayam Sambal Matah Rp35.000”.',
        'What is the menu item called? You can include the price, e.g. “Ayam Sambal Matah Rp35.000”.'));
    } else if (ns === 'katering' && verb === 'quote-chat') {
      const catalog = session.catalog.map((c) => ({ id: c.id, nama: c.nama, harga: c.harga, minOrder: c.minOrder, satuan: c.satuan }));
      const p = parseChatRequest(rest, catalog);
      if (!p.item || p.qty === null || !p.day) {
        pushAssistant(session, L(session.lang, 'Chat itu belum bisa dihitung dari katalog sesi. Sebutkan menu, jumlah, dan harinya di chat.', 'That chat cannot be priced from the session catalog yet. Name the item, quantity, and day in chat.'));
      } else {
        const { quote, trace } = buildQuote(session, store, session.catalog.find((c) => c.id === p.item!.id)!, p.qty, p.day);
        session.quote = quote;
        session.pendingQuote = null;
        pushAssistant(session, quoteAssistantText(session, quote, session.catalog.find((c) => c.id === p.item!.id)!), trace);
        quote.messageId = session.messages.at(-1)?.id;
      }
    } else if (ns === 'katering' && verb === 'quote-new') {
      const item = session.catalog.find((c) => c.id === rest);
      if (!item) {
        pushAssistant(session, L(session.lang, 'Menu barunya tidak ditemukan di katalog sesi.', 'The new item was not found in the session catalog.'));
      } else {
        const fitDay = WEEK_ORDER.map((d) => ({ day: d, remaining: session.production[d] ? session.production[d].capacity - session.production[d].booked : 0 }))
          .filter((x) => x.remaining >= item.minOrder).sort((a, b) => b.remaining - a.remaining)[0];
        if (!fitDay) {
          pushAssistant(session, L(session.lang, `Belum ada hari dengan sisa produksi sebesar minimum ${item.minOrder} ${item.satuan} untuk ${item.nama}.`, `No day has ${item.minOrder} ${item.satuan} of production left for ${item.nama} yet.`));
        } else {
          const { quote, trace } = buildQuote(session, store, item, item.minOrder, fitDay.day);
          session.quote = quote;
          session.pendingQuote = null;
          pushAssistant(session, quoteAssistantText(session, quote, item), trace);
          quote.messageId = session.messages.at(-1)?.id;
        }
      }
    } else {
      return { ok: false, status: 400, message: `Aksi “${actionId}” tidak dikenal.` };
    }
    finalizeRecommendations(session);
    return { ok: true, status: 200, message: 'ok' };
  } catch (err) {
    session.suggestionsManual = false;
    finalizeRecommendations(session);
    return { ok: false, status: 400, message: err instanceof Error ? err.message : String(err) };
  }
}

export function decidePendingApproval(session: ChatSession, approvalId: string, decision: 'approve' | 'reject'): { ok: boolean; message: string; status: number } {
  const p = session.pendingApproval;
  if (!p || p.id !== approvalId) {
    return { ok: false, status: 409, message: L(session.lang, 'Kartu persetujuan ini sudah berubah atau selesai. Periksa kartu terbaru.', 'This approval card has changed or finished. Please check the latest card.') };
  }
  if (decision === 'reject') {
    session.pendingApproval = null;
    if (p.kind === 'salon-booking') session.salonPending = null;
    pushAssistant(session, L(session.lang, 'Usulan itu ditolak — tidak ada yang dicatat atau dikirim.', 'That proposal was rejected — nothing was recorded or sent.'));
    session.suggestionsManual = false;
    finalizeRecommendations(session);
    return { ok: true, status: 200, message: 'Ditolak.' };
  }
  session.pendingApproval = null;
  session.suggestionsManual = false;
  if (p.kind === 'toko-tiket') {
    const n = session.tokoTickets.length + 1;
    const ticketId = `TIKET-SIM-${String(n).padStart(3, '0')}`;
    session.tokoTickets.push({ ticketId, orderId: p.orderId ?? '' });
    markArtifact(session, 'toko', L(session.lang, `Catatan kurir ${ticketId} untuk #${p.orderId ?? ''} (simulasi)`, `Courier note ${ticketId} for #${p.orderId ?? ''} (simulated)`), p.text);
    logApprovalAudit(session, null, 'keluhan-toko-online', 'buat_tiket', `Catatan untuk kurir ${ticketId} dicatat untuk pesanan #${p.orderId ?? ''} setelah Anda setujui.`);
    pushAssistant(session, L(session.lang, `${ticketId} tercatat untuk pesanan #${p.orderId ?? ''} di sesi demo. Ini catatan internal — kurir belum dihubungi sungguhan. Teksnya siap disalin admin.`, `${ticketId} recorded for order #${p.orderId ?? ''} in this demo session. This is an internal note — the courier was not actually contacted. The text is ready for the admin to copy.`), [
      { tool: 'buat_tiket', sql: resolveSandboxDb(session, null) ? SQL.auditInsert : undefined, summary: L(session.lang, `Tiket simulasi ${ticketId} dibuat untuk #${p.orderId ?? ''}.`, `Simulated ticket ${ticketId} created for #${p.orderId ?? ''}.`), detail: { ticketId, status: 'simulated', orderId: p.orderId ?? '' } },
    ]);
  } else if (p.kind === 'salon-booking') {
    const sal = salonDataset();
    const takenNow = salonTaken(session)(p.slotId ?? '');
    const slot = sal?.schedule.find((s) => s.id === p.slotId);
    if (!slot || slot.status !== 'free' || takenNow) {
      session.salonPending = null;
      pushAssistant(session, L(session.lang, `Slot ${p.slotLabel ?? ''} sudah tidak kosong — janji tidak dicatat. Sebutkan jadwal yang diinginkan lagi.`, `Slot ${p.slotLabel ?? ''} is no longer free — no appointment was recorded. Please name another schedule.`));
    } else {
      session.salonSeq += 1;
      const bookingId = `BOOK-SIM-${String(session.salonSeq).padStart(3, '0')}`;
      session.salonBookings.push({ bookingId, slotId: slot.id, slotLabel: slotLabel(slot), staff: p.staff ?? slot.staff, customer: p.customer ?? 'Pelanggan salon', service: p.service ?? 'Layanan salon' });
      const salonDb = resolveSandboxDb(session, null);
      if (salonDb) {
        try {
          salonDb.insertBooking(session.id, {
            slotId: slot.id, staff: p.staff ?? slot.staff, day: slot.hari, timeLabel: slotLabel(slot),
            customer: p.customer ?? 'Pelanggan salon', service: p.service ?? 'Layanan salon', status: 'confirmed',
          });
        } catch { /* booking memori sesi tetap tercatat */ }
      }
      logApprovalAudit(session, null, 'reservasi-salon', 'buat_booking_simulasi', `Janji ${bookingId} tercatat untuk ${slotLabel(slot)} setelah Anda setujui.`);
      session.salonPending = null;
      markArtifact(session, 'salon', L(session.lang, `Konfirmasi janji ${bookingId} — ${slotLabel(slot)}`, `Appointment confirmation ${bookingId} — ${slotLabel(slot)}`), p.text);
      pushAssistant(session, L(session.lang, `Janji tercatat: ${bookingId} untuk ${slotLabel(slot)} dengan ${p.staff ?? slot.staff} (jadwal demo sesi ini). Slot ini tidak akan ditawarkan lagi.`, `Appointment recorded: ${bookingId} for ${slotLabel(slot)} with ${p.staff ?? slot.staff} (this session's demo schedule). This slot will not be offered again.`), [
        { tool: 'buat_booking_simulasi', sql: salonDb ? SQL.bookingInsert : undefined, summary: L(session.lang, `Booking simulasi ${bookingId} tercatat untuk ${slotLabel(slot)}.`, `Simulated booking ${bookingId} recorded for ${slotLabel(slot)}.`), detail: { bookingId, status: 'simulated', slotId: slot.id, slotLabel: slotLabel(slot) } },
      ]);
    }
  } else if (p.kind === 'katering-tanya') {
    markArtifact(session, 'katering', L(session.lang, 'Usulan pesan untuk tanya pelanggan', 'Proposed message asking the customer'), p.text);
    logApprovalAudit(session, null, 'chat-katering', 'katering_tanya', 'Usulan pesan tanya pelanggan disetujui dan disiapkan dari kartu persetujuan.');
    pushAssistant(session, L(session.lang, 'Usulan pesan untuk pelanggan siap disalin/diunduh. Admin yang mengirimnya — ini bukan pesanan atau tagihan, dan pelanggan belum menjawab apa pun.', 'The proposed message for the customer is ready to copy/download. The admin sends it — this is not an order or a bill, and the customer has not replied yet.'), [
      { tool: 'katering_tanya', sql: resolveSandboxDb(session, null) ? SQL.auditInsert : undefined, summary: L(session.lang, 'Usulan pesan tanya pelanggan dicatat di riwayat keputusan sesi setelah approval.', 'Customer clarification proposal recorded in the session riwayat keputusan after approval.') },
    ]);
  } else if (p.kind === 'pengadaan-klarifikasi') {
    session.pengadaanApproved = true;
    markArtifact(session, 'pengadaan', L(session.lang, 'Usulan klarifikasi pemasok', 'Supplier clarification draft'), p.text);
    logApprovalAudit(session, null, 'pengadaan-restoran', 'pengadaan_klarifikasi', 'Usulan klarifikasi pemasok disetujui dan disiapkan dari kartu persetujuan.');
    pushAssistant(session, L(session.lang, 'Usulan pesan untuk pemasok siap disalin/diunduh. Admin yang mengirimnya — demo tidak membayar atau mengirim apa pun.', 'The proposed message for the supplier is ready to copy/download. The admin sends it — the demo pays and sends nothing.'), [
      { tool: 'pengadaan_klarifikasi', sql: resolveSandboxDb(session, null) ? SQL.auditInsert : undefined, summary: L(session.lang, 'Klarifikasi pemasok dicatat di riwayat keputusan sesi setelah approval.', 'Supplier clarification recorded in the session riwayat keputusan after approval.') },
    ]);
  } else if (p.kind === 'ulasan-response') {
    if (p.branch && !session.ulasanRespondedBranches.includes(p.branch)) session.ulasanRespondedBranches.push(p.branch);
    markArtifact(session, 'ulasan', L(session.lang, `Usulan balasan ${p.branch ?? ''}`, `Proposed reply for ${p.branch ?? ''}`), p.text);
    logApprovalAudit(session, null, 'ulasan-kedai-kopi', 'ulasan_response', `Usulan balasan ulasan cabang ${p.branch ?? '-'} disetujui dan disiapkan dari kartu persetujuan.`);
    pushAssistant(session, L(session.lang, `Usulan balasan ${p.branch ?? ''} siap disalin admin ke platform ulasan. Demo tidak membalas ulasan sungguhan — ini baru disetujui sebagai usulan.`, `The proposed reply for ${p.branch ?? ''} is ready for the admin to paste on the review platform. The demo posted no real reply — this is approved only as a proposal.`), [
      { tool: 'ulasan_response', sql: resolveSandboxDb(session, null) ? SQL.auditInsert : undefined, summary: L(session.lang, `Follow-up balasan ulasan ${p.branch ?? ''} dicatat di riwayat keputusan sesi setelah approval.`, `Review follow-up for ${p.branch ?? ''} recorded in the session riwayat keputusan after approval.`) },
    ]);
  } else if (p.kind === 'sdm-answer' || p.kind === 'sdm-hr') {
    if (session.sdmLastIndex !== null && !session.sdmHandledIndexes.includes(session.sdmLastIndex)) {
      session.sdmHandledIndexes.push(session.sdmLastIndex);
    }
    markArtifact(session, 'sdm', L(session.lang, p.kind === 'sdm-answer' ? 'Jawaban panduan' : 'Usulan pertanyaan untuk HRD', p.kind === 'sdm-answer' ? 'Guide answer' : 'Ask-HR draft'), p.text);
    logApprovalAudit(session, null, 'tanya-sdm', p.kind, `Teks ${p.kind === 'sdm-answer' ? 'jawaban panduan' : 'usulan pertanyaan untuk HRD'} disetujui dan disiapkan dari kartu persetujuan.`);
    pushAssistant(session, L(session.lang, 'Teksnya siap disalin admin dari panel. Belum ada pesan yang terkirim ke staf atau HRD.', 'The text is ready for the admin to copy from the panel. Nothing was sent to staff or HR.'), [
      { tool: p.kind, sql: resolveSandboxDb(session, null) ? SQL.auditInsert : undefined, summary: L(session.lang, 'Teks SDM yang disetujui dicatat di riwayat keputusan sesi.', 'Approved HR text recorded in the session riwayat keputusan.') },
    ]);
  } else if (p.kind === 'gl-checklist') {
    const dbGl = resolveSandboxDb(session, null);
    for (const id of p.targetIds ?? []) {
      if (!session.glReviewedIds.includes(id)) session.glReviewedIds.push(id);
      if (dbGl) {
        try { dbGl.markGlReviewed(session.id, id); } catch { /* memori tetap tercatat */ }
      }
    }
    markArtifact(session, 'gl', L(session.lang, 'Daftar yang perlu dicek — pembukuan Mei', 'List to check — May books'), p.text);
    logApprovalAudit(session, null, 'tutup-buku-gl', 'tutup_buku_checklist', `Daftar yang perlu dicek (${(p.targetIds ?? []).join(', ') || 'pembukuan Mei'}) disetujui setelah diperiksa.`);
    pushAssistant(session, L(session.lang, 'Daftar yang perlu dicek sudah Anda setujui dan dicatat di riwayat keputusan sesi ini. Tidak ada catatan pembukuan yang diubah otomatis — berkasnya siap diunduh.', 'The list to check is approved and saved in this session’s decision history. No bookkeeping record was changed automatically — the file is ready to download.'), [
      { tool: 'tutup_buku_checklist', sql: dbGl ? SQL.glMarkReviewed : undefined, summary: L(session.lang, `Ditandai sudah dicek: ${(p.targetIds ?? []).join(', ') || 'pembukuan Mei'}.`, `Marked as checked: ${(p.targetIds ?? []).join(', ') || 'May books'}.`) },
    ]);
  } else if (p.kind === 'food-cost-action') {
    const dbFc = resolveSandboxDb(session, null);
    for (const id of p.targetIds ?? []) {
      if (!session.foodCostReviewedIds.includes(id)) session.foodCostReviewedIds.push(id);
      if (dbFc) {
        try { dbFc.markFoodCostReviewed(session.id, id); } catch { /* memori tetap tercatat */ }
      }
    }
    markArtifact(session, 'food-cost', L(session.lang, 'Usulan cara pakai bahan yang benar', 'Proposed correct way to use ingredients'), p.text);
    logApprovalAudit(session, null, 'food-cost-fnb', 'food_cost_tindak_lanjut', `Usulan cara pakai bahan (${(p.targetIds ?? []).length} bahan) disetujui dan dicatat di riwayat keputusan.`);
    pushAssistant(session, L(session.lang, 'Usulan cara pakai bahan sudah Anda setujui dan dicatat di riwayat keputusan sesi ini. Siap disalin atau diunduh untuk kepala dapur outlet terkait.', 'The proposed way to use ingredients is approved and saved in this session’s decision history. Ready to copy or download for the relevant head cook.'), [
      { tool: 'food_cost_tindak_lanjut', sql: dbFc ? SQL.foodCostMarkReviewed : undefined, summary: L(session.lang, `${(p.targetIds ?? []).length} bahan boros ditandai sudah ditindaklanjuti.`, `${(p.targetIds ?? []).length} wasted ingredients marked as followed up.`) },
    ]);
  } else if (p.kind === 'rfq-award') {
    const dbRfq = resolveSandboxDb(session, null);
    const chosenId = (p.targetIds ?? [])[0] ?? 'RFQ-03';
    session.rfqSelectedQuoteId = chosenId;
    if (dbRfq) {
      try { dbRfq.markRfqSelected(session.id, chosenId); } catch { /* memori tetap tercatat */ }
    }
    markArtifact(session, 'rfq', L(session.lang, 'Usulan pilihan pemasok', 'Proposed supplier choice'), p.text);
    logApprovalAudit(session, null, 'evaluasi-rfq', 'rfq_rekomendasi_award', `Pilihan pemasok ${chosenId} disetujui dan dicatat di riwayat keputusan (pesanan ke pemasok belum dibuat).`);
    pushAssistant(session, L(session.lang, 'Pilihan pemasok ini sudah Anda setujui dan dicatat di riwayat keputusan sesi ini. Berkasnya siap diunduh — pesanan ke pemasok belum dibuat otomatis.', 'This supplier choice is approved and saved in this session’s decision history. The file is ready to download — no supplier order was made automatically.'), [
      { tool: 'rfq_rekomendasi_award', sql: dbRfq ? SQL.rfqMarkSelected : undefined, summary: L(session.lang, 'Pemasok ini ditandai sebagai pilihan di tabel perbandingan.', 'This supplier is marked as the choice in the comparison table.') },
    ]);
  } else if (p.kind === 'erp-pr') {
    const dbPr = resolveSandboxDb(session, null);
    const lines = p.prItems ?? [];
    const outlet = p.prOutlet ?? 'Gudang Pusat';
    const total = lines.reduce((acc, l) => acc + l.estTotal, 0);
    const level = approvalLevelFor(total);
    const existing = purchaseRequestsFor(session);
    const createdIds: string[] = [];
    let nextNum = 0;
    for (const id of existing.map((r) => r.prId)) {
      const m = id.match(/^PR-2026-(\d+)$/);
      if (m) nextNum = Math.max(nextNum, Number(m[1]));
    }
    for (const line of lines) {
      nextNum += 1;
      const prId = `PR-2026-${String(nextNum).padStart(3, '0')}`;
      createdIds.push(prId);
      const row: PurchaseRequestSeedRow = {
        prId, requester: 'Manajer Operasional', outlet, itemName: line.itemName, sku: line.sku,
        qty: line.qty, unit: line.unit, unitPrice: line.unitPrice, estTotal: line.estTotal,
        vendor: line.vendor, status: 'Tercatat di ERP (Menunggu PO)', approvalLevel: level,
        note: 'Dicatat dari usulan Kuon setelah Anda setujui', isNew: true, createdAt: nowIso(),
      };
      if (dbPr) {
        try { dbPr.insertPurchaseRequest(session.id, row); } catch { session.erpPrCreated.push(row); }
      } else {
        session.erpPrCreated.push(row);
      }
    }
    const resultText = L(session.lang,
      `${p.text}\n\nHasil: ${createdIds.join(', ')} tercatat di ERP (Menunggu PO) — total perkiraan ${formatRupiah(total)}, persetujuan ${level}. Baris barunya terlihat di tabel Permintaan Beli (PR) di ERP.`,
      `${p.text}\n\nResult: ${createdIds.join(', ')} recorded in the ERP (Waiting for PO) — estimated total ${formatRupiah(total)}, approval ${level}. The new row is visible in the Purchase Request (PR) table in the ERP.`);
    markArtifact(session, 'pr', L(session.lang, `PR tercatat di ERP — ${createdIds.join(', ')}`, `PR recorded in ERP — ${createdIds.join(', ')}`), resultText);
    logApprovalAudit(session, null, 'purchase-request', 'buat_pr_erp', `${createdIds.join(', ')} tercatat di ERP (Menunggu PO), total ${formatRupiah(total)}, setelah Anda setujui.`);
    pushAssistant(session, L(session.lang,
      `Sudah dicatat di ERP: **${createdIds.join(', ')}** (Menunggu PO), total perkiraan ${formatRupiah(total)}, persetujuan ${level}. Lihat baris barunya di tabel Permintaan Beli (PR) — tandanya “Baru dicatat Kuon”. Berkas PR-nya siap diunduh.`,
      `Recorded in the ERP: **${createdIds.join(', ')}** (Waiting for PO), estimated total ${formatRupiah(total)}, approval ${level}. See the new row in the Purchase Request (PR) table — marked “Baru dicatat Kuon”. The PR file is ready to download.`), [
      { tool: 'buat_pr_erp', sql: dbPr ? SQL.purchaseRequestInsert : undefined, summary: L(session.lang, `${createdIds.join(', ')} dimasukkan ke daftar PR di ERP sesi ini.`, `${createdIds.join(', ')} inserted into this session's ERP PR list.`), detail: { prIds: createdIds, total, approvalLevel: level } },
    ]);
  } else if (p.kind === 'erp-gr' || p.kind === 'erp-gd') {
    const dbGr = resolveSandboxDb(session, null);
    const action = p.grAction;
    if (!action) {
      pushAssistant(session, L(session.lang, 'Catatan gudang ini tidak lengkap, jadi tidak ada yang dicatat di ERP.', 'This warehouse record is incomplete, so nothing was recorded in the ERP.'));
    } else if (action.type === 'gd') {
      const invNow = erpInventoryFor(session).find((r) => r.sku === action.sku);
      const current = invNow?.stockQty ?? 0;
      if (action.receivedQty > current) {
        pushAssistant(session, L(session.lang,
          `Pengiriman ditahan saat dicatat ulang: minta ${action.receivedQty} ${action.unit}, stok gudang sekarang hanya ${current} ${action.unit}. Tidak ada GD yang dibuat dan stok tidak berubah.`,
          `Dispatch held on recheck: requested ${action.receivedQty} ${action.unit}, warehouse stock is now only ${current} ${action.unit}. No GD was created and stock did not change.`));
      } else {
        const rowsNow = goodsReceiptsFor(session);
        const docId = nextSequentialId(rowsNow.map((r) => r.docId), 'GD-2026-');
        const row: GoodsReceiptSeedRow = {
          docId, docType: 'GD', refPo: `REQ-${action.counterparty.replace(/\s+/g, '-').toUpperCase()}`, counterparty: action.counterparty,
          itemName: action.itemName, sku: action.sku, orderedQty: action.receivedQty, receivedQty: action.receivedQty,
          unit: action.unit, status: 'Terkirim ke outlet', note: `Kirim ${action.itemName} ke ${action.counterparty}`, isNew: true, createdAt: nowIso(),
        };
        if (dbGr) {
          try {
            dbGr.insertGoodsReceipt(session.id, row);
            dbGr.adjustErpInventory(session.id, action.sku, -action.receivedQty);
          } catch { session.erpGrCreated.push(row); session.erpInventoryDelta[action.sku] = (session.erpInventoryDelta[action.sku] ?? 0) - action.receivedQty; }
        } else {
          session.erpGrCreated.push(row);
          session.erpInventoryDelta[action.sku] = (session.erpInventoryDelta[action.sku] ?? 0) - action.receivedQty;
        }
        const remaining = current - action.receivedQty;
        const resultText = L(session.lang,
          `${p.text}\n\nHasil: ${docId} tercatat di ERP — kirim ${action.receivedQty} ${action.unit} ${action.itemName} ke ${action.counterparty}. Stok gudang sekarang ${remaining} ${action.unit}.`,
          `${p.text}\n\nResult: ${docId} recorded in the ERP — dispatched ${action.receivedQty} ${action.unit} of ${action.itemName} to ${action.counterparty}. Warehouse stock is now ${remaining} ${action.unit}.`);
        markArtifact(session, 'gr', L(session.lang, `Kirim barang tercatat — ${docId}`, `Dispatch recorded — ${docId}`), resultText);
        logApprovalAudit(session, null, 'goods-receipt', 'catat_gd_erp', `${docId} kirim ${action.receivedQty} ${action.unit} ${action.itemName} ke ${action.counterparty} tercatat di ERP, stok gudang jadi ${remaining} ${action.unit}.`);
        pushAssistant(session, L(session.lang,
          `Sudah dicatat di ERP: **${docId}** — kirim ${action.receivedQty} ${action.unit} ${action.itemName} ke ${action.counterparty}. Stok gudang sekarang ${remaining} ${action.unit}. Lihat baris barunya di tabel Terima & Kirim Barang (GR/GD).`,
          `Recorded in the ERP: **${docId}** — dispatched ${action.receivedQty} ${action.unit} of ${action.itemName} to ${action.counterparty}. Warehouse stock is now ${remaining} ${action.unit}. See the new row in the Goods Receipt & Dispatch (GR/GD) table.`), [
          { tool: 'catat_gd_erp', sql: dbGr ? SQL.goodsReceiptInsert : undefined, summary: L(session.lang, `${docId} dimasukkan dan stok ${action.sku} berkurang ${action.receivedQty} ${action.unit}.`, `${docId} inserted and ${action.sku} stock reduced by ${action.receivedQty} ${action.unit}.`), detail: { docId, sku: action.sku, qty: action.receivedQty, remaining } },
        ]);
      }
    } else {
      const rowsNow = goodsReceiptsFor(session);
      const poNow = rowsNow.find((r) => r.docId === action.refPo);
      const already = poNow?.receivedQty ?? 0;
      const totalReceived = already + action.receivedQty;
      const shortfall = Math.max(0, action.orderedQty - totalReceived);
      const partial = shortfall > 0;
      const statusLabel = partial ? `Diterima sebagian (${totalReceived}/${action.orderedQty})` : 'Diterima penuh';
      const docId = nextSequentialId(rowsNow.map((r) => r.docId), 'GR-2026-');
      const poNote = partial
        ? `Kurang ${shortfall} ${action.unit} — sisa ditahan, minta pemasok kirim sisanya`
        : 'Sudah masuk gudang';
      const row: GoodsReceiptSeedRow = {
        docId, docType: 'GR', refPo: action.refPo, counterparty: action.counterparty,
        itemName: action.itemName, sku: action.sku, orderedQty: action.orderedQty, receivedQty: action.receivedQty,
        unit: action.unit, status: statusLabel, note: poNote, isNew: true, createdAt: nowIso(),
      };
      if (dbGr) {
        try {
          dbGr.insertGoodsReceipt(session.id, row);
          dbGr.updateGoodsReceiptPo(session.id, action.refPo, totalReceived, statusLabel, poNote);
          dbGr.adjustErpInventory(session.id, action.sku, action.receivedQty);
        } catch {
          session.erpGrCreated.push(row);
          session.erpPoUpdates[action.refPo] = { receivedQty: totalReceived, status: statusLabel, note: poNote };
          session.erpInventoryDelta[action.sku] = (session.erpInventoryDelta[action.sku] ?? 0) + action.receivedQty;
        }
      } else {
        session.erpGrCreated.push(row);
        session.erpPoUpdates[action.refPo] = { receivedQty: totalReceived, status: statusLabel, note: poNote };
        session.erpInventoryDelta[action.sku] = (session.erpInventoryDelta[action.sku] ?? 0) + action.receivedQty;
      }
      const invAfter = erpInventoryFor(session).find((r) => r.sku === action.sku);
      const newStock = invAfter?.stockQty ?? action.currentStock + action.receivedQty;
      const resultText = L(session.lang,
        `${p.text}\n\nHasil: ${docId} tercatat di ERP untuk ${action.refPo} — terima ${action.receivedQty} ${action.unit}${partial ? `, kurang ${shortfall} ${action.unit}` : ', diterima penuh'}. Stok gudang sekarang ${newStock} ${action.unit}.`,
        `${p.text}\n\nResult: ${docId} recorded in the ERP for ${action.refPo} — received ${action.receivedQty} ${action.unit}${partial ? `, short ${shortfall} ${action.unit}` : ', received in full'}. Warehouse stock is now ${newStock} ${action.unit}.`);
      markArtifact(session, 'gr', L(session.lang, `Terima barang tercatat — ${docId}`, `Goods receipt recorded — ${docId}`), resultText);
      logApprovalAudit(session, null, 'goods-receipt', 'catat_gr_erp', `${docId} terima ${action.receivedQty} ${action.unit} ${action.itemName} dari ${action.counterparty} untuk ${action.refPo} tercatat di ERP${partial ? ` (kurang ${shortfall} ${action.unit})` : ''}, stok gudang jadi ${newStock} ${action.unit}.`);
      pushAssistant(session, L(session.lang,
        `Sudah dicatat di ERP: **${docId}** — terima ${action.receivedQty} ${action.unit} ${action.itemName} untuk ${action.refPo}${partial ? `, kurang ${shortfall} ${action.unit} (dicatat sebagai terima sebagian)` : ', diterima penuh'}. Stok gudang sekarang ${newStock} ${action.unit} — terlihat di tabel stok Permintaan Beli (PR).`,
        `Recorded in the ERP: **${docId}** — received ${action.receivedQty} ${action.unit} of ${action.itemName} for ${action.refPo}${partial ? `, short ${shortfall} ${action.unit} (recorded as a partial receipt)` : ', received in full'}. Warehouse stock is now ${newStock} ${action.unit} — visible in the Purchase Request (PR) stock table.`), [
        { tool: 'catat_gr_erp', sql: dbGr ? SQL.goodsReceiptInsert : undefined, summary: L(session.lang, `${docId} dimasukkan, ${action.refPo} diperbarui, dan stok ${action.sku} bertambah ${action.receivedQty} ${action.unit}.`, `${docId} inserted, ${action.refPo} updated, and ${action.sku} stock increased by ${action.receivedQty} ${action.unit}.`), detail: { docId, refPo: action.refPo, receivedQty: action.receivedQty, shortfall, newStock } },
      ]);
    }
  } else if (p.kind === 'erp-wo') {
    const dbWo = resolveSandboxDb(session, null);
    const action = p.productionAction;
    if (!action) {
      pushAssistant(session, L(session.lang, 'Perintah produksi ini tidak lengkap, jadi tidak ada yang dicatat di ERP.', 'This production order is incomplete, so nothing was recorded in the ERP.'));
    } else {
      const invNow = erpInventoryFor(session).find((r) => r.sku === action.ingredientSku);
      const current = invNow?.stockQty ?? 0;
      const required = Math.round(action.requiredQty * 100) / 100;
      const alreadyDone = action.type === 'complete'
        && (productionOrdersFor(session).find((r) => r.woId === action.woId)?.status === 'Selesai diproduksi');
      if (alreadyDone) {
        pushAssistant(session, L(session.lang,
          `Perintah ${action.woId ?? ''} sudah berstatus “Selesai diproduksi” — hasil produksi tidak dicatat ganda dan bahan tidak dipotong lagi.`,
          `Order ${action.woId ?? ''} is already “Selesai diproduksi” — the production result is not recorded twice and ingredients are not deducted again.`));
      } else if (required > current) {
        pushAssistant(session, L(session.lang,
          `Perintah produksi ditahan saat dicatat ulang: butuh ${required} ${action.ingredientUnit} ${action.ingredientName}, stok gudang sekarang hanya tersedia ${current} ${action.ingredientUnit} (kurang ${Math.round((required - current) * 100) / 100} ${action.ingredientUnit}). Tidak ada perintah yang dibuat dan stok tidak berubah. Buat dulu PR di Permintaan Beli (PR) untuk bahan ini.`,
          `Production order held on recheck: needs ${required} ${action.ingredientUnit} of ${action.ingredientName}, warehouse stock is now only ${current} ${action.ingredientUnit} available (short ${Math.round((required - current) * 100) / 100} ${action.ingredientUnit}). No order was created and stock did not change. First create a PR in Purchase Request (PR) for this ingredient.`));
      } else {
        const remaining = Math.round((current - required) * 100) / 100;
        let woId = action.woId ?? '';
        if (action.type === 'create') {
          woId = nextSequentialId(productionOrdersFor(session).map((r) => r.woId), 'WO-2026-');
          const row: ProductionOrderSeedRow = {
            woId, productName: action.productName, targetQty: action.targetQty, unit: action.unit,
            ingredientSku: action.ingredientSku, ingredientName: action.ingredientName,
            ingredientPerUnit: action.ingredientPerUnit, ingredientUnit: action.ingredientUnit,
            estCogsTotal: action.estCogsTotal, outlet: action.outlet,
            status: 'Tercatat & bahan dipotong', note: 'Dicatat dari usulan Kuon setelah Anda setujui',
            isNew: true, createdAt: nowIso(),
          };
          if (dbWo) {
            try {
              dbWo.insertProductionOrder(session.id, row);
              dbWo.adjustErpInventory(session.id, action.ingredientSku, -required);
            } catch { session.erpWoCreated.push(row); session.erpInventoryDelta[action.ingredientSku] = (session.erpInventoryDelta[action.ingredientSku] ?? 0) - required; }
          } else {
            session.erpWoCreated.push(row);
            session.erpInventoryDelta[action.ingredientSku] = (session.erpInventoryDelta[action.ingredientSku] ?? 0) - required;
          }
        } else {
          if (dbWo) {
            try {
              dbWo.completeProductionOrder(session.id, woId, 'Selesai diproduksi');
              dbWo.adjustErpInventory(session.id, action.ingredientSku, -required);
            } catch {
              if (!session.erpWoCompleted.includes(woId)) session.erpWoCompleted.push(woId);
              session.erpInventoryDelta[action.ingredientSku] = (session.erpInventoryDelta[action.ingredientSku] ?? 0) - required;
            }
          } else {
            if (!session.erpWoCompleted.includes(woId)) session.erpWoCompleted.push(woId);
            session.erpInventoryDelta[action.ingredientSku] = (session.erpInventoryDelta[action.ingredientSku] ?? 0) - required;
          }
        }
        const isCreate = action.type === 'create';
        const resultText = L(session.lang,
          `${p.text}\n\nHasil: ${woId} tercatat di ERP — ${action.productName} ${action.targetQty} ${action.unit}${isCreate ? ', status “Tercatat & bahan dipotong”' : ', status “Selesai diproduksi”'}. Bahan ${action.ingredientName} dipotong ${required} ${action.ingredientUnit}; stok gudang sekarang ${remaining} ${action.ingredientUnit}. Estimasi HPP ${formatRupiah(action.estCogsTotal)}.`,
          `${p.text}\n\nResult: ${woId} recorded in the ERP — ${action.productName} ${action.targetQty} ${action.unit}${isCreate ? ', status “Tercatat & bahan dipotong”' : ', status “Selesai diproduksi”'}. Ingredient ${action.ingredientName} deducted by ${required} ${action.ingredientUnit}; warehouse stock is now ${remaining} ${action.ingredientUnit}. Estimated cost ${formatRupiah(action.estCogsTotal)}.`);
        markArtifact(session, 'wo', L(session.lang, `Perintah produksi tercatat — ${woId}`, `Production order recorded — ${woId}`), resultText);
        logApprovalAudit(session, null, 'production-order', 'buat_wo_produksi', `${woId} ${action.productName} ${action.targetQty} ${action.unit} tercatat di ERP, bahan ${action.ingredientName} dipotong ${required} ${action.ingredientUnit}, stok gudang jadi ${remaining} ${action.ingredientUnit}, setelah Anda setujui.`);
        pushAssistant(session, L(session.lang,
          `Sudah dicatat di ERP: **${woId}** — ${action.productName} ${action.targetQty} ${action.unit}${isCreate ? ' (Tercatat & bahan dipotong)' : ' (Selesai diproduksi)'}. Bahan ${action.ingredientName} dipotong ${required} ${action.ingredientUnit}; stok gudang sekarang ${remaining} ${action.ingredientUnit} — terlihat di tabel stok Permintaan Beli (PR). Lihat barisnya di tabel Produksi Dapur (WO).`,
          `Recorded in the ERP: **${woId}** — ${action.productName} ${action.targetQty} ${action.unit}${isCreate ? ' (Tercatat & bahan dipotong)' : ' (Selesai diproduksi)'}. Ingredient ${action.ingredientName} deducted by ${required} ${action.ingredientUnit}; warehouse stock is now ${remaining} ${action.ingredientUnit} — visible in the Purchase Request (PR) stock table. See its row in the Kitchen Production (WO) table.`), [
          { tool: 'buat_wo_produksi', sql: dbWo ? (isCreate ? SQL.productionOrderInsert : SQL.productionOrderComplete) : undefined, summary: L(session.lang, `${woId} tercatat dan stok ${action.ingredientSku} berkurang ${required} ${action.ingredientUnit}.`, `${woId} recorded and ${action.ingredientSku} stock reduced by ${required} ${action.ingredientUnit}.`), detail: { woId, sku: action.ingredientSku, requiredQty: required, remaining, estCogsTotal: action.estCogsTotal } },
        ]);
      }
    }
  } else if (p.kind === 'erp-sales') {
    const dbSales = resolveSandboxDb(session, null);
    const action = p.salesAction;
    if (!action) {
      pushAssistant(session, L(session.lang, 'Rekonsiliasi POS ini tidak lengkap, jadi tidak ada yang dicatat di ERP.', 'This POS reconciliation is incomplete, so nothing was recorded in the ERP.'));
    } else {
      if (dbSales) {
        try { dbSales.updateSalesRecon(session.id, action.shiftId, action.newStatus); }
        catch { session.erpSalesUpdates[action.shiftId] = { status: action.newStatus, reconciled: true }; }
      } else {
        session.erpSalesUpdates[action.shiftId] = { status: action.newStatus, reconciled: true };
      }
      const isHold = action.newStatus === 'ditahan_cek_kasir';
      const resultText = L(session.lang,
        `${p.text}\n\nHasil: shift ${action.shiftId} (${action.outlet}) direkonsiliasi — status “${action.newStatus}”${isHold ? ' (ditahan untuk cek kasir)' : ' (tutup shift)'}, sudah dicatat di ERP sesi ini.`,
        `${p.text}\n\nResult: shift ${action.shiftId} (${action.outlet}) reconciled — status “${action.newStatus}”${isHold ? ' (held for cashier check)' : ' (shift closed)'}, recorded in this session's ERP.`);
      markArtifact(session, 'sales', L(session.lang, `Rekonsiliasi POS tercatat — ${action.shiftId}`, `POS reconciliation recorded — ${action.shiftId}`), resultText);
      logApprovalAudit(session, null, 'sales-pos', 'rekonsiliasi_pos', `Shift ${action.shiftId} ${action.outlet} direkonsiliasi dengan status ${action.newStatus} setelah Anda setujui.`);
      pushAssistant(session, L(session.lang,
        `Sudah dicatat di ERP: shift **${action.shiftId}** (${action.outlet}) — status “${action.newStatus}”${isHold ? ', ditahan untuk dicek kasirnya dulu' : ', shift ditutup dan beres'}. Lihat barisnya di tabel Penjualan & Kasir (POS) dengan tanda “Sudah dicatat”.`,
        `Recorded in the ERP: shift **${action.shiftId}** (${action.outlet}) — status “${action.newStatus}”${isHold ? ', held for cashier verification first' : ', shift closed and done'}. See its row in the Sales & POS table marked “Sudah dicatat”.`), [
        { tool: 'rekonsiliasi_pos', sql: dbSales ? SQL.salesUpdateRecon : undefined, summary: L(session.lang, `Shift ${action.shiftId} diperbarui ke status ${action.newStatus} dan ditandai sudah direkonsiliasi.`, `Shift ${action.shiftId} updated to status ${action.newStatus} and marked as reconciled.`), detail: { shiftId: action.shiftId, newStatus: action.newStatus, reconciled: true } },
      ]);
    }
  } else if (p.kind === 'erp-budget') {
    const dbBudget = resolveSandboxDb(session, null);
    const action = p.budgetAction;
    if (!action) {
      pushAssistant(session, L(session.lang, 'Geser anggaran ini tidak lengkap, jadi tidak ada yang dicatat di ERP.', 'This budget move is incomplete, so nothing was recorded in the ERP.'));
    } else {
      const rowsNow = budgetsFor(session);
      const sourceNow = rowsNow.find((r) => r.budgetId === action.sourceBudgetId);
      const targetNow = rowsNow.find((r) => r.budgetId === action.targetBudgetId);
      if (!sourceNow || !targetNow) {
        pushAssistant(session, L(session.lang, 'Pos anggaran sumber atau tujuan tidak ditemukan lagi, jadi geser anggaran tidak dicatat di ERP.', 'The source or destination budget line was not found again, so the budget move was not recorded in the ERP.'));
      } else {
        const remainingNow = sourceNow.allocatedIdr - sourceNow.spentIdr;
        if (action.amountIdr > remainingNow) {
          pushAssistant(session, L(session.lang,
            `Geser anggaran ditahan saat dicatat ulang: minta ${formatRupiah(action.amountIdr)} dari ${sourceNow.category}, sisa pos itu sekarang hanya ${formatRupiah(remainingNow)}. Tidak ada alokasi yang berubah di ERP.`,
            `Budget move held on recheck: requested ${formatRupiah(action.amountIdr)} from ${sourceNow.category}, that line's remaining budget is now only ${formatRupiah(remainingNow)}. No allocation changed in the ERP.`));
        } else {
          const sourceAfter = sourceNow.allocatedIdr - action.amountIdr;
          const targetAfter = targetNow.allocatedIdr + action.amountIdr;
          const sourceNote = L(session.lang, `Geser ${formatRupiah(action.amountIdr)} ke ${targetNow.category} — disetujui Anda`, `Moved ${formatRupiah(action.amountIdr)} to ${targetNow.category} — approved by you`);
          const targetNote = L(session.lang, `Terima geser ${formatRupiah(action.amountIdr)} dari ${sourceNow.category} — disetujui Anda`, `Received move of ${formatRupiah(action.amountIdr)} from ${sourceNow.category} — approved by you`);
          if (dbBudget) {
            try {
              dbBudget.updateBudgetAllocation(session.id, sourceNow.budgetId, sourceAfter, sourceNote, nowIso());
              dbBudget.updateBudgetAllocation(session.id, targetNow.budgetId, targetAfter, targetNote, nowIso());
            } catch {
              session.erpBudgetDelta[sourceNow.budgetId] = (session.erpBudgetDelta[sourceNow.budgetId] ?? 0) - action.amountIdr;
              session.erpBudgetDelta[targetNow.budgetId] = (session.erpBudgetDelta[targetNow.budgetId] ?? 0) + action.amountIdr;
              session.erpBudgetNotes[sourceNow.budgetId] = sourceNote;
              session.erpBudgetNotes[targetNow.budgetId] = targetNote;
            }
          } else {
            session.erpBudgetDelta[sourceNow.budgetId] = (session.erpBudgetDelta[sourceNow.budgetId] ?? 0) - action.amountIdr;
            session.erpBudgetDelta[targetNow.budgetId] = (session.erpBudgetDelta[targetNow.budgetId] ?? 0) + action.amountIdr;
            session.erpBudgetNotes[sourceNow.budgetId] = sourceNote;
            session.erpBudgetNotes[targetNow.budgetId] = targetNote;
          }
          const resultText = L(session.lang,
            `${p.text}\n\nHasil: anggaran digeser di ERP — ${sourceNow.category} (${sourceNow.budgetId}) sekarang ${formatRupiah(sourceAfter)}, ${targetNow.category} (${targetNow.budgetId}) sekarang ${formatRupiah(targetAfter)}.`,
            `${p.text}\n\nResult: budget moved in the ERP — ${sourceNow.category} (${sourceNow.budgetId}) is now ${formatRupiah(sourceAfter)}, ${targetNow.category} (${targetNow.budgetId}) is now ${formatRupiah(targetAfter)}.`);
          markArtifact(session, 'budget', L(session.lang, `Geser anggaran tercatat — ${sourceNow.budgetId} ke ${targetNow.budgetId}`, `Budget move recorded — ${sourceNow.budgetId} to ${targetNow.budgetId}`), resultText);
          logApprovalAudit(session, null, 'budget-control', 'relokasi_anggaran', `Anggaran ${formatRupiah(action.amountIdr)} digeser dari ${sourceNow.budgetId} ${sourceNow.category} (${formatRupiah(sourceNow.allocatedIdr)} → ${formatRupiah(sourceAfter)}) ke ${targetNow.budgetId} ${targetNow.category} (${formatRupiah(targetNow.allocatedIdr)} → ${formatRupiah(targetAfter)}) setelah Anda setujui.`);
          pushAssistant(session, L(session.lang,
            `Sudah digeser di ERP: **${formatRupiah(action.amountIdr)}** dari ${sourceNow.category} (${sourceNow.budgetId}: ${formatRupiah(sourceNow.allocatedIdr)} → ${formatRupiah(sourceAfter)}, status ${budgetStatusFor(sourceAfter, sourceNow.spentIdr)}) ke ${targetNow.category} (${targetNow.budgetId}: ${formatRupiah(targetNow.allocatedIdr)} → ${formatRupiah(targetAfter)}, status ${budgetStatusFor(targetAfter, targetNow.spentIdr)}). Lihat barisnya di tabel Anggaran & Realisasi.`,
            `Moved in the ERP: **${formatRupiah(action.amountIdr)}** from ${sourceNow.category} (${sourceNow.budgetId}: ${formatRupiah(sourceNow.allocatedIdr)} → ${formatRupiah(sourceAfter)}, status ${budgetStatusFor(sourceAfter, sourceNow.spentIdr)}) to ${targetNow.category} (${targetNow.budgetId}: ${formatRupiah(targetNow.allocatedIdr)} → ${formatRupiah(targetAfter)}, status ${budgetStatusFor(targetAfter, targetNow.spentIdr)}). See the rows in the Budget & Realization table.`), [
            { tool: 'relokasi_anggaran', sql: dbBudget ? SQL.budgetUpdateAllocated : undefined, summary: L(session.lang, `Alokasi ${sourceNow.budgetId} dan ${targetNow.budgetId} diperbarui sebesar ${formatRupiah(action.amountIdr)}.`, `Allocations of ${sourceNow.budgetId} and ${targetNow.budgetId} updated by ${formatRupiah(action.amountIdr)}.`), detail: { sourceBudgetId: sourceNow.budgetId, targetBudgetId: targetNow.budgetId, amountIdr: action.amountIdr, sourceAllocatedAfter: sourceAfter, targetAllocatedAfter: targetAfter } },
          ]);
        }
      }
    }
  } else if (p.kind === 'erp-asset-depr') {
    const dbAsset = resolveSandboxDb(session, null);
    const action = p.assetAction;
    if (!action) {
      pushAssistant(session, L(session.lang, 'Jurnal penyusutan aset ini tidak lengkap, jadi tidak ada yang dicatat di ERP.', 'This asset depreciation journal is incomplete, so nothing was recorded in the ERP.'));
    } else {
      const unpostedNow = fixedAssetsFor(session).filter((r) => !r.deprPosted);
      if (unpostedNow.length === 0) {
        pushAssistant(session, L(session.lang,
          `Penyusutan aset ${action.periodLabel} sudah diposting — jurnal tidak dibuat ganda dan nilai buku tidak berubah lagi.`,
          `Asset depreciation for ${action.periodLabel} is already posted — the journal is not created twice and book values do not change again.`));
      } else {
        const postedIds = unpostedNow.map((r) => r.assetId);
        const totalDepr = unpostedNow.reduce((acc, r) => acc + r.monthlyDeprIdr, 0);
        if (dbAsset) {
          try { dbAsset.postAssetDepreciation(session.id); }
          catch { for (const id of postedIds) { if (!session.erpAssetPostedIds.includes(id)) session.erpAssetPostedIds.push(id); } }
        } else {
          for (const id of postedIds) { if (!session.erpAssetPostedIds.includes(id)) session.erpAssetPostedIds.push(id); }
        }
        const resultText = L(session.lang,
          `${p.text}\n\nHasil: jurnal penyusutan aset ${action.periodLabel} diposting di ERP — total ${formatRupiah(totalDepr)} untuk ${postedIds.join(', ')}. Debit Beban Penyusutan Aset ${formatRupiah(totalDepr)} / Kredit Akumulasi Penyusutan ${formatRupiah(totalDepr)}.`,
          `${p.text}\n\nResult: the ${action.periodLabel} asset depreciation journal is posted in the ERP — total ${formatRupiah(totalDepr)} for ${postedIds.join(', ')}. Debit Depreciation Expense ${formatRupiah(totalDepr)} / Credit Accumulated Depreciation ${formatRupiah(totalDepr)}.`);
        markArtifact(session, 'asset', L(session.lang, `Jurnal penyusutan aset tercatat — ${action.periodLabel}`, `Asset depreciation journal recorded — ${action.periodLabel}`), resultText);
        logApprovalAudit(session, null, 'fixed-assets', 'jurnal_penyusutan_aset', `Jurnal penyusutan aset ${action.periodLabel} sebesar ${formatRupiah(totalDepr)} untuk ${postedIds.join(', ')} diposting setelah Anda setujui.`);
        pushAssistant(session, L(session.lang,
          `Sudah diposting di ERP: jurnal penyusutan aset **${action.periodLabel}** sebesar **${formatRupiah(totalDepr)}** untuk ${postedIds.length} aset (${postedIds.join(', ')}) — Debit Beban Penyusutan Aset ${formatRupiah(totalDepr)} / Kredit Akumulasi Penyusutan ${formatRupiah(totalDepr)}. Nilai buku tiap aset berkurang sebesar penyusutan bulan ini; lihat tandanya “Sudah dicatat” di tabel Aset Tetap.`,
          `Posted in the ERP: the **${action.periodLabel}** asset depreciation journal of **${formatRupiah(totalDepr)}** for ${postedIds.length} assets (${postedIds.join(', ')}) — Debit Depreciation Expense ${formatRupiah(totalDepr)} / Credit Accumulated Depreciation ${formatRupiah(totalDepr)}. Each asset's book value decreased by this month's depreciation; see the “Sudah dicatat” mark in the Fixed Assets table.`), [
          { tool: 'jurnal_penyusutan_aset', sql: dbAsset ? SQL.fixedAssetPostDepr : undefined, summary: L(session.lang, `${postedIds.length} aset ditandai sudah diposting untuk ${action.periodLabel}, total ${formatRupiah(totalDepr)}.`, `${postedIds.length} assets marked as posted for ${action.periodLabel}, total ${formatRupiah(totalDepr)}.`), detail: { assetIds: postedIds, totalDeprIdr: totalDepr, periodLabel: action.periodLabel } },
        ]);
      }
    }
  }
  finalizeRecommendations(session);
  return { ok: true, status: 200, message: 'Disetujui.' };
}

const csvCell = (v: string | number): string => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function buildChatArtifact(session: ChatSession, kind: string, format: 'md' | 'csv' = 'md'): string {
  if (format === 'csv' && kind === 'pr') {
    const rows = purchaseRequestsFor(session);
    const head = 'pr_id,requester,outlet,item_name,sku,qty,unit,unit_price,est_total,vendor,status,approval_level,note,is_new';
    const lines = rows.map((r) => [r.prId, r.requester, r.outlet, r.itemName, r.sku, r.qty, r.unit, r.unitPrice, r.estTotal, r.vendor, r.status, r.approvalLevel, r.note, r.isNew ? 1 : 0].map(csvCell).join(','));
    return [head, ...lines].join('\n') + '\n';
  }
  if (format === 'csv' && kind === 'gr') {
    const rows = goodsReceiptsFor(session);
    const head = 'doc_id,doc_type,ref_po,counterparty,item_name,sku,ordered_qty,received_qty,unit,status,note,is_new';
    const lines = rows.map((r) => [r.docId, r.docType, r.refPo, r.counterparty, r.itemName, r.sku, r.orderedQty, r.receivedQty, r.unit, r.status, r.note, r.isNew ? 1 : 0].map(csvCell).join(','));
    return [head, ...lines].join('\n') + '\n';
  }
  if (format === 'csv' && kind === 'wo') {
    const rows = productionOrdersFor(session);
    const head = 'wo_id,product_name,target_qty,unit,ingredient_sku,ingredient_name,ingredient_per_unit,ingredient_unit,required_qty,est_cogs_total,outlet,status,note,is_new';
    const lines = rows.map((r) => [r.woId, r.productName, r.targetQty, r.unit, r.ingredientSku, r.ingredientName, r.ingredientPerUnit, r.ingredientUnit, Math.round(r.targetQty * r.ingredientPerUnit * 100) / 100, r.estCogsTotal, r.outlet, r.status, r.note, r.isNew ? 1 : 0].map(csvCell).join(','));
    return [head, ...lines].join('\n') + '\n';
  }
  if (format === 'csv' && kind === 'sales') {
    const rows = salesFor(session);
    const head = 'shift_id,shift_date,outlet,pos_total,cash_expected,cash_actual,qris_total,void_count,void_idr,variance_idr,status,note,reconciled';
    const lines = rows.map((r) => [r.shiftId, r.shiftDate, r.outlet, r.posTotal, r.cashExpected, r.cashActual, r.qrisTotal, r.voidCount, r.voidIdr, r.varianceIdr, r.status, r.note, r.reconciled ? 1 : 0].map(csvCell).join(','));
    return [head, ...lines].join('\n') + '\n';
  }
  if (format === 'csv' && kind === 'budget') {
    const rows = budgetsFor(session);
    const head = 'budget_id,department,category,period_label,allocated_idr,spent_idr,remaining_idr,status,last_transfer_note';
    const lines = rows.map((r) => [r.budgetId, r.department, r.category, r.periodLabel, r.allocatedIdr, r.spentIdr, r.allocatedIdr - r.spentIdr, r.status, r.lastTransferNote].map(csvCell).join(','));
    return [head, ...lines].join('\n') + '\n';
  }
  if (format === 'csv' && kind === 'asset') {
    const rows = fixedAssetsFor(session);
    const head = 'asset_id,asset_name,location,acquire_date,cost_idr,useful_life_months,monthly_depr_idr,book_value_idr,maintenance_due,depr_posted,status';
    const lines = rows.map((r) => [r.assetId, r.assetName, r.location, r.acquireDate, r.costIdr, r.usefulLifeMonths, r.monthlyDeprIdr, r.bookValueIdr, r.maintenanceDue ? 1 : 0, r.deprPosted ? 1 : 0, r.status].map(csvCell).join(','));
    return [head, ...lines].join('\n') + '\n';
  }
  // Berkas unduhan berisi teks siap pakai saja; label simulasi tetap tampil di UI.
  const body = session.artifactTexts[kind] ?? '';
  const extra = kind === 'salon'
    ? `\n${session.salonBookings.map((b) => `- ${b.bookingId} · ${b.slotLabel} · ${b.staff} · ${b.customer} · ${b.service}`).join('\n')}`
    : kind === 'toko'
      ? `\n${session.tokoTickets.map((t) => `- ${t.ticketId} · #${t.orderId}`).join('\n')}`
      : '';
  return `${body}${extra ? `\n${extra}` : ''}\n`;
}

// A pending decision or a clarification belongs to the job that requested it.
function focusCase(session: ChatSession, context: ChatContext): void {
  if (context === session.activeContext) return;
  const { pendingApproval, suggestionsManual, suggestions, recommendations, lastArtifact } = session;
  session.paused.set(session.activeContext, { pendingApproval, suggestionsManual, suggestions, recommendations, lastArtifact });
  const saved = session.paused.get(context);
  session.paused.delete(context);
  session.activeContext = context;
  session.pendingApproval = saved?.pendingApproval ?? null;
  session.lastArtifact = saved?.lastArtifact ?? null;
  session.suggestionsManual = saved?.suggestionsManual ?? false;
  session.suggestions = saved?.suggestions ?? [];
  session.recommendations = saved?.recommendations ?? [];
  session.offeredActions.clear();
}

export function setChatContext(session: ChatSession, context: string): boolean {
  if (context !== 'all' && !CASE_IDS.includes(context as CaseId)) return false;
  focusCase(session, context as ChatContext);
  finalizeRecommendations(session);
  return true;
}

/** Hitung ulang status usulan dari katalog sesi aktual; mengembalikan jejak tool cari_katalog. */
function refreshDraft(session: ChatSession, store: Store): ChatTraceStep[] {
  const draft = session.draftProduct;
  if (!draft) return [];
  const trace: ChatTraceStep[] = [];
  const dup = findDuplicate(session.catalog, draft.nama);
  draft.duplicateOf = dup ? { id: dup.id, nama: dup.nama, harga: dup.harga, minOrder: dup.minOrder, satuan: dup.satuan } : null;
  let searchCount = session.catalog.length;
  try {
    const res = callReadTool(store, sessionDataset(session), 'cari_katalog', { query: draft.nama }, session);
    const items = (res.items as Array<{ name?: string }>) ?? [];
    searchCount = items.length;
    const similarNames = items.map((it) => it.name).filter(Boolean).slice(0, 2).join(', ');
    const summaryId = dup
      ? `Mencari “${trunc(draft.nama, 40)}” di katalog (${session.catalog.length} menu): ditemukan duplikat persis “${dup.nama}”.`
      : items.length > 0
        ? `Mencari “${trunc(draft.nama, 40)}” di katalog (${session.catalog.length} menu): belum ada duplikat persis (hanya menu mirip: ${similarNames}).`
        : `Mencari “${trunc(draft.nama, 40)}” di katalog (${session.catalog.length} menu): belum ada di katalog.`;
    const summaryEn = dup
      ? `Searching “${trunc(draft.nama, 40)}” in catalog (${session.catalog.length} items): exact duplicate found “${dup.nama}”.`
      : items.length > 0
        ? `Searching “${trunc(draft.nama, 40)}” in catalog (${session.catalog.length} items): no exact duplicate (similar only: ${similarNames}).`
        : `Searching “${trunc(draft.nama, 40)}” in catalog (${session.catalog.length} items): not in catalog yet.`;
    trace.push({
      tool: 'cari_katalog',
      sql: resolveSandboxDb(session, store) ? SQL.catalogSearch : undefined,
      summary: L(session.lang, summaryId, summaryEn),
      detail: res,
    });
  } catch {
    trace.push({ tool: 'cari_katalog', summary: L(session.lang, 'Pencarian katalog gagal dibaca.', 'Catalog search could not be read.') });
  }
  draft.missing = [];
  if (draft.harga === null) draft.missing.push('harga');
  if (draft.minOrder === null) draft.missing.push('minOrder');
  draft.checks = [
    L(session.lang, `${session.catalog.length} menu di katalog sesi diperiksa; pencarian nama menemukan ${searchCount} hasil.`, `${session.catalog.length} items in the session catalog checked; name search found ${searchCount} result(s).`),
    dup
      ? L(session.lang, `Nama sudah dipakai: “${dup.nama}” (${formatRupiah(dup.harga)}, minimal ${dup.minOrder} ${dup.satuan}). Menu ini belum dibuat.`, `Name already in use: “${dup.nama}” (${formatRupiah(dup.harga)}, minimum ${dup.minOrder} ${dup.satuan}). This item was not created.`)
      : L(session.lang, 'Tidak ada nama yang sama di katalog sesi ini.', 'No identical name exists in this session catalog.'),
    draft.harga !== null
      ? L(session.lang, `Harga tercatat ${formatRupiah(draft.harga)} per ${draft.satuan}.`, `Price recorded at ${formatRupiah(draft.harga)} per ${draft.satuan}.`)
      : L(session.lang, 'Harga belum tercatat.', 'Price is not recorded yet.'),
    draft.minOrder !== null
      ? L(session.lang, `Minimum pesanan ${draft.minOrder} ${draft.satuan}.`, `Minimum order ${draft.minOrder} ${draft.satuan}.`)
      : L(session.lang, 'Minimum pesanan belum tercatat.', 'Minimum order is not recorded yet.'),
    L(session.lang, `Kategori “${draft.kategori}” dan satuan “${draft.satuan}” adalah saran — periksa atau ubah sebelum simpan.`, `Category “${draft.kategori}” and unit “${draft.satuan}” are suggestions — review or change them before saving.`),
  ];
  draft.status = draft.missing.length === 0 && !dup ? 'ready' : 'collecting';
  return trace;
}

function newDraft(nama: string): ProductDraft {
  return {
    id: `usulan-${randomUUID()}`,
    version: 1,
    nama,
    harga: null,
    minOrder: null,
    satuan: 'kotak',
    kategori: suggestKategori(nama),
    deskripsi: '',
    status: 'collecting',
    missing: ['harga', 'minOrder'],
    duplicateOf: null,
    checks: [],
  };
}

function bumpDraft(draft: ProductDraft): void {
  draft.version += 1;
}

export interface SaveMenuArgs {
  sessionId: string;
  draftId: string;
  version: number;
  approvalToken: string;
  nama: string;
  harga: number;
  minOrder: number;
  satuan: string;
  kategori: string;
  deskripsi: string;
}

/**
 * Tool tulis katalog sesi. Satu-satunya jalan menulis menu baru.
 * Menolak tanpa approval token server yang sah dan terikat
 * (sessionId + draftId + version), menolak usulan basi/ganda/duplikat,
 * lalu memverifikasi dengan membaca ulang katalog lewat cari_katalog.
 */
export function simpanMenuTool(reg: ChatSessions, store: Store, args: SaveMenuArgs): Record<string, unknown> {
  const session = reg.get(args.sessionId);
  if (!session) throw new Error('Sesi katalog tidak ditemukan atau sudah kedaluwarsa.');
  const draft = session.draftProduct;
  if (!draft || draft.id !== args.draftId || draft.version !== args.version) {
    throw new Error('Usulan basi atau sudah diputuskan: draftId/version tidak cocok dengan usulan aktif sesi ini. Tidak ada yang ditulis.');
  }
  if (!reg.consumeGrant(args.approvalToken, args.sessionId, args.draftId, args.version)) {
    throw new Error('approval_required: simpan_menu_katalog wajib approval tombol Simpan dari pemilik sesi yang terikat pada usulan ini. Panggilan tanpa token yang sah ditolak dan tidak menulis apa pun.');
  }
  const dup = findDuplicate(session.catalog, args.nama);
  if (dup) throw new Error(`Nama “${args.nama}” sudah ada di katalog sesi (“${dup.nama}”). Tidak ada duplikat yang ditulis.`);
  if (session.catalog.length >= 15 + MAX_NEW_PRODUCTS) throw new Error('Katalog sesi demo sudah penuh untuk sesi ini.');
  const baseId = slugify(args.nama);
  let id = baseId;
  let suffix = 2;
  while (session.catalog.some((c) => c.id === id)) {
    id = `${baseId}-${suffix}`;
    suffix += 1;
  }
  const item: SessionCatalogItem = {
    id,
    nama: args.nama,
    harga: args.harga,
    minOrder: args.minOrder,
    satuan: args.satuan,
    kategori: args.kategori || suggestKategori(args.nama),
    deskripsi: args.deskripsi,
    isNew: true,
  };
  const db = resolveSandboxDb(session, store) ?? reg.sandboxDb;
  if (db) {
    // Tulis hanya di sini: grant approval tombol Simpan sudah terverifikasi di atas.
    db.insertCatalogItem(session.id, item);
  }
  session.catalog.push(item);
  // Verifikasi baca-ulang dari katalog sesi (bukan dari args).
  const verify = callReadTool(store, sessionDataset(session), 'cari_katalog', { query: item.nama }, session);
  const found = ((verify.items as Array<Record<string, unknown>>) ?? []).find((i) => i.id === item.id);
  if (!found) {
    session.catalog = session.catalog.filter((c) => c.id !== item.id);
    if (db) {
      try { db.deleteCatalogItem(session.id, item.id); } catch { /* rollback memori tetap berlaku */ }
    }
    throw new Error('Verifikasi gagal: produk baru tidak ditemukan saat katalog dibaca ulang. Produk dibatalkan dari katalog sesi.');
  }
  session.draftProduct = null;
  session.lastCreatedId = item.id;
  logApprovalAudit(session, store, 'chat-katering', 'simpan_menu_katalog', `Menu baru "${item.nama}" disimpan ke katalog sesi ini setelah Anda tekan Simpan.`);
  return {
    saved: true,
    item: { ...item },
    catalogCount: session.catalog.length,
    verified: { id: found.id, name: found.name, priceIdr: found.priceIdr, minQty: found.minQty, unit: found.unit },
  };
}

/** Baris stok paling membatasi (rasio tersedia/butuh terendah) untuk ringkasan 1 baris. */
function limitingStockRow(rows: StockNeed[]): StockNeed | null {
  let best: StockNeed | null = null;
  let bestRatio = Infinity;
  for (const r of rows) {
    const ratio = r.available === null ? -1 : r.required > 0 ? r.available / r.required : Infinity;
    if (ratio < bestRatio) { bestRatio = ratio; best = r; }
  }
  return best;
}

function buildWaText(q: QuoteDraft, lang: Lang, satuan: string): string {
  const day = locDay(lang, q.day);
  const unit = unitWord(lang, satuan);
  if (q.status === 'ready' || q.status === 'approved') {
    return lang === 'id'
      ? `Halo, ini rincian harga Dapur Nusantara untuk ${day}:\n${q.qty} ${unit} ${q.nama} × ${formatRupiah(q.harga)} per ${unit}\nTotal ${formatRupiah(q.total)}\nJumlah dan harinya sudah sesuai? Silakan balas di chat ini.`
      : `Hello, here is the price breakdown from Dapur Nusantara for ${day}:\n${q.qty} ${unit} of ${q.nama} × ${formatRupiah(q.harga)} each\nTotal ${formatRupiah(q.total)}\nDo the quantity and day work for you? Please reply in this chat.`;
  }
  // Usulan untuk ditinjau owner: menawarkan pilihan, bukan mengubah pesanan diam-diam.
  const options: string[] = [];
  if (!q.meetsMinimum && q.minQtyStockOk && q.remaining >= q.minOrder) {
    options.push(lang === 'id'
      ? `1) Naikkan ke ${q.minOrder} ${unit} ${q.nama} — total ${formatRupiah(q.harga * q.minOrder)}`
      : `1) Increase to ${q.minOrder} ${unit} of ${q.nama} — total ${formatRupiah(q.harga * q.minOrder)}`);
  }
  if (q.altItemId && q.altNama && q.altTotal !== null) {
    options.push(lang === 'id'
      ? `${options.length + 1}) Tetap ${q.qty} ${unit} dengan ${q.altNama} — total ${formatRupiah(q.altTotal)}`
      : `${options.length + 1}) Stay at ${q.qty} ${unit} with ${q.altNama} — total ${formatRupiah(q.altTotal)}`);
  }
  if (!q.fits && q.alternatives.length) {
    const days = q.alternatives.map((a) => locDay(lang, a.day)).join(', ');
    options.push(lang === 'id' ? `${options.length + 1}) Pindah hari: ${days}` : `${options.length + 1}) Move to another day: ${days}`);
  }
  // Total permintaan sengaja tidak ditulis sebagai total: jumlah di bawah minimum
  // bukan harga yang disetujui. Yang ditawarkan hanya opsi yang benar-benar valid.
  return lang === 'id'
    ? `Halo, ini rincian harga Dapur Nusantara untuk ${day}:\nAnda minta ${q.qty} ${unit} ${q.nama} (${formatRupiah(q.harga)} per ${unit}) untuk ${day}, tapi jumlah itu belum bisa dipesan dengan menu ini${!q.meetsMinimum ? ` (minimum ${q.minOrder} ${unit})` : ''}${!q.stockOk ? ' karena stok bahan di data kami kurang' : ''}${!q.fits ? ' karena dapur hari itu sudah penuh' : ''}.\n${options.length ? `Pilihannya:\n${options.join('\n')}\nSilakan balas pilihan Anda, belum ada pesanan yang kami buat.` : 'Kami cek dulu pilihan yang tersedia, lalu kabari Anda. Belum ada pesanan yang kami buat.'}`
    : `Hello, here is the price breakdown from Dapur Nusantara for ${day}:\nYou asked for ${q.qty} ${unit} of ${q.nama} (${formatRupiah(q.harga)} each) for ${day}, but that quantity cannot be ordered with this menu yet${!q.meetsMinimum ? ` (minimum ${q.minOrder} ${unit})` : ''}${!q.stockOk ? ' because our ingredient stock is short' : ''}${!q.fits ? ' because the kitchen is full that day' : ''}.\n${options.length ? `Your options:\n${options.join('\n')}\nPlease reply with your choice. We have not placed any order yet.` : 'We will check the available options and let you know. We have not placed any order yet.'}`;
}

/** Harga opsi yang benar-benar valid dari rincian ini (untuk pesan approve & unduhan). */
export function validOptionPrices(q: QuoteDraft, lang: Lang, satuan: string): string[] {
  const unit = unitWord(lang, satuan);
  const out: string[] = [];
  if (q.meetsMinimum && q.fits && q.stockOk && !q.stockUnknown) {
    out.push(lang === 'id'
      ? `${q.qty} ${unit} ${q.nama} — ${formatRupiah(q.total)}`
      : `${q.qty} ${unit} of ${q.nama} — ${formatRupiah(q.total)}`);
    return out;
  }
  if (!q.meetsMinimum && q.minQtyStockOk && q.remaining >= q.minOrder) {
    out.push(lang === 'id'
      ? `naik ke ${q.minOrder} ${unit} ${q.nama} — ${formatRupiah(q.harga * q.minOrder)}`
      : `increase to ${q.minOrder} ${unit} of ${q.nama} — ${formatRupiah(q.harga * q.minOrder)}`);
  }
  if (q.altNama && q.altTotal !== null) {
    out.push(lang === 'id'
      ? `tetap ${q.qty} ${unit} ${q.altNama} — ${formatRupiah(q.altTotal)}`
      : `stay at ${q.qty} ${unit} with ${q.altNama} — ${formatRupiah(q.altTotal)}`);
  }
  if (!q.fits && q.alternatives.length) {
    out.push(lang === 'id'
      ? `pindah hari ke ${q.alternatives.map((a) => locDay(lang, a.day)).join(', ')} (kapasitas dicek ulang)`
      : `move to ${q.alternatives.map((a) => locDay(lang, a.day)).join(', ')} (capacity rechecked)`);
  }
  return out;
}

export function quoteWaLink(q: QuoteDraft): string {
  return `https://wa.me/?text=${encodeURIComponent(q.waText)}`;
}

export function buildQuoteDownload(session: ChatSession, kind: 'md' | 'csv'): string {
  const q = session.quote;
  if (!q) throw new Error('Belum ada rincian harga.');
  const lang = session.lang;
  if (kind === 'csv') {
    const cell = (v: string) => (/[\",\n]/.test(v) ? `\"${v.replaceAll('\"', '\"\"')}\"` : v);
    const rows = [
      ['produk', 'harga_satuan', 'qty', 'hari', 'total', 'sisa_kapasitas_hari', 'minimum', 'status'],
      [q.nama, String(q.harga), String(q.qty), q.day, String(q.total), `${q.remaining}`, `${q.minOrder}`, q.status],
    ];
    return `\uFEFF${rows.map((r) => r.map(cell).join(',')).join('\n')}\n`;
  }
  const lines = [
    `# ${lang === 'id' ? 'Rincian harga Dapur Nusantara' : 'Dapur Nusantara price breakdown'}`,
    '',
    `- ${lang === 'id' ? 'Menu' : 'Item'}: ${q.nama}`,
    `- ${lang === 'id' ? 'Harga satuan' : 'Unit price'}: ${formatRupiah(q.harga)}`,
    `- ${lang === 'id' ? 'Jumlah' : 'Quantity'}: ${q.qty} ${unitWord(lang, session.catalog.find(item => item.id === q.itemId)?.satuan ?? 'kotak')}`,
    `- ${lang === 'id' ? 'Hari' : 'Day'}: ${locDay(lang, q.day)} (${lang === 'id' ? 'sisa dapur' : 'kitchen capacity left'} ${q.remaining} ${lang === 'id' ? 'kotak' : 'boxes'} dari ${q.capacity})`,
    `- Minimum: ${q.minOrder}`,
    ...(!q.meetsMinimum && q.status === 'approved'
      ? [`- ${lang === 'id' ? 'Harga opsi yang ditawarkan dalam usulan ini' : 'Option prices offered in this draft'}: ${validOptionPrices(q, lang, session.catalog.find(item => item.id === q.itemId)?.satuan ?? 'kotak').join('; ') || '-'}`, `- ${lang === 'id' ? 'Catatan' : 'Note'}: ${lang === 'id' ? 'jumlah permintaan awal di bawah minimum, jadi total permintaan itu bukan total yang disetujui' : 'the initial requested quantity is below the minimum, so its total is not an approved total'}`]
      : [`- Total: ${formatRupiah(q.total)} (${formatRupiah(q.harga)} × ${q.qty})`]),
    `- ${lang === 'id' ? 'Stok bahan (data demo)' : 'Ingredient stock (demo data)'}: ${q.stockRows.map((r) => `${r.label} ${r.available ?? '-'} ${r.unit}`).join('; ') || '-'}`,
    '',
    lang === 'id' ? 'Usulan WhatsApp:' : 'WhatsApp proposal:',
    q.waText,
    quoteWaLink(q),
  ];
  return `${lines.join('\n')}\n`;
}

function pushAssistant(session: ChatSession, text: string, trace?: ChatTraceStep[]): ChatMessage {
  const previous = session.messages.at(-1);
  if (previous?.role === 'user') previous.context = session.activeContext;
  const msg: ChatMessage = {
    id: randomUUID(),
    context: session.activeContext,
    role: 'assistant',
    text,
    ts: nowIso(),
    ...(trace && trace.length ? { trace } : {}),
  };
  session.messages.push(msg);
  if (session.messages.length > MAX_MESSAGES) {
    session.messages = session.messages.slice(-MAX_MESSAGES);
  }
  return msg;
}

function unitWord(lang: Lang, satuan: string): string {
  if (lang === 'id') return satuan;
  const map: Record<string, string> = { kotak: 'boxes', box: 'boxes', porsi: 'portions', paket: 'packages', pax: 'pax', cup: 'cups', orang: 'people' };
  return map[satuan] ?? satuan;
}

function helpText(lang: Lang): string {
  return lang === 'id'
    ? 'Saya belum paham maksudnya. Coba tulis seperti contoh ini:\n• Paket belum sampai: “Kak, paket #842 belum sampai. Bisa dicek?”\n• Salon: “Kak, Sabtu 10.00 bisa potong rambut dengan Rani?”\n• Katering: “Kak, Selasa bisa pesan 20 nasi kotak rendang? Berapa totalnya?”\n• Tagihan pemasok: “Cek tagihan beras, bandingkan dengan pesanan dan bukti terima barang”\n• Ulasan: “Lihat ulasan Tebet”\n• Staf: “Kalau cuti sakit 1 hari, perlu surat dokter?”\nAtau ketuk contoh di bawah — saya yang mengecek datanya dan menyiapkan usulan jawaban.'
    : 'I could not catch that. Write it like one of these examples:\n• Parcel has not arrived: “Hi, parcel #842 has not arrived. Can you check?”\n• Salon: “Hi, can I book a haircut with Rani on Saturday at 10.00?”\n• Catering: “Hi, can I order 20 rendang rice boxes for Tuesday? How much in total?”\n• Supplier invoice: “Cocokkan tagihan beras dengan PO dan bukti terima”\n• Reviews: “Lihat ulasan Tebet”\n• Staff: “Kalau cuti sakit 1 hari, perlu surat dokter?”\nOr tap a recommendation below — I will check the data and prepare the proposal.';
}

function quoteSuggestions(_lang: Lang, _q: QuoteDraft): string[] {
  // Perbaikan penawaran sekarang lewat tombol pada kartu (cek server ulang),
  // bukan chip perintah yang tampil sebagai pesan pengguna di riwayat.
  return [];
}

/** Satu penjelasan singkat per hasil hitung; dipakai jalur chat dan tombol revisi. */
function quoteAssistantText(session: ChatSession, quote: QuoteDraft, item: SessionCatalogItem): string {
  const unit = unitWord(session.lang, item.satuan);
  const day = locDay(session.lang, quote.day);
  const limit = limitingStockRow(quote.stockRows);
  const stockLine = limit
    ? L(session.lang,
      `Stok bahan paling terbatas: ${limit.label} tersedia ${limit.available ?? '-'} ${limit.unit}, butuh ${limit.required} untuk ${quote.qty} ${unit} — ${limit.enough ? 'cukup' : 'kurang'}.`,
      `Tightest ingredient: ${limit.label} — ${limit.available ?? '-'} ${limit.unit} available, ${limit.required} needed for ${quote.qty} ${unit} — ${limit.enough ? 'enough' : 'short'}.`)
    : '';
  if (quote.status === 'ready') {
    return L(session.lang,
      `Saya cek tiga hal: stok bahan di data contoh, minimum menu, dan sisa dapur ${day}.\n• Menu: ${quote.nama} — ${formatRupiah(quote.harga)} per ${unit}, minimum ${quote.minOrder} ${unit}; pelanggan minta ${quote.qty} ${unit} untuk ${day} (total ${formatRupiah(quote.total)})\n• Sisa dapur ${day}: ${quote.remaining} dari ${quote.capacity} kotak\n• ${stockLine}\nSemua cukup. Kartu rincian harga di bawah siap Anda setujui sekali — persetujuan itu hanya memfinalkan usulan pesan WhatsApp, bukan pesanan jadi dan belum terkirim.`,
      `I checked three things: ingredient stock in the demo database, the menu minimum, and remaining ${day} kitchen capacity.\n• Item: ${quote.nama} — ${formatRupiah(quote.harga)} each, minimum ${quote.minOrder} ${unit}; the customer asked for ${quote.qty} ${unit} for ${day} (total ${formatRupiah(quote.total)})\n• ${day} kitchen capacity left: ${quote.remaining} of ${quote.capacity} boxes\n• ${stockLine}\nEverything is enough. The price breakdown card below is ready for your single approval — approval only finalizes the WhatsApp proposal; it is not a confirmed order and nothing is sent yet.`);
  }
  const problems: string[] = [];
  if (!quote.meetsMinimum) problems.push(L(session.lang, `${quote.qty} ${unit} masih di bawah minimum menu ini ${quote.minOrder} ${unit}`, `${quote.qty} ${unit} is still below this menu's minimum of ${quote.minOrder} ${unit}`));
  if (!quote.fits) problems.push(L(session.lang, `sisa dapur ${day} tinggal ${quote.remaining} kotak`, `${day} kitchen capacity left is only ${quote.remaining} boxes`));
  if (!quote.stockOk) problems.push(L(session.lang, `stok bahan kurang${quote.stockUnknown ? ' (ada bahan yang tidak terbaca di data contoh)' : ''}`, `ingredient stock is short${quote.stockUnknown ? ' (some ingredients could not be read in the demo database)' : ''}`));
  const options: string[] = [];
  if (!quote.meetsMinimum && quote.minQtyStockOk && quote.remaining >= quote.minOrder) {
    options.push(L(session.lang, `naikkan ke ${quote.minOrder} ${unit} — total ${formatRupiah(quote.harga * quote.minOrder)} bila pelanggan setuju`, `increase to ${quote.minOrder} ${unit} — total ${formatRupiah(quote.harga * quote.minOrder)} if the customer agrees`));
  }
  if (quote.altNama && quote.altTotal !== null) {
    options.push(L(session.lang, `tetap ${quote.qty} ${unit} dengan ${quote.altNama} — total ${formatRupiah(quote.altTotal)}`, `stay at ${quote.qty} ${unit} with ${quote.altNama} — total ${formatRupiah(quote.altTotal)}`));
  }
  if (!quote.fits && quote.alternatives.length) {
    options.push(L(session.lang, `pindah ke hari yang muat: ${quote.alternatives.map((a) => locDay(session.lang, a.day)).join(', ')}`, `move to a day that fits: ${quote.alternatives.map((a) => locDay(session.lang, a.day)).join(', ')}`));
  }
  return L(session.lang,
    `Saya cek stok bahan di data contoh, minimum menu, dan sisa dapur ${day}:\n• ${quote.nama} — ${formatRupiah(quote.harga)} per ${unit}, minimum ${quote.minOrder} ${unit}; pelanggan minta ${quote.qty} ${unit} untuk ${day} (total ${formatRupiah(quote.total)})\n• ${stockLine}\nBelum bisa dipesan apa adanya karena ${problems.join('; ')}.\n${options.length ? `Pilihannya untuk pelanggan: ${options.join('; ')}. Usulan balasan di kartu sudah berisi pilihan itu — Anda cukup setujui sekali untuk memfinalkan usulannya, atau ubah jumlah/menu dulu di kartu. Belum ada pesanan yang dibuat dan belum ada yang terkirim.` : 'Belum ada pilihan jumlah/menu lain yang memenuhi minimum, kapasitas, dan stok. Gunakan “Tanya pelanggan dulu” di kartu untuk menyiapkan pesan klarifikasi.'}`,
    `I checked ingredient stock in the demo database, the menu minimum, and remaining ${day} kitchen capacity:\n• ${quote.nama} — ${formatRupiah(quote.harga)} each, minimum ${quote.minOrder} ${unit}; the customer asked for ${quote.qty} ${unit} for ${day} (total ${formatRupiah(quote.total)})\n• ${stockLine}\nIt cannot be ordered as-is because ${problems.join('; ')}.\n${options.length ? `Options for the customer: ${options.join('; ')}. The proposed reply on the card already offers those options — approve once to finalize the proposal, or change the quantity/menu on the card first. No order was created and nothing was sent.` : 'No other quantity/menu option currently meets the minimum, capacity, and stock. Use “Ask the customer first” on the card to prepare a clarification message.'}`);
}

/** Menu katalog lain yang sejenis (berbagi kata lauk) dan lolos minimum+kapasitas+stok pada qty yang sama. */
function findAltMenu(
  session: ChatSession,
  store: Store,
  current: SessionCatalogItem,
  qty: number,
  day: string,
): SessionCatalogItem | null {
  const generic = new Set(['paket', 'nasi', 'kotak', 'box', 'mini', 'dan']);
  const wanted = tokenSet(current.nama);
  const prod = session.production[day];
  const remaining = prod ? prod.capacity - prod.booked : 0;
  if (remaining < qty) return null;
  const candidates = session.catalog
    .filter((c) => c.id !== current.id && c.satuan === current.satuan && c.minOrder <= qty)
    .filter((c) => {
      const tokens = tokenSet(c.nama);
      return [...wanted].some((t) => t.length >= 4 && !generic.has(t) && tokens.has(t));
    })
    .filter((c) => cekStokBahan(store, c.id, qty).enough)
    .sort((a, b) => a.harga - b.harga || a.nama.localeCompare(b.nama));
  return candidates[0] ?? null;
}

function buildQuote(session: ChatSession, store: Store, item: SessionCatalogItem, qty: number, day: string): { quote: QuoteDraft; trace: ChatTraceStep[] } {
  const trace: ChatTraceStep[] = [];
  const db = resolveSandboxDb(session, store);
  const hitung = callReadTool(store, sessionDataset(session), 'hitung_penawaran', { itemId: item.id, qty }, session);
  trace.push({
    tool: 'hitung_penawaran',
    sql: db ? SQL.catalogById : undefined,
    summary: L(session.lang, `Menghitung ${qty} × ${item.nama} dari harga katalog sesi ${formatRupiah(item.harga)}${hitung.meetsMinimum ? '' : ` — belum memenuhi minimum ${item.minOrder} ${unitWord(session.lang, item.satuan)}`}.`, `Computing ${qty} × ${item.nama} from the session catalog price ${formatRupiah(item.harga)}${hitung.meetsMinimum ? '' : ` — below the minimum of ${item.minOrder} ${unitWord(session.lang, item.satuan)}`}.`),
    detail: hitung,
  });
  const ds = sessionDataset(session);
  const prod = ds.kind === 'katering' ? productionForDay(ds, day) : null;
  if (!prod) throw new Error(`Hari “${day}” tidak ada di data produksi.`);
  const slot = callReadTool(store, ds, 'cek_slot_produksi', { day }, session);
  trace.push({
    tool: 'cek_slot_produksi',
    sql: db ? SQL.productionByDay : undefined,
    summary: L(session.lang, `Kapasitas ${prod.day}: sisa ${prod.remaining} kotak dari ${prod.capacity} (terisi ${prod.booked}).`, `${locDay('en', prod.day)} capacity: ${prod.remaining} boxes left out of ${prod.capacity} (${prod.booked} booked).`),
    detail: slot,
  });
  const stock = callReadTool(store, ds, 'cek_stok_bahan', { itemId: item.id, qty }, session) as unknown as {
    enough: boolean; unknown: boolean;
    rows: Array<{ bahan: string; tersedia: number | null; butuh: number; satuan: string; cukup: boolean }>;
  };
  const stockRows: StockNeed[] = (stock.rows ?? []).map((r) => ({
    stockId: r.bahan, label: r.bahan, unit: r.satuan, perUnit: qty ? r.butuh / qty : 0,
    required: r.butuh, available: r.tersedia, enough: r.cukup,
  }));
  const limitRow = limitingStockRow(stockRows);
  trace.push({
    tool: 'cek_stok_bahan',
    sql: db ? SQL.stockBySession : undefined,
    summary: L(
      session.lang,
      `Stok bahan di data contoh untuk ${qty} ${unitWord(session.lang, item.satuan)} ${item.nama}: ${stockRows.map((r) => `${r.label} tersedia ${r.available ?? '-'} ${r.unit} (butuh ${r.required})`).join('; ')} — ${stock.enough ? 'cukup' : 'kurang'}.`,
      `Ingredient stock in the demo database for ${qty} ${unitWord(session.lang, item.satuan)} of ${item.nama}: ${stockRows.map((r) => `${r.label} ${r.available ?? '-'} ${r.unit} available (${r.required} needed)`).join('; ')} — ${stock.enough ? 'enough' : 'short'}.`,
    ),
    detail: stock,
  });
  void limitRow;
  const fits = prod.remaining >= qty;
  const meetsMinimum = qty >= item.minOrder;
  const alternatives = fits ? [] : WEEK_ORDER
    .filter((d) => d !== prod.day)
    .map((d) => ({ day: d, remaining: session.production[d] ? session.production[d].capacity - session.production[d].booked : 0 }))
    .filter((a) => a.remaining >= qty)
    .sort((a, b) => b.remaining - a.remaining || WEEK_ORDER.indexOf(a.day) - WEEK_ORDER.indexOf(b.day))
    .slice(0, 3);
  const ready = fits && meetsMinimum && stock.enough;
  const alt = ready ? null : findAltMenu(session, store, item, qty, prod.day);
  const quote: QuoteDraft = {
    id: `penawaran-${randomUUID()}`,
    itemId: item.id,
    nama: item.nama,
    satuan: item.satuan,
    harga: item.harga,
    qty,
    day: prod.day,
    total: item.harga * qty,
    minOrder: item.minOrder,
    meetsMinimum,
    capacity: prod.capacity,
    booked: prod.booked,
    remaining: prod.remaining,
    fits,
    stockOk: Boolean(stock.enough),
    stockUnknown: Boolean(stock.unknown),
    stockRows,
    minQtyStockOk: cekStokBahan(store, item.id, item.minOrder).enough,
    altItemId: alt?.id ?? null,
    altNama: alt?.nama ?? null,
    altHarga: alt?.harga ?? null,
    altTotal: alt ? alt.harga * qty : null,
    status: ready ? 'ready' : 'needs_attention',
    alternatives,
    waText: '',
  };
  quote.waText = buildWaText(quote, session.lang, item.satuan);
  return { quote, trace };
}

function quoteCandidates(session: ChatSession, text: string): SessionCatalogItem[] {
  const name = text.match(/“([^”]+)”/)?.[1];
  if (name) return session.catalog.filter(item => item.nama === name);
  const words = [...tokenSet(text)].filter(w => !QUOTE_WORDS.has(w) && !/^\d+$/.test(w));
  if (!words.length) {
    // Only a day/quantity changed. Keep the item the customer was discussing.
    const id = session.pendingQuote ? session.pendingQuote.itemId : session.quote?.itemId ?? session.lastCreatedId;
    return session.catalog.filter(item => item.id === id);
  }
  const matches = session.catalog.filter(item => {
    const tokens = tokenSet(item.nama);
    return words.every(w => tokens.has(w));
  });
  const exact = matches.find(item => normalizeMenuName(item.nama) === words.join(' '));
  return exact ? [exact] : matches;
}

/** Opsi jumlah sah: ≥ minimum katalog, dan bila hari sudah diketahui muat di sisa produksi. */
function validQtyOptions(session: ChatSession, item: SessionCatalogItem): number[] {
  const day = session.pendingQuote?.day ?? null;
  const remaining = day && session.production[day] ? session.production[day].capacity - session.production[day].booked : null;
  const cands = [item.minOrder, item.minOrder + 10, item.minOrder + 20];
  const valid = cands.filter((n) => remaining === null || n <= remaining);
  return valid.slice(0, 3);
}

/** Opsi hari sah: sisa produksi ≥ jumlah yang diminta. */
function validDayOptions(session: ChatSession, qty: number): Array<{ day: string; remaining: number }> {
  return WEEK_ORDER
    .filter((d) => session.production[d])
    .map((d) => ({ day: d, remaining: session.production[d].capacity - session.production[d].booked }))
    .filter((x) => x.remaining >= qty)
    .sort((a, b) => WEEK_ORDER.indexOf(a.day) - WEEK_ORDER.indexOf(b.day))
    .slice(0, 3);
}

/** Harga/minimum sah dari katalog sesi untuk chip klarifikasi usulan produk. */
function draftChips(session: ChatSession, draft: ProductDraft): string[] {
  if (draft.missing.includes('harga')) {
    const same = session.catalog.filter((c) => c.kategori === draft.kategori);
    const pool = (same.length >= 2 ? same : session.catalog).map((c) => c.harga).sort((a, b) => a - b);
    const mid = pool[Math.floor(pool.length / 2)] ?? 35000;
    const prices = [...new Set([mid, ...pool.slice(0, 2)])].slice(0, 3);
    return prices.map((p) => L(session.lang, `Harga ${formatRupiah(p)}`, `Price ${formatRupiah(p)}`));
  }
  if (draft.missing.includes('minOrder')) {
    const same = session.catalog.filter((c) => c.kategori === draft.kategori);
    const pool = (same.length >= 2 ? same : session.catalog).map((c) => c.minOrder).sort((a, b) => a - b);
    const mid = pool[Math.floor(pool.length / 2)] ?? 20;
    const opts = [...new Set([mid, mid + 10, Math.max(10, mid - 10)])].filter((n) => n >= 1).slice(0, 3);
    return opts.map((n) => L(session.lang, `Minimal ${n} ${draft.satuan}`, `Minimum ${n} ${unitWord(session.lang, draft.satuan)}`));
  }
  return [];
}

function handleQuoteTurn(session: ChatSession, store: Store, text: string): boolean {
  const isNewQuote = isQuoteIntent(text);
  // Koreksi usulan produk (ganti nama/harga/minimum) tidak boleh tertelan cabang penawaran.
  const isProductEdit = /(?:ganti\s+nama(?:nya)?|ubah\s+nama(?:nya)?|rename)/i.test(text)
    || /(?:ubah|ganti|change|set).*?(?:harga|price)|harganya|harga\s*jadi|price\s*(?:to|jadi)/i.test(text)
    || (session.draftProduct !== null && parseMinOrder(text) !== null);
  if (isProductEdit && !isNewQuote) return false;
  const correction = session.activeContext === 'chat-katering' && !isNewQuote && ((!session.draftProduct && session.quote !== null && session.quote.status !== 'approved') || session.pendingQuote !== null)
    && (parseDay(text) !== null || /^\s*(?:(?:ubah|ganti|change|pesan|order|pilih|choose)\s+(?:jadi|to)?\s*)?\d{1,6}\s*(kotak|box|boxes|porsi|portions|paket|packages|pax|cup|cups|orang|people)?\s*$/i.test(text));
  if (isCreateIntent(text) && !isNewQuote) return false;
  const pickingItem = session.activeContext === 'chat-katering' && session.pendingQuote?.itemId === null;
  if (!isNewQuote && !correction && !pickingItem) return false;
  focusCase(session, 'chat-katering');
  session.waitingForMenu = false;
  const matches = quoteCandidates(session, text);
  const resolvedItem = matches.length === 1 ? matches[0] : null;
  const details = text.replace(/“[^”]+”/g, '');
  const qtyFromText = parseQty(details);
  const dayFromText = parseDay(details);
  const pending = session.pendingQuote ?? { itemId: null, qty: null, day: null };
  const qty = qtyFromText ?? pending.qty ?? session.quote?.qty ?? null;
  const day = dayFromText ?? pending.day ?? session.quote?.day ?? null;
  if (!resolvedItem) {
    session.quote = null;
    session.pendingQuote = { itemId: null, qty, day };
    pushAssistant(session, L(session.lang,
      matches.length ? `Ada ${matches.length} menu yang cocok di katalog contoh. Pilih satu yang dimaksud pelanggan:` : 'Menu mana yang dimaksud pelanggan? Pilih dari katalog atau ketik nama menunya.',
      matches.length ? `${matches.length} items match in the sample catalog. Which one did the customer mean?` : 'Which item did the customer mean? Pick one from the catalog or type its name.'));
    chips(session, (matches.length ? matches : session.catalog).slice(0, 3).map(item => L(session.lang, `Pilih “${item.nama}”`, `Choose “${item.nama}”`)));
    return true;
  }
  if (qty === null) {
    session.pendingQuote = { itemId: resolvedItem.id, qty: null, day };
    chips(session, validQtyOptions(session, resolvedItem).map((n) => L(session.lang, `Pesan ${n} ${unitWord(session.lang, resolvedItem.satuan)}`, `Order ${n} ${unitWord(session.lang, resolvedItem.satuan)}`)));
    pushAssistant(session, L(session.lang,
      `Siap. Menunya ${resolvedItem.nama} — ${formatRupiah(resolvedItem.harga)} per ${unitWord(session.lang, resolvedItem.satuan)}, minimum ${resolvedItem.minOrder} ${unitWord(session.lang, resolvedItem.satuan)}. Pelanggan pesan berapa ${unitWord(session.lang, resolvedItem.satuan)}?`,
      `Got it. The item is ${resolvedItem.nama} — ${formatRupiah(resolvedItem.harga)} each, minimum ${resolvedItem.minOrder} ${unitWord(session.lang, resolvedItem.satuan)}. How many ${unitWord(session.lang, resolvedItem.satuan)} does the customer want?`));
    return true;
  }
  if (day === null) {
    session.pendingQuote = { itemId: resolvedItem.id, qty, day: null };
    chips(session, validDayOptions(session, Math.max(qty, resolvedItem.minOrder)).map(x => L(session.lang, `Untuk hari ${x.day}`, `For ${locDay('en', x.day)}`)));
    pushAssistant(session, L(session.lang,
      `Untuk hari apa ${qty} ${unitWord(session.lang, resolvedItem.satuan)} ${resolvedItem.nama} ini? Sisa dapur contoh: ${productionText(session)}.`,
      `For which day are these ${qty} ${unitWord(session.lang, resolvedItem.satuan)} of ${resolvedItem.nama}? Sample kitchen capacity left: ${productionText(session)}.`));
    return true;
  }
  const { quote, trace } = buildQuote(session, store, resolvedItem, qty, day);
  session.quote = quote;
  session.pendingQuote = null;
  pushAssistant(session, quoteAssistantText(session, quote, resolvedItem), trace);
  session.suggestionsManual = false;
  session.suggestions = [];
  quote.messageId = session.messages.at(-1)?.id;
  return true;
}

function productionText(session: ChatSession): string {
  return WEEK_ORDER
    .filter((d) => session.production[d])
    .map((d) => session.lang === 'en'
      ? `${locDay(session.lang, d)} ${session.production[d].capacity - session.production[d].booked} left`
      : `${d} sisa ${session.production[d].capacity - session.production[d].booked}`)
    .join(', ');
}

function handleOrderTurn(session: ChatSession, store: Store, text: string): boolean {
  const lower = text.toLowerCase();
  const hasKeyword = /\b(cek|check|status|lacak|track|resi|tracking)\b/.test(lower) && /\b(pesanan|order|paket|package)\b/.test(lower);
  const hashNum = text.match(/#\s*(\d{3,6})/);
  if (!hasKeyword && !hashNum) return false;
  const numMatch = text.match(/#?\s*(\d{3,6})/);
  if (!numMatch) return false;
  doCheckOrder(session, store, numMatch[1]);
  return true;
}

function cleanRenameTarget(raw: string): string {
  return raw
    .replace(/,?\s*(?:seharga|dengan harga|harga|price|sebesar)\s+.*$/i, '')
    .replace(/,?\s*(?:minimal|minimum|min\.?)\s+\d+.*$/i, '')
    .replace(/[\s,;:.]+$/u, '')
    .trim()
    .slice(0, 80);
}

function handleProductTurn(session: ChatSession, store: Store, text: string): boolean {
  const lang = session.lang;
  const createIntent = isCreateIntent(text);
  const draft = session.draftProduct;
  const renameMatch = text.match(/(?:ganti\s+nama(?:nya)?|ubah\s+nama(?:nya)?|rename)\s*(?:jadi|menjadi|to|:)?\s*:?\s*(.+)/i);
  const priceEditHint = /(?:ubah|ganti|change|set).*?(?:harga|price)|harganya|harga\s*jadi|price\s*(?:to|jadi)/i.test(text);
  const minParsed = parseMinOrder(text);
  const priceParsed = parsePriceId(text);
  const bareNumber = text.trim().match(/^(\d{1,6})\s*(kotak|box|porsi|paket|pax|cup|orang)?$/i);
  const barePrice = text.trim().match(/^(?:rp\s*)?\d{1,8}(?:[.,]\d+)?\s*(?:rb|ribu|k)?$/i) && priceParsed !== null;

  let changed = false;
  if (createIntent) {
    focusCase(session, 'chat-katering');
    const name = extractMenuName(text);
    if (!name) {
      pushAssistant(session, L(lang,
        'Nama menunya belum terbaca. Tulis misalnya “Buat menu Ayam Sambal Matah Rp35.000”.',
        'I could not read the menu name. Write for example “Create menu Ayam Sambal Matah Rp35.000”.'));
      session.waitingForMenu = true;
      chips(session, []);
      return true;
    }
    session.waitingForMenu = false;
    if (draft && normalizeMenuName(draft.nama) !== normalizeMenuName(name)) {
      session.draftProduct = newDraft(name);
    } else if (!draft) {
      session.draftProduct = newDraft(name);
    }
    const d = session.draftProduct!;
    if (priceParsed !== null) d.harga = priceParsed;
    if (minParsed) {
      d.minOrder = minParsed.qty;
      if (minParsed.unit) d.satuan = minParsed.unit;
    }
    changed = true;
  } else if (draft && renameMatch) {
    const newName = cleanRenameTarget(renameMatch[1]);
    if (newName.length >= 3) {
      draft.nama = newName;
      draft.kategori = suggestKategori(newName);
      changed = true;
    }
  } else if (draft && priceEditHint && priceParsed !== null) {
    draft.harga = priceParsed;
    changed = true;
  } else if (draft && minParsed && /(minimal|minimum|min|ubah|ganti|change)/i.test(text)) {
    draft.minOrder = minParsed.qty;
    if (minParsed.unit) draft.satuan = minParsed.unit;
    if (priceParsed !== null && /(ribu|rb|rp|\.\d{3}|harga|price)/i.test(text)) draft.harga = priceParsed;
    changed = true;
  } else if (draft && barePrice && draft.missing.includes('harga')) {
    draft.harga = priceParsed;
    changed = true;
  } else if (draft && bareNumber && draft.missing.includes('minOrder')) {
    const n = Number(bareNumber[1]);
    if (n >= 1 && n <= 100_000) {
      draft.minOrder = n;
      if (bareNumber[2]) draft.satuan = bareNumber[2].toLowerCase();
      changed = true;
    }
  } else if (draft && priceParsed !== null && minParsed === null && draft.missing.includes('harga') && /(ribu|rb|rp|\.\d{3}|harga|price)/i.test(text)) {
    draft.harga = priceParsed;
    changed = true;
  }

  if (!changed) {
    // Gabungan cepat tanpa kata kunci edit, mis. “35 ribu, minimal 10 kotak” saat usulan menunggu.
    if (draft && priceParsed !== null && minParsed) {
      draft.harga = priceParsed;
      draft.minOrder = minParsed.qty;
      if (minParsed.unit) draft.satuan = minParsed.unit;
      changed = true;
    }
  }
  if (!changed) return false;

  const d = session.draftProduct!;
  bumpDraft(d);
  const trace = refreshDraft(session, store);
  if (d.duplicateOf) {
    const dup = d.duplicateOf;
    const suggestedName = `${d.nama} Spesial`;
    chips(session, [
      L(lang, `Ganti nama jadi ${suggestedName}`, `Rename to ${suggestedName}`),
      L(lang, `Ganti nama jadi ${d.nama} — Menu Baru`, `Rename to ${d.nama} — New Menu`),
    ]);
    pushAssistant(session, L(lang,
      `“${d.nama}” tidak saya buat karena nama itu sudah ada di katalog sesi: “${dup.nama}” — ${formatRupiah(dup.harga)}, minimal ${dup.minOrder} ${dup.satuan}. Belum ada yang disimpan. Ganti namanya dulu, misalnya tekan saran di bawah atau tulis “ganti nama jadi …”.`,
      `I did not create “${d.nama}” because that name already exists in the session catalog: “${dup.nama}” — ${formatRupiah(dup.harga)}, minimum ${dup.minOrder} ${dup.satuan}. Nothing was saved. Rename it first — tap a suggestion below or type “rename to …”.`), trace);
    return true;
  }
  if (d.missing.includes('harga')) {
    chips(session, draftChips(session, d));
    pushAssistant(session, L(lang,
      `Nama “${d.nama}” belum ada di katalog. Berapa harga per ${d.satuan}?`,
      `Noted “${d.nama}”. What is the price per ${d.satuan}? Reply for example “35k” — or edit it directly on the proposal card.`), trace);
    return true;
  }
  if (d.missing.includes('minOrder')) {
    chips(session, draftChips(session, d));
    pushAssistant(session, L(lang,
      `Saya cek ${session.catalog.length} menu. Nama “${d.nama}” masih tersedia. Harganya ${formatRupiah(d.harga!)}. Minimal pesan berapa ${d.satuan}?`,
      `Price ${formatRupiah(d.harga!)} recorded for “${d.nama}”. What is the minimum order in ${d.satuan}?`), trace);
    return true;
  }
  session.suggestionsManual = false;
  session.suggestions = [];
  pushAssistant(session, L(lang,
    `Usulan “${d.nama}” siap. Periksa detailnya sebelum menyimpan ke katalog.`,
    `Proposal “${d.nama}” is ready to review: ${formatRupiah(d.harga!)} per ${d.satuan}, minimum ${d.minOrder} ${d.satuan}, suggested category “${d.kategori}”. Review the proposal card, change anything needed, then press “Save to catalog” — or “Cancel”. Nothing has been saved yet.`), trace);
  return true;
}

function handleCatalogQuery(session: ChatSession, store: Store, text: string): boolean {
  const lower = text.toLowerCase();
  // "lihat/cari" generik di kasus lain tidak boleh pindah ke katering; hanya kata katering eksplisit yang boleh.
  const explicitCatalog = /\b(menu|katalog|catalog|produk|penawaran|quote)\b/i.test(text);
  if (!explicitCatalog && session.activeContext !== 'all' && session.activeContext !== 'chat-katering') return false;
  const isOverview = /\b(apa aja|apa saja|semua|daftar|list|katalog|catalog|termurah|paling murah|cheapest|items do you have)\b/.test(lower)
    || /^(?:ada\s+)?menu\b[^a-z0-9]*$/i.test(lower);
  const isQuery = isOverview
    || /^menu\b/.test(lower)
    || /\b(ada apa|lihat|cari|search)\b/.test(lower)
    || (/\bada\b/.test(lower) && /\bmenu\b/.test(lower));
  if (!isQuery) return false;
  focusCase(session, 'chat-katering');
  session.waitingForMenu = false;
  const wantCheapest = /\b(termurah|paling murah|cheapest|lowest price)\b/.test(lower);
  let usedFullCatalog = false;
  let res = callReadTool(store, sessionDataset(session), 'cari_katalog', { query: wantCheapest ? '' : text }, session);
  let items = (res.items as Array<Record<string, unknown>>) ?? [];
  if (wantCheapest) {
    usedFullCatalog = true;
  } else if (items.length === 0 && isOverview) {
    res = callReadTool(store, sessionDataset(session), 'cari_katalog', { query: '' }, session);
    items = (res.items as Array<Record<string, unknown>>) ?? [];
    usedFullCatalog = true;
  }
  if (wantCheapest) {
    items = [...items].sort((a, b) => Number(a.priceIdr ?? 0) - Number(b.priceIdr ?? 0));
  }
  const trace: ChatTraceStep[] = [{
    tool: 'cari_katalog',
    sql: resolveSandboxDb(session, store) ? (usedFullCatalog ? SQL.catalogBySession : SQL.catalogSearch) : undefined,
    summary: L(session.lang, `Mencari di katalog sesi (${session.catalog.length} menu): ${items.length} hasil.`, `Searching the session catalog (${session.catalog.length} items): ${items.length} result(s).`),
    detail: res,
  }];
  if (items.length === 0) {
    pushAssistant(session, L(session.lang,
      `Tidak ada menu yang cocok di katalog sesi ini (${session.catalog.length} menu). Coba kata lain, misalnya “rendang” atau “ayam”.`,
      `No item matches in this session catalog (${session.catalog.length} items). Try another word, such as “rendang” or “ayam”.`), trace);
  } else {
    const shown = items.slice(0, 6).map((i) => `• ${String(i.name)} — ${formatRupiah(Number(i.priceIdr))} (${session.lang === 'en' ? 'minimum' : 'minimal'} ${String(i.minQty)} ${unitWord(session.lang, String(i.unit))})`).join('\n');
    pushAssistant(session, L(session.lang,
      `Saya menemukan ${items.length} menu:\n${shown}\nMau saya hitungkan rincian harganya? Stok bahan dan sisa dapur ikut saya cek.`,
      `This session catalog has ${items.length} match(es):\n${shown}\nThe full catalog is in the “Catalog” panel. Want a price breakdown for one of them? I will check ingredient stock and kitchen capacity too.`), trace);
  }
  if (items.length === 0) {
    chips(session, [
      L(session.lang, 'Lihat semua menu katalog', 'View all catalog items'),
      L(session.lang, 'Cek stok bahan katering', 'Check catering stock'),
      L(session.lang, 'Cek kapasitas dapur', 'Check kitchen capacity'),
    ]);
  } else {
    const catChips = items.slice(0, 2).map(item => L(session.lang, `Hitung rincian harga “${item.name}”`, `Price breakdown for “${item.name}”`));
    catChips.push(L(session.lang, 'Cek stok bahan katering', 'Check catering stock'));
    if (catChips.length < 3) catChips.push(L(session.lang, 'Cek kapasitas dapur', 'Check kitchen capacity'));
    chips(session, catChips.slice(0, 3));
  }
  return true;
}

export function validateChatMessageText(raw: unknown): string {
  if (typeof raw !== 'string' || raw.trim() === '') throw new Error('Pesan kosong. Tulis permintaanmu dulu, misalnya “Buat menu Ayam Sambal Matah Rp35.000”.');
  const text = raw.trim();
  if (text.length > MAX_MESSAGE_CHARS) throw new Error(`Pesan terlalu panjang (${text.length} karakter). Batas demo ${MAX_MESSAGE_CHARS} karakter — persingkat lalu kirim lagi.`);
  return text;
}

/** Satu giliran chat deterministik: pesan user masuk, cabang dipilih dari isi pesan + observasi tool, balasan disimpan server. */
export function processChatTurnDeterministic(reg: ChatSessions, store: Store, session: ChatSession, rawText: unknown, lang?: Lang): ChatSession {
  void reg;
  const text = validateChatMessageText(rawText);
  if (lang === 'id' || lang === 'en') {
    if (session.lang !== lang) { session.lang = lang; session.suggestionsManual = false; }
  }
  session.expiresAt = Date.now() + SESSION_TTL_MS;
  session.messages.push({ id: randomUUID(), role: 'user', text, ts: nowIso() });
  const lower = text.toLowerCase();
  const catering = session.activeContext === 'chat-katering';
  const salon = session.activeContext === 'reservasi-salon';

  // Batalkan hanya membatalkan draf/kartu aktif; tidak menulis apa pun.
  if (/\b(batalkan|batal|batalin|cancel)\b/.test(lower)) {
    if (session.pendingApproval) {
      session.pendingApproval = null;
      if (salon) session.salonPending = null;
      pushAssistant(session, L(session.lang, 'Kartu persetujuan itu dibatalkan. Tidak ada yang dicatat atau dikirim.', 'That approval card was cancelled. Nothing was recorded or sent.'));
      session.suggestionsManual = false;
      return session;
    }
    if (salon || (catering && session.waitingForMenu)) {
      if (salon) {
        session.salonPending = null;
        session.waitingForStaffDay = null;
        session.salonAwaitDay = null;
      } else session.waitingForMenu = false;
      session.suggestionsManual = false;
      pushAssistant(session, L(session.lang, 'Dibatalkan. Tidak ada perubahan.', 'Cancelled. Nothing was changed.'));
      return session;
    }
    if (catering && session.draftProduct) {
      const name = session.draftProduct.nama;
      session.draftProduct = null;
      pushAssistant(session, L(session.lang,
        `Usulan “${name}” dibatalkan. Tidak ada yang ditulis ke katalog — jumlah menu tetap ${session.catalog.length}.`,
        `Proposal “${name}” cancelled. Nothing was written to the catalog — the item count stays at ${session.catalog.length}.`));
      session.suggestionsManual = false;
      session.suggestions = [];
      return session;
    }
    if (catering && (session.pendingQuote || (session.quote && session.quote.status !== 'approved'))) {
      session.quote = null;
      session.pendingQuote = null;
      pushAssistant(session, L(session.lang,
        'Rincian harga dibatalkan. Tidak ada berkas yang dibuat dan tidak ada pesan yang terkirim.',
        'Price breakdown cancelled. No file was created and no message was sent.'));
      session.suggestionsManual = false;
      session.suggestions = [];
      return session;
    }
    pushAssistant(session, L(session.lang,
      'Tidak ada usulan aktif yang perlu dibatalkan. Ketuk rekomendasi di bawah atau tulis permintaan baru.',
      'There is no active proposal to cancel. Tap a recommendation below or type a new request.'));
    session.suggestionsManual = false;
    session.suggestions = [];
    return session;
  }

  const affirmative = /^(ya|iya|boleh|oke|yes|ok|lanjut|buatkan)[!.]?$/i.test(text);
  const suggested = session.recommendations.find(r => r.label.toLowerCase() === lower)
    ?? (affirmative ? session.recommendations.find(r => r.actionId.startsWith('ulasan:respond:') || r.actionId.startsWith('katering:quote-new:')) : undefined);
  if (suggested) {
    executeChatAction(session, store, suggested.actionId);
    return session;
  }
  // Salon menunggu hari/jam: hanya balasan hari/jam murni yang dikonsumsi sebagai kelanjutan staf yang sama.
  // Staf lain yang disebut eksplisit menang; dua staf sekaligus ambigu dan ditanyakan dulu.
  const salonActive = salon || (session.activeContext === 'all' && session.lastIntentKind === 'salon');
  if (salonActive && session.waitingForStaffDay && !session.pendingApproval) {
    const staffW = session.waitingForStaffDay;
    const salW = salonDataset();
    const mentionedW = salW ? [...new Set(salW.schedule.map((s) => s.staff))].filter((s) => new RegExp(`\\b${s.toLowerCase()}\\b`).test(lower)) : [];
    if (mentionedW.length > 1) {
      pushAssistant(session, L(session.lang, `Staf mana yang dimaksud? Sebutkan satu nama: ${mentionedW.join(', ')}.`, `Which staff member do you mean? Name one: ${mentionedW.join(', ')}.`));
      chips(session, mentionedW.map((s) => L(session.lang, `Cek jadwal ${s}`, `Check ${s} schedule`)));
      return session;
    }
    const otherStaff = mentionedW.find((s) => s.toLowerCase() !== staffW.toLowerCase());
    if (otherStaff) {
      const clockO = parseClock(text);
      if (clockO && !clockO.valid) { salonInvalidTimeReply(session, otherStaff, parseDay(text), clockO.raw); return session; }
      handleSalonIntent(session, store, text, otherStaff, clockO ? clockO.minutes : null);
      return session;
    }
    const dayW = parseDay(text);
    const clockW = parseClock(text);
    const restW = text.toLowerCase()
      .replace(/\d{1,2}[.:]\d{2}/g, ' ')
      .replace(new RegExp(`\\b${staffW.toLowerCase()}\\b`), ' ')
      .split(/[^a-z]+/).filter(Boolean)
      .filter((w) => !Object.prototype.hasOwnProperty.call(DAY_ALIASES, w) && !['untuk', 'hari', 'jam', 'pukul', 'at', 'on', 'pilih', 'choose', 'dan', 'cek', 'check', 'jadwal', 'schedule'].includes(w));
    if (restW.length === 0) {
      if (dayW) {
        if (clockW && !clockW.valid) { salonInvalidTimeReply(session, staffW, dayW, clockW.raw); return session; }
        handleSalonIntent(session, store, `${dayW}${clockW ? ` ${formatTimeMin(clockW.minutes)}` : ''}`, staffW, clockW ? clockW.minutes : null);
        return session;
      }
      if (clockW && session.salonAwaitDay) {
        if (!clockW.valid) { salonInvalidTimeReply(session, staffW, session.salonAwaitDay, clockW.raw); return session; }
        handleSalonIntent(session, store, `${session.salonAwaitDay} ${formatTimeMin(clockW.minutes)}`, staffW, clockW.minutes);
        return session;
      }
    }
  }
  if (salonActive && !session.pendingApproval && session.salonPending?.options.length) {
    // Kata apa pun sebelum jam tidak boleh diam-diam memilih slot staf lama: staf lain menang, ambigu ditanyakan.
    const salP = salonDataset();
    const mentionedP = salP ? [...new Set(salP.schedule.map((s) => s.staff))].filter((s) => new RegExp(`\\b${s.toLowerCase()}\\b`).test(lower)) : [];
    if (mentionedP.length > 1) {
      pushAssistant(session, L(session.lang, `Staf mana yang dimaksud? Sebutkan satu nama: ${mentionedP.join(', ')}.`, `Which staff member do you mean? Name one: ${mentionedP.join(', ')}.`));
      chips(session, mentionedP.map((s) => L(session.lang, `Cek jadwal ${s}`, `Check ${s} schedule`)));
      return session;
    }
    const otherP = mentionedP.find((s) => s.toLowerCase() !== session.salonPending!.staff.toLowerCase());
    if (otherP) {
      const clockP2 = parseClock(text);
      if (clockP2 && !clockP2.valid) { salonInvalidTimeReply(session, otherP, parseDay(text), clockP2.raw); return session; }
      handleSalonIntent(session, store, text, otherP, clockP2 ? clockP2.minutes : null);
      return session;
    }
    if (/^(?:(?:pilih|choose|jam|pukul|at)\s+)?(?:(?:senin|selasa|rabu|kamis|jumat|sabtu|minggu|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s+)?\d{1,2}[.:]\d{2}$/i.test(text)) {
    const clockP = parseClock(text);
    if (clockP && !clockP.valid) {
      const opts = session.salonPending.options;
      pushAssistant(session, L(session.lang,
        `“${clockP.raw}” bukan jam yang valid — menitnya harus 00–59. Pilih salah satu slot kosong: ${opts.map((o) => o.label).join(', ')}.`,
        `“${clockP.raw}” is not a valid time — minutes must be 00–59. Choose one of the free slots: ${opts.map((o) => o.label).join(', ')}.`));
      chips(session, opts.map((o) => L(session.lang, `Pilih ${locDay(session.lang, o.label)}`, `Choose ${locDay(session.lang, o.label)}`)));
      return session;
    }
    const time = clockP?.minutes ?? -1;
    const day = parseDay(text);
    const opt = session.salonPending.options.find(o => (!day || day === session.salonPending?.hari) && parseTimeMinRaw(o.label) === time);
    if (opt) { chooseSalonSlot(session, store, opt.id); return session; }
    pushAssistant(session, L(session.lang, 'Jam itu tidak ada di pilihan. Pilih salah satu jadwal kosong di bawah.', 'That time is unavailable. Choose one of the free slots below.'));
    return session;
    }
  }

  // Tiket kurir dari teks: nomor eksplisit menang atas pesanan terakhir; tanpa nomor hanya bila pesanan terakhir terlambat.
  if (/\b(tiket|ticket)\b/i.test(text) && /\b(buat|buatkan|create|siapkan|buka|open)\b/i.test(text)) {
    const explicitId = text.match(/#?\s*(\d{3,6})/)?.[1];
    if (session.activeContext === 'keluhan-toko-online' || session.activeContext === 'all' || explicitId) {
      if (explicitId) prepareTokoTicket(session, explicitId);
      else if (session.tokoLastOrderId && session.tokoLastDelayed) prepareTokoTicket(session, session.tokoLastOrderId);
      else if (session.tokoLastOrderId && session.tokoTickets.some((t) => t.orderId === session.tokoLastOrderId)) {
        focusCase(session, 'keluhan-toko-online');
        session.lastIntentKind = 'toko';
        pushAssistant(session, L(session.lang, `Tiket untuk #${session.tokoLastOrderId} sudah pernah dibuat di sesi ini — tidak dibuat ganda.`, `A ticket for #${session.tokoLastOrderId} was already created in this session — no duplicate was made.`));
      } else if (session.tokoLastOrderId) {
        focusCase(session, 'keluhan-toko-online');
        session.lastIntentKind = 'toko';
        pushAssistant(session, L(session.lang, `Pesanan terakhir #${session.tokoLastOrderId} tidak terlambat, jadi catatan untuk kurir tidak dibuat.`, `The last order #${session.tokoLastOrderId} is not late, so no note for the courier was created.`));
      } else {
        focusCase(session, 'keluhan-toko-online');
        session.lastIntentKind = 'toko';
        session.tokoAwaitingNumber = true;
        pushAssistant(session, L(session.lang, 'Catatan untuk kurir soal pesanan mana? Sebutkan nomornya, misalnya “buat catatan untuk kurir #842”.', 'A note for the courier about which order? Name its number, for example “buat catatan untuk kurir #842”.'));
      }
      session.suggestionsManual = false;
      return session;
    }
  }

  // Nomor pesanan telanjang: hanya konteks toko aktif, atau netral 'all' dengan permintaan toko terakhir.
  // Draf/penawaran katering yang tertunda tidak menghalangi toko; konteks kasus lain tidak boleh tertukar toko.
  const bareOrder = text.trim().match(/^#?(\d{3,6})$/);
  const tokoActiveCtx = session.activeContext === 'keluhan-toko-online';
  const tokoNeutralAwait = session.activeContext === 'all' && session.lastIntentKind === 'toko' && (session.tokoAwaitingNumber || session.lateListViewed);
  if (bareOrder && (tokoActiveCtx || tokoNeutralAwait)) {
    doCheckOrder(session, store, bareOrder[1]);
    return session;
  }

  if (handleOrderTurn(session, store, text)) return session;
  if ((/\b(terlambat|telat|late|delayed)\b/.test(lower) && /\b(pesanan|orders?|paket|mana|apa|daftar|list|cek|lihat|check|view|tampilkan)\b/.test(lower) && !/ulasan|review/.test(lower))
    || (tokoActiveCtx && /\b(pesanan|order|keluhan|masalah|hari ini|today|overview)\b/.test(lower) && !/#?\d{3,6}/.test(text)
      && !/\b(ulasan|review|bintang|rating|cabang|jadwal|slot|salon|reservasi|booking|menu|katalog|catalog|stok|dapur|produksi|tagihan|pemasok|supplier|invoice|po|cuti|reimburse|lembur|kasbon|panduan|sop|hrd|hr)\b/.test(lower))) {
    session.offeredActions.set('toko:late-list', 'keluhan-toko-online');
    executeChatAction(session, store, 'toko:late-list');
    return session;
  }

  // Balasan ulasan dari teks: cabang eksplisit menang; tanpa cabang hanya cabang yang sedang dilihat.
  if (/\b(balasan|reply|tanggapan)\b/i.test(text) && /\b(buat|buatkan|draft|draf|siapkan|tulis|create)\b/i.test(text)) {
    const inUlasan = session.activeContext === 'ulasan-kedai-kopi'
      || (session.activeContext === 'all' && (session.lastIntentKind === 'ulasan' || session.ulasanBranch !== null));
    if (inUlasan) {
      const ulaR = ulasanSource(session);
      const mentionR = ulaR ? branchStats(ulaR).find((b) => lower.includes(b.name.toLowerCase())) : undefined;
      if (mentionR) {
        prepareUlasanResponse(session, mentionR.name);
      } else {
        const captured = (text.match(/\b(?:untuk|cabang|branch|di)\s+([A-Za-z][A-Za-z -]{0,23})\.?$/i)?.[1]
          ?? text.match(/\b(?:balasan|reply|tanggapan)\s+([A-Za-z][A-Za-z -]{0,23})\.?$/i)?.[1])?.trim().replace(/\s+(?:dong|ya|please)$/i, '').trim();
        const stopword = captured ? /^(ulasan|review|ini|itu|dia|tersebut|cabang ini|balasan|reply|tanggapan|draf|draft|buat|buatkan)$/i.test(captured) : true;
        const explicitBranch = captured && !stopword ? captured : undefined;
        if (explicitBranch) prepareUlasanResponse(session, explicitBranch);
        else if (session.ulasanBranch) prepareUlasanResponse(session, session.ulasanBranch);
        else {
          focusCase(session, 'ulasan-kedai-kopi');
          session.lastIntentKind = 'ulasan';
          const top = ulaR ? branchStats(ulaR)[0] : undefined;
          pushAssistant(session, L(session.lang,
            `Balasan untuk cabang mana? Sebutkan cabangnya${top ? `, misalnya “${top.name}”` : ''}, lalu saya buatkan usulannya.`,
            `A reply for which branch? Name the branch${top ? `, for example “${top.name}”` : ''}, and I will prepare it.`));
          if (ulaR) chips(session, ulasanContextualChips(session, 'reply'));
        }
      }
      return session;
    }
  }

  // Ulasan mendahului pencarian katalog generik (“Lihat ulasan …” bukan menu).
  const ula = ulasanSource(session);
  const branchMention = ula ? branchStats(ula).find((b) => lower.includes(b.name.toLowerCase())) : undefined;
  const branchReply = ula && session.activeContext === 'ulasan-kedai-kopi' && text.trim().length <= 24
    ? branchStats(ula).find((b) => b.name.toLowerCase() === text.trim().toLowerCase())
    : undefined;
  // Cabang tak dikenal (bareBranchAttempt) sengaja TIDAK di blok eksplisit ini: ditangani paling akhir
  // setelah intent kasus lain dan pengingat persetujuan, agar frasa pendek bukan cabang tidak tertelan.
  const bareBranchAttempt = session.activeContext === 'ulasan-kedai-kopi' && !branchMention
    && /^[\p{L}][\p{L} -]{1,23}$/u.test(text.trim()) && !/\b(ya|tidak|oke|lanjut|semua)\b/i.test(lower);
  const ulasanOverview = (session.activeContext === 'ulasan-kedai-kopi' && /\b(keluhan|komplain|complaint|cabang|branch|jelek|buruk|rendah|parah|overview)\b/.test(lower))
    || /\b(komplain|cabang\s+mana|ulasan\s+jelek|ulasan\s+buruk|rating\s+rendah)\b/.test(lower);
  if (/ulasan|review|bintang|rating/.test(lower) || branchReply || ulasanOverview) {
    const specified = text.match(/\b(?:cabang|branch)\s+([\p{L} -]+)$/iu);
    if (specified && !branchMention) doUlasanBranch(session, store, specified[1].trim());
    else if (branchMention) doUlasanBranch(session, store, branchMention.name);
    else if (branchReply) doUlasanBranch(session, store, branchReply.name);
    else doUlasanSummary(session);
    return session;
  }

  // Salon: cek staf spesifik, atau tampilkan ringkasan jadwal/bentrok/slot kosong sesi ini.
  const sal = salonDataset();
  if (sal) {
    const staffMention = [...new Set(sal.schedule.map((s) => s.staff))].find((s) => new RegExp(`\\b${s.toLowerCase()}\\b`).test(lower));
    const clockS = parseClock(text);
    const salonWords = /jadwal|slot|reservasi|booking|janji|appointment|schedule/.test(lower)
      || (salon && /\b(bentrok|kosong|tersedia|available|conflict|hari ini|today|overview)\b/.test(lower));
    if (staffMention && (salonWords || clockS || salon)) {
      if (clockS && !clockS.valid) { salonInvalidTimeReply(session, staffMention, parseDay(text), clockS.raw); return session; }
      const handled = handleSalonIntent(session, store, text, staffMention, clockS ? clockS.minutes : null);
      if (handled) return session;
    }
    if (salonWords && !/\b(produksi|katering|menu|katalog|catalog|penawaran|dapur|pengiriman|ulasan|review|pesanan|order|paket|tagihan|invoice|cuti|lembur|reimburse|panduan|hrd)\b/.test(lower)) {
      doSalonOverview(session, store, text);
      return session;
    }
  }

  // ERP lanjutan (WO/POS/anggaran/aset) mendahului GL/pengadaan/katering:
  // "jurnal penyusutan" tidak boleh tertukar GL dan "selisih penjualan" tidak boleh tertukar pengadaan.
  const woExplicit = /\bWO-\d{4}-\d{3}\b/i.test(text)
    || /(perintah produksi|produksi dapur|catat hasil produksi)/i.test(text)
    || (session.activeContext === 'production-order' && /(produksi|nasi liwet|ayam ungkep|saus sambal)/i.test(lower) && !/\b(menu|katalog|penawaran|quote)\b/i.test(lower));
  const salesExplicit = /\bSHF-\d{4}-\d{3}\b/i.test(text)
    || /(selisih penjualan|penjualan & kasir|audit shift|tutup shift|rekonsiliasi pos|selisih kasir)/i.test(text)
    || (session.activeContext === 'sales-pos' && /(penjualan|kasir|shift|selisih|void|qris)/i.test(lower));
  const budgetExplicit = (/anggaran|budget/i.test(text) && /(geser|relokasi|pindah|transfer|alihkan|hampir habis|melebihi|pos anggaran)/i.test(text))
    || /\bBDG-0[1-4]\b/i.test(text)
    || (session.activeContext === 'budget-control' && /(anggaran|geser|relokasi|melebihi|hampir habis|alokasi)/i.test(lower));
  const assetExplicit = /(penyusutan|aset tetap|fixed asset|jurnal penyusutan|perlu servis)/i.test(text)
    || /\bAST-\d{3}\b/i.test(text)
    || (session.activeContext === 'fixed-assets' && /(aset|servis|service|penyusutan|nilai buku)/i.test(lower));
  if (woExplicit) {
    doProductionQuery(session, store, text);
    return session;
  }
  if (salesExplicit) {
    doSalesQuery(session, store, text);
    return session;
  }
  if (budgetExplicit) {
    doBudgetQuery(session, store, text);
    return session;
  }
  if (assetExplicit) {
    doFixedAssetQuery(session, store, text);
    return session;
  }

  // ERP PR & GR/GD mendahului food-cost/pengadaan agar "Ayam Fillet"/"PO-2026-xxx" tidak tertukar kasus.
  const prExplicit = /\bpr\b|permintaan beli|purchase request/i.test(text)
    || (session.activeContext === 'purchase-request' && /\b(stok|menipis|gudang|bahan|daftar)\b/i.test(lower) && !/\b(menu|katalog|penawaran|quote)\b/i.test(lower));
  const grBlockedByPengadaan = /tagihan|pemasok|supplier|invoice|faktur/i.test(text) && session.activeContext !== 'goods-receipt';
  const grExplicit = !grBlockedByPengadaan && (/terima barang|goods receipt|catat kirim|kirim\b.*\boutlet\b|\bkirim\s+\d+\s*(sak|jerigen|kg|karton|pak)\b/i.test(text)
    || /\b(?:GR|GD)-\d{4}-\d{3}\b/i.test(text)
    || (session.activeContext === 'goods-receipt' && /\b(po|gr|gd|terima|kirim|gudang|stok)\b/i.test(lower)));
  if (grExplicit) {
    doGrQuery(session, store, text);
    return session;
  }
  if (prExplicit) {
    doPrQuery(session, store, text);
    return session;
  }

  const glExplicit = /\b(?:j-55\d\d|tutup\s+buku|month-end|9-9999|5-1100|7-1100)\b|\bjurnal\b/i.test(text);
  const glScoped = session.activeContext === 'tutup-buku-gl'
    && /\b(anomali|hpp|bukti|abstain|audit|cek|ringkas|summary|check|status|overview|selisih|akun|posting)\b/.test(lower)
    && !/\b(food cost|sudirman|bintaro|kemang|rfq|ulasan|review|salon|jadwal|katering|menu|pesanan|order|cuti|panduan)\b/.test(lower);
  if (glExplicit || glScoped) {
    doGlQuery(session, store, text);
    return session;
  }

  const fcExplicit = /\b(?:food\s*cost|varians|teoretis|theoretical|takaran|outlet\s+sudirman|outlet\s+bintaro|outlet\s+kemang|ayam\s+fillet)\b/i.test(text);
  const fcScoped = session.activeContext === 'food-cost-fnb'
    && /\b(sudirman|bintaro|kemang|ayam|beras|nasi|cabai|sambal|minyak|resep|stok|waste|audit|cek|check|ringkas|overview|selisih|toleransi)\b/.test(lower)
    && !/\b(katalog|catalog|buat\s+menu|penawaran|quote|j-55\d\d|rfq|salon|pesanan|cuti)\b/.test(lower);
  if (fcExplicit || fcScoped) {
    doFoodCostQuery(session, store, text);
    return session;
  }

  // Alat riset eksternal pendukung ACC (snapshot deterministik Rp 0):
  // "Bandingkan harga pasar" dan "Cek reputasi pemasok" mendahului catch-all pengadaan.
  const hargaPasarIntent = /\b(harga\s+pasar|market\s+price|price\s+benchmark)\b/i.test(text);
  const reputasiVendorIntent = /\b(reputasi|reputation)\b/i.test(text)
    && (/\b(pemasok|vendor|supplier)\b/i.test(text) || session.activeContext === 'pengadaan-restoran');
  if (hargaPasarIntent) {
    doPengadaanHargaPasar(session, store);
    return session;
  }
  if (reputasiVendorIntent) {
    doPengadaanReputasi(session, store);
    return session;
  }

  const rfqExplicit = /\b(?:rfq|rfq-0[1-4]|kemasan prima|pack jaya|mitra box|sentosa pack|landed\s*cost|sertifikat\s+food-grade)\b/i.test(text);
  const rfqScoped = session.activeContext === 'evaluasi-rfq'
    && /\b(vendor|penawaran|bandingkan|compare|termurah|cheapest|rekomendasi|recommend|award|patuh|compliant|ppn|ongkir|lead\s*time|audit|cek|check|ringkas|overview)\b/.test(lower)
    && !/\b(po-2026|sj-7781|inv-9920|beras|katering|menu|j-55\d\d|sudirman|salon|pesanan|cuti)\b/.test(lower);
  if (rfqExplicit || rfqScoped) {
    doRfqQuery(session, store, text);
    return session;
  }

  if (/tagihan|pemasok|supplier|invoice|faktur|cocokkan|surat jalan|pengadaan|procurement/.test(lower)
    || /\bpo\b/.test(lower)
    || (/\bselisih\b/.test(lower) && (session.activeContext === 'pengadaan-restoran' || /\b(harga|bayar|beras|qty|terima|dokumen|tagih)\b/.test(lower)))) {
    doPengadaan(session, store);
    return session;
  }

  if ((session.activeContext === 'tanya-sdm' || /\b(panduan|sop|hrd|hr|kebijakan|aturan)\b/.test(lower))
    && /\b(apa aja|apa saja|topik|daftar|list|semua|bab|chapters|topics)\b/.test(lower)
    && !/cuti|reimburse|lembur|kasbon|tunjangan|parkir|penggantian|kwitansi|overtime|parking|annual leave|salary advance|sick|doctor/.test(lower)) {
    doSdmOverview(session, store);
    return session;
  }

  if (/cuti|reimburse|lembur|kasbon|tunjangan|parkir|panduan|penggantian|kwitansi|overtime|parking|annual leave|salary advance|sick|doctor/.test(lower) || /\b(sop|hrd|hr)\b/.test(lower)) {
    doSdmQuestion(session, store, text);
    return session;
  }

  // "Tanya pelanggan dulu" dari kartu rincian: siapkan usulan klarifikasi, bukan pesanan/tagihan.
  if ((session.activeContext === 'chat-katering' || session.quote) && /(tanya\s+pelanggan|ask\s+(the\s+)?customer|message\s+asking\s+the\s+customer)/i.test(text)) {
    prepareKateringAsk(session);
    return session;
  }

  if (handleQuoteTurn(session, store, text)) return session;
  if (catering && session.waitingForMenu && !isCreateIntent(text) && !/^(cari|lihat|search)\b/i.test(text)) {
    handleProductTurn(session, store, `Buat menu ${text}`);
    return session;
  }
  if ((catering || isCreateIntent(text)) && handleProductTurn(session, store, text)) return session;

  if (catering || /\b(stok\s+bahan|bahan\s+baku|kapasitas\s+dapur|sisa\s+produksi|kitchen\s+capacity)\b/.test(lower)) {
    if (/\b(stok|stock|bahan|ingredient)\b/.test(lower) && !/\b(menu|katalog|catalog|buat|create)\b/.test(lower)) {
      doKateringStockOverview(session, store);
      return session;
    }
    if (/\b(kapasitas|dapur|produksi|production|kitchen)\b/.test(lower) && !/\b(menu|katalog|catalog|buat|create)\b/.test(lower)) {
      doKateringProductionOverview(session, store);
      return session;
    }
  }

  // Persetujuan lewat teks TIDAK pernah menulis. Arahkan ke tombol resmi.
  // Intent kasus lain yang eksplisit (pesanan, katalog) tetap menang atas pengingat ini;
  // focusCase mempause pending kasus asal sehingga tidak hilang saat pindah kasus.
  const approvalWords = /\b(setuju|approve|confirm|simpan|save|ya simpan|setujui)\b/i.test(text);
  if (/\b(?:pesanan|order|resi|parcel|shipment)\b/i.test(text) && !/menu|katalog|catalog/i.test(text)) {
    focusCase(session, 'keluhan-toko-online');
    session.tokoLastOrderId = null;
    session.tokoLastDelayed = false;
    session.tokoAwaitingNumber = true;
    pushAssistant(session, L(session.lang, 'Berapa nomor pesanannya? Anda juga bisa memilih pesanan dari daftar.', 'Which order number? You can also select an order from the list.'));
    chips(session, tokoLateChips(session, true));
    return session;
  }
  if (handleCatalogQuery(session, store, text)) return session;
  if (session.pendingApproval) {
    pushAssistant(session, L(session.lang, 'Periksa usulan di bawah. Gunakan tombol pada kartu untuk menyetujui atau menolak.', 'Use the buttons on the proposal below to approve or reject it.'));
    return session;
  }
  if (catering && approvalWords && session.draftProduct?.status === 'ready') {
    pushAssistant(session, L(session.lang,
      'Catatan: persetujuan lewat teks chat tidak saya hitung sebagai izin simpan. Tekan tombol “Simpan ke katalog” pada kartu usulan bila sudah benar — tombol itulah persetujuannya.',
      'Note: approval by chat text does not count as save permission. Press the “Save to catalog” button on the proposal card when it is correct — that button is the approval.'));
    session.suggestionsManual = false;
    session.suggestions = [];
    return session;
  }
  if (catering && approvalWords && session.quote && session.quote.status !== 'approved') {
    pushAssistant(session, L(session.lang,
      'Catatan: persetujuan lewat teks chat tidak saya hitung. Tekan tombol setuju pada kartu rincian — itu satu-satunya persetujuan pemilik untuk memfinalkan usulan.',
      'Note: approval by chat text does not count. Press the approve button on the breakdown card — that is the owner’s only approval to finalize the proposal.'));
    session.suggestionsManual = false;
    session.suggestions = [];
    return session;
  }

  // Fallback cabang ulasan tak dikenal: terakhir, setelah semua intent eksplisit dan pengingat persetujuan.
  if (bareBranchAttempt) { doUlasanBranch(session, store, text.trim()); return session; }

  pushAssistant(session, helpText(session.lang));
  if (session.pendingApproval) {
    session.suggestionsManual = false;
    session.suggestions = [];
  } else {
    const contextual = computeContextualSuggestions(session);
    if (contextual.length > 0) chips(session, contextual);
    else {
      session.suggestionsManual = false;
      session.suggestions = [];
    }
  }
  return session;
}

export interface ProcessChatTurnOpts {
  db?: SandboxDB | null;
  kuonEnv?: KuonResponderEnv | null;
  fetchFn?: typeof fetch;
  kuonTimeoutMs?: number;
  stream?: boolean;
  onStage?: (info: { stage: 'db_done'; traceCount: number; tools: string[]; engine: 'kuon-1' | 'rule-based' }) => void;
  onToken?: (delta: string) => void;
}

/**
 * Satu giliran chat penuh: router deterministik + tool SQLite dulu (semua
 * fakta dan kartu approval lahir dari situ), lalu — bila Kuon 1 terkonfigurasi
 * — balasan terakhir ditulis ulang secara grounded oleh Kuon 1. Semua
 * kegagalan Kuon 1 jatuh diam-diam ke balasan deterministik (rule-based).
 * Pesan bebas yang tidak cocok router (fallback helpText) dijawab Kuon 1
 * dari ringkasan sandbox SQLite sesi ini, bukan jalan buntu template.
 */
function buildScopedApprovalState(session: ChatSession): Record<string, unknown> {
  const isKatering = session.activeContext === 'chat-katering';
  const pendingMatches = session.pendingApproval
    && (session.activeContext === 'all' || session.pendingApproval.scenarioId === session.activeContext);
  return {
    pendingApproval: pendingMatches && session.pendingApproval ? {
      id: session.pendingApproval.id, kind: session.pendingApproval.kind,
      title: session.pendingApproval.title[session.lang], text: trunc(session.pendingApproval.text, 600),
    } : null,
    quote: isKatering && session.quote ? {
      id: session.quote.id, status: session.quote.status, nama: session.quote.nama, qty: session.quote.qty,
      day: session.quote.day, harga: session.quote.harga, total: session.quote.total,
      minOrder: session.quote.minOrder, meetsMinimum: session.quote.meetsMinimum,
      fits: session.quote.fits, stockOk: session.quote.stockOk, remaining: session.quote.remaining,
    } : null,
    draftProduct: isKatering && session.draftProduct ? {
      id: session.draftProduct.id, status: session.draftProduct.status, nama: session.draftProduct.nama,
      harga: session.draftProduct.harga, minOrder: session.draftProduct.minOrder,
      duplicateOf: session.draftProduct.duplicateOf ? { nama: session.draftProduct.duplicateOf.nama } : null,
    } : null,
  };
}

function recentContextTurns(
  session: ChatSession,
  beforeIndex: number,
  excludeIds: Set<string>,
): Array<{ role: 'user' | 'assistant'; text: string }> {
  const slice = session.messages.slice(0, Math.min(beforeIndex, session.messages.length));
  return slice
    .filter((m) => !excludeIds.has(m.id) && m.context === session.activeContext && (m.role === 'user' || m.role === 'assistant'))
    .slice(-4)
    .map((m) => ({ role: m.role, text: trunc(m.text, 140) }));
}

function buildContextGroundingData(
  session: ChatSession,
  db: SandboxDB | null,
): { data: Record<string, unknown>; sql: string[] } {
  let data: Record<string, unknown> = {};
  let sql: string[] = [];
  if (db) {
    const res = db.queryContextData(session.id, session.activeContext);
    data = res.data;
    sql = res.sql;
  }
  if (session.activeContext === 'tutup-buku-gl' && !db) {
    const gl = seedGlJournals();
    data = {
      period: 'Mei 2026',
      totalJournals: gl.length,
      flagged: gl.filter((j) => j.status !== 'clean').map((j) => `${j.journalId} (${j.outlet}, Rp${j.amount}, ${j.status})`),
    };
  }
  if (session.activeContext === 'food-cost-fnb' && !db) {
    const fc = seedFoodCost();
    data = {
      period: 'Minggu 3 Mei 2026',
      overTolerance: fc.filter((r) => r.status === 'over').map((r) => `${r.outlet} ${r.ingredient}: +${r.variancePct}% (Rp${r.varianceIdr})`),
    };
  }
  if (session.activeContext === 'evaluasi-rfq' && !db) {
    const rfq = seedRfqQuotes();
    data = {
      rfqId: 'RFQ-2026-041',
      quotes: rfq.map((q) => `${q.vendor}: total sampai tempat Anda Rp${q.landedTotal}, ${q.certCompliant ? 'sertifikat berlaku' : 'sertifikat tidak berlaku'}`),
    };
  }
  if (session.activeContext === 'purchase-request' && !db) {
    const inventory = erpInventoryFor(session);
    data = {
      lowStock: inventory.filter((r) => r.stockQty < r.minStock).map((r) => `${r.itemName}: stok ${r.stockQty} ${r.unit} (batas ${r.minStock})`),
      inventory: inventory.map((r) => `${r.itemName}: ${r.stockQty} ${r.unit} harga Rp${r.unitPrice} dari ${r.preferredVendor}`),
      requests: purchaseRequestsFor(session).map((r) => `${r.prId} ${r.itemName} ${r.qty} ${r.unit} Rp${r.estTotal} ${r.status}`),
      budgetLimitIdr: 15000000,
    };
  }
  if (session.activeContext === 'goods-receipt' && !db) {
    const rows = goodsReceiptsFor(session);
    data = {
      openPos: rows.filter((r) => r.docType === 'PO_OPEN').map((r) => `${r.docId} ${r.itemName} ${r.receivedQty}/${r.orderedQty} ${r.unit} ${r.status}`),
      rows: rows.map((r) => `${r.docId} ${r.docType} ${r.itemName} ${r.receivedQty}/${r.orderedQty} ${r.unit} ${r.status}`),
      inventory: erpInventoryFor(session).map((r) => `${r.itemName}: ${r.stockQty} ${r.unit}`),
    };
  }
  if (session.activeContext === 'production-order' && !db) {
    const orders = productionOrdersFor(session);
    data = {
      orderCount: orders.length,
      rows: orders.map((r) => `${r.woId} ${r.productName} ${r.targetQty} ${r.unit} bahan ${r.ingredientName} (${r.ingredientSku}) ${r.status} HPP Rp${r.estCogsTotal}`),
      inventory: erpInventoryFor(session).map((r) => `${r.itemName} (${r.sku}): ${r.stockQty} ${r.unit}`),
    };
  }
  if (session.activeContext === 'sales-pos' && !db) {
    const shifts = salesFor(session);
    data = {
      totalPosIdr: shifts.reduce((acc, r) => acc + r.posTotal, 0),
      rows: shifts.map((r) => `${r.shiftId} ${r.outlet} POS Rp${r.posTotal} selisih Rp${r.varianceIdr} void ${r.voidCount} status ${r.status} reconciled ${r.reconciled ? 1 : 0}`),
    };
  }
  if (session.activeContext === 'budget-control' && !db) {
    const budgets = budgetsFor(session);
    data = {
      period: 'Mei 2026',
      rows: budgets.map((r) => `${r.budgetId} ${r.category} (${r.department}) alokasi Rp${r.allocatedIdr} terpakai Rp${r.spentIdr} status ${r.status}`),
      alerts: budgets.filter((r) => r.status !== 'aman').map((r) => `${r.budgetId} ${r.category} status ${r.status}`),
    };
  }
  if (session.activeContext === 'fixed-assets' && !db) {
    const assets = fixedAssetsFor(session);
    const unposted = assets.filter((r) => !r.deprPosted);
    data = {
      assetCount: assets.length,
      unpostedCount: unposted.length,
      totalMonthlyDeprIdr: unposted.reduce((acc, r) => acc + r.monthlyDeprIdr, 0),
      serviceAssets: assets.filter((r) => r.maintenanceDue).map((r) => `${r.assetId} ${r.assetName} (${r.location}) nilai buku Rp${r.bookValueIdr}`),
      rows: assets.map((r) => `${r.assetId} ${r.assetName} nilai buku Rp${r.bookValueIdr} penyusutan Rp${r.monthlyDeprIdr} posted ${r.deprPosted ? 1 : 0}`),
    };
  }
  if (session.activeContext === 'reservasi-salon') {
    const sal = salonDataset();
    if (sal) {
      const taken = salonTaken(session);
      const staffList = [...new Set(sal.schedule.map((s) => s.staff))];
      const allConflicts = unresolvedSalonConflictRequests(session, sal);
      const nearestFreeSlots = Object.fromEntries(
        staffList.map((st) => [st, salonStaffFreeSlots(sal, st, undefined, allConflicts, taken, 2).map((s) => slotLabel(s))]),
      );
      data = {
        scheduleType: 'weekly-day-demo (Sabtu, Minggu, Senin)',
        unresolvedConflictRequests: allConflicts.map(
          (r) => `${r.nama}: ${r.staf} ${r.hari} ${formatTimeMin(r.jamMin)} (${r.layanan})`,
        ),
        nearestFreeSlots,
        sessionConfirmedBookings: session.salonBookings.map((b) => `${b.customer} (${b.slotLabel})`),
        ...data,
      };
    }
  }
  return { data, sql };
}

export async function processChatTurn(
  reg: ChatSessions,
  store: Store,
  session: ChatSession,
  rawText: unknown,
  lang?: Lang,
  opts?: ProcessChatTurnOpts,
): Promise<ChatSession> {
  const text = validateChatMessageText(rawText);
  if (opts?.db) attachSandboxDb(session, opts.db);
  const before = session.messages.length;
  processChatTurnDeterministic(reg, store, session, text, lang);
  session.engine = 'rule-based';
  const kuonEnv = opts?.kuonEnv ?? reg.kuonEnv;
  const kuonConfigured = isKuonConfigured(kuonEnv);
  let msgIdx = -1;
  for (let i = session.messages.length - 1; i >= before; i -= 1) {
    if (session.messages[i].role === 'assistant') { msgIdx = i; break; }
  }
  const emitDbDone = (trace: ChatTraceStep[] | undefined): void => {
    opts?.onStage?.({
      stage: 'db_done',
      traceCount: (trace ?? []).length,
      tools: (trace ?? []).map((t) => t.tool),
      engine: kuonConfigured ? 'kuon-1' : 'rule-based',
    });
  };
  if (!kuonConfigured) {
    emitDbDone(msgIdx >= 0 ? session.messages[msgIdx].trace : undefined);
    return session;
  }
  if (msgIdx < 0) {
    emitDbDone(undefined);
    return session;
  }
  const msg = session.messages[msgIdx];
  const deterministicText = msg.text;
  const unmatched = deterministicText === helpText(session.lang);
  const db = opts?.db ?? resolveSandboxDb(session, store) ?? reg.sandboxDb ?? null;
  const excludeIds = new Set<string>([msg.id]);
  if (msgIdx > 0 && session.messages[msgIdx - 1]?.role === 'user') {
    excludeIds.add(session.messages[msgIdx - 1].id);
  }
  const approvalState = buildScopedApprovalState(session);
  const recentTurns = recentContextTurns(session, before, excludeIds);

  let mode: 'matched' | 'context-exploratory' | 'global-exploratory' = 'matched';
  let sandboxSummary: unknown = null;
  let contextData: unknown = undefined;

  if (unmatched) {
    if (session.activeContext !== 'all') {
      mode = 'context-exploratory';
      try {
        const ctxRes = buildContextGroundingData(session, db);
        contextData = ctxRes.data;
        msg.trace = [
          ...(msg.trace ?? []),
          {
            tool: 'context_db',
            sql: ctxRes.sql.length > 0 ? ctxRes.sql.join(' | ') : undefined,
            summary: L(session.lang,
              `Data contoh untuk bagian ini dibaca untuk menjawab pertanyaan Anda.`,
              `Sample data for this section was read to answer your question.`),
            detail: ctxRes.data,
          },
        ];
      } catch {
        contextData = undefined;
      }
    } else {
      mode = 'global-exploratory';
      if (db) {
        try {
          const summarized = db.summarize(session.id);
          sandboxSummary = summarized.summary;
          msg.trace = [
            ...(msg.trace ?? []),
            {
              tool: 'sandbox_summary',
              sql: summarized.sql.join(' | '),
              summary: L(session.lang, 'Ringkasan data contoh sesi ini dipakai untuk menjawab pesan bebas Anda.', 'This session’s sample-data summary is used to answer your free-form message.'),
              detail: summarized.summary,
            },
          ];
        } catch {
          sandboxSummary = null;
        }
      }
    }
  }

  const allowAiSuggestions =
    !session.pendingApproval &&
    !(session.activeContext === 'chat-katering' && (
      session.draftProduct ||
      session.pendingQuote ||
      (session.quote && session.quote.status !== 'approved')
    )) &&
    !(session.activeContext === 'reservasi-salon' && (
      Boolean(session.salonPending?.options.length) ||
      Boolean(session.waitingForStaffDay)
    ));

  emitDbDone(msg.trace);

  const grounding = {
    mode,
    activeContext: session.activeContext,
    userText: text,
    lang: session.lang,
    deterministicText: unmatched ? '' : deterministicText,
    trace: msg.trace ?? [],
    contextData,
    sandboxSummary,
    approvalState,
    recentTurns,
    requestSuggestions: allowAiSuggestions,
    computed: (session.activeContext === 'chat-katering' || session.activeContext === 'all')
      ? { catalogCount: session.catalog.length, production: session.production, activeContext: session.activeContext }
      : { activeContext: session.activeContext },
  };
  const aiResult = (opts?.stream || opts?.onToken)
    ? await generateGroundedTurnStream({
      env: kuonEnv,
      timeoutMs: opts?.kuonTimeoutMs,
      fetchFn: opts?.fetchFn,
      grounding,
      onToken: opts?.onToken,
    })
    : await generateGroundedTurn({
      env: kuonEnv,
      timeoutMs: opts?.kuonTimeoutMs,
      fetchFn: opts?.fetchFn,
      grounding,
    });
  // Penjaga kebocoran lintas konteks: balasan AI yang menyebut nama usulan
  // katering saat konteks aktif bukan katering, atau yang mengklaim jadwal
  // salon "tidak tersedia" padahal Fakta inti deterministik memuat jadwal,
  // ditolak — balasan deterministik yang dipertahankan.
  const foreignNames = session.activeContext !== 'chat-katering'
    ? [session.draftProduct?.nama, session.quote?.nama].filter((n): n is string => Boolean(n))
    : [];
  const leaksForeignCase = Boolean(aiResult)
    && foreignNames.some((n) => aiResult!.text.toLowerCase().includes(n.toLowerCase()));
  const salonUnavailableClaim = Boolean(aiResult) && session.activeContext === 'reservasi-salon'
    && /tidak tersedia|not available/i.test(aiResult!.text)
    && /bentrok|sudah terisi|jam kosong|slot kosong/i.test(deterministicText);
  if (aiResult && !leaksForeignCase && !salonUnavailableClaim) {
    msg.text = session.lang === 'id' ? plainSalonWording(aiResult.text) : aiResult.text;
    msg.aiReply = true;
    session.engine = 'kuon-1';
    if (allowAiSuggestions && aiResult.suggestions.length >= 2) {
      const draftLeakName = session.activeContext !== 'chat-katering' && session.draftProduct?.nama
        ? session.draftProduct.nama.toLowerCase()
        : null;
      const filteredSuggestions = draftLeakName
        ? aiResult.suggestions.filter((s) => !s.toLowerCase().includes(draftLeakName))
        : aiResult.suggestions;
      if (filteredSuggestions.length >= 2) {
        chips(session, filteredSuggestions);
      }
    }
  }
  return session;
}

/** Ganti istilah "bentrok" di balasan AI dengan bahasa sehari-hari untuk pebisnis awam. */
export function plainSalonWording(text: string): string {
  return text
    .replace(/\(\s*bentrok\s*\)/gi, '(sudah terisi)')
    .replace(/\byang bentrok\b/gi, (m) => (m[0] === 'Y' ? 'Yang jamnya sudah terisi' : 'yang jamnya sudah terisi'))
    .replace(/\bbentrok\b/gi, (m) => (m[0] === 'B' ? 'Sudah terisi' : 'sudah terisi'));
}

/** Jam dinding pertama di teks. Jam seperti 10.60 atau 25.00 tidak valid dan tidak dinormalisasi. */
function parseClock(text: string): { minutes: number; raw: string; valid: boolean } | null {
  const m = text.match(/(\d{1,2})[.:](\d{2})/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  const valid = h >= 0 && h <= 23 && min >= 0 && min <= 59;
  return { minutes: valid ? h * 60 + min : -1, raw: m[0], valid };
}

function parseTimeMinRaw(text: string): number {
  const c = parseClock(text);
  return c && c.valid ? c.minutes : -1;
}

/** Jam tidak valid: staf (dan hari bila disebut) tetap menunggu balasan jam yang benar. */
function salonInvalidTimeReply(session: ChatSession, staff: string, day: string | null, raw: string): void {
  const sal = salonDataset();
  focusCase(session, 'reservasi-salon');
  session.lastIntentKind = 'salon';
  session.waitingForStaffDay = staff;
  session.salonAwaitDay = day;
  const free = sal ? freeSlotsFor(sal, staff, 45, { hari: day ?? undefined, taken: salonTaken(session), limit: 1 })[0] : undefined;
  const example = free ? formatTimeMin(free.startMin) : null;
  pushAssistant(session, L(session.lang,
    `“${raw}” bukan jam yang valid untuk ${staff}${day ? ` hari ${day}` : ''} — menitnya harus 00–59. Balas dengan jam yang benar${example ? `, misalnya “${example}”` : ''}.`,
    `“${raw}” is not a valid time for ${staff}${day ? ` on ${locDay('en', day)}` : ''} — minutes must be 00–59. Reply with a valid time${example ? `, for example “${example}”` : ''}.`));
  if (free) chips(session, [L(session.lang, `Pilih ${free.hari} ${formatTimeMin(free.startMin)}`, `Choose ${locDay('en', free.hari)} ${formatTimeMin(free.startMin)}`)]);
}

function handleSalonIntent(session: ChatSession, store: Store, text: string, staff: string, jamMin: number | null): boolean {
  const sal = salonDataset();
  if (!sal) return false;
  focusCase(session, 'reservasi-salon');
  session.pendingApproval = null;
  session.waitingForStaffDay = null;
  session.salonAwaitDay = null;
  session.suggestionsManual = false;
  const day = parseDay(text);
  if (!day) {
    session.salonPending = null;
    session.waitingForStaffDay = staff;
    const allConflicts = unresolvedSalonConflictRequests(session, sal);
    const conflictDays = allConflicts
      .filter((r) => r.staf.toLowerCase() === staff.toLowerCase())
      .map((r) => ({ day: r.hari, jamMin: r.jamMin }));
    const days = [...new Set(sal.schedule.filter((s) => s.staff === staff).map((s) => s.hari))];
    const orderedDays = [...new Set([...conflictDays.map((c) => c.day), ...days])];
    pushAssistant(session, L(session.lang,
      `Jadwal ${staff} hari apa? Sebutkan harinya — misalnya “Cek jadwal ${staff} untuk Sabtu”. Hari yang ada di jadwal contoh: ${days.join(', ')}.`,
      `Which day for ${staff}? Name the day — for example “Can I book ${staff} on Saturday?”. Days in the sample schedule: ${days.map((d) => locDay('en', d)).join(', ')}.`));
    chips(session, orderedDays.slice(0, 3).map((d) => {
      const conf = conflictDays.find((c) => c.day === d);
      return conf
        ? L(session.lang, `Cek jadwal ${staff} ${d} ${formatTimeMin(conf.jamMin)}`, `Check ${staff} ${locDay('en', d)} ${formatTimeMin(conf.jamMin)}`)
        : L(session.lang, `Cek jadwal ${staff} ${d}`, `Check ${staff} ${locDay('en', d)}`);
    }));
    session.lastIntentKind = 'salon';
    return true;
  }
  if (jamMin === null) {
    const req = sal.requests.find((r) => r.staf.toLowerCase() === staff.toLowerCase() && r.hari.toLowerCase() === day.toLowerCase());
    if (req) {
      doSalonCheck(session, store, { staf: req.staf, hari: req.hari, jamMin: req.jamMin, durasiMenit: req.durasiMenit, nama: req.nama, layanan: req.layanan });
      return true;
    }
    const free = freeSlotsFor(sal, staff, 45, { hari: day, taken: salonTaken(session), limit: 3 });
    session.salonPending = { staff, hari: day, jamMin: 0, durasiMenit: 45, nama: 'Pelanggan salon', layanan: 'Layanan salon', options: free.map((s) => ({ id: s.id, label: slotLabel(s) })) };
    session.salonAwaitDay = day;
    session.waitingForStaffDay = staff;
    session.lastIntentKind = 'salon';
    const example = free[0] ? formatTimeMin(free[0].startMin) : null;
    pushAssistant(session, L(session.lang,
      `Pukul berapa untuk ${staff} hari ${day}? Slot kosong terdekat: ${free.map((s) => slotLabel(s)).join(', ') || '(tidak ada)'}.${free.length ? ` Balas dengan jamnya${example ? `, misalnya “${example}”` : ''}.` : ''}`,
      `What time for ${staff} on ${locDay('en', day)}? Nearest free slots: ${free.map((s) => locDay('en', slotLabel(s))).join(', ') || '(none)'}.${free.length ? ` Reply with the time${example ? `, for example “${example}”` : ''}.` : ''}`));
    if (free.length) chips(session, free.map((s) => L(session.lang, `Pilih ${day} ${formatTimeMin(s.startMin)}`, `Choose ${locDay('en', day)} ${formatTimeMin(s.startMin)}`)));
    return true;
  }
  const req = sal.requests.find((r) => r.staf.toLowerCase() === staff.toLowerCase() && r.hari.toLowerCase() === day.toLowerCase() && r.jamMin === jamMin);
  doSalonCheck(session, store, {
    staf: staff, hari: day, jamMin,
    durasiMenit: req?.durasiMenit ?? 45,
    nama: req?.nama ?? 'Pelanggan salon',
    layanan: req?.layanan ?? 'Layanan salon',
  });
  return true;
}



export interface DraftFieldsInput {
  nama?: unknown;
  harga?: unknown;
  minOrder?: unknown;
  satuan?: unknown;
  kategori?: unknown;
  deskripsi?: unknown;
}

function applyDraftFields(draft: ProductDraft, fields: DraftFieldsInput): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (fields.nama !== undefined) {
    const nama = typeof fields.nama === 'string' ? fields.nama.trim() : '';
    if (nama.length < 3 || nama.length > 80) errors.push('Nama menu wajib 3–80 karakter.');
    else draft.nama = nama;
  }
  if (fields.harga !== undefined) {
    const harga = parseFieldPrice(fields.harga);
    if (harga === null) errors.push('Harga tidak terbaca. Tulis misalnya 37.500 atau 35rb.');
    else draft.harga = harga;
  }
  if (fields.minOrder !== undefined) {
    const n = typeof fields.minOrder === 'number' ? fields.minOrder : parseNumberId(fields.minOrder);
    if (!Number.isInteger(n) || n < 1 || n > 100_000) errors.push('Minimum pesanan wajib bilangan bulat 1–100.000.');
    else draft.minOrder = n;
  }
  if (fields.satuan !== undefined) {
    const s = typeof fields.satuan === 'string' ? fields.satuan.trim().toLowerCase() : '';
    if (UNITS.includes(s)) draft.satuan = s;
    else if (s !== '') errors.push(`Satuan harus salah satu: ${UNITS.join(', ')}.`);
  }
  if (fields.kategori !== undefined) {
    const k = typeof fields.kategori === 'string' ? fields.kategori.trim().slice(0, 40) : '';
    draft.kategori = k || suggestKategori(draft.nama);
  }
  if (fields.deskripsi !== undefined) {
    draft.deskripsi = typeof fields.deskripsi === 'string' ? fields.deskripsi.trim().slice(0, 240) : '';
  }
  return { ok: errors.length === 0, errors };
}

/** Perbarui usulan dari kartu form (tanpa menyimpan). Menolak version basi. */
export function reviseDraft(reg: ChatSessions, store: Store, session: ChatSession, draftId: string, version: number, fields: DraftFieldsInput): { ok: boolean; message: string } {
  void reg;
  const draft = session.draftProduct;
  if (!draft || draft.id !== draftId) {
    return { ok: false, message: 'Usulan sudah tidak aktif (sudah disimpan atau dibatalkan). Tidak ada yang diubah.' };
  }
  if (draft.version !== version) {
    return { ok: false, message: `Usulan sudah berubah di server (versi ${draft.version}). Muat ulang usulan terbaru lalu coba lagi.` };
  }
  const applied = applyDraftFields(draft, fields);
  bumpDraft(draft);
  const trace = refreshDraft(session, store);
  if (!applied.ok) {
    const msg = applied.errors.join(' ');
    pushAssistant(session, L(session.lang, `Perubahan usulan belum bisa dipakai: ${msg}`, `Proposal changes cannot be used yet: ${msg}`), trace);
    return { ok: false, message: msg };
  }
  if (draft.duplicateOf) {
    pushAssistant(session, L(session.lang,
      `Nama “${draft.nama}” tetap bentrok dengan “${draft.duplicateOf.nama}” di katalog sesi. Ganti namanya sebelum simpan.`,
      `Name “${draft.nama}” still conflicts with “${draft.duplicateOf.nama}” in the session catalog. Rename it before saving.`), trace);
    return { ok: false, message: 'Nama bentrok dengan menu yang sudah ada.' };
  }
  if (draft.status === 'ready') {
    pushAssistant(session, L(session.lang,
      `Usulan diperbarui dan siap: “${draft.nama}” ${formatRupiah(draft.harga!)} per ${draft.satuan}, minimal ${draft.minOrder} ${draft.satuan}. Tekan “Simpan ke katalog” bila sudah benar.`,
      `Proposal updated and ready: “${draft.nama}” ${formatRupiah(draft.harga!)} per ${draft.satuan}, minimum ${draft.minOrder} ${draft.satuan}. Press “Save to catalog” when correct.`), trace);
  } else {
    const missingLabels = draft.missing.map((m) => (m === 'harga' ? (session.lang === 'id' ? 'harga' : 'price') : (session.lang === 'id' ? 'minimum pesanan' : 'minimum order'))).join(', ');
    pushAssistant(session, L(session.lang,
      `Usulan “${draft.nama}” diperbarui. Yang masih kurang: ${missingLabels}. Lengkapi lewat kartu ini atau balasan chat.`,
      `Proposal “${draft.nama}” updated. Still missing: ${missingLabels}. Complete it on this card or by chat reply.`), trace);
  }
  if (draft.status === 'ready') { session.suggestionsManual = false; session.suggestions = []; }
  else { const dc = draftChips(session, draft); if (dc.length) chips(session, dc); }
  return { ok: true, message: 'Usulan diperbarui.' };
}

/** Simpan dari tombol: validasi ulang penuh, terbitkan grant sekali pakai, tulis lewat tool, verifikasi baca-ulang. */
export function saveDraftFromButton(reg: ChatSessions, store: Store, session: ChatSession, draftId: string, version: number, fields: DraftFieldsInput): { ok: boolean; message: string; status: number } {
  const draft = session.draftProduct;
  if (!draft || draft.id !== draftId) {
    pushAssistant(session, L(session.lang,
      'Simpan ditolak: usulan ini sudah disimpan atau dibatalkan, jadi tidak ada penulisan kedua.',
      'Save rejected: this proposal was already saved or cancelled, so there is no second write.'));
    return { ok: false, message: 'Usulan sudah diputuskan.', status: 409 };
  }
  if (draft.version !== version) {
    pushAssistant(session, L(session.lang,
      `Simpan ditolak: kartu ini menampilkan usulan versi lama (versi server ${draft.version}). Periksa usulan terbaru pada kartu, lalu tekan simpan lagi. Menu belum ditulis.`,
      `Save rejected: this card shows an older proposal version (server version ${draft.version}). Review the latest proposal on the card, then press save again. The item was not written.`));
    return { ok: false, message: 'Usulan basi.', status: 409 };
  }
  const applied = applyDraftFields(draft, fields);
  bumpDraft(draft);
  const trace = refreshDraft(session, store);
  if (!applied.ok || draft.missing.length > 0) {
    const parts = [...applied.errors];
    if (draft.missing.includes('harga')) parts.push(L(session.lang, 'Harga belum terisi.', 'Price is still empty.'));
    if (draft.missing.includes('minOrder')) parts.push(L(session.lang, 'Minimum pesanan belum terisi.', 'Minimum order is still empty.'));
    const msg = parts.join(' ');
    pushAssistant(session, L(session.lang, `Belum bisa disimpan: ${msg} Lengkapi usulannya dulu — tidak ada yang ditulis.`, `Cannot save yet: ${msg} Complete the proposal first — nothing was written.`), trace);
    return { ok: false, message: msg, status: 400 };
  }
  if (draft.duplicateOf) {
    const msg = L(session.lang, `Nama “${draft.nama}” sudah ada sebagai “${draft.duplicateOf.nama}”. Menu belum ditulis.`, `Name “${draft.nama}” already exists as “${draft.duplicateOf.nama}”. The item was not written.`);
    pushAssistant(session, msg, trace);
    return { ok: false, message: msg, status: 409 };
  }
  draft.status = 'ready';
  const token = reg.issueGrant(session.id, draft.id, draft.version);
  try {
    const result = simpanMenuTool(reg, store, {
      sessionId: session.id,
      draftId: draft.id,
      version: draft.version,
      approvalToken: token,
      nama: draft.nama,
      harga: draft.harga!,
      minOrder: draft.minOrder!,
      satuan: draft.satuan,
      kategori: draft.kategori,
      deskripsi: draft.deskripsi,
    });
    const item = result.item as SessionCatalogItem;
    const verified = result.verified as Record<string, unknown>;
    const verifyTrace: ChatTraceStep[] = [
      ...trace,
      {
        tool: 'simpan_menu_katalog',
        sql: resolveSandboxDb(session, store) ? SQL.catalogInsert : undefined,
        summary: L(session.lang, `Menyimpan “${item.nama}” ke katalog.`, `Saved “${item.nama}” to the catalog.`),
        detail: result,
      },
      {
        tool: 'cari_katalog',
        sql: resolveSandboxDb(session, store) ? SQL.catalogSearch : undefined,
        summary: L(session.lang, `Verifikasi baca-ulang: “${String(verified.name)}” ditemukan di katalog sesi (${formatRupiah(Number(verified.priceIdr))}, minimal ${String(verified.minQty)} ${String(verified.unit)}). Jumlah menu sekarang ${session.catalog.length}.`, `Read-back verification: “${String(verified.name)}” found in the session catalog (${formatRupiah(Number(verified.priceIdr))}, minimum ${String(verified.minQty)} ${String(verified.unit)}). Item count is now ${session.catalog.length}.`),
        detail: result,
      },
    ];
    pushAssistant(session, L(session.lang,
      `“${item.nama}” sudah masuk katalog. Saya cek lagi: ${formatRupiah(item.harga)} per ${item.satuan}, minimal ${item.minOrder} ${item.satuan}. Sekarang ada ${session.catalog.length} menu. Mau saya hitungkan rincian harganya?`,
      `Saved to this session catalog: “${item.nama}” — ${formatRupiah(item.harga)} per ${item.satuan}, minimum ${item.minOrder} ${item.satuan}${item.kategori ? `, category ${item.kategori}` : ''}. The catalog now has ${session.catalog.length} items. This product exists only in this browser session; other visitors still see the original catalog. Want a price breakdown for this new item?`), verifyTrace);
    session.suggestionsManual = false;
    session.suggestions = [];
    session.quote = null;
    session.pendingQuote = null;
    return { ok: true, message: 'Tersimpan.', status: 200 };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    pushAssistant(session, L(session.lang, `Simpan gagal dan tidak ada yang ditulis: ${msg}`, `Save failed and nothing was written: ${msg}`), trace);
    return { ok: false, message: msg, status: 409 };
  }
}

export function cancelDraft(session: ChatSession): void {
  if (!session.draftProduct) return;
  const name = session.draftProduct.nama;
  session.draftProduct = null;
  pushAssistant(session, L(session.lang,
    `Usulan “${name}” dibatalkan dari kartu usulan. Tidak ada yang ditulis — jumlah menu tetap ${session.catalog.length}.`,
    `Proposal “${name}” cancelled from the proposal card. Nothing was written — the item count stays at ${session.catalog.length}.`));
  session.suggestionsManual = false;
  session.suggestions = [];
}

/** Tanda tangan isi yang ditawarkan ke pelanggan — dipakai membandingkan usulan lama vs hitung ulang. */
function offerSignature(x: QuoteDraft): string {
  return JSON.stringify({
    status: x.status, meetsMinimum: x.meetsMinimum, fits: x.fits,
    stockOk: x.stockOk, stockUnknown: x.stockUnknown, minQtyStockOk: x.minQtyStockOk,
    altItemId: x.altItemId, altTotal: x.altTotal,
    alternatives: x.alternatives.map((a) => a.day),
    remaining: x.remaining, capacity: x.capacity,
    waText: x.waText,
  });
}

export function approveQuote(session: ChatSession, store: Store, quoteId: string): { ok: boolean; message: string; status: number } {
  const q = session.quote;
  if (!q || q.id !== quoteId) {
    return { ok: false, message: 'Rincian harga sudah berubah atau dibatalkan. Periksa kartu rincian terbaru.', status: 409 };
  }
  if (q.status === 'approved') {
    return { ok: false, message: 'Rincian ini sudah disetujui sebelumnya.', status: 409 };
  }
  // Hitung ulang PENUH dengan logika yang sama seperti saat usulan dibuat:
  // stok bahan (termasuk cukup untuk minimum dan untuk alternatif yang ditawarkan),
  // kapasitas hari itu, dan menu alternatif. Persetujuan hanya boleh memfinalkan
  // isi yang persis sama dengan yang sudah dilihat owner.
  const item = session.catalog.find((c) => c.id === q.itemId);
  if (!item) {
    pushAssistant(session, L(session.lang,
      'Persetujuan ditolak: menu rincian ini sudah tidak ada di katalog. Saya tidak menyetujui usulan lama.',
      'Approval refused: this breakdown item is no longer in the catalog. I did not approve the old proposal.'));
    return { ok: false, message: 'Menu rincian tidak ditemukan saat dicek ulang.', status: 409 };
  }
  const { quote: fresh, trace } = buildQuote(session, store, item, q.qty, q.day);
  const refuseStale = (reasonId: string, reasonEn: string) => {
    session.quote = fresh;
    pushAssistant(session, L(session.lang,
      `Persetujuan ditolak: ${reasonId} Usulan lama tidak saya setujui — kartu di bawah sudah diperbarui dengan hasil cek terbaru. Periksa isinya, lalu setujui lagi bila sudah benar.\n\n${quoteAssistantText(session, fresh, item)}`,
      `Approval refused: ${reasonEn} I did not approve the old proposal — the card below now shows the latest recheck. Review it, then approve again if it is correct.\n\n${quoteAssistantText(session, fresh, item)}`), trace);
    fresh.messageId = session.messages.at(-1)?.id;
    session.suggestionsManual = false;
    session.suggestions = [];
    return { ok: false, message: 'Usulan lama sudah tidak sesuai data terbaru — kartu diperbarui, periksa lalu setujui lagi.', status: 409 };
  };
  if (fresh.stockUnknown) {
    return refuseStale(
      'data stok demo tidak terbaca saat dicek ulang, jadi saya tidak menyatakan menu ini tersedia.',
      'the demo stock data could not be read on recheck, so I am not declaring this item available.',
    );
  }
  if (offerSignature(fresh) !== offerSignature(q)) {
    return refuseStale(
      'stok atau kapasitas sudah berubah sejak usulan ini dibuat, sehingga pilihan yang ditawarkan ikut berubah.',
      'stock or capacity changed since this proposal was made, so the options offered changed too.',
    );
  }
  // Isi identik dengan yang sudah dicek ulang — aman difinalkan.
  if (fresh.status === 'ready') {
    q.status = 'approved';
    pushAssistant(session, L(session.lang,
      `Rincian harga ${q.nama} untuk ${q.day} disetujui admin setelah stok, minimum, dan kapasitas dicek ulang. Usulan pesan WhatsApp di kartu siap dibuka — admin yang mengirimnya, dan ini bukan pesanan jadi. Total ${formatRupiah(q.total)}.`,
      `The price breakdown for ${q.nama} for ${locDay('en', q.day)} was approved by the admin after stock, minimum, and capacity were rechecked. The WhatsApp proposal on the card is ready to open — the admin sends it, and this is not a confirmed order. Total ${formatRupiah(q.total)}.`));
  } else if (!q.meetsMinimum) {
    // Usulan berisi pilihan untuk pelanggan. Hanya harga opsi yang valid yang disebut
    // sebagai disetujui — total permintaan di bawah minimum TIDAK pernah jadi totalnya.
    const prices = validOptionPrices(q, session.lang, item.satuan);
    if (!prices.length) {
      pushAssistant(session, L(session.lang,
        'Usulan ini tidak saya finalkan: tidak ada pilihan yang memenuhi minimum, kapasitas, dan stok, jadi tidak ada harga opsi yang bisa disetujui. Gunakan “Tanya pelanggan dulu” di kartu untuk menyiapkan pesan klarifikasi.',
        'I did not finalize this proposal: no option meets the minimum, capacity, and stock, so there is no option price to approve. Use “Ask the customer first” on the card to prepare a clarification message.'));
      return { ok: false, message: 'Tidak ada opsi valid untuk disetujui. Gunakan “Tanya pelanggan dulu”.', status: 409 };
    }
    q.status = 'approved';
    pushAssistant(session, L(session.lang,
      `Usulan balasan untuk ${q.nama} (${q.day}) difinalkan setelah dicek ulang. Isinya menawarkan pilihan ke pelanggan — belum ada pesanan yang dibuat dan belum ada yang terkirim. Admin yang membuka usulan pesan WhatsApp di kartu dan mengirimnya.\nHarga opsi yang disetujui dalam usulan: ${prices.join('; ')}.`,
      `The proposed reply for ${q.nama} (${locDay('en', q.day)}) is finalized after rechecking. It offers the customer choices — no order has been created and nothing has been sent. The admin opens the WhatsApp proposal on the card and sends it.\nOption prices approved in this proposal: ${prices.join('; ')}.`));
  } else {
    pushAssistant(session, L(session.lang,
      'Rincian ini belum bisa disetujui karena dapur penuh atau stok kurang untuk jumlah ini. Di kartu ada pilihan lain, atau siapkan pesan untuk tanya pelanggan dulu.',
      'This breakdown cannot be approved yet because the kitchen is full or stock is short for this quantity. The card offers other options, or prepare a message asking the customer first.'));
    return { ok: false, message: 'Rincian belum memenuhi syarat.', status: 409 };
  }
  logApprovalAudit(session, store, 'chat-katering', 'approve_quote', `Rincian harga ${q.nama} (${q.id}, ${q.qty} untuk ${q.day}) disetujui setelah dicek ulang dan dicatat di riwayat keputusan sesi.`);
  q.messageId = session.messages.at(-1)?.id;
  session.suggestionsManual = false;
  session.suggestions = [];
  return { ok: true, message: 'Disetujui.', status: 200 };
}

/**
 * Revisi jumlah/hari penawaran dari tombol kartu: hitung ulang penuh lewat
 * buildQuote (harga, minimum, slot produksi) tanpa pesan pengguna buatan dan
 * tanpa menyetujui. quoteId basi atau penawaran yang sudah disetujui ditolak.
 */
export function reviseQuote(session: ChatSession, store: Store, quoteId: string, qtyRaw: unknown, dayRaw: unknown, itemIdRaw?: unknown): { ok: boolean; message: string; status: number } {
  const q = session.quote;
  if (!q || q.id !== quoteId) {
    return { ok: false, message: 'Rincian harga sudah berubah atau dibatalkan. Periksa kartu rincian terbaru.', status: 409 };
  }
  if (q.status === 'approved') {
    return { ok: false, message: 'Rincian yang sudah disetujui tidak bisa diubah.', status: 409 };
  }
  const qty = typeof qtyRaw === 'number' ? qtyRaw : Number(qtyRaw);
  if (!Number.isInteger(qty) || qty < 1 || qty > 999_999) {
    return { ok: false, message: 'Jumlah rincian wajib bilangan bulat positif.', status: 400 };
  }
  const day = typeof dayRaw === 'string' ? dayRaw : '';
  if (!session.production[day]) {
    return { ok: false, message: `Hari “${day}” tidak ada di data produksi.`, status: 400 };
  }
  const item = (typeof itemIdRaw === 'string' && itemIdRaw)
    ? session.catalog.find((c) => c.id === itemIdRaw)
    : session.catalog.find((c) => c.id === q.itemId);
  if (!item) {
    return { ok: false, message: 'Menu rincian ini sudah tidak ada di katalog sesi.', status: 409 };
  }
  const { quote, trace } = buildQuote(session, store, item, qty, day);
  session.quote = quote;
  session.pendingQuote = null;
  pushAssistant(session, quoteAssistantText(session, quote, item), trace);
  quote.messageId = session.messages.at(-1)?.id;
  session.suggestionsManual = false;
  session.suggestions = [];
  return { ok: true, message: 'Rincian diperbarui.', status: 200 };
}

export function cancelQuote(session: ChatSession): void {
  if (!session.quote || session.quote.status === 'approved') return;
  session.quote = null;
  session.pendingQuote = null;
  pushAssistant(session, L(session.lang,
    'Rincian harga dibatalkan dari kartu. Tidak ada berkas yang dibuat dan tidak ada pesan yang terkirim.',
    'Price breakdown cancelled from the card. No file was created and no message was sent.'));
  session.suggestionsManual = false;
  session.suggestions = [];
}

/** Tool MCP tambahan untuk katalog sesi. Write selalu menolak tanpa grant server yang sah. */
export interface ChatMcpToolDef {
  name: string;
  description: string;
  inputShape: Record<string, z.ZodTypeAny>;
  handler: (args: Record<string, unknown>) => unknown;
}

export function buildChatMcpTools(reg: ChatSessions, store: Store): ChatMcpToolDef[] {
  void store;
  return [
    {
      name: 'daftar_katalog_sesi',
      description: 'Membaca katalog katering sesi demo (15 menu pack + produk baru sesi itu bila sessionId diberikan). Read-only.',
      inputShape: { sessionId: z.string().optional().describe('ID sesi chat demo; kosongkan untuk katalog pack awal (15 menu)') },
      handler: (args) => {
        const sessionId = typeof args.sessionId === 'string' && args.sessionId ? args.sessionId : null;
        if (sessionId) {
          const session = reg.get(sessionId);
          if (!session) throw new Error('Sesi tidak ditemukan atau sudah kedaluwarsa.');
          return { sessionId, catalogCount: session.catalog.length, items: session.catalog.map((c) => ({ id: c.id, nama: c.nama, harga: c.harga, minOrder: c.minOrder, satuan: c.satuan, kategori: c.kategori, deskripsi: c.deskripsi, isNew: Boolean(c.isNew) })) };
        }
        const base = baseCatalogFromPack();
        return { sessionId: null, catalogCount: base.length, items: base.map((c) => ({ id: c.id, nama: c.nama, harga: c.harga, minOrder: c.minOrder, satuan: c.satuan, kategori: c.kategori, deskripsi: c.deskripsi, isNew: false })) };
      },
    },
    {
      name: 'periksa_nama_menu',
      description: 'Memeriksa apakah nama menu sudah ada (normalisasi) di katalog sesi/pack. Read-only.',
      inputShape: {
        nama: z.string().describe('Nama menu yang diperiksa'),
        sessionId: z.string().optional().describe('ID sesi chat demo; kosongkan untuk katalog pack awal'),
      },
      handler: (args) => {
        const nama = typeof args.nama === 'string' ? args.nama : '';
        const sessionId = typeof args.sessionId === 'string' && args.sessionId ? args.sessionId : null;
        const catalog = sessionId ? reg.get(sessionId)?.catalog : baseCatalogFromPack();
        if (!catalog) throw new Error('Sesi tidak ditemukan atau sudah kedaluwarsa.');
        const dup = findDuplicate(catalog, nama);
        return { nama, duplicate: dup ? { id: dup.id, nama: dup.nama, harga: dup.harga, minOrder: dup.minOrder, satuan: dup.satuan } : null, catalogCount: catalog.length };
      },
    },
    {
      name: 'simpan_menu_katalog',
      description: 'Menulis menu baru ke katalog sesi demo. Write-tool: wajib approvalToken server yang terikat pada draf+sesi (diterbitkan hanya saat tombol Simpan ditekan). Panggilan langsung tanpa token sah selalu ditolak.',
      inputShape: {
        sessionId: z.string(),
        draftId: z.string(),
        approvalToken: z.string().describe('Token approval satu kali dari server; tanpa ini panggilan ditolak'),
        nama: z.string(),
        harga: z.number(),
        minOrder: z.number(),
        satuan: z.string(),
        kategori: z.string().optional(),
        deskripsi: z.string().optional(),
      },
      handler: (args) => {
        const harga = parseFieldPrice(args.harga);
        const minOrder = typeof args.minOrder === 'number' ? args.minOrder : parseNumberId(args.minOrder);
        if (harga === null) throw new Error('Harga tidak terbaca.');
        if (!Number.isInteger(minOrder) || minOrder < 1) throw new Error('minOrder wajib bilangan bulat positif.');
        const sessionId = String(args.sessionId ?? '');
        const draftId = String(args.draftId ?? '');
        const session = reg.get(sessionId);
        const version = session?.draftProduct && session.draftProduct.id === draftId ? session.draftProduct.version : -1;
        return simpanMenuTool(reg, store, {
          sessionId,
          draftId,
          version,
          approvalToken: String(args.approvalToken ?? ''),
          nama: String(args.nama ?? ''),
          harga,
          minOrder,
          satuan: String(args.satuan ?? 'kotak'),
          kategori: String(args.kategori ?? ''),
          deskripsi: String(args.deskripsi ?? ''),
        });
      },
    },
  ];
}
