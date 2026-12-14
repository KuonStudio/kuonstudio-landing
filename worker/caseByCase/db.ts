/**
 * Sandbox SQLite per-sesi untuk Durable Object CaseByCaseDemo.
 *
 * Satu database SQLite milik DO "main", isolasi antar pengunjung lewat
 * kolom session_id pada semua tabel yang berubah (katalog, stok, produksi,
 * pesanan, booking, pengadaan, ulasan, audit). Dokumen SDM bersifat global.
 *
 * Lapisan ini hanya bergantung pada interface minimal SqlStorageLike:
 * - produksi: ctx.storage.sql Cloudflare Durable Objects (SQLite-backed)
 * - uji lokal: DatabaseSync node:sqlite (Node 22) dibungkus shim yang sama
 *
 * Bila ctx.storage.sql tidak tersedia (mock lama), pemanggil memakai
 * fallback state in-memory dan dbEngine dilaporkan 'memory'.
 */

import {
  seedErpInventory,
  seedFoodCost,
  seedGlJournals,
  seedGoodsReceipts,
  seedPurchaseRequests,
  seedRfqQuotes,
  type ErpInventorySeedRow,
  type FoodCostSeedRow,
  type GlJournalSeedRow,
  type GoodsReceiptSeedRow,
  type PurchaseRequestSeedRow,
  type RfqQuoteSeedRow,
} from './backOfficeData';
import {
  budgetStatusFor,
  budgetUtilizationPct,
  seedBudgets,
  seedFixedAssets,
  seedProductionOrders,
  seedSalesDaily,
  type BudgetSeedRow,
  type FixedAssetSeedRow,
  type ProductionOrderSeedRow,
  type SalesDailySeedRow,
} from './erpSuiteData';

export type SqlParam = string | number | null;

export interface SqlStorageLike {
  exec(sql: string, ...params: SqlParam[]): Iterable<Record<string, unknown>>;
}

export interface CatalogDbRow {
  id: string;
  session_id: string;
  nama: string;
  harga: number;
  min_order: number;
  satuan: string;
  kategori: string;
  deskripsi: string;
  is_new: number;
}

export interface StockDbRow {
  stock_id: string;
  session_id: string;
  label: string;
  unit: string;
  available: number;
  recipe_json: string;
}

export interface StockNeedDb {
  stockId: string;
  label: string;
  unit: string;
  perUnit: number;
  required: number;
  available: number | null;
  enough: boolean;
}

export interface ProductionDbRow {
  day: string;
  session_id: string;
  capacity: number;
  booked: number;
}

export interface OrderDbRow {
  order_id: string;
  session_id: string;
  customer_name: string;
  channel: string;
  status: string;
  promised_date: string;
  courier: string;
  tracking_no: string;
  delayed_days: number;
  raw_json: string;
}

export interface BookingDbRow {
  slot_id: string;
  session_id: string;
  staff: string;
  day: string;
  time_label: string;
  customer: string;
  service: string;
  status: string;
}

export interface ProcurementDbRow {
  po_id: string;
  session_id: string;
  supplier: string;
  item: string;
  ordered_qty: number;
  received_qty: number;
  po_price: number;
  billed_price: number;
  sj_id: string;
  invoice_id: string;
}

export interface ReviewDbRow {
  review_id: string;
  session_id: string;
  branch: string;
  rating: number;
  theme: string;
  text: string;
}

export interface HrDocRow {
  section_id: string;
  title: string;
  content: string;
}

export interface ErpInventoryDbRow {
  sku: string;
  session_id: string;
  item_name: string;
  unit: string;
  stock_qty: number;
  min_stock: number;
  unit_price: number;
  preferred_vendor: string;
  warehouse: string;
  updated_at: string;
}

export interface PurchaseRequestDbRow {
  pr_id: string;
  session_id: string;
  requester: string;
  outlet: string;
  item_name: string;
  sku: string;
  qty: number;
  unit: string;
  unit_price: number;
  est_total: number;
  vendor: string;
  status: string;
  approval_level: string;
  note: string;
  is_new: number;
  created_at: string;
}

export interface GoodsReceiptDbRow {
  doc_id: string;
  session_id: string;
  doc_type: string;
  ref_po: string;
  counterparty: string;
  item_name: string;
  sku: string;
  ordered_qty: number;
  received_qty: number;
  unit: string;
  status: string;
  note: string;
  is_new: number;
  created_at: string;
}

export interface AuditDbRow {
  id: number;
  session_id: string;
  context: string;
  tool_name: string;
  sql_preview: string;
  summary: string;
  actor: string;
  created_at: string;
}

export interface SandboxSeed {
  catalog: Array<{ id: string; nama: string; harga: number; minOrder: number; satuan: string; kategori: string; deskripsi: string; isNew?: boolean }>;
  stock: Array<{ stockId: string; label: string; unit: string; available: number; recipeJson: string }>;
  production: Array<{ day: string; capacity: number; booked: number }>;
  orders: Array<{ orderId: string; customerName: string; channel: string; status: string; promisedDate: string; courier: string; trackingNo: string; delayedDays: number; rawJson: string }>;
  bookings: Array<{ slotId: string; staff: string; day: string; timeLabel: string; customer: string; service: string; status: string }>;
  procurement: Array<{ poId: string; supplier: string; item: string; orderedQty: number; receivedQty: number; poPrice: number; billedPrice: number; sjId: string; invoiceId: string }>;
  reviews: Array<{ reviewId: string; branch: string; rating: number; theme: string; text: string }>;
  hrDocs: Array<{ sectionId: string; title: string; content: string }>;
}

