/**
 * Data contoh in-memory untuk sandbox demo.
 * Satu store dipakai bersama semua run dalam satu proses server (sesi demo),
 * supaya efek lintas-run seperti "slot diambil sesi lain" bisa didemokan.
 * Tidak ada kredensial eksternal dan tidak ada data sungguhan.
 */

export interface Order {
  orderId: string;
  customer: string;
  item: string;
  status: 'in_transit' | 'delivered' | 'processing';
  delayed: boolean;
  lastScan: { place: string; when: string } | null;
  eta: string | null;
  signedBy?: string;
}

export interface CatalogItem {
  id: string;
  name: string;
  priceIdr: number;
  minQty: number;
  unit: string;
  includes: string[];
}

export interface CalendarSlot {
  id: string;
  staff: string;
  label: string;
  startMin: number;
  durationMin: number;
  /** 'free' | 'booked' | 'blocked' pada seed awal. Booking simulasi mengubahnya via slotHolders. */
  seedStatus: 'free' | 'booked' | 'blocked';
  seedHolder?: string;
}

export interface DocumentSet {
  id: string;
  item: string;
  orderedQty: number;
  receivedQty: number;
  billedQty: number;
  agreedUnitPrice: number;
  billedUnitPrice: number;
  poId: string;
  sjId: string;
  invoiceId: string;
  supplier: string;
}

export interface Ticket {
  ticketId: string;
  title: string;
  detail: string;
  to: string;
  runId: string | null;
}

export interface SentMessage {
  messageId: string;
  channel: string;
  to: string;
  text: string;
  runId: string | null;
}

export interface Booking {
  bookingId: string;
  slotId: string;
  slotLabel: string;
  customer: string;
  service: string;
  runId: string | null;
}

export interface Receipt {
  receiptId: string;
  poId: string;
  receivedQty: number;
  correctAmount: number;
  note: string;
  runId: string | null;
}

/**
 * Satu baris stok bahan demo. Disimpan di store yang sama dengan data demo
 * lain dan ikut tersimpan ke snapshot Durable Object (SQLite-backed
 * storage) lewat state.ts — jadi nilai stok berubah bila fixture seed
 * diubah, dan keputusan demo ikut berubah.
 */
export interface StockRow {
  id: string;
  label: string;
  unit: string;
  qty: number;
}

export interface StockNeed {
  stockId: string;
  label: string;
  unit: string;
  perUnit: number;
  required: number;
  /** Null bila bahan tidak ada di database stok demo. */
  available: number | null;
  enough: boolean;
}

export function seedStock(): StockRow[] {
  return [
    { id: 'kemasan-kotak', label: 'Kotak/box kemasan', unit: 'set', qty: 240 },
    { id: 'nasi-porsi', label: 'Nasi (porsi per kotak)', unit: 'porsi', qty: 300 },
    { id: 'rendang-mini-porsi', label: 'Daging rendang — Paket hemat rendang mini (porsi)', unit: 'porsi', qty: 42 },
    { id: 'rendang-sapi-porsi', label: 'Rendang sapi — Paket B (porsi)', unit: 'porsi', qty: 58 },
    { id: 'sayur-porsi', label: 'Sayur singkong (porsi)', unit: 'porsi', qty: 90 },
    { id: 'sambal-cup', label: 'Sambal (cup)', unit: 'cup', qty: 180 },
    { id: 'kerupuk-pack', label: 'Kerupuk (pack)', unit: 'pack', qty: 150 },
    { id: 'buah-potong', label: 'Buah potong (porsi)', unit: 'porsi', qty: 130 },
    { id: 'lauk-utama', label: 'Lauk utama (porsi)', unit: 'porsi', qty: 400 },
  ];
}

