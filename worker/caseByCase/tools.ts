import { z } from 'zod';
import { ApprovalRequiredError, SlotTakenError, type Run } from './types';
import { cekStokBahan, formatRupiah, slotHolder, slotStatus, type Store } from './store';
import type { ScenarioDataset } from './datasets';
import { formatTimeMin, parseTimeMin } from './datasets';
import {
  datasetAsOf,
  freeSlotsFor,
  guideMatch,
  isDeliveredStatus,
  isLateOrder,
  pengadaanCalc,
  productionForDay,
  slotLabel,
} from './checks';
import type { OrderDbRow, SandboxDB } from './db';
import { buildHargaPasarSnapshot, buildReputasiVendorSnapshot } from './backOfficeData';

/**
 * Registry tool MCP sandbox. Handler yang sama dipakai oleh:
 * - MCP server (src/mcp.ts) — tanpa run context, write-tool ditolak.
 * - Agent loop HTTP (src/agent.ts) — dengan run context, write-tool hanya
 *   boleh jalan saat run berstatus executing (manusia sudah menyetujui).
 */

export interface ToolCtx {
  store: Store;
  /** Sandbox SQLite sesi chat bila pemanggil mengikatnya; tanpa ini handler memakai dataset/store lama. */
  sandbox?: SandboxDB | null;
  sessionId?: string;
  /** Null bila dipanggil langsung lewat MCP (tidak ada run yang disetujui). */
  run: Run | null;
  /**
   * Dataset aktif: dari run (pack/upload), atau pack default skenario terkait
   * untuk panggilan MCP langsung. Bila tidak ada, handler memakai seed store.
   */
  dataset?: ScenarioDataset;
}

export interface ToolDef {
  name: string;
  description: string;
  /** Raw zod shape untuk registerTool MCP + validasi manual di HTTP bridge. */
  inputShape: Record<string, z.ZodTypeAny>;
  write: boolean;
  handler: (ctx: ToolCtx, args: Record<string, unknown>) => unknown;
}

/** Write-tool simulasi yang wajib menunggu approval manusia. */
export const WRITE_TOOLS = new Set([
  'buat_tiket',
  'kirim_pesan_simulasi',
  'buat_booking_simulasi',
  'catat_penerimaan_simulasi',
]);

export function assertWriteAllowed(ctx: ToolCtx, toolName: string): void {
  if (!WRITE_TOOLS.has(toolName)) return;
  if (!ctx.run || ctx.run.state !== 'executing') {
    throw new ApprovalRequiredError(toolName);
  }
}

function str(args: Record<string, unknown>, key: string): string {
  const v = args[key];
  if (typeof v !== 'string' || v.trim() === '') throw new Error(`Argumen "${key}" wajib berupa teks tidak kosong.`);
  return v;
}

function num(args: Record<string, unknown>, key: string): number {
  const v = args[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`Argumen "${key}" wajib berupa angka.`);
  return v;
}

function optionalNum(args: Record<string, unknown>, key: string): number | undefined {
  const v = args[key];
  if (v === undefined || v === null) return undefined;
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`Argumen "${key}" wajib berupa angka bila diisi.`);
  return v;
}

/** Baris pesanan sandbox SQLite -> field mentah untuk pemetaan status yang sama seperti cabang dataset. */
function orderRawFromDb(row: OrderDbRow): {
  pelanggan: string; barang: string; statusTerakhir: string; tglJanjiKirim: string; tglStatus: string; kurir: string; kota: string;
} {
  try {
    const raw = JSON.parse(row.raw_json || '{}') as Record<string, unknown>;
    const s = (v: unknown, fallback: string) => (typeof v === 'string' && v ? v : fallback);
    return {
      pelanggan: s(raw.pelanggan, row.customer_name),
      barang: s(raw.barang, ''),
      statusTerakhir: s(raw.status_terakhir, row.status),
      tglJanjiKirim: s(raw.tgl_janji_kirim, row.promised_date),
      tglStatus: s(raw.tgl_status, ''),
      kurir: s(raw.kurir, row.courier),
      kota: s(raw.kota, ''),
    };
  } catch {
    return { pelanggan: row.customer_name, barang: '', statusTerakhir: row.status, tglJanjiKirim: row.promised_date, tglStatus: '', kurir: row.courier, kota: '' };
  }
}

function orderStatusFromDb(rawStatus: string): 'delivered' | 'in_transit' | 'processing' {
  if (isDeliveredStatus(rawStatus)) return 'delivered';
  return /perjalanan|transit|jalan/i.test(rawStatus) ? 'in_transit' : 'processing';
}