/** SQL kanonis yang dipakai lapisan ini; string yang sama dipajang pada trace chat. */
export const SQL = {
  catalogBySession: 'SELECT id, nama, harga, min_order, satuan, kategori, deskripsi, is_new FROM sandbox_catalog WHERE session_id = ?',
  catalogSearch: 'SELECT id, nama, harga, min_order, satuan, kategori, deskripsi, is_new FROM sandbox_catalog WHERE session_id = ? AND lower(nama) LIKE ?',
  catalogById: 'SELECT id, nama, harga, min_order, satuan FROM sandbox_catalog WHERE session_id = ? AND id = ?',
  catalogByName: 'SELECT id, nama, harga, min_order, satuan FROM sandbox_catalog WHERE session_id = ? AND lower(nama) = lower(?)',
  catalogLikeName: 'SELECT id, nama, harga, min_order, satuan FROM sandbox_catalog WHERE session_id = ? AND lower(nama) LIKE ? LIMIT 1',
  catalogInsert: 'INSERT INTO sandbox_catalog (id, session_id, nama, harga, min_order, satuan, kategori, deskripsi, is_new) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
  catalogCount: 'SELECT COUNT(*) AS n FROM sandbox_catalog WHERE session_id = ?',
  stockBySession: 'SELECT stock_id, label, unit, available, recipe_json FROM sandbox_stock WHERE session_id = ?',
  productionByDay: 'SELECT day, capacity, booked FROM sandbox_production WHERE session_id = ? AND lower(day) = lower(?)',
  productionBySession: 'SELECT day, capacity, booked FROM sandbox_production WHERE session_id = ? ORDER BY day',
  orderById: 'SELECT order_id, customer_name, channel, status, promised_date, courier, tracking_no, delayed_days, raw_json FROM sandbox_orders WHERE session_id = ? AND order_id = ?',
  ordersCount: 'SELECT COUNT(*) AS n FROM sandbox_orders WHERE session_id = ?',
  lateOrders: 'SELECT order_id, customer_name, status, promised_date, courier, delayed_days FROM sandbox_orders WHERE session_id = ? AND delayed_days > 0 ORDER BY order_id',
  bookingBySlot: 'SELECT slot_id, staff, day, time_label, customer, service, status FROM sandbox_bookings WHERE session_id = ? AND slot_id = ?',
  bookedSlotIds: "SELECT slot_id FROM sandbox_bookings WHERE session_id = ? AND status IN ('seed_booked','blocked','confirmed')",
  bookingInsert: 'INSERT INTO sandbox_bookings (slot_id, session_id, staff, day, time_label, customer, service, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  bookingsBySession: 'SELECT slot_id, staff, day, time_label, customer, service, status FROM sandbox_bookings WHERE session_id = ?',
  procurementBySession: 'SELECT po_id, supplier, item, ordered_qty, received_qty, po_price, billed_price, sj_id, invoice_id FROM sandbox_procurement WHERE session_id = ?',
  reviewsByBranch: 'SELECT review_id, branch, rating, theme, text FROM sandbox_reviews WHERE session_id = ? AND lower(branch) = lower(?) ORDER BY rating ASC',
  reviewsBySession: 'SELECT review_id, branch, rating, theme, text FROM sandbox_reviews WHERE session_id = ?',
  reviewStats: 'SELECT branch, COUNT(*) AS count, AVG(rating) AS avg_rating, SUM(CASE WHEN rating <= 2 THEN 1 ELSE 0 END) AS low_count FROM sandbox_reviews WHERE session_id = ? GROUP BY branch',
  reviewLowSamples: 'SELECT review_id, branch, rating, theme, text FROM sandbox_reviews WHERE session_id = ? AND rating <= 2 ORDER BY rating ASC LIMIT 5',
  hrDocsSearch: 'SELECT section_id, title, content FROM sandbox_hr_docs WHERE lower(title) LIKE ? OR lower(content) LIKE ?',
  hrDocsList: 'SELECT section_id, title, content FROM sandbox_hr_docs ORDER BY section_id',
  glBySession: 'SELECT journal_id, posting_date, posting_time, outlet, account_code, account_name, counterpart_code, amount, status, flag_reason, memo, reviewed FROM sandbox_gl_journals WHERE session_id = ? ORDER BY journal_id',
  glById: 'SELECT journal_id, posting_date, posting_time, outlet, account_code, account_name, counterpart_code, amount, status, flag_reason, memo, reviewed FROM sandbox_gl_journals WHERE session_id = ? AND upper(journal_id) = upper(?)',
  glMarkReviewed: 'UPDATE sandbox_gl_journals SET reviewed = 1 WHERE session_id = ? AND upper(journal_id) = upper(?)',
  foodCostBySession: 'SELECT row_id, outlet, ingredient, unit, portions_sold, theoretical_qty, actual_qty, variance_qty, variance_pct, unit_cost, variance_idr, recorded_waste, status, reviewed FROM sandbox_food_cost WHERE session_id = ? ORDER BY row_id',
  foodCostByOutlet: 'SELECT row_id, outlet, ingredient, unit, portions_sold, theoretical_qty, actual_qty, variance_qty, variance_pct, unit_cost, variance_idr, recorded_waste, status, reviewed FROM sandbox_food_cost WHERE session_id = ? AND lower(outlet) = lower(?) ORDER BY row_id',
  foodCostMarkReviewed: 'UPDATE sandbox_food_cost SET reviewed = 1 WHERE session_id = ? AND row_id = ?',
  rfqBySession: 'SELECT quote_id, vendor, item, qty, unit_price, tax_included, shipping_idr, landed_total, lead_time_days, payment_terms, cert_compliant, compliance_note, selected FROM sandbox_rfq_quotes WHERE session_id = ? ORDER BY quote_id',
  rfqById: 'SELECT quote_id, vendor, item, qty, unit_price, tax_included, shipping_idr, landed_total, lead_time_days, payment_terms, cert_compliant, compliance_note, selected FROM sandbox_rfq_quotes WHERE session_id = ? AND upper(quote_id) = upper(?)',
  rfqMarkSelected: 'UPDATE sandbox_rfq_quotes SET selected = CASE WHEN upper(quote_id) = upper(?) THEN 1 ELSE 0 END WHERE session_id = ?',
  erpInventoryBySession: 'SELECT sku, item_name, unit, stock_qty, min_stock, unit_price, preferred_vendor, warehouse, updated_at FROM sandbox_erp_inventory WHERE session_id = ? ORDER BY sku',
  erpInventoryBySku: 'SELECT sku, item_name, unit, stock_qty, min_stock, unit_price, preferred_vendor, warehouse, updated_at FROM sandbox_erp_inventory WHERE session_id = ? AND sku = ?',
  purchaseRequestsBySession: 'SELECT pr_id, requester, outlet, item_name, sku, qty, unit, unit_price, est_total, vendor, status, approval_level, note, is_new, created_at FROM sandbox_purchase_requests WHERE session_id = ? ORDER BY pr_id',
  purchaseRequestInsert: 'INSERT INTO sandbox_purchase_requests (pr_id, session_id, requester, outlet, item_name, sku, qty, unit, unit_price, est_total, vendor, status, approval_level, note, is_new, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  goodsReceiptsBySession: 'SELECT doc_id, doc_type, ref_po, counterparty, item_name, sku, ordered_qty, received_qty, unit, status, note, is_new, created_at FROM sandbox_goods_receipts WHERE session_id = ? ORDER BY doc_id',
  goodsReceiptById: 'SELECT doc_id, doc_type, ref_po, counterparty, item_name, sku, ordered_qty, received_qty, unit, status, note, is_new, created_at FROM sandbox_goods_receipts WHERE session_id = ? AND upper(doc_id) = upper(?)',
  goodsReceiptInsert: 'INSERT INTO sandbox_goods_receipts (doc_id, session_id, doc_type, ref_po, counterparty, item_name, sku, ordered_qty, received_qty, unit, status, note, is_new, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  goodsReceiptUpdatePo: 'UPDATE sandbox_goods_receipts SET received_qty = ?, status = ?, note = ? WHERE session_id = ? AND upper(doc_id) = upper(?)',
  erpInventoryAdjust: 'UPDATE sandbox_erp_inventory SET stock_qty = stock_qty + ? WHERE session_id = ? AND sku = ?',
  productionOrdersBySession: 'SELECT wo_id, product_name, target_qty, unit, ingredient_sku, ingredient_name, ingredient_per_unit, ingredient_unit, est_cogs_total, outlet, status, note, is_new, created_at FROM sandbox_production_orders WHERE session_id = ? ORDER BY wo_id',
  productionOrderById: 'SELECT wo_id, product_name, target_qty, unit, ingredient_sku, ingredient_name, ingredient_per_unit, ingredient_unit, est_cogs_total, outlet, status, note, is_new, created_at FROM sandbox_production_orders WHERE session_id = ? AND upper(wo_id) = upper(?)',
  productionOrderInsert: 'INSERT INTO sandbox_production_orders (wo_id, session_id, product_name, target_qty, unit, ingredient_sku, ingredient_name, ingredient_per_unit, ingredient_unit, est_cogs_total, outlet, status, note, is_new, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  productionOrderComplete: 'UPDATE sandbox_production_orders SET status = ?, is_new = 1 WHERE session_id = ? AND upper(wo_id) = upper(?)',
  salesBySession: 'SELECT shift_id, shift_date, outlet, pos_total, cash_expected, cash_actual, qris_total, void_count, void_idr, variance_idr, status, note, reconciled, created_at FROM sandbox_sales_daily WHERE session_id = ? ORDER BY shift_id',
  salesByShift: 'SELECT shift_id, shift_date, outlet, pos_total, cash_expected, cash_actual, qris_total, void_count, void_idr, variance_idr, status, note, reconciled, created_at FROM sandbox_sales_daily WHERE session_id = ? AND upper(shift_id) = upper(?)',
  salesUpdateRecon: 'UPDATE sandbox_sales_daily SET status = ?, reconciled = 1 WHERE session_id = ? AND upper(shift_id) = upper(?)',
  budgetsBySession: 'SELECT budget_id, department, category, period_label, allocated_idr, spent_idr, status, last_transfer_note, updated_at FROM sandbox_budgets WHERE session_id = ? ORDER BY budget_id',
  budgetsById: 'SELECT budget_id, department, category, period_label, allocated_idr, spent_idr, status, last_transfer_note, updated_at FROM sandbox_budgets WHERE session_id = ? AND upper(budget_id) = upper(?)',
  budgetUpdateAllocated: 'UPDATE sandbox_budgets SET allocated_idr = ?, status = ?, last_transfer_note = ?, updated_at = ? WHERE session_id = ? AND upper(budget_id) = upper(?)',
  fixedAssetsBySession: 'SELECT asset_id, asset_name, location, acquire_date, cost_idr, useful_life_months, monthly_depr_idr, book_value_idr, maintenance_due, depr_posted, status, updated_at FROM sandbox_fixed_assets WHERE session_id = ? ORDER BY asset_id',
  fixedAssetPostDepr: 'UPDATE sandbox_fixed_assets SET depr_posted = 1, book_value_idr = ? WHERE session_id = ? AND upper(asset_id) = upper(?)',
  auditInsert: 'INSERT INTO sandbox_audit_log (session_id, context, tool_name, sql_preview, summary, actor, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  auditBySession: 'SELECT id, session_id, context, tool_name, sql_preview, summary, actor, created_at FROM sandbox_audit_log WHERE session_id = ? ORDER BY id',
} as const;

