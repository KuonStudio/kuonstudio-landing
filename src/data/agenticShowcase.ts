import type { CaseId } from '@/lib/agenticChat';
import type { Lang } from '@/lib/i18n';
import { BLUEPRINT_SHOWCASE, type BlueprintShowcaseItem } from './agenticBlueprints';

export { BLUEPRINT_SHOWCASE };
export type { BlueprintShowcaseItem } from './agenticBlueprints';
export type {
  BlueprintPreviewData,
  BlueprintPreviewKind,
  BlueprintPreviewRow,
} from './agenticBlueprints';

/**
 * Katalog Showcase Agentic Flow (52 alur): 15 simulasi live dari ruang kerja,
 * 6 alur "pakai file sendiri" dari AgenticWorkbench, dan 31 blueprint alur
 * (data di agenticBlueprints.ts). Semua teks dua bahasa dan tidak memanggil
 * API apa pun sampai kartu diklik.
 */

export type ShowcaseCategoryId =
  | 'operasional-fnb'
  | 'pengadaan-keuangan'
  | 'pelayanan-sdm'
  | 'klinik-faskes'
  | 'ritel-logistik'
  | 'manufaktur-legal-b2b'
  | 'file-sendiri';

export type ShowcaseFilter = 'all' | ShowcaseCategoryId;

export type ShowcaseTypeFilter = 'all' | 'live' | 'file' | 'blueprint';

export type ShowcasePreviewKind =
  | 'chat'
  | 'schedule'
  | 'invoice'
  | 'gl'
  | 'foodcost'
  | 'rfq'
  | 'reviews'
  | 'guide'
  | 'pr'
  | 'goods'
  | 'wo'
  | 'pos'
  | 'budget'
  | 'assets'
  | 'blueprint';

interface ShowcaseBase {
  id: string;
  title: Record<Lang, string>;
  summary: Record<Lang, string>;
  tags: Record<Lang, string>;
  preview: ShowcasePreviewKind;
}

export interface LiveShowcaseItem extends ShowcaseBase {
  id: CaseId;
  kind: 'live';
  category: Exclude<ShowcaseCategoryId, 'file-sendiri'>;
}

export type FileShowcaseId =
  | 'keluhan-toko-online'
  | 'chat-katering'
  | 'reservasi-salon'
  | 'pengadaan-restoran'
  | 'ulasan-kedai-kopi'
  | 'tanya-sdm';

export interface FileShowcaseItem extends ShowcaseBase {
  id: FileShowcaseId;
  kind: 'file';
  category: 'file-sendiri';
}

export type ShowcaseItem = LiveShowcaseItem | FileShowcaseItem | BlueprintShowcaseItem;

export const SHOWCASE_CATEGORIES: Array<{ id: ShowcaseFilter; label: Record<Lang, string> }> = [
  { id: 'all', label: { id: 'Semua', en: 'All' } },
  {
    id: 'operasional-fnb',
    label: { id: 'Operasional & F&B', en: 'Operations & F&B' },
  },
  {
    id: 'pengadaan-keuangan',
    label: { id: 'Pengadaan & Keuangan', en: 'Procurement & Finance' },
  },
  {
    id: 'pelayanan-sdm',
    label: { id: 'Pelayanan & SDM', en: 'Service & HR' },
  },
  {
    id: 'klinik-faskes',
    label: { id: 'Klinik & Faskes', en: 'Clinics & Healthcare' },
  },
  {
    id: 'ritel-logistik',
    label: { id: 'Ritel & Logistik', en: 'Retail & Logistics' },
  },
  {
    id: 'manufaktur-legal-b2b',
    label: { id: 'Manufaktur, Properti & Legal/B2B', en: 'Manufacturing, Property & Legal/B2B' },
  },
  {
    id: 'file-sendiri',
    label: { id: 'Pakai File Sendiri', en: 'Use Your Own File' },
  },
];

