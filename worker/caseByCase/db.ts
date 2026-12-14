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
  seedFoodCost,
  seedGlJournals,
  seedRfqQuotes,
  type FoodCostSeedRow,
  type GlJournalSeedRow,
  type RfqQuoteSeedRow,
} from './backOfficeData';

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
];

const SESSION_TABLES = [
  'sandbox_catalog', 'sandbox_stock', 'sandbox_production', 'sandbox_orders',
  'sandbox_bookings', 'sandbox_procurement', 'sandbox_reviews',
  'sandbox_gl_journals', 'sandbox_food_cost', 'sandbox_rfq_quotes',
  'sandbox_audit_log',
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
        reviewsByBranch: reviewStats,
        hrSections: hr.map((h) => ({ id: h.section_id, title: h.title })),
      },
    };
  }
}