const SCHEMA: string[] = [
  'CREATE TABLE IF NOT EXISTS sandbox_catalog (id TEXT NOT NULL, session_id TEXT NOT NULL, nama TEXT NOT NULL, harga REAL NOT NULL, min_order REAL NOT NULL, satuan TEXT NOT NULL, kategori TEXT NOT NULL, deskripsi TEXT NOT NULL, is_new INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (session_id, id))',
  'CREATE TABLE IF NOT EXISTS sandbox_stock (stock_id TEXT NOT NULL, session_id TEXT NOT NULL, label TEXT NOT NULL, unit TEXT NOT NULL, available REAL NOT NULL, recipe_json TEXT NOT NULL, PRIMARY KEY (session_id, stock_id))',
  'CREATE TABLE IF NOT EXISTS sandbox_production (day TEXT NOT NULL, session_id TEXT NOT NULL, capacity REAL NOT NULL, booked REAL NOT NULL, PRIMARY KEY (session_id, day))',
  'CREATE TABLE IF NOT EXISTS sandbox_orders (order_id TEXT NOT NULL, session_id TEXT NOT NULL, customer_name TEXT NOT NULL, channel TEXT NOT NULL, status TEXT NOT NULL, promised_date TEXT NOT NULL, courier TEXT NOT NULL, tracking_no TEXT NOT NULL, delayed_days REAL NOT NULL, raw_json TEXT NOT NULL, PRIMARY KEY (session_id, order_id))',
  'CREATE TABLE IF NOT EXISTS sandbox_bookings (slot_id TEXT NOT NULL, session_id TEXT NOT NULL, staff TEXT NOT NULL, day TEXT NOT NULL, time_label TEXT NOT NULL, customer TEXT NOT NULL, service TEXT NOT NULL, status TEXT NOT NULL, PRIMARY KEY (session_id, slot_id))',
  'CREATE TABLE IF NOT EXISTS sandbox_procurement (po_id TEXT NOT NULL, session_id TEXT NOT NULL, supplier TEXT NOT NULL, item TEXT NOT NULL, ordered_qty REAL NOT NULL, received_qty REAL NOT NULL, po_price REAL NOT NULL, billed_price REAL NOT NULL, sj_id TEXT NOT NULL, invoice_id TEXT NOT NULL, PRIMARY KEY (session_id, po_id))',
  'CREATE TABLE IF NOT EXISTS sandbox_reviews (review_id TEXT NOT NULL, session_id TEXT NOT NULL, branch TEXT NOT NULL, rating REAL NOT NULL, theme TEXT NOT NULL, text TEXT NOT NULL, PRIMARY KEY (session_id, review_id))',
  'CREATE TABLE IF NOT EXISTS sandbox_hr_docs (section_id TEXT PRIMARY KEY, title TEXT NOT NULL, content TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sandbox_gl_journals (journal_id TEXT NOT NULL, session_id TEXT NOT NULL, posting_date TEXT NOT NULL, posting_time TEXT NOT NULL, outlet TEXT NOT NULL, account_code TEXT NOT NULL, account_name TEXT NOT NULL, counterpart_code TEXT NOT NULL, amount REAL NOT NULL, status TEXT NOT NULL, flag_reason TEXT NOT NULL, memo TEXT NOT NULL, reviewed INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (session_id, journal_id))',
  'CREATE TABLE IF NOT EXISTS sandbox_food_cost (row_id TEXT NOT NULL, session_id TEXT NOT NULL, outlet TEXT NOT NULL, ingredient TEXT NOT NULL, unit TEXT NOT NULL, portions_sold REAL NOT NULL, theoretical_qty REAL NOT NULL, actual_qty REAL NOT NULL, variance_qty REAL NOT NULL, variance_pct REAL NOT NULL, unit_cost REAL NOT NULL, variance_idr REAL NOT NULL, recorded_waste REAL NOT NULL, status TEXT NOT NULL, reviewed INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (session_id, row_id))',
  'CREATE TABLE IF NOT EXISTS sandbox_rfq_quotes (quote_id TEXT NOT NULL, session_id TEXT NOT NULL, vendor TEXT NOT NULL, item TEXT NOT NULL, qty REAL NOT NULL, unit_price REAL NOT NULL, tax_included INTEGER NOT NULL, shipping_idr REAL NOT NULL, landed_total REAL NOT NULL, lead_time_days REAL NOT NULL, payment_terms TEXT NOT NULL, cert_compliant INTEGER NOT NULL, compliance_note TEXT NOT NULL, selected INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (session_id, quote_id))',
  'CREATE TABLE IF NOT EXISTS sandbox_audit_log (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT NOT NULL, context TEXT NOT NULL, tool_name TEXT NOT NULL, sql_preview TEXT NOT NULL, summary TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sandbox_erp_inventory (sku TEXT NOT NULL, session_id TEXT NOT NULL, item_name TEXT NOT NULL, unit TEXT NOT NULL, stock_qty REAL NOT NULL, min_stock REAL NOT NULL, unit_price REAL NOT NULL, preferred_vendor TEXT NOT NULL, warehouse TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (session_id, sku))',
  'CREATE TABLE IF NOT EXISTS sandbox_purchase_requests (pr_id TEXT NOT NULL, session_id TEXT NOT NULL, requester TEXT NOT NULL, outlet TEXT NOT NULL, item_name TEXT NOT NULL, sku TEXT NOT NULL, qty REAL NOT NULL, unit TEXT NOT NULL, unit_price REAL NOT NULL, est_total REAL NOT NULL, vendor TEXT NOT NULL, status TEXT NOT NULL, approval_level TEXT NOT NULL, note TEXT NOT NULL, is_new INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, PRIMARY KEY (session_id, pr_id))',
  'CREATE TABLE IF NOT EXISTS sandbox_goods_receipts (doc_id TEXT NOT NULL, session_id TEXT NOT NULL, doc_type TEXT NOT NULL, ref_po TEXT NOT NULL, counterparty TEXT NOT NULL, item_name TEXT NOT NULL, sku TEXT NOT NULL, ordered_qty REAL NOT NULL, received_qty REAL NOT NULL, unit TEXT NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL, is_new INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, PRIMARY KEY (session_id, doc_id))',
  'CREATE TABLE IF NOT EXISTS sandbox_production_orders (wo_id TEXT NOT NULL, session_id TEXT NOT NULL, product_name TEXT NOT NULL, target_qty REAL NOT NULL, unit TEXT NOT NULL, ingredient_sku TEXT NOT NULL, ingredient_name TEXT NOT NULL, ingredient_per_unit REAL NOT NULL, ingredient_unit TEXT NOT NULL, est_cogs_total REAL NOT NULL, outlet TEXT NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL, is_new INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, PRIMARY KEY (session_id, wo_id))',
  'CREATE TABLE IF NOT EXISTS sandbox_sales_daily (shift_id TEXT NOT NULL, session_id TEXT NOT NULL, shift_date TEXT NOT NULL, outlet TEXT NOT NULL, pos_total REAL NOT NULL, cash_expected REAL NOT NULL, cash_actual REAL NOT NULL, qris_total REAL NOT NULL, void_count REAL NOT NULL, void_idr REAL NOT NULL, variance_idr REAL NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL, reconciled INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, PRIMARY KEY (session_id, shift_id))',
  'CREATE TABLE IF NOT EXISTS sandbox_budgets (budget_id TEXT NOT NULL, session_id TEXT NOT NULL, department TEXT NOT NULL, category TEXT NOT NULL, period_label TEXT NOT NULL, allocated_idr REAL NOT NULL, spent_idr REAL NOT NULL, status TEXT NOT NULL, last_transfer_note TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (session_id, budget_id))',
  'CREATE TABLE IF NOT EXISTS sandbox_fixed_assets (asset_id TEXT NOT NULL, session_id TEXT NOT NULL, asset_name TEXT NOT NULL, location TEXT NOT NULL, acquire_date TEXT NOT NULL, cost_idr REAL NOT NULL, useful_life_months REAL NOT NULL, monthly_depr_idr REAL NOT NULL, book_value_idr REAL NOT NULL, maintenance_due INTEGER NOT NULL DEFAULT 0, depr_posted INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (session_id, asset_id))',
];

const SESSION_TABLES = [
  'sandbox_catalog', 'sandbox_stock', 'sandbox_production', 'sandbox_orders',
  'sandbox_bookings', 'sandbox_procurement', 'sandbox_reviews',
  'sandbox_gl_journals', 'sandbox_food_cost', 'sandbox_rfq_quotes',
  'sandbox_audit_log', 'sandbox_erp_inventory', 'sandbox_purchase_requests', 'sandbox_goods_receipts',
  'sandbox_production_orders', 'sandbox_sales_daily', 'sandbox_budgets', 'sandbox_fixed_assets',
] as const;

const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};
const str = (v: unknown): string => (v === undefined || v === null ? '' : String(v));

/** Ikatan runtime (bukan data sesi): DB dicari dari Store atau objek sesi pemanggil. */
const dbByTarget = new WeakMap<object, SandboxDB>();

export function attachSandboxDb(target: object, db: SandboxDB | null): void {
  if (db) dbByTarget.set(target, db);
}

export function sandboxDbFor(...targets: Array<object | null | undefined>): SandboxDB | null {
  for (const t of targets) {
    if (t && typeof t === 'object') {
      const db = dbByTarget.get(t);
      if (db) return db;
    }
  }
  return null;
}

export class SandboxDB {
  constructor(private sql: SqlStorageLike) {
    this.initSchema();
  }

  queryAll(sql: string, ...params: SqlParam[]): Array<Record<string, unknown>> {
    const res = this.sql.exec(sql, ...params) as unknown as {
      toArray?: () => Array<Record<string, unknown>>;
      [Symbol.iterator]?: () => Iterator<Record<string, unknown>>;
    };
    if (res && typeof res.toArray === 'function') return res.toArray();
    return [...(res as Iterable<Record<string, unknown>>)];
  }

  queryOne(sql: string, ...params: SqlParam[]): Record<string, unknown> | undefined {
    return this.queryAll(sql, ...params)[0];
  }

  run(sql: string, ...params: SqlParam[]): void {
    this.queryAll(sql, ...params);
  }

  private initSchema(): void {
    for (const stmt of SCHEMA) this.run(stmt);
  }

  countCatalog(sessionId: string): number {
    return num(this.queryOne(SQL.catalogCount, sessionId)?.n);
  }

  countGlJournals(sessionId: string): number {
    return num(this.queryOne('SELECT COUNT(*) AS n FROM sandbox_gl_journals WHERE session_id = ?', sessionId)?.n);
  }