/** Bidang (kategori bisnis) untuk baris filter kedua — tanpa 'file-sendiri'. */
export const SHOWCASE_BIDANG: Array<{ id: ShowcaseFilter; label: Record<Lang, string> }> = [
  { id: 'all', label: { id: 'Semua bidang', en: 'All sectors' } },
  ...SHOWCASE_CATEGORIES.filter((entry) => entry.id !== 'all' && entry.id !== 'file-sendiri'),
];

export const LIVE_SHOWCASE: LiveShowcaseItem[] = [
  {
    id: 'chat-katering',
    kind: 'live',
    category: 'operasional-fnb',
    preview: 'chat',
    title: { id: 'Chat penjualan katering', en: 'Catering sales chat' },
    summary: {
      id: 'Hitung harga pesanan dari katalog contoh, cek sisa kapasitas dapur, lalu siapkan balasan — admin yang mengirim setelah ACC.',
      en: 'Price an order from the sample catalog, check remaining kitchen capacity, then draft a reply — the admin sends it after approval.',
    },
    tags: {
      id: 'Cek katalog · Kapasitas dapur · ACC',
      en: 'Check catalog · Kitchen capacity · Approval',
    },
  },
  {
    id: 'food-cost-fnb',
    kind: 'live',
    category: 'operasional-fnb',
    preview: 'foodcost',
    title: { id: 'Kontrol food cost & bahan', en: 'Food cost & ingredient control' },
    summary: {
      id: 'Bandingkan pemakaian bahan menurut resep dengan aktual dapur, urutkan selisih terbesar, dan usulkan koreksi untuk ACC.',
      en: 'Compare recipe ingredient usage with actual kitchen usage, rank the biggest gaps, and propose corrections for approval.',
    },
    tags: { id: 'Hitung varians · Resep · ACC', en: 'Variance check · Recipes · Approval' },
  },
  {
    id: 'sales-pos',
    kind: 'live',
    category: 'operasional-fnb',
    preview: 'pos',
    title: { id: 'Kasir & omzet (POS)', en: 'Sales & POS reconciliation' },
    summary: {
      id: 'Periksa selisih setoran kas dan void tiap shift cabang, lalu tandai shift beres setelah Anda menyetujuinya.',
      en: 'Check cash deposit variances and voids for each branch shift, then mark the shift done after you approve.',
    },
    tags: { id: 'Cek shift · Selisih kas · ACC', en: 'Shift check · Cash variance · Approval' },
  },
  {
    id: 'goods-receipt',
    kind: 'live',
    category: 'operasional-fnb',
    preview: 'goods',
    title: { id: 'Terima & kirim barang', en: 'Goods receipt & dispatch' },
    summary: {
      id: 'Catat barang masuk dan pengiriman ke outlet dari data contoh; stok gudang berubah hanya setelah ACC.',
      en: 'Record incoming goods and outlet dispatches from sample data; warehouse stock changes only after approval.',
    },
    tags: { id: 'Cek PO · Stok gudang · ACC', en: 'Check PO · Warehouse stock · Approval' },
  },
  {
    id: 'production-order',
    kind: 'live',
    category: 'operasional-fnb',
    preview: 'wo',
    title: { id: 'Produksi dapur (WO)', en: 'Kitchen production (WO)' },
    summary: {
      id: 'Buat perintah produksi, cek bahan gudang, dan potong stok hanya setelah draf perintahnya Anda setujui.',
      en: 'Create a production order, check warehouse ingredients, and deduct stock only after you approve the draft.',
    },
    tags: { id: 'Buat WO · Cek bahan · ACC', en: 'Create WO · Check ingredients · Approval' },
  },
  {
    id: 'pengadaan-restoran',
    kind: 'live',
    category: 'pengadaan-keuangan',
    preview: 'invoice',
    title: { id: 'Cek tagihan pemasok', en: 'Supplier bill check' },
    summary: {
      id: 'Cocokkan tagihan beras dengan PO dan surat jalan, tandai selisihnya sebelum dibayar — tidak ada pembayaran otomatis.',
      en: 'Match the rice bill against the PO and delivery note, flag the difference before payment — no automatic payment.',
    },
    tags: { id: 'Cek PO · Selisih tagihan · ACC', en: 'Check PO · Bill variance · Approval' },
  },
  {
    id: 'evaluasi-rfq',
    kind: 'live',
    category: 'pengadaan-keuangan',
    preview: 'rfq',
    title: { id: 'Bandingkan harga penawaran', en: 'Compare supplier offers' },
    summary: {
      id: 'Bandingkan empat penawaran pemasok termasuk ongkir dan pajak, lalu tandai pilihan termurah yang aman untuk ACC.',
      en: 'Compare four supplier offers including shipping and tax, then flag the cheapest safe option for approval.',
    },
    tags: { id: 'Bandingkan harga · Ongkir & pajak · ACC', en: 'Compare prices · Shipping & tax · Approval' },
  },
  {
    id: 'tutup-buku-gl',
    kind: 'live',
    category: 'pengadaan-keuangan',
    preview: 'gl',
    title: { id: 'Tutup buku & anomali jurnal', en: 'Month-end & journal anomalies' },
    summary: {
      id: 'Temukan biaya bahan yang lonjakannya tidak wajar dan catatan yang belum lengkap, lalu rapikan pembukuan sebelum ACC.',
      en: 'Find unusual ingredient cost jumps and incomplete records, then tidy the books before approval.',
    },
    tags: { id: 'Cek jurnal · Lonjakan biaya · ACC', en: 'Check journals · Cost spikes · Approval' },
  },
  {
    id: 'purchase-request',
    kind: 'live',
    category: 'pengadaan-keuangan',
    preview: 'pr',
    title: { id: 'Permintaan beli (PR)', en: 'Purchase request (PR)' },
    summary: {
      id: 'Lihat stok gudang yang di bawah batas aman, siapkan draf PR, dan masukkan ke ERP hanya setelah Anda setujui.',
      en: 'Spot warehouse stock below the safe limit, draft a PR, and enter it into the ERP only after you approve.',
    },
    tags: { id: 'Cek stok · Draf PR · ACC', en: 'Check stock · Draft PR · Approval' },
  },
  {
    id: 'budget-control',
    kind: 'live',
    category: 'pengadaan-keuangan',
    preview: 'budget',
    title: { id: 'Anggaran & realisasi', en: 'Budget & actuals' },
    summary: {
      id: 'Temukan pos anggaran yang hampir habis atau lewat batas, lalu siapkan pergeseran anggaran untuk disetujui.',
      en: 'Find budget lines nearly spent or over the limit, then prepare a budget transfer for approval.',
    },
    tags: { id: 'Cek anggaran · Geser pos · ACC', en: 'Check budget · Move funds · Approval' },
  },
  {
    id: 'fixed-assets',
    kind: 'live',
    category: 'pengadaan-keuangan',
    preview: 'assets',
    title: { id: 'Aset tetap & penyusutan', en: 'Fixed assets & depreciation' },
    summary: {
      id: 'Hitung penyusutan bulanan dan tandai aset yang perlu servis; jurnalnya disiapkan menunggu ACC staf.',
      en: 'Calculate monthly depreciation and flag assets due for service; the journal is drafted and waits for staff approval.',
    },
    tags: { id: 'Hitung susut · Cek servis · ACC', en: 'Depreciation · Service check · Approval' },
  },
  {
    id: 'keluhan-toko-online',
    kind: 'live',
    category: 'pelayanan-sdm',
    preview: 'chat',
    title: { id: 'Keluhan toko online', en: 'Online store complaint' },
    summary: {
      id: 'Lacak pesanan pelanggan dan siapkan balasan keluhan dari data contoh — tidak ada pesan terkirim sebelum Anda setuju.',
      en: 'Trace the customer order and draft a complaint reply from sample data — nothing is sent before you approve.',
    },
    tags: { id: 'Cek pesanan · Draf balasan · ACC', en: 'Check order · Draft reply · Approval' },
  },
  {
    id: 'reservasi-salon',
    kind: 'live',
    category: 'pelayanan-sdm',
    preview: 'schedule',
    title: { id: 'Reservasi salon', en: 'Salon booking' },
    summary: {
      id: 'Cek jadwal yang terisi dan slot kosong, lalu usulkan janji baru yang menunggu persetujuan staf.',
      en: 'Check taken times and open slots, then propose a new appointment that waits for staff approval.',
    },
    tags: { id: 'Cek jadwal · Slot kosong · ACC', en: 'Check schedule · Open slots · Approval' },
  },
  {
    id: 'ulasan-kedai-kopi',
    kind: 'live',
    category: 'pelayanan-sdm',
    preview: 'reviews',
    title: { id: 'Baca ulasan pelanggan', en: 'Read customer reviews' },
    summary: {
      id: 'Rangkum ulasan bintang 1–2 per cabang dan siapkan usulan balasan — admin memeriksa dan menyetujui dulu.',
      en: 'Summarise 1–2 star reviews by branch and prepare a proposed reply — the admin reviews and approves first.',
    },
    tags: { id: 'Ringkas ulasan · Per cabang · ACC', en: 'Summarise reviews · By branch · Approval' },
  },
  {
    id: 'tanya-sdm',
    kind: 'live',
    category: 'pelayanan-sdm',
    preview: 'guide',
    title: { id: 'Tanya aturan kerja SDM', en: 'HR work rules' },
    summary: {
      id: 'Jawab pertanyaan staf hanya dari panduan contoh dengan rujukan; bila tidak ada di dokumen, tandai belum terdokumentasi.',
      en: 'Answer staff questions only from the sample guide with citations; if it is not in the document, flag it as undocumented.',
    },
    tags: { id: 'Cari panduan · Rujukan · ACC', en: 'Search guide · Citations · Approval' },
  },
];