/** Kebutuhan bahan per 1 unit menu (id katalog = slug nama menu pack). */
export const MENU_RECIPES: Record<string, Array<{ stockId: string; perUnit: number }>> = {
  'paket-hemat-rendang-mini': [
    { stockId: 'kemasan-kotak', perUnit: 1 },
    { stockId: 'nasi-porsi', perUnit: 1 },
    { stockId: 'rendang-mini-porsi', perUnit: 1 },
    { stockId: 'sambal-cup', perUnit: 1 },
    { stockId: 'kerupuk-pack', perUnit: 1 },
    { stockId: 'buah-potong', perUnit: 1 },
  ],
  'paket-b-nasi-kotak-rendang-sapi': [
    { stockId: 'kemasan-kotak', perUnit: 1 },
    { stockId: 'nasi-porsi', perUnit: 1 },
    { stockId: 'rendang-sapi-porsi', perUnit: 1 },
    { stockId: 'sayur-porsi', perUnit: 1 },
    { stockId: 'sambal-cup', perUnit: 1 },
    { stockId: 'buah-potong', perUnit: 1 },
  ],
};

export const DEFAULT_RECIPE: Array<{ stockId: string; perUnit: number }> = [
  { stockId: 'kemasan-kotak', perUnit: 1 },
  { stockId: 'lauk-utama', perUnit: 1 },
];

/**
 * Baca stok dari database demo (store.stock yang dipersistensikan DO)
 * dan hitung kecukupan untuk satu menu × qty. Bahan yang tidak ada di
 * database dianggap tidak cukup — tidak pernah dijanjikan tersedia.
 */
export function cekStokBahan(
  store: Pick<Store, 'stock'>,
  itemId: string,
  qty: number,
): { rows: StockNeed[]; enough: boolean; unknown: boolean } {
  const table = new Map((store.stock ?? seedStock()).map((r) => [r.id, r]));
  const recipe = MENU_RECIPES[itemId] ?? DEFAULT_RECIPE;
  const rows: StockNeed[] = recipe.map((need) => {
    const row = table.get(need.stockId);
    const required = need.perUnit * qty;
    const available = row && Number.isFinite(row.qty) ? row.qty : null;
    return {
      stockId: need.stockId,
      label: row?.label ?? need.stockId,
      unit: row?.unit ?? '',
      perUnit: need.perUnit,
      required,
      available,
      enough: available !== null && available >= required,
    };
  });
  return {
    rows,
    enough: rows.every((r) => r.enough),
    unknown: rows.some((r) => r.available === null),
  };
}

export interface Store {
  stock: StockRow[];
  orders: Record<string, Order>;
  catalog: CatalogItem[];
  /** Kapasitas produksi katering per label hari. */
  production: Record<string, { capacityBoxes: number; bookedBoxes: number }>;
  calendar: CalendarSlot[];
  /** slotId -> siapa yang memegang slot (booking simulasi atau "sesi lain"). */
  slotHolders: Record<string, string>;
  handbook: { id: string; title: string; keywords: string[]; summary: string; formRef: string }[];
  documents: Record<string, DocumentSet>;
  tickets: Ticket[];
  sentMessages: SentMessage[];
  bookings: Booking[];
  receipts: Receipt[];
  counters: { ticket: number; message: number; booking: number; receipt: number; draft: number };
}