  /** Seed per sesi pada akses pertama; tabel Back-Office di-seed terpisah agar sesi lama aman diupgrade. */
  ensureSession(sessionId: string, seed: SandboxSeed): void {
    if (this.countCatalog(sessionId) === 0) {
      for (const doc of seed.hrDocs) {
        this.run('INSERT OR IGNORE INTO sandbox_hr_docs (section_id, title, content) VALUES (?, ?, ?)', doc.sectionId, doc.title, doc.content);
      }
      for (const c of seed.catalog) {
        this.run(SQL.catalogInsert, c.id, sessionId, c.nama, c.harga, c.minOrder, c.satuan, c.kategori, c.deskripsi, c.isNew ? 1 : 0);
      }
      for (const s of seed.stock) {
        this.run('INSERT INTO sandbox_stock (stock_id, session_id, label, unit, available, recipe_json) VALUES (?, ?, ?, ?, ?, ?)', s.stockId, sessionId, s.label, s.unit, s.available, s.recipeJson);
      }
      for (const p of seed.production) {
        this.run('INSERT INTO sandbox_production (day, session_id, capacity, booked) VALUES (?, ?, ?, ?)', p.day, sessionId, p.capacity, p.booked);
      }
      for (const o of seed.orders) {
        this.run('INSERT INTO sandbox_orders (order_id, session_id, customer_name, channel, status, promised_date, courier, tracking_no, delayed_days, raw_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', o.orderId, sessionId, o.customerName, o.channel, o.status, o.promisedDate, o.courier, o.trackingNo, o.delayedDays, o.rawJson);
      }
      for (const b of seed.bookings) {
        this.run('INSERT OR IGNORE INTO sandbox_bookings (slot_id, session_id, staff, day, time_label, customer, service, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', b.slotId, sessionId, b.staff, b.day, b.timeLabel, b.customer, b.service, b.status);
      }
      for (const p of seed.procurement) {
        this.run('INSERT INTO sandbox_procurement (po_id, session_id, supplier, item, ordered_qty, received_qty, po_price, billed_price, sj_id, invoice_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', p.poId, sessionId, p.supplier, p.item, p.orderedQty, p.receivedQty, p.poPrice, p.billedPrice, p.sjId, p.invoiceId);
      }
      seed.reviews.forEach((r, idx) => {
        this.run('INSERT INTO sandbox_reviews (review_id, session_id, branch, rating, theme, text) VALUES (?, ?, ?, ?, ?, ?)', r.reviewId || `rev-${idx + 1}`, sessionId, r.branch, r.rating, r.theme, r.text);
      });
    }
    if (this.countGlJournals(sessionId) === 0) {
      for (const g of seedGlJournals()) {
        this.run(
          'INSERT OR IGNORE INTO sandbox_gl_journals (journal_id, session_id, posting_date, posting_time, outlet, account_code, account_name, counterpart_code, amount, status, flag_reason, memo, reviewed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          g.journalId, sessionId, g.postingDate, g.postingTime, g.outlet, g.accountCode, g.accountName, g.counterpartCode, g.amount, g.status, g.flagReason, g.memo, g.reviewed ? 1 : 0,
        );
      }
      for (const f of seedFoodCost()) {
        this.run(
          'INSERT OR IGNORE INTO sandbox_food_cost (row_id, session_id, outlet, ingredient, unit, portions_sold, theoretical_qty, actual_qty, variance_qty, variance_pct, unit_cost, variance_idr, recorded_waste, status, reviewed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          f.rowId, sessionId, f.outlet, f.ingredient, f.unit, f.portionsSold, f.theoreticalQty, f.actualQty, f.varianceQty, f.variancePct, f.unitCost, f.varianceIdr, f.recordedWaste, f.status, f.reviewed ? 1 : 0,
        );
      }
      for (const q of seedRfqQuotes()) {
        this.run(
          'INSERT OR IGNORE INTO sandbox_rfq_quotes (quote_id, session_id, vendor, item, qty, unit_price, tax_included, shipping_idr, landed_total, lead_time_days, payment_terms, cert_compliant, compliance_note, selected) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          q.quoteId, sessionId, q.vendor, q.item, q.qty, q.unitPrice, q.taxIncluded ? 1 : 0, q.shippingIdr, q.landedTotal, q.leadTimeDays, q.paymentTerms, q.certCompliant ? 1 : 0, q.complianceNote, q.selected ? 1 : 0,
        );
      }
    }
    if (num(this.queryOne('SELECT COUNT(*) AS n FROM sandbox_erp_inventory WHERE session_id = ?', sessionId)?.n) === 0) {
      for (const inv of seedErpInventory()) {
        this.run(
          'INSERT OR IGNORE INTO sandbox_erp_inventory (sku, session_id, item_name, unit, stock_qty, min_stock, unit_price, preferred_vendor, warehouse, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          inv.sku, sessionId, inv.itemName, inv.unit, inv.stockQty, inv.minStock, inv.unitPrice, inv.preferredVendor, inv.warehouse, inv.updatedAt,
        );
      }
      for (const pr of seedPurchaseRequests()) {
        this.run(
          'INSERT OR IGNORE INTO sandbox_purchase_requests (pr_id, session_id, requester, outlet, item_name, sku, qty, unit, unit_price, est_total, vendor, status, approval_level, note, is_new, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          pr.prId, sessionId, pr.requester, pr.outlet, pr.itemName, pr.sku, pr.qty, pr.unit, pr.unitPrice, pr.estTotal, pr.vendor, pr.status, pr.approvalLevel, pr.note, pr.isNew ? 1 : 0, pr.createdAt,
        );
      }
      for (const gr of seedGoodsReceipts()) {
        this.run(
          'INSERT OR IGNORE INTO sandbox_goods_receipts (doc_id, session_id, doc_type, ref_po, counterparty, item_name, sku, ordered_qty, received_qty, unit, status, note, is_new, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          gr.docId, sessionId, gr.docType, gr.refPo, gr.counterparty, gr.itemName, gr.sku, gr.orderedQty, gr.receivedQty, gr.unit, gr.status, gr.note, gr.isNew ? 1 : 0, gr.createdAt,
        );
      }
    }
    if (num(this.queryOne('SELECT COUNT(*) AS n FROM sandbox_production_orders WHERE session_id = ?', sessionId)?.n) === 0) {
      for (const wo of seedProductionOrders()) {
        this.run(
          'INSERT OR IGNORE INTO sandbox_production_orders (wo_id, session_id, product_name, target_qty, unit, ingredient_sku, ingredient_name, ingredient_per_unit, ingredient_unit, est_cogs_total, outlet, status, note, is_new, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          wo.woId, sessionId, wo.productName, wo.targetQty, wo.unit, wo.ingredientSku, wo.ingredientName, wo.ingredientPerUnit, wo.ingredientUnit, wo.estCogsTotal, wo.outlet, wo.status, wo.note, wo.isNew ? 1 : 0, wo.createdAt,
        );
      }
    }
    if (num(this.queryOne('SELECT COUNT(*) AS n FROM sandbox_sales_daily WHERE session_id = ?', sessionId)?.n) === 0) {
      for (const s of seedSalesDaily()) {
        this.run(
          'INSERT OR IGNORE INTO sandbox_sales_daily (shift_id, session_id, shift_date, outlet, pos_total, cash_expected, cash_actual, qris_total, void_count, void_idr, variance_idr, status, note, reconciled, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          s.shiftId, sessionId, s.shiftDate, s.outlet, s.posTotal, s.cashExpected, s.cashActual, s.qrisTotal, s.voidCount, s.voidIdr, s.varianceIdr, s.status, s.note, s.reconciled ? 1 : 0, s.createdAt,
        );
      }
    }
    if (num(this.queryOne('SELECT COUNT(*) AS n FROM sandbox_budgets WHERE session_id = ?', sessionId)?.n) === 0) {
      for (const b of seedBudgets()) {
        this.run(
          'INSERT OR IGNORE INTO sandbox_budgets (budget_id, session_id, department, category, period_label, allocated_idr, spent_idr, status, last_transfer_note, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          b.budgetId, sessionId, b.department, b.category, b.periodLabel, b.allocatedIdr, b.spentIdr, b.status, b.lastTransferNote, b.updatedAt,
        );
      }
    }
    if (num(this.queryOne('SELECT COUNT(*) AS n FROM sandbox_fixed_assets WHERE session_id = ?', sessionId)?.n) === 0) {
      for (const a of seedFixedAssets()) {
        this.run(
          'INSERT OR IGNORE INTO sandbox_fixed_assets (asset_id, session_id, asset_name, location, acquire_date, cost_idr, useful_life_months, monthly_depr_idr, book_value_idr, maintenance_due, depr_posted, status, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          a.assetId, sessionId, a.assetName, a.location, a.acquireDate, a.costIdr, a.usefulLifeMonths, a.monthlyDeprIdr, a.bookValueIdr, a.maintenanceDue ? 1 : 0, a.deprPosted ? 1 : 0, a.status, a.updatedAt,
        );
      }
    }
  }