/** Slot terisi dari memori store dan/atau sandbox_bookings sesi ini. */
function salonTakenFromCtx(ctx: ToolCtx): (id: string) => boolean {
  const dbTaken = ctx.sandbox && ctx.sessionId ? ctx.sandbox.bookedSlotIds(ctx.sessionId) : new Set<string>();
  return (id: string) => Boolean(ctx.store.slotHolders[id]) || dbTaken.has(id);
}

function salonHolderFromCtx(ctx: ToolCtx, slotId: string, fallback: string | null): string | null {
  const fromStore = ctx.store.slotHolders[slotId];
  if (fromStore) return fromStore;
  if (ctx.sandbox && ctx.sessionId) {
    const booking = ctx.sandbox.getBooking(ctx.sessionId, slotId);
    if (booking?.customer) return booking.customer;
  }
  return fallback;
}

export const TOOLS: ToolDef[] = [
  {
    name: 'cek_status_order',
    description: 'Memeriksa status satu pesanan toko online berdasarkan nomor pesanan. Read-only.',
    inputShape: { orderId: z.string().describe('Nomor pesanan, misalnya "842"') },
    write: false,
    handler: (ctx, args) => {
      const orderId = str(args, 'orderId');
      if (ctx.sandbox && ctx.sessionId && ctx.dataset?.kind === 'keluhan') {
        const row = ctx.sandbox.getOrder(ctx.sessionId, orderId);
        if (!row) throw new Error(`Pesanan #${orderId} tidak ditemukan di dataset aktif (${ctx.sandbox.countOrders(ctx.sessionId)} order terbaca).`);
        const raw = orderRawFromDb(row);
        return {
          orderId: row.order_id,
          customer: raw.pelanggan,
          item: raw.barang,
          status: orderStatusFromDb(raw.statusTerakhir),
          rawStatus: raw.statusTerakhir,
          delayed: row.delayed_days > 0,
          kurir: raw.kurir,
          kota: raw.kota,
          tglJanjiKirim: raw.tglJanjiKirim,
        };
      }
      if (ctx.dataset?.kind === 'keluhan') {
        const ds = ctx.dataset;
        const order = ds.orders.find((o) => o.orderId === orderId);
        if (!order) throw new Error(`Pesanan #${orderId} tidak ditemukan di dataset aktif (${ds.orders.length} order terbaca).`);
        const delivered = isDeliveredStatus(order.statusTerakhir);
        return {
          orderId: order.orderId,
          customer: order.pelanggan,
          item: order.barang,
          status: delivered ? 'delivered' : /perjalanan|transit|jalan/i.test(order.statusTerakhir) ? 'in_transit' : 'processing',
          rawStatus: order.statusTerakhir,
          delayed: isLateOrder(order, datasetAsOf(ds.orders)),
          kurir: order.kurir,
          kota: order.kota,
          tglJanjiKirim: order.tglJanjiKirim,
        };
      }
      const order = ctx.store.orders[orderId];
      if (!order) throw new Error(`Pesanan #${orderId} tidak ditemukan di data contoh.`);
      return {
        orderId: order.orderId,
        customer: order.customer,
        item: order.item,
        status: order.status,
        delayed: order.delayed,
      };
    },
  },
  {
    name: 'cek_resi',
    description: 'Melacak resi pengiriman satu pesanan: status kurir, scan terakhir, dan estimasi tiba. Read-only.',
    inputShape: { orderId: z.string().describe('Nomor pesanan, misalnya "842"') },
    write: false,
    handler: (ctx, args) => {
      const orderId = str(args, 'orderId');
      if (ctx.sandbox && ctx.sessionId && ctx.dataset?.kind === 'keluhan') {
        const row = ctx.sandbox.getOrder(ctx.sessionId, orderId);
        if (!row) throw new Error(`Pesanan #${orderId} tidak ditemukan di dataset aktif (${ctx.sandbox.countOrders(ctx.sessionId)} order terbaca).`);
        const raw = orderRawFromDb(row);
        const status = orderStatusFromDb(raw.statusTerakhir);
        return {
          orderId: row.order_id,
          status,
          rawStatus: raw.statusTerakhir,
          delayed: row.delayed_days > 0,
          lastScan: { place: raw.kota || '-', when: raw.tglStatus || '-' },
          eta: status === 'delivered' ? raw.tglStatus : raw.tglJanjiKirim,
          signedBy: null,
          kurir: raw.kurir,
          kota: raw.kota,
        };
      }
      if (ctx.dataset?.kind === 'keluhan') {
        const ds = ctx.dataset;
        const order = ds.orders.find((o) => o.orderId === orderId);
        if (!order) throw new Error(`Pesanan #${orderId} tidak ditemukan di dataset aktif (${ds.orders.length} order terbaca).`);
        const delivered = isDeliveredStatus(order.statusTerakhir);
        return {
          orderId: order.orderId,
          status: delivered ? 'delivered' : /perjalanan|transit|jalan/i.test(order.statusTerakhir) ? 'in_transit' : 'processing',
          rawStatus: order.statusTerakhir,
          delayed: isLateOrder(order, datasetAsOf(ds.orders)),
          lastScan: { place: order.kota || '-', when: order.tglStatus || '-' },
          eta: delivered ? order.tglStatus : order.tglJanjiKirim,
          signedBy: null,
          kurir: order.kurir,
          kota: order.kota,
        };
      }
      const order = ctx.store.orders[orderId];
      if (!order) throw new Error(`Pesanan #${orderId} tidak ditemukan di data contoh.`);
      return {
        orderId: order.orderId,
        status: order.status,
        delayed: order.delayed,
        lastScan: order.lastScan,
        eta: order.eta,
        signedBy: order.signedBy ?? null,
      };
    },
  },
  {
    name: 'cari_katalog',
    description: 'Mencari item katalog katering berdasarkan kata kunci. Read-only.',
    inputShape: {
      query: z.string().optional().describe('Kata kunci, misalnya "nasi kotak"'),
      minQty: z.number().optional().describe('Jumlah minimum yang dibutuhkan pelanggan'),
    },
    write: false,
    handler: (ctx, args) => {
      const query = typeof args.query === 'string' ? args.query.toLowerCase() : '';
      if (ctx.sandbox && ctx.sessionId && ctx.dataset?.kind === 'katering') {
        const items = ctx.sandbox.searchCatalog(ctx.sessionId, query).map((item) => ({
          id: item.id,
          name: item.nama,
          priceIdr: item.harga,
          minQty: item.min_order,
          unit: item.satuan,
          includes: [] as string[],
        }));
        return { items };
      }
      if (ctx.dataset?.kind === 'katering') {
        const tokens = query.split(/[^a-z0-9]+/).filter((t) => t.length > 2);
        const items = ctx.dataset.catalog
          .filter((item) => !query || tokens.some((t) => item.nama.toLowerCase().includes(t)) || item.nama.toLowerCase().includes(query))
          .map((item) => ({
            id: item.id,
            name: item.nama,
            priceIdr: item.harga,
            minQty: item.minOrder,
            unit: item.satuan,
            includes: [] as string[],
          }));
        return { items };
      }
      const items = ctx.store.catalog.filter(
        (item) =>
          !query ||
          item.name.toLowerCase().includes(query) ||
          item.includes.some((inc) => inc.toLowerCase().includes(query)),
      );
      return { items };
    },
  },
  {
    name: 'hitung_penawaran',
    description: 'Menghitung estimasi total harga untuk satu item katalog dan jumlah tertentu, termasuk cek pesanan minimum. Read-only.',
    inputShape: {
      itemId: z.string().describe('ID katalog, misalnya "paket-a"'),
      qty: z.number().describe('Jumlah yang diminta pelanggan'),
    },
    write: false,
    handler: (ctx, args) => {
      const itemId = str(args, 'itemId');
      const qty = num(args, 'qty');
      if (ctx.sandbox && ctx.sessionId && ctx.dataset?.kind === 'katering') {
        const dsItem = ctx.sandbox.findCatalogItem(ctx.sessionId, itemId);
        if (!dsItem) throw new Error(`Item katalog "${itemId}" tidak ditemukan di dataset aktif.`);
        const subtotal = dsItem.harga * qty;
        return {
          itemId: dsItem.id,
          itemName: dsItem.nama,
          unitPrice: dsItem.harga,
          unitPriceLabel: formatRupiah(dsItem.harga),
          qty,
          subtotal,
          subtotalLabel: formatRupiah(subtotal),
          minQty: dsItem.min_order,
          meetsMinimum: qty >= dsItem.min_order,
          note:
            qty >= dsItem.min_order
              ? 'Estimasi sebelum ongkos kirim.'
              : `Belum memenuhi pesanan minimum ${dsItem.min_order} ${dsItem.satuan}; tawarkan tambahan atau paket lain.`,
        };
      }
      if (ctx.dataset?.kind === 'katering') {
        const dsItem = ctx.dataset.catalog.find(
          (c) => c.id === itemId || c.nama.toLowerCase() === itemId.toLowerCase() || c.nama.toLowerCase().includes(itemId.toLowerCase()),
        );
        if (!dsItem) throw new Error(`Item katalog "${itemId}" tidak ditemukan di dataset aktif.`);
        const subtotal = dsItem.harga * qty;
        return {
          itemId: dsItem.id,
          itemName: dsItem.nama,
          unitPrice: dsItem.harga,
          unitPriceLabel: formatRupiah(dsItem.harga),
          qty,
          subtotal,
          subtotalLabel: formatRupiah(subtotal),
          minQty: dsItem.minOrder,
          meetsMinimum: qty >= dsItem.minOrder,
          note:
            qty >= dsItem.minOrder
              ? 'Estimasi sebelum ongkos kirim.'
              : `Belum memenuhi pesanan minimum ${dsItem.minOrder} ${dsItem.satuan}; tawarkan tambahan atau paket lain.`,
        };
      }
      const item = ctx.store.catalog.find((c) => c.id === itemId);
      if (!item) throw new Error(`Item katalog "${itemId}" tidak ditemukan.`);
      const subtotal = item.priceIdr * qty;
      return {
        itemId: item.id,
        itemName: item.name,
        unitPrice: item.priceIdr,
        unitPriceLabel: formatRupiah(item.priceIdr),
        qty,
        subtotal,
        subtotalLabel: formatRupiah(subtotal),
        minQty: item.minQty,
        meetsMinimum: qty >= item.minQty,
        note:
          qty >= item.minQty
            ? 'Estimasi sebelum ongkos kirim.'
            : `Belum memenuhi pesanan minimum ${item.minQty} ${item.unit}; tawarkan tambahan atau paket lain.`,
      };
    },
  },
  {
    name: 'cek_slot_produksi',
    description: 'Memeriksa kapasitas dapur katering pada satu hari: total, terisi, dan sisa kotak. Read-only.',
    inputShape: { day: z.string().describe('Label hari, misalnya "Jumat"') },
    write: false,
    handler: (ctx, args) => {
      const day = str(args, 'day');
      if (ctx.sandbox && ctx.sessionId && ctx.dataset?.kind === 'katering') {
        const found = ctx.sandbox.getProduction(ctx.sessionId, day);
        if (!found) throw new Error(`Data produksi untuk "${day}" tidak ada di dataset aktif. Pilihan: ${ctx.sandbox.listProduction(ctx.sessionId).map((p) => p.day).join(', ')}.`);
        return {
          day: found.day,
          capacityBoxes: found.capacity,
          bookedBoxes: found.booked,
          remainingBoxes: found.capacity - found.booked,
        };
      }
      if (ctx.dataset?.kind === 'katering') {
        const found = productionForDay(ctx.dataset, day);
        if (!found) throw new Error(`Data produksi untuk "${day}" tidak ada di dataset aktif. Pilihan: ${Object.keys(ctx.dataset.production).join(', ')}.`);
        return {
          day: found.day,
          capacityBoxes: found.capacity,
          bookedBoxes: found.booked,
          remainingBoxes: found.remaining,
        };
      }
      const prod = ctx.store.production[day];
      if (!prod) throw new Error(`Data produksi untuk "${day}" tidak ada di contoh. Pilihan: ${Object.keys(ctx.store.production).join(', ')}.`);
      return {
        day,
        capacityBoxes: prod.capacityBoxes,
        bookedBoxes: prod.bookedBoxes,
        remainingBoxes: prod.capacityBoxes - prod.bookedBoxes,
      };
    },
  },
  {
    name: 'cek_stok_bahan',
    description: 'Membaca stok bahan demo dari database sesi (store yang dipersistensikan Durable Object) dan menghitung kecukupan untuk satu menu × jumlah. Read-only; tidak pernah mengubah stok.',
    inputShape: {
      itemId: z.string().describe('ID katalog menu, misalnya "paket-hemat-rendang-mini"'),
      qty: z.number().describe('Jumlah yang diminta pelanggan'),
    },
    write: false,
    handler: (ctx, args) => {
      const itemId = str(args, 'itemId');
      const qty = num(args, 'qty');
      if (ctx.sandbox && ctx.sessionId) {
        const needs = ctx.sandbox.stockNeeds(ctx.sessionId, itemId, qty);
        return {
          itemId,
          qty,
          enough: needs.enough,
          unknown: needs.unknown,
          rows: needs.rows.map((r) => ({
            bahan: r.label,
            tersedia: r.available,
            butuh: r.required,
            satuan: r.unit,
            cukup: r.enough,
          })),
        };
      }
      const result = cekStokBahan(ctx.store, itemId, qty);
      return {
        itemId,
        qty,
        enough: result.enough,
        unknown: result.unknown,
        rows: result.rows.map((r) => ({
          bahan: r.label,
          tersedia: r.available,
          butuh: r.required,
          satuan: r.unit,
          cukup: r.enough,
        })),
      };
    },
  },
  {
    name: 'cek_kalender',
    description: 'Memeriksa apakah satu jadwal yang diminta pelanggan sudah terisi pada kalender staf. Read-only.',
    inputShape: {
      staff: z.string().describe('Nama staf, misalnya "Rani"'),
      dateLabel: z.string().optional().describe('Label tanggal dari formulir, misalnya "Sabtu"'),
      timeLabel: z.string().optional().describe('Waktu yang diminta, misalnya "10.00"'),
      slotId: z.string().optional().describe('ID slot tertentu bila memeriksa ulang satu slot'),
    },
    write: false,
    handler: (ctx, args) => {
      const staff = str(args, 'staff');
      if (ctx.dataset?.kind === 'salon') {
        const ds = ctx.dataset;
        const taken = salonTakenFromCtx(ctx);
        const effective = (s: { id: string; status: string }) =>
          taken(s.id) ? 'booked' : s.status === 'free' ? 'free' : s.status;
        const withSlot = typeof args.slotId === 'string' ? args.slotId : undefined;
        if (withSlot) {
          const slot = ds.schedule.find((s) => s.id === withSlot);
          if (!slot) throw new Error(`Slot "${withSlot}" tidak ditemukan di jadwal dataset aktif.`);
          const st = effective(slot);
          return { slotId: slot.id, label: slotLabel(slot), staff: slot.staff, busy: st !== 'free', status: st, holder: salonHolderFromCtx(ctx, slot.id, slot.holder ?? null) };
        }
        const timeLabel = typeof args.timeLabel === 'string' ? args.timeLabel : '';
        const dateLabel = typeof args.dateLabel === 'string' ? args.dateLabel : '';
        const wantMin = parseTimeMin(timeLabel);
        const slot = ds.schedule.find(
          (s) => s.staff.toLowerCase() === staff.toLowerCase()
            && (!dateLabel || s.hari.toLowerCase().includes(dateLabel.toLowerCase()))
            && (Number.isFinite(wantMin) ? s.startMin === wantMin : formatTimeMin(s.startMin).includes(timeLabel)),
        );
        if (!slot) {
          const label = `${dateLabel || ''} ${timeLabel}`.trim();
          return { slotId: '', label, staff, busy: true, status: 'booked', holder: 'tidak ada slot pada jam itu di jadwal aktif' };
        }
        const st = effective(slot);
        return { slotId: slot.id, label: slotLabel(slot), staff: slot.staff, busy: st !== 'free', status: st, holder: salonHolderFromCtx(ctx, slot.id, slot.holder ?? null) };
      }
      const slotId = typeof args.slotId === 'string' ? args.slotId : undefined;
      if (slotId) {
        const slot = ctx.store.calendar.find((s) => s.id === slotId);
        if (!slot) throw new Error(`Slot "${slotId}" tidak ditemukan.`);
        const status = slotStatus(ctx.store, slot);
        return {
          slotId: slot.id,
          label: slot.label,
          staff: slot.staff,
          busy: status !== 'free',
          status,
          holder: slotHolder(ctx.store, slot),
        };
      }
      const timeLabel = typeof args.timeLabel === 'string' ? args.timeLabel : '';
      const dateLabel = typeof args.dateLabel === 'string' ? args.dateLabel : '';
      const slot = ctx.store.calendar.find(
        (s) => s.staff === staff && s.label.toLowerCase().includes(timeLabel.toLowerCase()) && (!dateLabel || s.label.toLowerCase().includes(dateLabel.toLowerCase())),
      );
      if (!slot) throw new Error(`Tidak ada slot ${staff} pukul ${timeLabel} di data contoh.`);
      const status = slotStatus(ctx.store, slot);
      return {
        slotId: slot.id,
        label: slot.label,
        staff: slot.staff,
        busy: status !== 'free',
        status,
        holder: slotHolder(ctx.store, slot),
      };
    },
  },
  {
    name: 'cari_slot_kosong',
    description: 'Mencari slot kosong pertama untuk seorang staf dengan durasi layanan tertentu. Read-only.',
    inputShape: {
      staff: z.string().describe('Nama staf, misalnya "Rani"'),
      durationMin: z.number().describe('Durasi layanan dalam menit, misalnya 45'),
      limit: z.number().optional().describe('Jumlah slot yang dikembalikan (default 2)'),
      dayLabel: z.string().optional().describe('Nama hari, misalnya "Sabtu" (opsional)'),
    },
    write: false,
    handler: (ctx, args) => {
      const staff = str(args, 'staff');
      const durationMin = num(args, 'durationMin');
      const limit = typeof args.limit === 'number' ? args.limit : 2;
      const dayLabel = typeof args.dayLabel === 'string' ? args.dayLabel : undefined;
      if (ctx.dataset?.kind === 'salon') {
        const taken = salonTakenFromCtx(ctx);
        const slots = freeSlotsFor(ctx.dataset, staff, durationMin, { hari: dayLabel, taken, limit })
          .map((s) => ({ id: s.id, label: slotLabel(s), staff: s.staff, startMin: s.startMin, durationMin: s.durationMin }));
        return { staff, durationMin, slots };
      }
      const slots = ctx.store.calendar
        .filter((s) => s.staff === staff && slotStatus(ctx.store, s) === 'free' && s.durationMin >= durationMin
          && (!dayLabel || s.label.toLowerCase().includes(dayLabel.toLowerCase())))
        .sort((a, b) => a.startMin - b.startMin)
        .slice(0, limit)
        .map((s) => ({ id: s.id, label: s.label, staff: s.staff, startMin: s.startMin, durationMin: s.durationMin }));
      return { staff, durationMin, slots };
    },
  },
  {
    name: 'cari_panduan',
    description: 'Mencari bagian panduan karyawan yang relevan dengan kata kunci pertanyaan staf. Read-only.',
    inputShape: { query: z.string().describe('Kata kunci pertanyaan, misalnya "cuti"') },
    write: false,
    handler: (ctx, args) => {
      const query = str(args, 'query').toLowerCase();
      if (ctx.sandbox && ctx.sessionId && ctx.dataset?.kind === 'sdm') {
        const docs = ctx.sandbox.listHrDocs();
        const mapped = docs.map((d) => ({ id: d.section_id, title: d.title, body: d.content }));
        const matched = guideMatch(mapped, query);
        const sections = (matched ? [matched] : mapped)
          .map((s) => ({ id: s.id, title: s.title, keywords: [] as string[], summary: s.body, formRef: s.title }));
        return { query, sections };
      }
      if (ctx.dataset?.kind === 'sdm') {
        const matched = guideMatch(ctx.dataset.sections, query);
        const sections = (matched ? [matched] : ctx.dataset.sections)
          .map((s) => ({ id: s.id, title: s.title, keywords: [] as string[], summary: s.body, formRef: s.title }));
        return { query, sections };
      }
      const sections = ctx.store.handbook.filter(
        (h) =>
          h.keywords.some((k) => query.includes(k) || k.includes(query)) ||
          h.title.toLowerCase().includes(query),
      );
      return { query, sections };
    },
  },
  {
    name: 'cek_harga_pasar',
    description:
      'Membandingkan harga item dengan snapshot harga pasar deterministik (4 pembanding anonim, tanpa API eksternal). Read-only, simulasi Rp 0.',
    inputShape: {
      item: z.string().describe('Nama item/bahan, misalnya "Beras premium 25 kg"'),
      agreedUnitPrice: z.number().optional().describe('Harga satuan di PO, bila ada'),
      billedUnitPrice: z.number().optional().describe('Harga satuan di tagihan, bila ada'),
    },
    write: false,
    handler: (_ctx, args) => {
      const item = str(args, 'item');
      const agreedUnitPrice = optionalNum(args, 'agreedUnitPrice');
      const billedUnitPrice = optionalNum(args, 'billedUnitPrice');
      return buildHargaPasarSnapshot({ item, agreedUnitPrice, billedUnitPrice });
    },
  },
  {
    name: 'cek_reputasi_vendor',
    description:
      'Membaca snapshot reputasi pemasok deterministik: status, rating direktori, catatan keterlambatan dan selisih faktur 90 hari terakhir, serta rekomendasi cek ulang sebelum ACC. Read-only, simulasi Rp 0.',
    inputShape: {
      vendorName: z.string().describe('Nama pemasok, misalnya "PT Sumber Pangan"'),
    },
    write: false,
    handler: (_ctx, args) => {
      const vendorName = str(args, 'vendorName');
      return buildReputasiVendorSnapshot(vendorName);
    },
  },
  {
    name: 'cocokkan_dokumen',
    description:
      'Mencocokkan satu set dokumen pengadaan (PO, surat jalan, tagihan) secara deterministik: jumlah diterima, harga, selisih terhadap toleransi 2%, dan nilai koreksi. Read-only.',
    inputShape: {
      docSetId: z.string().describe('ID set dokumen contoh: "mismatch" atau "matched"'),
    },
    write: false,
    handler: (ctx, args) => {
      const docSetId = str(args, 'docSetId');
      if (ctx.sandbox && ctx.sessionId && ctx.dataset?.kind === 'pengadaan') {
        const pen = ctx.sandbox.getProcurement(ctx.sessionId);
        if (!pen) throw new Error(`Set dokumen "${docSetId}" tidak ditemukan. Pilihan: ${docSetId}.`);
        const correctAmount = pen.received_qty * pen.po_price;
        const billedAmount = pen.billed_price * pen.ordered_qty;
        const priceVariancePct = pen.po_price === 0 ? 0 : ((pen.billed_price - pen.po_price) / pen.po_price) * 100;
        const gap = billedAmount - correctAmount;
        return {
          docSetId: pen.po_id,
          item: pen.item,
          supplier: pen.supplier,
          poId: pen.po_id,
          sjId: pen.sj_id,
          invoiceId: pen.invoice_id,
          orderedQty: pen.ordered_qty,
          receivedQty: pen.received_qty,
          missingQty: pen.ordered_qty - pen.received_qty,
          billedQty: pen.ordered_qty,
          agreedUnitPrice: pen.po_price,
          billedUnitPrice: pen.billed_price,
          billedAmount,
          billedAmountLabel: formatRupiah(billedAmount),
          correctAmount,
          correctAmountLabel: formatRupiah(correctAmount),
          priceVariancePct: Math.round(priceVariancePct * 10) / 10,
          tolerancePct: 2,
          exceedsTolerance: priceVariancePct > 2,
          gap,
          gapLabel: formatRupiah(gap),
          hasGap: gap !== 0,
        };
      }
      if (ctx.dataset?.kind === 'pengadaan') {
        const ds = ctx.dataset;
        const c = pengadaanCalc(ds);
        return {
          docSetId,
          item: ds.po.item,
          supplier: ds.po.supplier,
          poId: ds.po.id,
          sjId: ds.sj.id,
          invoiceId: ds.invoice.id,
          orderedQty: ds.po.qty,
          receivedQty: ds.sj.qtyDiterima,
          missingQty: c.missingQty,
          billedQty: ds.invoice.qty,
          agreedUnitPrice: ds.po.hargaSatuan,
          billedUnitPrice: ds.invoice.hargaSatuan,
          billedAmount: c.billedAmount,
          billedAmountLabel: formatRupiah(c.billedAmount),
          correctAmount: c.correctAmount,
          correctAmountLabel: formatRupiah(c.correctAmount),
          priceVariancePct: c.priceVariancePct,
          tolerancePct: 2,
          exceedsTolerance: c.exceedsTolerance,
          gap: c.gap,
          gapLabel: formatRupiah(c.gap),
          hasGap: c.hasGap,
        };
      }
      const doc = ctx.store.documents[docSetId];
      if (!doc) throw new Error(`Set dokumen "${docSetId}" tidak ditemukan. Pilihan: ${Object.keys(ctx.store.documents).join(', ')}.`);
      const tolerancePct = 2;
      const correctAmount = doc.receivedQty * doc.agreedUnitPrice;
      const billedAmount = doc.billedQty * doc.billedUnitPrice;
      const priceVariancePct =
        doc.agreedUnitPrice === 0 ? 0 : ((doc.billedUnitPrice - doc.agreedUnitPrice) / doc.agreedUnitPrice) * 100;
      const gap = billedAmount - correctAmount;
      return {
        docSetId: doc.id,
        item: doc.item,
        supplier: doc.supplier,
        poId: doc.poId,
        sjId: doc.sjId,
        invoiceId: doc.invoiceId,
        orderedQty: doc.orderedQty,
        receivedQty: doc.receivedQty,
        missingQty: doc.orderedQty - doc.receivedQty,
        billedQty: doc.billedQty,
        agreedUnitPrice: doc.agreedUnitPrice,
        billedUnitPrice: doc.billedUnitPrice,
        billedAmount,
        billedAmountLabel: formatRupiah(billedAmount),
        correctAmount,
        correctAmountLabel: formatRupiah(correctAmount),
        priceVariancePct: Math.round(priceVariancePct * 10) / 10,
        tolerancePct,
        exceedsTolerance: priceVariancePct > tolerancePct,
        gap,
        gapLabel: formatRupiah(gap),
        hasGap: gap !== 0,
      };
    },
  },
  {
    name: 'buat_tiket',
    description: 'Membuat tiket tindak lanjut SIMULASI (misalnya laporan ke kurir). Write-tool: wajib approval manusia.',
    inputShape: {
      title: z.string(),
      detail: z.string(),
      to: z.string().describe('Tujuan tiket di dalam organisasi contoh, misalnya "Kurir — JNE"'),
    },
    write: true,
    handler: (ctx, args) => {
      assertWriteAllowed(ctx, 'buat_tiket');
      ctx.store.counters.ticket += 1;
      const ticketId = `TIKET-SIM-${String(ctx.store.counters.ticket).padStart(3, '0')}`;
      ctx.store.tickets.push({
        ticketId,
        title: str(args, 'title'),
        detail: str(args, 'detail'),
        to: str(args, 'to'),
        runId: ctx.run?.id ?? null,
      });
      return { ticketId, status: 'simulated', to: str(args, 'to') };
    },
  },
  {
    name: 'simpan_draf',
    description: 'Menyimpan draf aksi (balasan, penawaran, koreksi) di sesi demo. Bukan pengiriman; aman sebelum approval.',
    inputShape: {
      kind: z.string().describe('Jenis draf, misalnya "balasan-email"'),
      text: z.string(),
    },
    write: false,
    handler: (ctx, args) => {
      ctx.store.counters.draft += 1;
      return {
        draftId: `DRAF-SIM-${String(ctx.store.counters.draft).padStart(3, '0')}`,
        kind: str(args, 'kind'),
        saved: true,
      };
    },
  },
  {
    name: 'kirim_pesan_simulasi',
    description: 'Mengirim pesan SIMULASI ke kanal contoh (email/WhatsApp). Tidak ada pesan sungguhan yang terkirim. Write-tool: wajib approval manusia.',
    inputShape: {
      channel: z.string().describe('Kanal contoh: "email" atau "whatsapp"'),
      to: z.string(),
      text: z.string(),
    },
    write: true,
    handler: (ctx, args) => {
      assertWriteAllowed(ctx, 'kirim_pesan_simulasi');
      ctx.store.counters.message += 1;
      const messageId = `MSG-SIM-${String(ctx.store.counters.message).padStart(3, '0')}`;
      ctx.store.sentMessages.push({
        messageId,
        channel: str(args, 'channel'),
        to: str(args, 'to'),
        text: str(args, 'text'),
        runId: ctx.run?.id ?? null,
      });
      return { messageId, status: 'simulated', channel: str(args, 'channel'), to: str(args, 'to') };
    },
  },
  {
    name: 'buat_booking_simulasi',
    description: 'Mencatat booking SIMULASI pada satu slot. Slot diperiksa ulang sebelum dicatat; gagal sopan bila sudah diambil. Write-tool: wajib approval manusia.',
    inputShape: {
      slotId: z.string(),
      customer: z.string(),
      service: z.string(),
    },
    write: true,
    handler: (ctx, args) => {
      assertWriteAllowed(ctx, 'buat_booking_simulasi');
      const slotId = str(args, 'slotId');
      if (ctx.dataset?.kind === 'salon') {
        const dsSlot = ctx.dataset.schedule.find((s) => s.id === slotId);
        if (!dsSlot) throw new Error(`Slot "${slotId}" tidak ditemukan di jadwal dataset aktif.`);
        const label = slotLabel(dsSlot);
        const holder = ctx.store.slotHolders[slotId] ?? dsSlot.holder ?? null;
        if (dsSlot.status !== 'free' || ctx.store.slotHolders[slotId]) {
          throw new SlotTakenError(label, holder || 'sudah terisi');
        }
        ctx.store.slotHolders[slotId] = str(args, 'customer');
        ctx.store.counters.booking += 1;
        const bookingId = `BOOK-SIM-${String(ctx.store.counters.booking).padStart(3, '0')}`;
        ctx.store.bookings.push({
          bookingId,
          slotId,
          slotLabel: label,
          customer: str(args, 'customer'),
          service: str(args, 'service'),
          runId: ctx.run?.id ?? null,
        });
        return { bookingId, status: 'simulated', slotId, slotLabel: label };
      }
      const slot = ctx.store.calendar.find((s) => s.id === slotId);
      if (!slot) throw new Error(`Slot "${slotId}" tidak ditemukan.`);
      const holder = slotHolder(ctx.store, slot);
      if (slotStatus(ctx.store, slot) !== 'free') {
        throw new SlotTakenError(slot.label, holder ?? 'sudah terisi');
      }
      ctx.store.slotHolders[slotId] = str(args, 'customer');
      ctx.store.counters.booking += 1;
      const bookingId = `BOOK-SIM-${String(ctx.store.counters.booking).padStart(3, '0')}`;
      ctx.store.bookings.push({
        bookingId,
        slotId,
        slotLabel: slot.label,
        customer: str(args, 'customer'),
        service: str(args, 'service'),
        runId: ctx.run?.id ?? null,
      });
      return { bookingId, status: 'simulated', slotId, slotLabel: slot.label };
    },
  },
  {
    name: 'catat_penerimaan_simulasi',
    description: 'Mencatat penerimaan barang SIMULASI sesuai PO (jumlah diterima × harga disepakati). Write-tool: wajib approval manusia.',
    inputShape: {
      poId: z.string(),
      receivedQty: z.number(),
      correctAmount: z.number(),
      note: z.string(),
    },
    write: true,
    handler: (ctx, args) => {
      assertWriteAllowed(ctx, 'catat_penerimaan_simulasi');
      ctx.store.counters.receipt += 1;
      const receiptId = `REC-SIM-${String(ctx.store.counters.receipt).padStart(3, '0')}`;
      ctx.store.receipts.push({
        receiptId,
        poId: str(args, 'poId'),
        receivedQty: num(args, 'receivedQty'),
        correctAmount: num(args, 'correctAmount'),
        note: str(args, 'note'),
        runId: ctx.run?.id ?? null,
      });
      return { receiptId, status: 'simulated', poId: str(args, 'poId'), receivedQty: num(args, 'receivedQty') };
    },
  },
];

export function getTool(name: string): ToolDef {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) throw new Error(`Tool "${name}" tidak dikenal. Pilihan: ${TOOLS.map((t) => t.name).join(', ')}.`);
  return tool;
}