export const FILE_SHOWCASE: FileShowcaseItem[] = [
  {
    id: 'keluhan-toko-online',
    kind: 'file',
    category: 'file-sendiri',
    preview: 'chat',
    title: { id: 'Keluhan toko online', en: 'Online store complaint' },
    summary: {
      id: 'Cek status pesanan dari file Anda, lalu siapkan draf balasan keluhan — dikirim hanya setelah ACC staf.',
      en: 'Check order status from your file, then draft a complaint reply — sent only after staff approval.',
    },
    tags: { id: 'File pesanan · Cek status · ACC', en: 'Order file · Status check · Approval' },
  },
  {
    id: 'chat-katering',
    kind: 'file',
    category: 'file-sendiri',
    preview: 'chat',
    title: { id: 'Chat penjualan katering', en: 'Catering sales chat' },
    summary: {
      id: 'Hitung penawaran katering dari katalog dan jadwal dapur Anda, lalu berhenti di draf pesan untuk disetujui.',
      en: 'Price a catering order from your catalog and kitchen schedule, then stop at a draft message for approval.',
    },
    tags: { id: 'File katalog · Hitung harga · ACC', en: 'Catalog file · Price quote · Approval' },
  },
  {
    id: 'reservasi-salon',
    kind: 'file',
    category: 'file-sendiri',
    preview: 'schedule',
    title: { id: 'Reservasi salon', en: 'Salon booking' },
    summary: {
      id: 'Cocokkan permintaan jadwal dengan slot terisi dari file Anda, lalu usulkan waktu pengganti untuk ACC.',
      en: 'Match booking requests against taken slots from your file, then propose an alternative time for approval.',
    },
    tags: { id: 'File jadwal · Slot kosong · ACC', en: 'Schedule file · Open slots · Approval' },
  },
  {
    id: 'pengadaan-restoran',
    kind: 'file',
    category: 'file-sendiri',
    preview: 'invoice',
    title: { id: 'Pengadaan restoran', en: 'Restaurant procurement' },
    summary: {
      id: 'Cocokkan PO, surat jalan, dan tagihan pemasok dari file Anda, lalu tandai selisih sebelum dibayar.',
      en: 'Match the PO, delivery note, and supplier bill from your file, then flag differences before payment.',
    },
    tags: { id: 'File PO & invoice · Selisih · ACC', en: 'PO & invoice file · Variance · Approval' },
  },
  {
    id: 'ulasan-kedai-kopi',
    kind: 'file',
    category: 'file-sendiri',
    preview: 'reviews',
    title: { id: 'Ulasan kedai kopi', en: 'Coffee shop reviews' },
    summary: {
      id: 'Rangkum keluhan pelanggan per cabang dari file ulasan Anda dan usulkan balasan yang menunggu ACC.',
      en: 'Summarise customer complaints by branch from your review file and propose replies that wait for approval.',
    },
    tags: { id: 'File ulasan · Per cabang · ACC', en: 'Review file · By branch · Approval' },
  },
  {
    id: 'tanya-sdm',
    kind: 'file',
    category: 'file-sendiri',
    preview: 'guide',
    title: { id: 'Tanya SDM', en: 'HR questions' },
    summary: {
      id: 'Jawab pertanyaan staf hanya dari panduan kerja yang Anda unggah, lengkap dengan rujukan bagiannya.',
      en: 'Answer staff questions only from the work guide you upload, with clause citations.',
    },
    tags: { id: 'File panduan · Rujukan · ACC', en: 'Guide file · Citations · Approval' },
  },
];