  /** Reset hanya sesi ini: baris sesi lain tidak disentuh, tabel global SDM dibiarkan. */
  resetSession(sessionId: string, seed: SandboxSeed): void {
    for (const table of SESSION_TABLES) {
      this.run(`DELETE FROM ${table} WHERE session_id = ?`, sessionId);
    }
    this.ensureSession(sessionId, seed);
  }

  private mapCatalog(r: Record<string, unknown>): CatalogDbRow {
    return {
      id: str(r.id), session_id: str(r.session_id), nama: str(r.nama), harga: num(r.harga),
      min_order: num(r.min_order), satuan: str(r.satuan), kategori: str(r.kategori),
      deskripsi: str(r.deskripsi), is_new: num(r.is_new),
    };
  }

  listCatalog(sessionId: string): CatalogDbRow[] {
    return this.queryAll(SQL.catalogBySession, sessionId).map((r) => this.mapCatalog(r));
  }

  searchCatalog(sessionId: string, query: string): CatalogDbRow[] {
    const q = query.trim().toLowerCase();
    // Query utama persis seperti di trace: LIKE pada lower(nama). Ketidakcocokan
    // frasa penuh (mis. kalimat tanya) dilengkapi pencarian token atas baris sesi.
    let rows = this.queryAll(SQL.catalogSearch, sessionId, `%${q}%`).map((r) => this.mapCatalog(r));
    if (rows.length === 0 && q) {
      const tokens = q.split(/[^a-z0-9]+/).filter((t) => t.length > 2);
      if (tokens.length > 1) {
        rows = this.listCatalog(sessionId).filter((item) => tokens.some((t) => item.nama.toLowerCase().includes(t)));
      }
    }
    if (!q) rows = this.listCatalog(sessionId);
    return rows;
  }

  getCatalogItem(sessionId: string, id: string): CatalogDbRow | undefined {
    const r = this.queryOne(SQL.catalogById, sessionId, id);
    return r ? this.mapCatalog(r) : undefined;
  }

  findCatalogItem(sessionId: string, itemId: string): CatalogDbRow | undefined {
    const byId = this.queryOne(SQL.catalogById, sessionId, itemId);
    if (byId) return this.mapCatalog(byId);
    const byName = this.queryOne(SQL.catalogByName, sessionId, itemId);
    if (byName) return this.mapCatalog(byName);
    const like = this.queryOne(SQL.catalogLikeName, sessionId, `%${itemId.toLowerCase()}%`);
    return like ? this.mapCatalog(like) : undefined;
  }

  insertCatalogItem(sessionId: string, item: { id: string; nama: string; harga: number; minOrder: number; satuan: string; kategori: string; deskripsi: string; isNew?: boolean }): void {
    this.run(SQL.catalogInsert, item.id, sessionId, item.nama, item.harga, item.minOrder, item.satuan, item.kategori, item.deskripsi, item.isNew ? 1 : 0);
  }

  deleteCatalogItem(sessionId: string, id: string): void {
    this.run('DELETE FROM sandbox_catalog WHERE session_id = ? AND id = ?', sessionId, id);
  }

  listStock(sessionId: string): StockDbRow[] {
    return this.queryAll(SQL.stockBySession, sessionId).map((r) => ({
      stock_id: str(r.stock_id), session_id: str(r.session_id), label: str(r.label), unit: str(r.unit),
      available: num(r.available), recipe_json: str(r.recipe_json),
    }));
  }

  stockNeeds(sessionId: string, itemId: string, qty: number): { rows: StockNeedDb[]; enough: boolean; unknown: boolean } {
    const stock = this.listStock(sessionId);
    const byId = new Map(stock.map((r) => [r.stock_id, r]));
    const recipe = new Map<string, number>();
    for (const row of stock) {
      try {
        const parsed = JSON.parse(row.recipe_json || '{}') as Record<string, unknown>;
        const per = parsed[itemId];
        if (typeof per === 'number' && Number.isFinite(per)) recipe.set(row.stock_id, per);
      } catch { /* recipe_json rusak diperlakukan sebagai tidak ada resep eksplisit */ }
    }
    if (recipe.size === 0) {
      recipe.set('kemasan-kotak', 1);
      recipe.set('lauk-utama', 1);
    }
    const rows: StockNeedDb[] = [...recipe.entries()].map(([stockId, perUnit]) => {
      const row = byId.get(stockId);
      const required = perUnit * qty;
      const available = row ? row.available : null;
      return {
        stockId, label: row?.label ?? stockId, unit: row?.unit ?? '', perUnit, required, available,
        enough: available !== null && available >= required,
      };
    });
    return { rows, enough: rows.every((r) => r.enough), unknown: rows.some((r) => r.available === null) };
  }

  getProduction(sessionId: string, day: string): ProductionDbRow | undefined {
    const r = this.queryOne(SQL.productionByDay, sessionId, day);
    return r ? { day: str(r.day), session_id: str(r.session_id) || sessionId, capacity: num(r.capacity), booked: num(r.booked) } : undefined;
  }

  listProduction(sessionId: string): ProductionDbRow[] {
    return this.queryAll(SQL.productionBySession, sessionId).map((r) => ({ day: str(r.day), session_id: str(r.session_id) || sessionId, capacity: num(r.capacity), booked: num(r.booked) }));
  }

  private mapOrder(r: Record<string, unknown>): OrderDbRow {
    return {
      order_id: str(r.order_id), session_id: str(r.session_id), customer_name: str(r.customer_name), channel: str(r.channel),
      status: str(r.status), promised_date: str(r.promised_date), courier: str(r.courier), tracking_no: str(r.tracking_no),
      delayed_days: num(r.delayed_days), raw_json: str(r.raw_json),
    };
  }

  getOrder(sessionId: string, orderId: string): OrderDbRow | undefined {
    const r = this.queryOne(SQL.orderById, sessionId, orderId);
    return r ? this.mapOrder(r) : undefined;
  }

  countOrders(sessionId: string): number {
    return num(this.queryOne(SQL.ordersCount, sessionId)?.n);
  }

  listLateOrders(sessionId: string): OrderDbRow[] {
    return this.queryAll(SQL.lateOrders, sessionId).map((r) => this.mapOrder(r));
  }

  private mapBooking(r: Record<string, unknown>): BookingDbRow {
    return {
      slot_id: str(r.slot_id), session_id: str(r.session_id), staff: str(r.staff), day: str(r.day),
      time_label: str(r.time_label), customer: str(r.customer), service: str(r.service), status: str(r.status),
    };
  }

  bookedSlotIds(sessionId: string): Set<string> {
    return new Set(this.queryAll(SQL.bookedSlotIds, sessionId).map((r) => str(r.slot_id)));
  }

  getBooking(sessionId: string, slotId: string): BookingDbRow | undefined {
    const r = this.queryOne(SQL.bookingBySlot, sessionId, slotId);
    return r ? this.mapBooking(r) : undefined;
  }

  listBookings(sessionId: string): BookingDbRow[] {
    return this.queryAll(SQL.bookingsBySession, sessionId).map((r) => this.mapBooking(r));
  }

  insertBooking(sessionId: string, b: { slotId: string; staff: string; day: string; timeLabel: string; customer: string; service: string; status: string }): void {
    this.run(SQL.bookingInsert, b.slotId, sessionId, b.staff, b.day, b.timeLabel, b.customer, b.service, b.status);
  }

  getProcurement(sessionId: string): ProcurementDbRow | undefined {
    const r = this.queryOne(SQL.procurementBySession, sessionId);
    if (!r) return undefined;
    return {
      po_id: str(r.po_id), session_id: str(r.session_id), supplier: str(r.supplier), item: str(r.item),
      ordered_qty: num(r.ordered_qty), received_qty: num(r.received_qty), po_price: num(r.po_price),
      billed_price: num(r.billed_price), sj_id: str(r.sj_id), invoice_id: str(r.invoice_id),
    };
  }

  listReviews(sessionId: string, branch?: string): ReviewDbRow[] {
    const rows = branch
      ? this.queryAll(SQL.reviewsByBranch, sessionId, branch)
      : this.queryAll(SQL.reviewsBySession, sessionId);
    return rows.map((r) => ({
      review_id: str(r.review_id), session_id: str(r.session_id), branch: str(r.branch),
      rating: num(r.rating), theme: str(r.theme), text: str(r.text),
    }));
  }

  reviewStats(sessionId: string): Array<{ branch: string; count: number; avg: number; low: number }> {
    return this.queryAll(SQL.reviewStats, sessionId).map((r) => ({
      branch: str(r.branch), count: num(r.count), avg: Math.round(num(r.avg_rating) * 10) / 10, low: num(r.low_count),
    }));
  }

  listHrDocs(): HrDocRow[] {
    return this.queryAll(SQL.hrDocsList).map((r) => ({ section_id: str(r.section_id), title: str(r.title), content: str(r.content) }));
  }

  searchHrDocs(query: string): HrDocRow[] {
    const like = `%${query.trim().toLowerCase()}%`;
    return this.queryAll(SQL.hrDocsSearch, like, like).map((r) => ({ section_id: str(r.section_id), title: str(r.title), content: str(r.content) }));
  }

  insertAudit(sessionId: string, entry: { context: string; toolName: string; sqlPreview: string; summary: string; actor: string; createdAt: string }): void {
    this.run(SQL.auditInsert, sessionId, entry.context, entry.toolName, entry.sqlPreview, entry.summary, entry.actor, entry.createdAt);
  }