export function createStore(): Store {
  return {
    stock: seedStock(),
    orders: {
      '842': {
        orderId: '842',
        customer: 'Sari Wulandari',
        item: 'Mukena rayon ×1',
        status: 'in_transit',
        delayed: true,
        lastScan: { place: 'Bandung', when: 'dua hari lalu' },
        eta: null,
      },
      '843': {
        orderId: '843',
        customer: 'Budi Santoso',
        item: 'Kemeja linen ×2',
        status: 'delivered',
        delayed: false,
        lastScan: { place: 'Jakarta', when: 'kemarin 10.24' },
        eta: 'kemarin 10.24',
        signedBy: 'Budi Santoso',
      },
      '844': {
        orderId: '844',
        customer: 'Ratna Dewi',
        item: 'Tas selempang ×1',
        status: 'processing',
        delayed: false,
        lastScan: null,
        eta: null,
      },
    },
    catalog: [
      {
        id: 'paket-a',
        name: 'Paket A — Nasi kotak ayam goreng',
        priceIdr: 45000,
        minQty: 30,
        unit: 'kotak',
        includes: ['Nasi putih', 'Ayam goreng', 'Sambal', 'Kerupuk', 'Buah'],
      },
      {
        id: 'paket-b',
        name: 'Paket B — Nasi kotak rendang sapi',
        priceIdr: 65000,
        minQty: 20,
        unit: 'kotak',
        includes: ['Nasi putih', 'Rendang sapi', 'Sayur singkong', 'Sambal', 'Buah'],
      },
    ],
    production: {
      Jumat: { capacityBoxes: 120, bookedBoxes: 60 },
      Sabtu: { capacityBoxes: 120, bookedBoxes: 110 },
    },
    calendar: [
      { id: 'sabtu-0900', staff: 'Rani', label: 'Sabtu 09.00', startMin: 540, durationMin: 60, seedStatus: 'booked', seedHolder: 'Dewi (coloring)' },
      { id: 'sabtu-1000', staff: 'Rani', label: 'Sabtu 10.00', startMin: 600, durationMin: 45, seedStatus: 'booked', seedHolder: 'Pelanggan lain (potong rambut)' },
      { id: 'sabtu-1100', staff: 'Rani', label: 'Sabtu 11.00', startMin: 660, durationMin: 45, seedStatus: 'free' },
      { id: 'sabtu-1230', staff: 'Rani', label: 'Sabtu 12.30', startMin: 750, durationMin: 45, seedStatus: 'blocked', seedHolder: 'Istirahat' },
      { id: 'sabtu-1400', staff: 'Rani', label: 'Sabtu 14.00', startMin: 840, durationMin: 45, seedStatus: 'free' },
      { id: 'sabtu-1600', staff: 'Rani', label: 'Sabtu 16.00', startMin: 960, durationMin: 45, seedStatus: 'free' },
    ],
    slotHolders: {},
    handbook: [
      {
        id: 'bab-4',
        title: 'Bab 4 — Cuti tahunan',
        keywords: ['cuti', 'formulir', 'leave', 'hari kerja'],
        summary:
          'Isi formulir cuti tahunan paling lambat lima hari kerja sebelum tanggal cuti. Tautannya ada di bab ini; atasan tetap menyetujui pengajuan.',
        formRef: 'formulir-cuti-tahunan (tautan contoh di bab 4)',
      },
    ],
    documents: {
      mismatch: {
        id: 'mismatch',
        item: 'Beras premium 25 kg',
        orderedQty: 100,
        receivedQty: 95,
        billedQty: 100,
        agreedUnitPrice: 385000,
        billedUnitPrice: 395000,
        poId: 'PO-2026-0148',
        sjId: 'SJ-7781',
        invoiceId: 'INV/2026/0891',
        supplier: 'PT Sumber Pangan',
      },
      matched: {
        id: 'matched',
        item: 'Beras premium 25 kg',
        orderedQty: 100,
        receivedQty: 100,
        billedQty: 100,
        agreedUnitPrice: 385000,
        billedUnitPrice: 385000,
        poId: 'PO-2026-0152',
        sjId: 'SJ-7790',
        invoiceId: 'INV/2026/0902',
        supplier: 'PT Sumber Pangan',
      },
    },
    tickets: [],
    sentMessages: [],
    bookings: [],
    receipts: [],
    counters: { ticket: 0, message: 0, booking: 0, receipt: 0, draft: 0 },
  };
}

/** Status efektif sebuah slot: holder booking menang atas seed. */
export function slotStatus(store: Store, slot: CalendarSlot): 'free' | 'booked' | 'blocked' {
  if (store.slotHolders[slot.id]) return 'booked';
  return slot.seedStatus;
}

export function slotHolder(store: Store, slot: CalendarSlot): string | null {
  return store.slotHolders[slot.id] ?? slot.seedHolder ?? null;
}

export function formatRupiah(n: number): string {
  return `Rp${n.toLocaleString('id-ID')}`;
}