export const SHOWCASE_ITEMS: ShowcaseItem[] = [...LIVE_SHOWCASE, ...FILE_SHOWCASE, ...BLUEPRINT_SHOWCASE];

export const LIVE_CASE_IDS: readonly CaseId[] = LIVE_SHOWCASE.map((item) => item.id);

export const FILE_SCENARIO_IDS: readonly FileShowcaseId[] = FILE_SHOWCASE.map((item) => item.id);

export const BLUEPRINT_IDS: readonly string[] = BLUEPRINT_SHOWCASE.map((item) => item.id);

export function getLiveShowcase(id: string): LiveShowcaseItem | undefined {
  return LIVE_SHOWCASE.find((item) => item.id === id);
}

export function getFileShowcase(id: string): FileShowcaseItem | undefined {
  return FILE_SHOWCASE.find((item) => item.id === id);
}

export function getBlueprintShowcase(id: string): BlueprintShowcaseItem | undefined {
  return BLUEPRINT_SHOWCASE.find((item) => item.id === id);
}

/** Deep-link untuk satu kartu showcase sesuai tipenya. */
export function showcaseHref(item: ShowcaseItem): string {
  if (item.kind === 'live') return `/agentic-flow?case=${item.id}`;
  if (item.kind === 'file') return `/agentic-flow?workbench=${item.id}`;
  return `/agentic-flow?blueprint=${item.id}`;
}

/**
 * Resolusi relatedIds (string ID): blueprint lebih dulu, lalu live, lalu file
 * — ID live/file memang berbagi nama untuk beberapa skenario yang sama.
 */
export function getShowcaseItemById(id: string): ShowcaseItem | undefined {
  return getBlueprintShowcase(id) ?? getLiveShowcase(id) ?? getFileShowcase(id);
}

export function showcaseCategoryLabel(category: ShowcaseCategoryId, lang: Lang): string {
  return SHOWCASE_CATEGORIES.find((entry) => entry.id === category)?.label[lang] ?? category;
}