  listAuditLog(sessionId: string): AuditDbRow[] {
    return this.queryAll(SQL.auditBySession, sessionId).map((r) => ({
      id: num(r.id), session_id: str(r.session_id), context: str(r.context), tool_name: str(r.tool_name),
      sql_preview: str(r.sql_preview), summary: str(r.summary), actor: str(r.actor), created_at: str(r.created_at),
    }));
  }

  private mapGl(r: Record<string, unknown>): GlJournalSeedRow {
    const statusRaw = str(r.status);
    const status = statusRaw === 'anomaly' || statusRaw === 'missing_evidence' ? statusRaw : 'clean';
    return {
      journalId: str(r.journal_id),
      postingDate: str(r.posting_date),
      postingTime: str(r.posting_time),
      outlet: str(r.outlet),
      accountCode: str(r.account_code),
      accountName: str(r.account_name),
      counterpartCode: str(r.counterpart_code),
      amount: num(r.amount),
      status,
      flagReason: str(r.flag_reason),
      memo: str(r.memo),
      reviewed: num(r.reviewed) === 1,
    };
  }

  listGlJournals(sessionId: string): GlJournalSeedRow[] {
    return this.queryAll(SQL.glBySession, sessionId).map((r) => this.mapGl(r));
  }

  getGlJournal(sessionId: string, journalId: string): GlJournalSeedRow | undefined {
    const r = this.queryOne(SQL.glById, sessionId, journalId);
    return r ? this.mapGl(r) : undefined;
  }

  markGlReviewed(sessionId: string, journalId: string): void {
    this.run(SQL.glMarkReviewed, sessionId, journalId);
  }

  private mapFoodCost(r: Record<string, unknown>): FoodCostSeedRow {
    return {
      rowId: str(r.row_id),
      outlet: str(r.outlet),
      ingredient: str(r.ingredient),
      unit: str(r.unit),
      portionsSold: num(r.portions_sold),
      theoreticalQty: num(r.theoretical_qty),
      actualQty: num(r.actual_qty),
      varianceQty: num(r.variance_qty),
      variancePct: num(r.variance_pct),
      unitCost: num(r.unit_cost),
      varianceIdr: num(r.variance_idr),
      recordedWaste: num(r.recorded_waste),
      status: str(r.status) === 'over' ? 'over' : 'ok',
      reviewed: num(r.reviewed) === 1,
    };
  }

  listFoodCost(sessionId: string, outlet?: string): FoodCostSeedRow[] {
    const rows = outlet
      ? this.queryAll(SQL.foodCostByOutlet, sessionId, outlet)
      : this.queryAll(SQL.foodCostBySession, sessionId);
    return rows.map((r) => this.mapFoodCost(r));
  }

  markFoodCostReviewed(sessionId: string, rowId: string): void {
    this.run(SQL.foodCostMarkReviewed, sessionId, rowId);
  }

  private mapRfq(r: Record<string, unknown>): RfqQuoteSeedRow {
    return {
      quoteId: str(r.quote_id),
      vendor: str(r.vendor),
      item: str(r.item),
      qty: num(r.qty),
      unitPrice: num(r.unit_price),
      taxIncluded: num(r.tax_included) === 1,
      shippingIdr: num(r.shipping_idr),
      landedTotal: num(r.landed_total),
      leadTimeDays: num(r.lead_time_days),
      paymentTerms: str(r.payment_terms),
      certCompliant: num(r.cert_compliant) === 1,
      complianceNote: str(r.compliance_note),
      selected: num(r.selected) === 1,
    };
  }

  listRfqQuotes(sessionId: string): RfqQuoteSeedRow[] {
    return this.queryAll(SQL.rfqBySession, sessionId).map((r) => this.mapRfq(r));
  }

  getRfqQuote(sessionId: string, quoteId: string): RfqQuoteSeedRow | undefined {
    const r = this.queryOne(SQL.rfqById, sessionId, quoteId);
    return r ? this.mapRfq(r) : undefined;
  }

  markRfqSelected(sessionId: string, quoteId: string): void {
    this.run(SQL.rfqMarkSelected, quoteId, sessionId);
  }

  private mapErpInventory(r: Record<string, unknown>): ErpInventorySeedRow {
    return {
      sku: str(r.sku), itemName: str(r.item_name), unit: str(r.unit), stockQty: num(r.stock_qty),
      minStock: num(r.min_stock), unitPrice: num(r.unit_price), preferredVendor: str(r.preferred_vendor),
      warehouse: str(r.warehouse), updatedAt: str(r.updated_at),
    };
  }

  listErpInventory(sessionId: string): ErpInventorySeedRow[] {
    return this.queryAll(SQL.erpInventoryBySession, sessionId).map((r) => this.mapErpInventory(r));
  }

  getErpInventory(sessionId: string, sku: string): ErpInventorySeedRow | undefined {
    const r = this.queryOne(SQL.erpInventoryBySku, sessionId, sku);
    return r ? this.mapErpInventory(r) : undefined;
  }

  adjustErpInventory(sessionId: string, sku: string, delta: number): void {
    this.run(SQL.erpInventoryAdjust, delta, sessionId, sku);
  }

  private mapPurchaseRequest(r: Record<string, unknown>): PurchaseRequestSeedRow {
    return {
      prId: str(r.pr_id), requester: str(r.requester), outlet: str(r.outlet), itemName: str(r.item_name),
      sku: str(r.sku), qty: num(r.qty), unit: str(r.unit), unitPrice: num(r.unit_price), estTotal: num(r.est_total),
      vendor: str(r.vendor), status: str(r.status), approvalLevel: str(r.approval_level), note: str(r.note),
      isNew: num(r.is_new) === 1, createdAt: str(r.created_at),
    };
  }

  listPurchaseRequests(sessionId: string): PurchaseRequestSeedRow[] {
    return this.queryAll(SQL.purchaseRequestsBySession, sessionId).map((r) => this.mapPurchaseRequest(r));
  }

  insertPurchaseRequest(sessionId: string, pr: PurchaseRequestSeedRow): void {
    this.run(SQL.purchaseRequestInsert, pr.prId, sessionId, pr.requester, pr.outlet, pr.itemName, pr.sku, pr.qty, pr.unit, pr.unitPrice, pr.estTotal, pr.vendor, pr.status, pr.approvalLevel, pr.note, pr.isNew ? 1 : 0, pr.createdAt);
  }

  private mapGoodsReceipt(r: Record<string, unknown>): GoodsReceiptSeedRow {
    const docTypeRaw = str(r.doc_type);
    const docType = docTypeRaw === 'GR' || docTypeRaw === 'GD' ? docTypeRaw : 'PO_OPEN';
    return {
      docId: str(r.doc_id), docType, refPo: str(r.ref_po), counterparty: str(r.counterparty),
      itemName: str(r.item_name), sku: str(r.sku), orderedQty: num(r.ordered_qty), receivedQty: num(r.received_qty),
      unit: str(r.unit), status: str(r.status), note: str(r.note), isNew: num(r.is_new) === 1, createdAt: str(r.created_at),
    };
  }

  listGoodsReceipts(sessionId: string): GoodsReceiptSeedRow[] {
    return this.queryAll(SQL.goodsReceiptsBySession, sessionId).map((r) => this.mapGoodsReceipt(r));
  }

  getGoodsReceipt(sessionId: string, docId: string): GoodsReceiptSeedRow | undefined {
    const r = this.queryOne(SQL.goodsReceiptById, sessionId, docId);
    return r ? this.mapGoodsReceipt(r) : undefined;
  }

  insertGoodsReceipt(sessionId: string, gr: GoodsReceiptSeedRow): void {
    this.run(SQL.goodsReceiptInsert, gr.docId, sessionId, gr.docType, gr.refPo, gr.counterparty, gr.itemName, gr.sku, gr.orderedQty, gr.receivedQty, gr.unit, gr.status, gr.note, gr.isNew ? 1 : 0, gr.createdAt);
  }

  updateGoodsReceiptPo(sessionId: string, docId: string, receivedQty: number, status: string, note: string): void {
    this.run(SQL.goodsReceiptUpdatePo, receivedQty, status, note, sessionId, docId);
  }

  private mapProductionOrder(r: Record<string, unknown>): ProductionOrderSeedRow {
    return {
      woId: str(r.wo_id), productName: str(r.product_name), targetQty: num(r.target_qty), unit: str(r.unit),
      ingredientSku: str(r.ingredient_sku), ingredientName: str(r.ingredient_name), ingredientPerUnit: num(r.ingredient_per_unit),
      ingredientUnit: str(r.ingredient_unit), estCogsTotal: num(r.est_cogs_total), outlet: str(r.outlet),
      status: str(r.status), note: str(r.note), isNew: num(r.is_new) === 1, createdAt: str(r.created_at),
    };
  }

  listProductionOrders(sessionId: string): ProductionOrderSeedRow[] {
    return this.queryAll(SQL.productionOrdersBySession, sessionId).map((r) => this.mapProductionOrder(r));
  }

  getProductionOrder(sessionId: string, woId: string): ProductionOrderSeedRow | undefined {
    const r = this.queryOne(SQL.productionOrderById, sessionId, woId);
    return r ? this.mapProductionOrder(r) : undefined;
  }

  insertProductionOrder(sessionId: string, wo: ProductionOrderSeedRow): void {
    this.run(SQL.productionOrderInsert, wo.woId, sessionId, wo.productName, wo.targetQty, wo.unit, wo.ingredientSku, wo.ingredientName, wo.ingredientPerUnit, wo.ingredientUnit, wo.estCogsTotal, wo.outlet, wo.status, wo.note, wo.isNew ? 1 : 0, wo.createdAt);
  }

  completeProductionOrder(sessionId: string, woId: string, status: string): void {
    this.run(SQL.productionOrderComplete, status, sessionId, woId);
  }

  private mapSalesDaily(r: Record<string, unknown>): SalesDailySeedRow {
    return {
      shiftId: str(r.shift_id), shiftDate: str(r.shift_date), outlet: str(r.outlet), posTotal: num(r.pos_total),
      cashExpected: num(r.cash_expected), cashActual: num(r.cash_actual), qrisTotal: num(r.qris_total),
      voidCount: num(r.void_count), voidIdr: num(r.void_idr), varianceIdr: num(r.variance_idr),
      status: str(r.status), note: str(r.note), reconciled: num(r.reconciled) === 1, createdAt: str(r.created_at),
    };
  }

  listSalesDaily(sessionId: string): SalesDailySeedRow[] {
    return this.queryAll(SQL.salesBySession, sessionId).map((r) => this.mapSalesDaily(r));
  }

  getSalesShift(sessionId: string, shiftId: string): SalesDailySeedRow | undefined {
    const r = this.queryOne(SQL.salesByShift, sessionId, shiftId);
    return r ? this.mapSalesDaily(r) : undefined;
  }

  updateSalesRecon(sessionId: string, shiftId: string, status: string): void {
    this.run(SQL.salesUpdateRecon, status, sessionId, shiftId);
  }

  private mapBudget(r: Record<string, unknown>): BudgetSeedRow {
    return {
      budgetId: str(r.budget_id), department: str(r.department), category: str(r.category), periodLabel: str(r.period_label),
      allocatedIdr: num(r.allocated_idr), spentIdr: num(r.spent_idr), status: str(r.status),
      lastTransferNote: str(r.last_transfer_note), updatedAt: str(r.updated_at),
    };
  }

  listBudgets(sessionId: string): BudgetSeedRow[] {
    return this.queryAll(SQL.budgetsBySession, sessionId).map((r) => this.mapBudget(r));
  }

  getBudget(sessionId: string, budgetId: string): BudgetSeedRow | undefined {
    const r = this.queryOne(SQL.budgetsById, sessionId, budgetId);
    return r ? this.mapBudget(r) : undefined;
  }

  updateBudgetAllocation(sessionId: string, budgetId: string, allocatedIdr: number, note: string, updatedAt: string): void {
    const row = this.getBudget(sessionId, budgetId);
    const status = row ? budgetStatusFor(allocatedIdr, row.spentIdr) : 'aman';
    this.run(SQL.budgetUpdateAllocated, allocatedIdr, status, note, updatedAt, sessionId, budgetId);
  }

  private mapFixedAsset(r: Record<string, unknown>): FixedAssetSeedRow {
    return {
      assetId: str(r.asset_id), assetName: str(r.asset_name), location: str(r.location), acquireDate: str(r.acquire_date),
      costIdr: num(r.cost_idr), usefulLifeMonths: num(r.useful_life_months), monthlyDeprIdr: num(r.monthly_depr_idr),
      bookValueIdr: num(r.book_value_idr), maintenanceDue: num(r.maintenance_due) === 1, deprPosted: num(r.depr_posted) === 1,
      status: str(r.status), updatedAt: str(r.updated_at),
    };
  }

  listFixedAssets(sessionId: string): FixedAssetSeedRow[] {
    return this.queryAll(SQL.fixedAssetsBySession, sessionId).map((r) => this.mapFixedAsset(r));
  }

  /** Posting penyusutan: hanya aset yang belum diposting; mengembalikan baris yang baru diposting. */
  postAssetDepreciation(sessionId: string): FixedAssetSeedRow[] {
    const unposted = this.listFixedAssets(sessionId).filter((r) => !r.deprPosted);
    for (const a of unposted) {
      this.run(SQL.fixedAssetPostDepr, Math.max(0, a.bookValueIdr - a.monthlyDeprIdr), sessionId, a.assetId);
    }
    return unposted;
  }

  /** Data SQLite terlingkup untuk satu konteks bisnis aktif (dipakai grounding & exploratory). */
  queryContextData(sessionId: string, context: string): { data: Record<string, unknown>; sql: string[] } {
    switch (context) {
      case 'tutup-buku-gl': {
        const journals = this.listGlJournals(sessionId);
        return {
          sql: [SQL.glBySession],
          data: {
            period: 'Mei 2026',
            totalJournals: journals.length,
            flagged: journals
              .filter((j) => j.status !== 'clean')
              .map((j) => `${j.journalId} akun ${j.accountCode} ${j.postingTime} (${j.outlet}, Rp${j.amount}, ${j.status}): ${j.flagReason.slice(0, 65)}`),
          },
        };
      }
      case 'food-cost-fnb': {
        const rows = this.listFoodCost(sessionId);
        const totalVariance = rows.reduce((acc, r) => acc + r.varianceIdr, 0);
        return {
          sql: [SQL.foodCostBySession],
          data: {
            period: 'Minggu 3 Mei 2026',
            totalVarianceIdr: totalVariance,
            overTolerance: rows
              .filter((r) => r.status === 'over')
              .map((r) => `${r.outlet} ${r.ingredient}: +${r.variancePct}% (Rp${r.varianceIdr})`),
          },
        };
      }
      case 'evaluasi-rfq': {
        const quotes = this.listRfqQuotes(sessionId);
        return {
          sql: [SQL.rfqBySession],
          data: {
            rfqId: 'RFQ-2026-041',
            item: '500 unit Kemasan Food-Grade 750ml',
            quotes: quotes.map((q) => `${q.quoteId} ${q.vendor}: landed Rp${q.landedTotal}, ${q.leadTimeDays}h, ${q.certCompliant ? 'patuh' : 'tdk patuh'}`),
          },
        };
      }
      case 'purchase-request': {
        const inventory = this.listErpInventory(sessionId);
        const requests = this.listPurchaseRequests(sessionId);
        return {
          sql: [SQL.erpInventoryBySession, SQL.purchaseRequestsBySession],
          data: {
            lowStock: inventory.filter((r) => r.stockQty < r.minStock).map((r) => `${r.itemName}: stok ${r.stockQty} ${r.unit} (batas ${r.minStock})`),
            inventory: inventory.map((r) => `${r.itemName}: ${r.stockQty} ${r.unit} harga Rp${r.unitPrice} dari ${r.preferredVendor}`),
            requests: requests.map((r) => `${r.prId} ${r.itemName} ${r.qty} ${r.unit} Rp${r.estTotal} ${r.status}`),
            budgetLimitIdr: 15000000,
          },
        };
      }
      case 'goods-receipt': {
        const rows = this.listGoodsReceipts(sessionId);
        const inventory = this.listErpInventory(sessionId);
        return {
          sql: [SQL.goodsReceiptsBySession, SQL.erpInventoryBySession],
          data: {
            openPos: rows.filter((r) => r.docType === 'PO_OPEN').map((r) => `${r.docId} ${r.itemName} ${r.receivedQty}/${r.orderedQty} ${r.unit} ${r.status}`),
            rows: rows.map((r) => `${r.docId} ${r.docType} ${r.itemName} ${r.receivedQty}/${r.orderedQty} ${r.unit} ${r.status}`),
            inventory: inventory.map((r) => `${r.itemName}: ${r.stockQty} ${r.unit}`),
          },
        };
      }
      case 'production-order': {
        const orders = this.listProductionOrders(sessionId);
        const inventory = this.listErpInventory(sessionId);
        return {
          sql: [SQL.productionOrdersBySession, SQL.erpInventoryBySession],
          data: {
            orderCount: orders.length,
            rows: orders.map((r) => `${r.woId} ${r.productName} ${r.targetQty} ${r.unit} bahan ${r.ingredientName} (${r.ingredientSku}) ${r.status} HPP Rp${r.estCogsTotal}`),
            inventory: inventory.map((r) => `${r.itemName} (${r.sku}): ${r.stockQty} ${r.unit}`),
          },
        };
      }
      case 'sales-pos': {
        const shifts = this.listSalesDaily(sessionId);
        const totalPosIdr = shifts.reduce((acc, r) => acc + r.posTotal, 0);
        return {
          sql: [SQL.salesBySession],
          data: {
            totalPosIdr,
            rows: shifts.map((r) => `${r.shiftId} ${r.outlet} POS Rp${r.posTotal} selisih Rp${r.varianceIdr} void ${r.voidCount} status ${r.status} reconciled ${r.reconciled ? 1 : 0}`),
          },
        };
      }
      case 'budget-control': {
        const budgets = this.listBudgets(sessionId);
        return {
          sql: [SQL.budgetsBySession],
          data: {
            period: 'Mei 2026',
            rows: budgets.map((r) => `${r.budgetId} ${r.category} (${r.department}) alokasi Rp${r.allocatedIdr} terpakai Rp${r.spentIdr} (${budgetUtilizationPct(r.allocatedIdr, r.spentIdr)}%) status ${r.status}`),
            alerts: budgets.filter((r) => r.status !== 'aman').map((r) => `${r.budgetId} ${r.category} ${budgetUtilizationPct(r.allocatedIdr, r.spentIdr)}% status ${r.status}`),
          },
        };
      }
      case 'fixed-assets': {
        const assets = this.listFixedAssets(sessionId);
        const unposted = assets.filter((r) => !r.deprPosted);
        return {
          sql: [SQL.fixedAssetsBySession],
          data: {
            assetCount: assets.length,
            unpostedCount: unposted.length,
            totalMonthlyDeprIdr: unposted.reduce((acc, r) => acc + r.monthlyDeprIdr, 0),
            serviceAssets: assets.filter((r) => r.maintenanceDue).map((r) => `${r.assetId} ${r.assetName} (${r.location}) nilai buku Rp${r.bookValueIdr}`),
            rows: assets.map((r) => `${r.assetId} ${r.assetName} nilai buku Rp${r.bookValueIdr} penyusutan Rp${r.monthlyDeprIdr} posted ${r.deprPosted ? 1 : 0}`),
          },
        };
      }
      case 'reservasi-salon': {
        const bookings = this.listBookings(sessionId);
        let bookedSlots = 0;
        for (const b of bookings) {
          if (b.status === 'seed_booked' || b.status === 'blocked') bookedSlots += 1;
        }
        const confirmedBookings = bookings
          .filter((b) => b.status === 'confirmed')
          .map((b) => ({ slotId: b.slot_id, staff: b.staff, day: b.day, timeLabel: b.time_label, customer: b.customer, service: b.service }));
        return {
          sql: [SQL.bookingsBySession],
          data: {
            bookedSlots,
            confirmedCount: confirmedBookings.length,
            confirmedBookings,
          },
        };
      }
      case 'chat-katering': {
        const catalogRows = this.listCatalog(sessionId);
        const cheapestRow = [...catalogRows].sort((a, b) => a.harga - b.harga)[0];
        const catalog = catalogRows.slice(0, 6).map((c) => `${c.nama} Rp${c.harga} min ${c.min_order} ${c.satuan}`);
        const stock = this.listStock(sessionId).map((s) => `${s.label}: ${s.available} ${s.unit}`);
        const production = this.listProduction(sessionId).map((p) => `${p.day} sisa ${p.capacity - p.booked}/${p.capacity}`);
        return {
          sql: [SQL.catalogBySession, SQL.stockBySession, SQL.productionBySession],
          data: {
            catalogCount: catalogRows.length,
            cheapest: cheapestRow ? `${cheapestRow.nama} Rp${cheapestRow.harga} min ${cheapestRow.min_order} ${cheapestRow.satuan}` : null,
            catalog,
            stock,
            production,
          },
        };
      }
      case 'keluhan-toko-online': {
        const ordersTotal = this.countOrders(sessionId);
        const late = this.listLateOrders(sessionId);
        return {
          sql: [SQL.ordersCount, SQL.lateOrders],
          data: {
            ordersTotal,
            delayedOrders: late.length,
            lateOrders: late.slice(0, 6).map((o) => `#${o.order_id} ${o.customer_name} (${o.courier}, telat ${o.delayed_days}h)`),
          },
        };
      }
      case 'pengadaan-restoran': {
        const pen = this.getProcurement(sessionId);
        const correctAmount = pen ? pen.received_qty * pen.po_price : 0;
        const billedAmount = pen ? pen.billed_price * pen.ordered_qty : 0;
        return {
          sql: [SQL.procurementBySession],
          data: {
            procurement: pen ? {
              poId: pen.po_id, supplier: pen.supplier, item: pen.item,
              orderedQty: pen.ordered_qty, receivedQty: pen.received_qty,
              poPrice: pen.po_price, billedPrice: pen.billed_price,
              sjId: pen.sj_id, invoiceId: pen.invoice_id,
              correctAmount, billedAmount, gap: billedAmount - correctAmount,
            } : null,
          },
        };
      }
      case 'ulasan-kedai-kopi': {
        const reviewStats = this.reviewStats(sessionId);
        const lowSamples = this.queryAll(SQL.reviewLowSamples, sessionId).slice(0, 3).map((r) => ({
          branch: str(r.branch), rating: num(r.rating), text: str(r.text).slice(0, 80),
        }));
        return {
          sql: [SQL.reviewStats, SQL.reviewLowSamples],
          data: { reviewsByBranch: reviewStats, lowReviewSamples: lowSamples },
        };
      }
      case 'tanya-sdm': {
        const hrDocs = this.listHrDocs().map((h) => ({
          title: h.title, excerpt: h.content.slice(0, 80),
        }));
        return {
          sql: [SQL.hrDocsList],
          data: { hrSections: hrDocs },
        };
      }
      default: {
        const summarized = this.summarize(sessionId);
        return { sql: summarized.sql, data: summarized.summary };
      }
    }
  }

  /** Ringkasan padat sesi untuk grounding Kuon 1 (semua angka dari query SQLite sesi ini). */
  summarize(sessionId: string): { summary: Record<string, unknown>; sql: string[] } {
    const catalog = this.queryAll('SELECT id, nama, harga, min_order, satuan FROM sandbox_catalog WHERE session_id = ? ORDER BY nama LIMIT 5', sessionId);
    const ordersTotal = this.countOrders(sessionId);
    const late = this.listLateOrders(sessionId);
    const bookings = this.listBookings(sessionId);
    const pen = this.getProcurement(sessionId);
    const reviewStats = this.reviewStats(sessionId);
    const hr = this.listHrDocs();
    const gl = this.listGlJournals(sessionId);
    const fc = this.listFoodCost(sessionId);
    const rfq = this.listRfqQuotes(sessionId);
    const erpInventory = this.listErpInventory(sessionId);
    const purchaseRequests = this.listPurchaseRequests(sessionId);
    const goodsReceipts = this.listGoodsReceipts(sessionId);
    const productionOrders = this.listProductionOrders(sessionId);
    const salesShifts = this.listSalesDaily(sessionId);
    const budgets = this.listBudgets(sessionId);
    const fixedAssets = this.listFixedAssets(sessionId);
    const bestRfq = rfq.filter((r) => r.certCompliant).sort((a, b) => a.landedTotal - b.landedTotal)[0];
    const correct = pen ? pen.received_qty * pen.po_price : 0;
    const billed = pen ? pen.billed_price * pen.ordered_qty : 0;
    return {
      sql: [SQL.catalogBySession, SQL.lateOrders, SQL.bookingsBySession, SQL.procurementBySession, SQL.reviewStats, SQL.hrDocsList, SQL.glBySession, SQL.foodCostBySession, SQL.rfqBySession],
      summary: {
        catalogCount: this.countCatalog(sessionId),
        catalogSample: catalog.map((r) => ({ id: str(r.id), nama: str(r.nama), harga: num(r.harga), minOrder: num(r.min_order), satuan: str(r.satuan) })),
        ordersTotal,
        delayedOrders: late.length,
        delayedOrderIds: late.map((o) => o.order_id),
        salonConfirmedBookings: bookings.filter((b) => b.status === 'confirmed').length,
        salonSeedBookedSlots: bookings.filter((b) => b.status === 'seed_booked' || b.status === 'blocked').length,
        production: this.listProduction(sessionId).map((p) => ({ day: p.day, capacity: p.capacity, booked: p.booked, remaining: p.capacity - p.booked })),
        procurement: pen ? { poId: pen.po_id, supplier: pen.supplier, item: pen.item, orderedQty: pen.ordered_qty, receivedQty: pen.received_qty, correctAmount: correct, billedAmount: billed, gap: billed - correct } : null,
        glAnomalies: gl.filter((g) => g.status !== 'clean').length,
        foodCostOverCount: fc.filter((f) => f.status === 'over').length,
        rfqRecommendedVendor: bestRfq ? `${bestRfq.vendor} (${bestRfq.quoteId}, Rp${bestRfq.landedTotal})` : null,
        erpLowStockCount: erpInventory.filter((r) => r.stockQty < r.minStock).length,
        purchaseRequestCount: purchaseRequests.length,
        openPoCount: goodsReceipts.filter((r) => r.docType === 'PO_OPEN' && r.receivedQty < r.orderedQty).length,
        productionOrderCount: productionOrders.length,
        salesVarianceCount: salesShifts.filter((r) => r.status === 'selisih').length,
        salesTotalPosIdr: salesShifts.reduce((acc, r) => acc + r.posTotal, 0),
        budgetAlertCount: budgets.filter((r) => r.status !== 'aman').length,
        assetsNeedingService: fixedAssets.filter((r) => r.maintenanceDue).length,
        unpostedDeprTotalIdr: fixedAssets.filter((r) => !r.deprPosted).reduce((acc, r) => acc + r.monthlyDeprIdr, 0),
        reviewsByBranch: reviewStats,
        hrSections: hr.map((h) => ({ id: h.section_id, title: h.title })),
      },
    };
  }
}
