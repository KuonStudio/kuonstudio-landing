/**
 * Data contoh, evaluasi deterministik, dan pembangun panel untuk 3 kasus
 * kantor di ruang demo (/agentic-flow):
 * 1. Rapikan pembukuan akhir bulan (tutup-buku-gl)
 * 2. Cek bahan baku yang boros (food-cost-fnb)
 * 3. Bandingkan harga penawaran pemasok (evaluasi-rfq)
 */

import type { Lang } from './types';

const L = (lang: Lang, id: string, en: string) => (lang === 'id' ? id : en);
const rp = (n: number): string => `Rp${Math.round(n).toLocaleString('id-ID')}`;
const fmtDec = (n: number, lang: Lang): string =>
  Number.isInteger(n)
    ? String(n)
    : n.toFixed(1).replace('.', lang === 'id' ? ',' : '.');

export interface GlJournalSeedRow {
  journalId: string;
  postingDate: string;
  postingTime: string;
  outlet: string;
  accountCode: string;
  accountName: string;
  counterpartCode: string;
  amount: number;
  status: 'anomaly' | 'missing_evidence' | 'clean';
  flagReason: string;
  memo: string;
  reviewed?: boolean;
}

export interface FoodCostSeedRow {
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
  recordedWaste: number;
  status: 'over' | 'ok';
  reviewed?: boolean;
}

export interface RfqQuoteSeedRow {
  quoteId: string;
  vendor: string;
  item: string;
  qty: number;
  unitPrice: number;
  taxIncluded: boolean;
  shippingIdr: number;
  landedTotal: number;
  leadTimeDays: number;
  paymentTerms: string;
  certCompliant: boolean;
  complianceNote: string;
  selected?: boolean;
}

export interface GlPanelView {
  periodLabel: string;
  hppCompareLabel: string;
  total: number;
  anomalyCount: number;
  missingEvidenceCount: number;
  cleanCount: number;
  reviewedCount: number;
  rows: Array<GlJournalSeedRow & { amountLabel: string; reviewed: boolean }>;
}

export interface FoodCostPanelView {
  periodLabel: string;
  tolerancePct: number;
  totalVarianceLabel: string;
  overCount: number;
  topOutlet: string;
  outlets: string[];
  rows: Array<FoodCostSeedRow & { varianceIdrLabel: string; reviewed: boolean }>;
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
  rows: Array<RfqQuoteSeedRow & { unitPriceLabel: string; shippingLabel: string; landedLabel: string; recommended: boolean; selected: boolean }>;
}

export interface ErpInventorySeedRow {
  sku: string;
  itemName: string;
  unit: string;
  stockQty: number;
  minStock: number;
  unitPrice: number;
  preferredVendor: string;
  warehouse: string;
  updatedAt: string;
}

export interface PurchaseRequestSeedRow {
  prId: string;
  requester: string;
  outlet: string;
  itemName: string;
  sku: string;
  qty: number;
  unit: string;
  unitPrice: number;
  estTotal: number;
  vendor: string;
  status: string;
  approvalLevel: string;
  note: string;
  isNew?: boolean;
  createdAt: string;
}

export type GoodsReceiptDocType = 'PO_OPEN' | 'GR' | 'GD';

export interface GoodsReceiptSeedRow {
  docId: string;
  docType: GoodsReceiptDocType;
  refPo: string;
  counterparty: string;
  itemName: string;
  sku: string;
  orderedQty: number;
  receivedQty: number;
  unit: string;
  status: string;
  note: string;
  isNew?: boolean;
  createdAt: string;
}

export const PR_BUDGET_LIMIT_IDR = 15_000_000;

export function approvalLevelFor(total: number): string {
  return total > PR_BUDGET_LIMIT_IDR ? 'Direktur & Keuangan' : 'Manajer Operasional';
}

export function seedErpInventory(): ErpInventorySeedRow[] {
  return [
    { sku: 'SKU-BRS-25', itemName: 'Beras Pandan Wangi 25 kg', unit: 'sak', stockQty: 8, minStock: 20, unitPrice: 385000, preferredVendor: 'PT Sumber Pangan', warehouse: 'Gudang Pusat', updatedAt: '2026-06-01 08:00' },
    { sku: 'SKU-MYK-18', itemName: 'Minyak Goreng 18L', unit: 'jerigen', stockQty: 6, minStock: 15, unitPrice: 310000, preferredVendor: 'CV Segar Jaya', warehouse: 'Gudang Pusat', updatedAt: '2026-06-01 08:00' },
    { sku: 'SKU-AYM-01', itemName: 'Ayam Fillet Dada', unit: 'kg', stockQty: 14, minStock: 30, unitPrice: 54000, preferredVendor: 'PT Ternak Makmur', warehouse: 'Gudang Pusat', updatedAt: '2026-06-01 08:00' },
    { sku: 'SKU-SSU-01', itemName: 'Susu UHT Full Cream 1L', unit: 'karton', stockQty: 42, minStock: 30, unitPrice: 190000, preferredVendor: 'PT Dairy Nusantara', warehouse: 'Gudang Pusat', updatedAt: '2026-06-01 08:00' },
    { sku: 'SKU-BOX-M', itemName: 'Kemasan Box Kraft M', unit: 'pak', stockQty: 45, minStock: 20, unitPrice: 55000, preferredVendor: 'PT Mitra Box Nusantara', warehouse: 'Gudang Pusat', updatedAt: '2026-06-01 08:00' },
  ];
}

export function seedPurchaseRequests(): PurchaseRequestSeedRow[] {
  return [
    { prId: 'PR-2026-041', requester: 'Budi Santoso', outlet: 'Outlet Kemang', itemName: 'Susu UHT Full Cream 1L', sku: 'SKU-SSU-01', qty: 20, unit: 'karton', unitPrice: 190000, estTotal: 3800000, vendor: 'PT Dairy Nusantara', status: 'Disetujui', approvalLevel: 'Manajer Operasional', note: 'Stok susu untuk outlet Kemang', isNew: false, createdAt: '2026-05-28 09:00' },
    { prId: 'PR-2026-042', requester: 'Siti Rahma', outlet: 'Outlet Bintaro', itemName: 'Kemasan Box Kraft M', sku: 'SKU-BOX-M', qty: 30, unit: 'pak', unitPrice: 55000, estTotal: 1650000, vendor: 'PT Mitra Box Nusantara', status: 'Menunggu ACC', approvalLevel: 'Manajer Operasional', note: 'Kemasan untuk pesanan akhir pekan', isNew: false, createdAt: '2026-05-30 10:00' },
    { prId: 'PR-2026-043', requester: 'Rudi Hartono', outlet: 'Dapur Pusat', itemName: 'Ayam Fillet Dada', sku: 'SKU-AYM-01', qty: 40, unit: 'kg', unitPrice: 54000, estTotal: 2160000, vendor: 'PT Ternak Makmur', status: 'Sudah jadi PO', approvalLevel: 'Manajer Operasional', note: 'Kebutuhan dapur pusat minggu ini', isNew: false, createdAt: '2026-05-31 11:00' },
  ];
}

export function seedGoodsReceipts(): GoodsReceiptSeedRow[] {
  return [
    { docId: 'PO-2026-118', docType: 'PO_OPEN', refPo: 'PO-2026-118', counterparty: 'PT Sumber Pangan', itemName: 'Beras Pandan Wangi 25 kg', sku: 'SKU-BRS-25', orderedQty: 100, receivedQty: 0, unit: 'sak', status: 'Menunggu barang datang', note: 'PO terbuka — barang belum datang', isNew: false, createdAt: '2026-05-29 08:00' },
    { docId: 'PO-2026-120', docType: 'PO_OPEN', refPo: 'PO-2026-120', counterparty: 'CV Segar Jaya', itemName: 'Minyak Goreng 18L', sku: 'SKU-MYK-18', orderedQty: 25, receivedQty: 0, unit: 'jerigen', status: 'Menunggu barang datang', note: 'PO terbuka — barang belum datang', isNew: false, createdAt: '2026-05-30 08:00' },
    { docId: 'GR-2026-081', docType: 'GR', refPo: 'PO-2026-115', counterparty: 'PT Ternak Makmur', itemName: 'Ayam Fillet Dada', sku: 'SKU-AYM-01', orderedQty: 50, receivedQty: 50, unit: 'kg', status: 'Diterima penuh', note: 'Sudah masuk gudang', isNew: false, createdAt: '2026-05-31 13:00' },
    { docId: 'GD-2026-052', docType: 'GD', refPo: 'REQ-OUT-19', counterparty: 'Outlet Kemang', itemName: 'Beras Pandan Wangi 25 kg', sku: 'SKU-BRS-25', orderedQty: 15, receivedQty: 15, unit: 'sak', status: 'Terkirim ke outlet', note: 'Kirim beras ke Outlet Kemang', isNew: false, createdAt: '2026-05-31 15:00' },
  ];
}

export interface PrInventoryRowView extends ErpInventorySeedRow {
  unitPriceLabel: string;
  lowStock: boolean;
  stockLabel: string;
}

export interface PrRequestRowView extends PurchaseRequestSeedRow {
  unitPriceLabel: string;
  estTotalLabel: string;
  isNew: boolean;
  qtyLabel: string;
}

export interface PrPanelView {
  lowStockCount: number;
  openPrCount: number;
  totalBudgetLabel: string;
  budgetLimitIdr: number;
  inventory: PrInventoryRowView[];
  requests: PrRequestRowView[];
}

export interface GrRowView extends GoodsReceiptSeedRow {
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

export function buildPrPanel(inventory: ErpInventorySeedRow[], requests: PurchaseRequestSeedRow[]): PrPanelView {
  const inv: PrInventoryRowView[] = inventory.map((r) => ({
    ...r,
    unitPriceLabel: rp(r.unitPrice),
    lowStock: r.stockQty < r.minStock,
    stockLabel: `${r.stockQty} ${r.unit}`,
  }));
  const reqs: PrRequestRowView[] = requests.map((r) => ({
    ...r,
    isNew: Boolean(r.isNew),
    qtyLabel: `${r.qty} ${r.unit}`,
    unitPriceLabel: rp(r.unitPrice),
    estTotalLabel: rp(r.estTotal),
  }));
  return {
    lowStockCount: inv.filter((r) => r.lowStock).length,
    openPrCount: reqs.filter((r) => r.status === 'Menunggu ACC' || r.status === 'Tercatat di ERP (Menunggu PO)').length,
    totalBudgetLabel: rp(reqs.reduce((acc, r) => acc + r.estTotal, 0)),
    budgetLimitIdr: PR_BUDGET_LIMIT_IDR,
    inventory: inv,
    requests: reqs,
  };
}

export function buildGrPanel(rows: GoodsReceiptSeedRow[]): GrPanelView {
  const mapped: GrRowView[] = rows.map((r) => ({
    ...r,
    isNew: Boolean(r.isNew),
    qtyLabel: `${r.receivedQty}/${r.orderedQty} ${r.unit}`,
  }));
  return {
    openPoCount: mapped.filter((r) => r.docType === 'PO_OPEN' && r.receivedQty < r.orderedQty).length,
    grCount: mapped.filter((r) => r.docType === 'GR').length,
    gdCount: mapped.filter((r) => r.docType === 'GD').length,
    discrepancyCount: mapped.filter((r) => r.docType === 'GR' && r.receivedQty < r.orderedQty).length,
    rows: mapped,
  };
}

export function seedGlJournals(): GlJournalSeedRow[] {
  return [
    {
      journalId: 'J-5519',
      postingDate: '2026-05-29',
      postingTime: '23:47',
      outlet: 'Outlet A',
      accountCode: '5-1100',
      accountName: 'Biaya bahan baku',
      counterpartCode: '7-1100',
      amount: 18_500_000,
      status: 'anomaly',
      flagReason: 'Dicatat jam 23.47 malam tanpa penjelasan. Biaya bahan Outlet A naik 21% (Rp86 juta, sebelumnya Rp71 juta), padahal penjualan hanya naik 4%.',
      memo: '',
      reviewed: false,
    },
    {
      journalId: 'J-5520',
      postingDate: '2026-05-30',
      postingTime: '19:12',
      outlet: 'Kantor Pusat',
      accountCode: '9-9999',
      accountName: 'Catatan penampungan',
      counterpartCode: '1-1200',
      amount: 12_000_000,
      status: 'anomaly',
      flagReason: 'Catatan ini menggantung sejak Maret dan belum ada penjelasan penyelesaiannya selama dua bulan.',
      memo: 'Penampungan sementara sejak Maret',
      reviewed: false,
    },
    {
      journalId: 'J-5521',
      postingDate: '2026-05-30',
      postingTime: '15:20',
      outlet: 'Kantor Pusat',
      accountCode: '6-2100',
      accountName: 'Koreksi beban',
      counterpartCode: '2-1300',
      amount: 7_250_000,
      status: 'missing_evidence',
      flagReason: 'Penjelasannya ada, tetapi bukti persetujuan atasan belum dilampirkan. Ini belum tentu salah — hanya belum lengkap.',
      memo: 'Koreksi beban Mei',
      reviewed: false,
    },
    {
      journalId: 'J-5518',
      postingDate: '2026-05-28',
      postingTime: '10:15',
      outlet: 'Outlet B',
      accountCode: '5-1100',
      accountName: 'Biaya bahan baku',
      counterpartCode: '1-1400',
      amount: 42_300_000,
      status: 'clean',
      flagReason: 'Cocok dengan catatan stok (selisih Rp0).',
      memo: 'Pemakaian bahan Mei Outlet B',
      reviewed: false,
    },
    {
      journalId: 'J-5522',
      postingDate: '2026-05-30',
      postingTime: '11:05',
      outlet: 'Outlet A',
      accountCode: '4-1100',
      accountName: 'Penjualan toko',
      counterpartCode: '1-1100',
      amount: 164_500_000,
      status: 'clean',
      flagReason: 'Cocok dengan rekap penjualan Mei.',
      memo: 'Rekap penjualan Mei',
      reviewed: false,
    },
    {
      journalId: 'J-5523',
      postingDate: '2026-05-30',
      postingTime: '14:30',
      outlet: 'Kantor Pusat',
      accountCode: '6-1100',
      accountName: 'Gaji karyawan',
      counterpartCode: '1-1100',
      amount: 168_250_000,
      status: 'clean',
      flagReason: 'Sesuai daftar gaji yang sudah disetujui.',
      memo: 'Gaji Mei 2026',
      reviewed: false,
    },
  ];
}

export function seedFoodCost(): FoodCostSeedRow[] {
  return [
    {
      rowId: 'fc-1',
      outlet: 'Outlet Sudirman',
      ingredient: 'Ayam fillet (resep 120g)',
      unit: 'kg',
      portionsSold: 412,
      theoreticalQty: 49.4,
      actualQty: 55.0,
      varianceQty: 5.6,
      variancePct: 11.3,
      unitCost: 60_000,
      varianceIdr: 336_000,
      recordedWaste: 0,
      status: 'over',
      reviewed: false,
    },
    {
      rowId: 'fc-2',
      outlet: 'Outlet Sudirman',
      ingredient: 'Beras / nasi (resep 150g)',
      unit: 'kg',
      portionsSold: 412,
      theoreticalQty: 61.8,
      actualQty: 68.0,
      varianceQty: 6.2,
      variancePct: 10.0,
      unitCost: 15_000,
      varianceIdr: 93_000,
      recordedWaste: 0,
      status: 'over',
      reviewed: false,
    },
    {
      rowId: 'fc-3',
      outlet: 'Outlet Sudirman',
      ingredient: 'Cabai & sambal (resep 30g)',
      unit: 'kg',
      portionsSold: 412,
      theoreticalQty: 12.4,
      actualQty: 16.0,
      varianceQty: 3.6,
      variancePct: 29.0,
      unitCost: 55_000,
      varianceIdr: 198_000,
      recordedWaste: 0,
      status: 'over',
      reviewed: false,
    },
    {
      rowId: 'fc-4',
      outlet: 'Outlet Bintaro',
      ingredient: 'Minyak goreng',
      unit: 'L',
      portionsSold: 390,
      theoreticalQty: 28.0,
      actualQty: 33.5,
      varianceQty: 5.5,
      variancePct: 19.6,
      unitCost: 18_000,
      varianceIdr: 99_000,
      recordedWaste: 0.5,
      status: 'over',
      reviewed: false,
    },
    {
      rowId: 'fc-5',
      outlet: 'Outlet Kemang',
      ingredient: 'Ayam fillet (resep 120g)',
      unit: 'kg',
      portionsSold: 380,
      theoreticalQty: 45.6,
      actualQty: 46.0,
      varianceQty: 0.4,
      variancePct: 0.9,
      unitCost: 60_000,
      varianceIdr: 24_000,
      recordedWaste: 0.4,
      status: 'ok',
      reviewed: false,
    },
    {
      rowId: 'fc-6',
      outlet: 'Outlet Kemang',
      ingredient: 'Beras / nasi (resep 150g)',
      unit: 'kg',
      portionsSold: 380,
      theoreticalQty: 57.0,
      actualQty: 57.8,
      varianceQty: 0.8,
      variancePct: 1.4,
      unitCost: 15_000,
      varianceIdr: 12_000,
      recordedWaste: 0.2,
      status: 'ok',
      reviewed: false,
    },
  ];
}

export function seedRfqQuotes(): RfqQuoteSeedRow[] {
  return [
    {
      quoteId: 'RFQ-01',
      vendor: 'PT Kemasan Prima',
      item: 'Kemasan Food-Grade 750ml',
      qty: 500,
      unitPrice: 2_450,
      taxIncluded: true,
      shippingIdr: 150_000,
      landedTotal: 1_375_000,
      leadTimeDays: 3,
      paymentTerms: 'Bayar 30 hari setelah barang sampai',
      certCompliant: true,
      complianceNote: 'Sertifikat halal dan keamanan pangannya masih berlaku',
      selected: false,
    },
    {
      quoteId: 'RFQ-02',
      vendor: 'CV Pack Jaya',
      item: 'Kemasan Food-Grade 750ml',
      qty: 500,
      unitPrice: 2_300,
      taxIncluded: false,
      shippingIdr: 220_000,
      landedTotal: 1_496_500,
      leadTimeDays: 5,
      paymentTerms: 'Uang muka 50%, sisanya setelah barang sampai',
      certCompliant: true,
      complianceNote: 'Sertifikat keamanan pangannya masih berlaku (pajak 11% belum termasuk)',
      selected: false,
    },
    {
      quoteId: 'RFQ-03',
      vendor: 'PT Mitra Box Nusantara',
      item: 'Kemasan Food-Grade 750ml',
      qty: 500,
      unitPrice: 2_580,
      taxIncluded: true,
      shippingIdr: 0,
      landedTotal: 1_290_000,
      leadTimeDays: 2,
      paymentTerms: 'Bayar 14 hari setelah barang sampai',
      certCompliant: true,
      complianceNote: 'Sertifikat halal dan keamanan pangannya masih berlaku · Ongkir gratis',
      selected: false,
    },
    {
      quoteId: 'RFQ-04',
      vendor: 'UD Sentosa Pack',
      item: 'Kemasan Food-Grade 750ml',
      qty: 500,
      unitPrice: 2_050,
      taxIncluded: false,
      shippingIdr: 180_000,
      landedTotal: 1_317_750,
      leadTimeDays: 7,
      paymentTerms: 'Bayar tunai saat barang sampai',
      certCompliant: false,
      complianceNote: 'Sertifikat keamanan pangannya sudah habis masa berlakunya — jangan dipakai dulu',
      selected: false,
    },
  ];
}

export function buildGlPanel(rows: GlJournalSeedRow[], reviewedIds: string[]): GlPanelView {
  const revSet = new Set(reviewedIds);
  const mapped = rows.map((r) => ({
    ...r,
    amountLabel: rp(r.amount),
    reviewed: Boolean(r.reviewed) || revSet.has(r.journalId),
  }));
  return {
    periodLabel: 'Pembukuan Mei 2026',
    hppCompareLabel: 'Biaya bahan Outlet A Rp86.000.000 sekarang, sebelumnya Rp71.000.000 (naik 21%) · penjualan naik 4%',
    total: mapped.length,
    anomalyCount: mapped.filter((r) => r.status === 'anomaly').length,
    missingEvidenceCount: mapped.filter((r) => r.status === 'missing_evidence').length,
    cleanCount: mapped.filter((r) => r.status === 'clean').length,
    reviewedCount: mapped.filter((r) => r.reviewed).length,
    rows: mapped,
  };
}

export function buildFoodCostPanel(rows: FoodCostSeedRow[], reviewedIds: string[]): FoodCostPanelView {
  const revSet = new Set(reviewedIds);
  const mapped = rows.map((r) => ({
    ...r,
    varianceIdrLabel: rp(r.varianceIdr),
    reviewed: Boolean(r.reviewed) || revSet.has(r.rowId),
  }));
  const totalVar = mapped.reduce((acc, r) => acc + r.varianceIdr, 0);
  const byOutlet = new Map<string, number>();
  for (const r of mapped) {
    byOutlet.set(r.outlet, (byOutlet.get(r.outlet) ?? 0) + r.varianceIdr);
  }
  const topOutlet = [...byOutlet.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Outlet Sudirman';
  return {
    periodLabel: 'Minggu ke-3 · Mei 2026',
    tolerancePct: 2,
    totalVarianceLabel: rp(totalVar),
    overCount: mapped.filter((r) => r.status === 'over').length,
    topOutlet,
    outlets: [...new Set(mapped.map((r) => r.outlet))],
    rows: mapped,
  };
}

export function buildRfqPanel(rows: RfqQuoteSeedRow[], selectedQuoteId: string | null): RfqPanelView {
  const compliant = rows.filter((r) => r.certCompliant).sort((a, b) => a.landedTotal - b.landedTotal);
  const recommended = compliant[0] ?? rows[0];
  const highestCompliant = compliant[compliant.length - 1] ?? recommended;
  const savings = recommended && highestCompliant ? Math.max(0, highestCompliant.landedTotal - recommended.landedTotal) : 0;
  const mapped = [...rows]
    .sort((a, b) => Number(b.certCompliant) - Number(a.certCompliant) || a.landedTotal - b.landedTotal)
    .map((r) => ({
      ...r,
      unitPriceLabel: rp(r.unitPrice),
      shippingLabel: r.shippingIdr === 0 ? 'Gratis' : rp(r.shippingIdr),
      landedLabel: rp(r.landedTotal),
      recommended: r.quoteId === recommended?.quoteId,
      selected: Boolean(r.selected) || (selectedQuoteId !== null && r.quoteId === selectedQuoteId),
    }));
  return {
    rfqId: 'RFQ-2026-041',
    itemLabel: rows[0]?.item ?? 'Kemasan Food-Grade 750ml',
    qtyLabel: `${rows[0]?.qty ?? 500} unit`,
    recommendedQuoteId: recommended?.quoteId ?? 'RFQ-03',
    recommendedVendor: recommended?.vendor ?? 'PT Mitra Box Nusantara',
    selectedQuoteId,
    savingsLabel: rp(savings),
    compliantCount: rows.filter((r) => r.certCompliant).length,
    nonCompliantCount: rows.filter((r) => !r.certCompliant).length,
    rows: mapped,
  };
}

export interface BackOfficeQueryResult {
  text: string;
  sqlKind: 'one' | 'all' | 'outlet';
  focusId?: string;
  focusOutlet?: string;
  detail: unknown;
  draftTitle?: string;
  draftText?: string;
  approveLabel?: string;
  targetIds: string[];
  suggestions: string[];
}

export function evaluateGlQuery(rows: GlJournalSeedRow[], queryText: string, lang: Lang): BackOfficeQueryResult {
  const jMatch = queryText.toUpperCase().match(/\bJ-\d{4}\b/);
  const focus = jMatch ? rows.find((r) => r.journalId.toUpperCase() === jMatch[0]) : undefined;
  if (focus) {
    const statusText = focus.status === 'anomaly'
      ? L(lang, 'Perlu dicek segera', 'Needs checking right away')
      : focus.status === 'missing_evidence'
        ? L(lang, 'Belum lengkap · bukti persetujuan kurang', 'Incomplete · approval proof missing')
        : L(lang, 'Beres · cocok dengan catatan stok', 'OK · matches the stock records');
    const draftTitle = L(lang, `Daftar yang perlu dicek — catatan ${focus.journalId}`, `List to check — record ${focus.journalId}`);
    const draftText = focus.status === 'clean'
      ? L(lang, `Tandai catatan ${focus.journalId} (${focus.outlet}, ${rp(focus.amount)}) beres untuk pembukuan Mei 2026. Tidak ada catatan yang diubah otomatis.`, `Mark record ${focus.journalId} (${focus.outlet}, ${rp(focus.amount)}) as done for the May 2026 books. Nothing is changed automatically.`)
      : focus.status === 'missing_evidence'
        ? L(lang, `Tahan dulu catatan ${focus.journalId} (${rp(focus.amount)}, ${focus.accountName}): minta bukti persetujuan atasan dari orang yang mencatatnya sebelum pembukuan Mei ditutup. Tidak ada catatan yang diubah otomatis.`, `Hold record ${focus.journalId} (${rp(focus.amount)}, ${focus.accountName}) for now: ask the person who made it for the supervisor approval proof before the May books are closed. Nothing is changed automatically.`)
        : L(lang, `Periksa dulu catatan ${focus.journalId} (${focus.outlet}, ${rp(focus.amount)}, dicatat jam ${focus.postingTime}): minta penjelasan tertulisnya dan cek ulang biaya bahannya sebelum pembukuan ditutup. Perbaikannya menunggu manajer keuangan.`, `Check record ${focus.journalId} first (${focus.outlet}, ${rp(focus.amount)}, recorded at ${focus.postingTime}): ask for a written explanation and recheck the ingredient cost before the books are closed. The correction waits for the finance manager.`);
    return {
      text: L(
        lang,
        `Catatan **${focus.journalId}** (${focus.outlet} · ${focus.postingDate} jam ${focus.postingTime}): ${focus.accountName} sebesar **${rp(focus.amount)}**. Status: **${statusText}**. Artinya: ${focus.flagReason}\nDaftar yang perlu dicek sudah siap di kartu bawah.\nYang perlu Anda putuskan: tahan catatan ini sampai penjelasannya lengkap, atau minta diperbaiki dulu?`,
        `Record **${focus.journalId}** (${focus.outlet} · ${focus.postingDate} at ${focus.postingTime}): ${focus.accountName} of **${rp(focus.amount)}**. Status: **${statusText}**. What it means: ${focus.flagReason}\nThe list to check is ready on the card below.\nWhat you need to decide: hold this record until its explanation is complete, or ask for it to be fixed first?`,
      ),
      sqlKind: 'one',
      focusId: focus.journalId,
      detail: focus,
      draftTitle,
      draftText,
      approveLabel: L(lang, 'Setujui & tandai sudah dicek', 'Approve & mark as checked'),
      targetIds: [focus.journalId],
      suggestions: [
        L(lang, 'Cek semua catatan yang janggal', 'Check all unusual records'),
        L(lang, 'Cek catatan J-5520 yang menggantung', 'Check hanging record J-5520'),
        L(lang, 'Cek catatan J-5521 yang bukti kurang', 'Check record J-5521 with missing proof'),
      ],
    };
  }

  const anomalies = rows.filter((r) => r.status === 'anomaly');
  const missing = rows.filter((r) => r.status === 'missing_evidence');
  const flaggedIds = [...anomalies, ...missing].map((r) => r.journalId);
  const lines = [...anomalies, ...missing].map((r) =>
    `- **${r.journalId}** (${r.outlet}, ${rp(r.amount)}): ${r.flagReason}`
  ).join('\n');
  const draftText = L(
    lang,
    `Daftar yang perlu dicek sebelum pembukuan Mei 2026 ditutup:\n1) J-5519 (Rp18.500.000, Outlet A): minta penjelasan tertulisnya dan cek ulang biaya bahan Outlet A (Rp86.000.000 sekarang, sebelumnya Rp71.000.000 — naik 21% padahal penjualan hanya naik 4%).\n2) J-5520 (Rp12.000.000): selesaikan catatan yang menggantung sejak Maret.\n3) J-5521 (Rp7.250.000): lengkapi bukti persetujuan atasan sebelum pembukuan ditutup.\nTidak ada catatan yang diubah sebelum manajer keuangan menyetujui usulan ini.`,
    `List to check before the May 2026 books are closed:\n1) J-5519 (Rp18,500,000, Outlet A): ask for a written explanation and recheck Outlet A ingredient costs (Rp86,000,000 now, Rp71,000,000 before — up 21% while sales rose only 4%).\n2) J-5520 (Rp12,000,000): finish the record hanging since March.\n3) J-5521 (Rp7,250,000): attach the supervisor approval proof before closing.\nNothing is changed before the finance manager approves this proposal.`,
  );
  return {
    text: L(
      lang,
      `Dari ${rows.length} catatan pembukuan Mei 2026, ada **${anomalies.length} catatan yang perlu dicek segera** dan **${missing.length} catatan yang belum lengkap buktinya**. Biaya bahan Outlet A naik 21% padahal penjualan hanya naik 4%:\n${lines}\n\nArtinya: pembukuan belum aman ditutup sampai ketiga hal ini beres. Daftar yang perlu dicek sudah siap di kartu bawah.\nYang perlu Anda putuskan: tutup dulu pembukuannya, atau bereskan ketiga catatan ini lebih dulu?`,
      `Across ${rows.length} May 2026 records, **${anomalies.length} records need checking right away** and **${missing.length} records are missing proof**. Outlet A ingredient costs rose 21% while sales rose only 4%:\n${lines}\n\nWhat it means: the books are not safe to close until these three things are settled. The list to check is ready on the card below.\nWhat you need to decide: close the books first, or settle these three records first?`,
    ),
    sqlKind: 'all',
    detail: { total: rows.length, anomalies: anomalies.map((a) => a.journalId), abstain: missing.map((m) => m.journalId) },
    draftTitle: L(lang, 'Daftar yang perlu dicek — pembukuan Mei 2026', 'List to check — May 2026 books'),
    draftText,
    approveLabel: L(lang, 'Setujui & tandai sudah dicek', 'Approve & mark as checked'),
    targetIds: flaggedIds,
    suggestions: [
      L(lang, 'Cek catatan J-5519', 'Check record J-5519'),
      L(lang, 'Cek catatan J-5520', 'Check record J-5520'),
      L(lang, 'Cek catatan J-5521 yang bukti kurang', 'Check record J-5521 with missing proof'),
    ],
  };
}

export function evaluateFoodCostQuery(rows: FoodCostSeedRow[], queryText: string, lang: Lang): BackOfficeQueryResult {
  const lower = queryText.toLowerCase();
  const matchedOutlet = ['Outlet Sudirman', 'Outlet Bintaro', 'Outlet Kemang'].find((o) =>
    lower.includes(o.toLowerCase()) || lower.includes(o.replace('Outlet ', '').toLowerCase())
  );
  const scoped = matchedOutlet ? rows.filter((r) => r.outlet === matchedOutlet) : rows;
  const overRows = scoped.filter((r) => r.status === 'over');
  const totalVar = scoped.reduce((acc, r) => acc + r.varianceIdr, 0);
  const bulletLines = scoped.map((r) => lang === 'id'
    ? `- **${r.outlet} · ${r.ingredient}**: seharusnya ${fmtDec(r.theoreticalQty, lang)} ${r.unit} terpakai, ternyata ${fmtDec(r.actualQty, lang)} ${r.unit} (**lebih ${fmtDec(r.varianceQty, lang)} ${r.unit} / +${fmtDec(r.variancePct, lang)}% · ${rp(r.varianceIdr)}**)`
    : `- **${r.outlet} · ${r.ingredient}**: should have used ${fmtDec(r.theoreticalQty, lang)} ${r.unit}, actually used ${fmtDec(r.actualQty, lang)} ${r.unit} (**extra ${fmtDec(r.varianceQty, lang)} ${r.unit} / +${fmtDec(r.variancePct, lang)}% · ${rp(r.varianceIdr)}**)`
  ).join('\n');

  if (matchedOutlet) {
    const allOk = overRows.length === 0;
    const draftTitle = L(
      lang,
      allOk ? `${matchedOutlet} aman, tidak ada yang boros` : `Cara pakai bahan yang benar — ${matchedOutlet}`,
      allOk ? `${matchedOutlet} is fine, nothing wasted` : `Correct way to use ingredients — ${matchedOutlet}`,
    );
    const draftText = allOk
      ? L(lang, `${matchedOutlet} masih dalam batas wajar 2% (total selisih ${rp(totalVar)}; bahan terbuang sudah dicatat). Tidak perlu mengubah resep atau menahan pesanan bahan baru.`, `${matchedOutlet} is still within the normal 2% limit (total difference ${rp(totalVar)}; wasted ingredients are recorded). No need to change the recipe or hold new ingredient orders.`)
      : L(lang, `Untuk ${matchedOutlet} (total selisih ${rp(totalVar)}): minta kepala dapur menakar ulang porsi sesuai resep (${overRows.map((r) => `${r.ingredient}: lebih ${fmtDec(r.varianceQty, lang)} ${r.unit}`).join('; ')}), catat bahan terbuang setiap hari, dan tahan pesanan bahan tambahan sampai manajer outlet menyetujui.`, `For ${matchedOutlet} (total difference ${rp(totalVar)}): ask the head cook to measure portions again to match the recipe (${overRows.map((r) => `${r.ingredient}: extra ${fmtDec(r.varianceQty, lang)} ${r.unit}`).join('; ')}), record wasted ingredients every day, and hold extra ingredient orders until the outlet manager approves.`);
    return {
      text: L(
        lang,
        `Hasil cek **${matchedOutlet}** (total selisih **${rp(totalVar)}**):\n${bulletLines}\n\n${allOk ? 'Semua bahan masih dalam batas wajar 2%.\nYang perlu Anda putuskan: tidak perlu diubah — cukup catat hasil ini.' : `${overRows.length} bahan terpakai lebih dari batas wajar 2%. Artinya dapur memakai bahan lebih banyak dari resepnya. Usulan cara pakai yang benar sudah siap di kartu bawah.\nYang perlu Anda putuskan: setuju memakai usulan ini di dapur mulai besok?`}`,
        `Check result for **${matchedOutlet}** (total difference **${rp(totalVar)}**):\n${bulletLines}\n\n${allOk ? 'All ingredients are still within the normal 2% limit.\nWhat you need to decide: nothing to change — just save this result.' : `${overRows.length} ingredients were used beyond the normal 2% limit. That means the kitchen used more than the recipe calls for. The proposed correct way to use them is ready on the card below.\nWhat you need to decide: do you agree to use this proposal in the kitchen from tomorrow?`}`,
      ),
      sqlKind: 'outlet',
      focusOutlet: matchedOutlet,
      detail: { outlet: matchedOutlet, totalVarianceIdr: totalVar, overCount: overRows.length, rows: scoped },
      draftTitle,
      draftText,
      approveLabel: allOk
        ? L(lang, 'Setujui & catat hasil ini', 'Approve & save this result')
        : L(lang, 'Setujui & siapkan untuk dapur', 'Approve & prepare for the kitchen'),
      targetIds: scoped.map((r) => r.rowId),
      suggestions: [
        L(lang, 'Bandingkan semua outlet', 'Compare all outlets'),
        matchedOutlet !== 'Outlet Sudirman' ? L(lang, 'Cek bahan boros Outlet Sudirman', 'Check wasted ingredients at Outlet Sudirman') : L(lang, 'Cek bahan boros Outlet Bintaro', 'Check wasted ingredients at Outlet Bintaro'),
        L(lang, 'Cek Outlet Kemang yang masih wajar', 'Check Outlet Kemang, still normal'),
      ],
    };
  }

  const draftText = L(
    lang,
    `Hasil cek bahan baku boros, minggu ke-3 Mei 2026 (total selisih ${rp(totalVar)}, batas wajar 2%):\n- Outlet Sudirman paling boros: Rp627.000 (Ayam lebih 11,3%, Beras lebih 10,0%, Cabai lebih 29,0%, bahan terbuang tercatat Rp0).\n- Outlet Bintaro: Minyak goreng lebih 19,6% (Rp99.000).\n- Outlet Kemang: masih wajar, paling tinggi 1,4%.\nUsulan: takar ulang porsi di Sudirman dan Bintaro, lalu tahan pesanan bahan tambahan sebelum manajer outlet menyetujui.`,
    `Wasted ingredients check, week 3 of May 2026 (total difference ${rp(totalVar)}, normal limit 2%):\n- Outlet Sudirman wastes the most: Rp627,000 (Chicken extra 11.3%, Rice extra 10.0%, Chili extra 29.0%, recorded waste Rp0).\n- Outlet Bintaro: Cooking oil extra 19.6% (Rp99,000).\n- Outlet Kemang: still normal, at most 1.4%.\nProposal: measure portions again at Sudirman and Bintaro, and hold extra ingredient orders until the outlet manager approves.`,
  );
  return {
    text: L(
      lang,
      `Dari 3 outlet, total selisihnya **${rp(totalVar)}** dan **${overRows.length} bahan melewati batas wajar 2%**. Paling boros di **Outlet Sudirman** sebesar Rp627.000, sedangkan **Outlet Kemang** masih wajar (di bawah 1,5%):\n${bulletLines}\n\nArtinya: dapur di Sudirman dan Bintaro memakai bahan lebih banyak dari resepnya. Usulan cara pakai yang benar sudah siap di kartu bawah.\nYang perlu Anda putuskan: setuju memakai usulan itu di dapur mulai besok?`,
      `Across 3 outlets the total difference is **${rp(totalVar)}** and **${overRows.length} ingredients are beyond the normal 2% limit**. Most wasted at **Outlet Sudirman** (Rp627,000), while **Outlet Kemang** is still normal (under 1.5%):\n${bulletLines}\n\nWhat it means: the kitchens at Sudirman and Bintaro used more ingredients than their recipes call for. The proposed correct way to use them is ready on the card below.\nWhat you need to decide: do you agree to use that proposal in the kitchen from tomorrow?`,
    ),
    sqlKind: 'all',
    detail: { totalVarianceIdr: totalVar, overCount: overRows.length, outlets: ['Outlet Sudirman', 'Outlet Bintaro', 'Outlet Kemang'] },
    draftTitle: L(lang, 'Usulan cara pakai bahan yang benar (3 outlet)', 'Proposed correct way to use ingredients (3 outlets)'),
    draftText,
    approveLabel: L(lang, 'Setujui & siapkan untuk dapur', 'Approve & prepare for the kitchen'),
    targetIds: overRows.map((r) => r.rowId),
    suggestions: [
      L(lang, 'Cek bahan boros Outlet Sudirman', 'Check wasted ingredients at Outlet Sudirman'),
      L(lang, 'Cek bahan boros Outlet Bintaro', 'Check wasted ingredients at Outlet Bintaro'),
      L(lang, 'Cek Outlet Kemang yang masih wajar', 'Check Outlet Kemang, still normal'),
    ],
  };
}

export function evaluateRfqQuery(rows: RfqQuoteSeedRow[], queryText: string, lang: Lang): BackOfficeQueryResult {
  const lower = queryText.toLowerCase();
  const idMatch = queryText.toUpperCase().match(/\bRFQ-0[1-4]\b/);
  const focus = (idMatch ? rows.find((r) => r.quoteId.toUpperCase() === idMatch[0]) : undefined)
    ?? rows.find((r) => lower.includes(r.vendor.toLowerCase()));
  const compliant = rows.filter((r) => r.certCompliant).sort((a, b) => a.landedTotal - b.landedTotal);
  const recommended = compliant[0] ?? rows[0];
  const highestCompliant = compliant[compliant.length - 1] ?? recommended;
  const spread = recommended && highestCompliant ? Math.max(0, highestCompliant.landedTotal - recommended.landedTotal) : 0;

  if (focus) {
    const canAward = focus.certCompliant;
    const taxNote = focus.taxIncluded ? L(lang, 'sudah termasuk pajak', 'tax included') : L(lang, 'belum termasuk pajak (+11%)', 'tax not included (+11%)');
    const draftTitle = canAward
      ? L(lang, `Usulan pilihan pemasok — ${focus.vendor}`, `Proposed supplier choice — ${focus.vendor}`)
      : L(lang, `Jangan dipakai dulu — ${focus.vendor}`, `Do not use yet — ${focus.vendor}`);
    const draftText = canAward
      ? L(lang, `Usulan: pilih ${focus.vendor} untuk 500 kemasan 750ml. Harga satuan ${rp(focus.unitPrice)} (${taxNote}), ongkir ${focus.shippingIdr === 0 ? 'gratis' : rp(focus.shippingIdr)}, total sampai tempat Anda ${rp(focus.landedTotal)}, siap dalam ${focus.leadTimeDays} hari, ${focus.paymentTerms}, sertifikatnya berlaku. Menunggu persetujuan manajer pembelian sebelum pesanan ke pemasok dibuat.`, `Proposal: choose ${focus.vendor} for 500 units of 750ml packaging. Unit price ${rp(focus.unitPrice)} (${taxNote}), shipping ${focus.shippingIdr === 0 ? 'free' : rp(focus.shippingIdr)}, total delivered to you ${rp(focus.landedTotal)}, ready in ${focus.leadTimeDays} days, ${focus.paymentTerms}, certificate still valid. Waiting for the purchasing manager's approval before the supplier order is made.`)
      : L(lang, `Jangan pakai penawaran ${focus.vendor} dulu: harga satuannya terlihat ${rp(focus.unitPrice)} (${taxNote}), ongkir ${rp(focus.shippingIdr)}, total sampai tempat Anda ${rp(focus.landedTotal)}, tetapi sertifikatnya tidak berlaku (${focus.complianceNote}). Minta pemasok memperbarui sertifikatnya dulu kalau mau ikut lagi.`, `Do not use ${focus.vendor}'s offer yet: its unit price looks like ${rp(focus.unitPrice)} (${taxNote}), shipping ${rp(focus.shippingIdr)}, total delivered to you ${rp(focus.landedTotal)}, but its certificate is not valid (${focus.complianceNote}). Ask the supplier to renew the certificate first if they want to take part again.`);
    return {
      text: L(
        lang,
        `**${focus.vendor}**: harga satuan ${rp(focus.unitPrice)}/unit (${taxNote}), ongkir ${focus.shippingIdr === 0 ? 'Rp0 (gratis)' : rp(focus.shippingIdr)}, **total sampai tempat Anda ${rp(focus.landedTotal)}**, siap dalam ${focus.leadTimeDays} hari, ${focus.paymentTerms}. Sertifikat: ${focus.complianceNote}.\n${canAward ? 'Yang perlu Anda putuskan: setuju pilih pemasok ini untuk pesanan ini?' : 'Yang perlu Anda putuskan: tolak penawaran ini, atau beri kesempatan memperbaiki sertifikatnya dulu?'}`,
        `**${focus.vendor}**: unit price ${rp(focus.unitPrice)} (${taxNote}), shipping ${focus.shippingIdr === 0 ? 'Rp0 (free)' : rp(focus.shippingIdr)}, **total delivered to you ${rp(focus.landedTotal)}**, ready in ${focus.leadTimeDays} days, ${focus.paymentTerms}. Certificate: ${focus.complianceNote}.\n${canAward ? 'What you need to decide: do you agree to choose this supplier for this order?' : 'What you need to decide: reject this offer, or give them a chance to fix their certificate first?'}`,
      ),
      sqlKind: 'one',
      focusId: canAward ? focus.quoteId : recommended.quoteId,
      detail: focus,
      draftTitle,
      draftText,
      approveLabel: canAward
        ? L(lang, `Setujui & pilih ${focus.vendor}`, `Approve & choose ${focus.vendor}`)
        : L(lang, 'Jangan dipakai — catat alasannya', 'Do not use — save the reason'),
      targetIds: [canAward ? focus.quoteId : recommended.quoteId],
      suggestions: [
        L(lang, 'Bandingkan semua 4 penawaran', 'Compare all 4 offers'),
        L(lang, 'Kenapa UD Sentosa Pack tidak bisa dipakai?', 'Why can UD Sentosa Pack not be used?'),
        L(lang, 'Cek penawaran PT Kemasan Prima', 'Check PT Kemasan Prima quote'),
      ],
    };
  }

  const lines = [...rows]
    .sort((a, b) => Number(b.certCompliant) - Number(a.certCompliant) || a.landedTotal - b.landedTotal)
    .map((r) => {
      const badge = !r.certCompliant ? L(lang, 'Jangan dipakai', 'Do not use') : r.quoteId === recommended.quoteId ? L(lang, 'Pilihan terbaik', 'Best choice') : L(lang, 'Aman dipakai', 'Safe to use');
      return lang === 'id' ? `- **${r.vendor}** — total sampai tempat Anda **${rp(r.landedTotal)}**, siap dalam ${r.leadTimeDays} hari, ${r.paymentTerms} (${badge})` : `- **${r.vendor}** — total delivered **${rp(r.landedTotal)}**, ready in ${r.leadTimeDays} days, ${r.paymentTerms} (${badge})`;
    })
    .join('\n');
  const draftText = L(
    lang,
    `Perbandingan 4 penawaran kemasan 750ml (500 unit):\nUsulan utama: ${recommended.vendor} — total sampai tempat Anda paling murah di antara yang sertifikatnya berlaku, yaitu ${rp(recommended.landedTotal)} (hemat ${rp(spread)} dibanding yang paling mahal di antara yang aman: ${highestCompliant.vendor} ${rp(highestCompliant.landedTotal)}), siap dalam 2 hari, bayar 14 hari setelah barang sampai, sertifikatnya berlaku.\nMenunggu persetujuan manajer pembelian sebelum pesanan ke pemasok dibuat.`,
    `Comparison of 4 offers for 750ml packaging (500 units):\nMain proposal: ${recommended.vendor} — the cheapest total delivered to you among those with a valid certificate, at ${rp(recommended.landedTotal)} (saving ${rp(spread)} versus the most expensive safe one: ${highestCompliant.vendor} ${rp(highestCompliant.landedTotal)}), ready in 2 days, pay 14 days after delivery, certificate valid.\nWaiting for the purchasing manager's approval before the supplier order is made.`,
  );
  return {
    text: L(
      lang,
      `Dari 4 penawaran (harga satuan + pajak 11% + ongkir sudah dihitung semua), **${recommended.vendor}** paling murah di **${rp(recommended.landedTotal)}** — hemat ${rp(spread)} dibanding penawaran aman yang paling mahal:\n${lines}\n\nArtinya: harga satuan termurah belum tentu totalnya paling murah setelah ongkir dan pajak ikut dihitung.\nYang perlu Anda putuskan: setuju pilih ${recommended.vendor} untuk pesanan ini?`,
      `Of 4 offers (unit price + 11% tax + shipping all counted), **${recommended.vendor}** is cheapest at **${rp(recommended.landedTotal)}** — saving ${rp(spread)} versus the most expensive safe offer:\n${lines}\n\nWhat it means: the cheapest unit price is not always the cheapest total once shipping and tax are counted.\nWhat you need to decide: do you agree to choose ${recommended.vendor} for this order?`,
    ),
    sqlKind: 'all',
    focusId: recommended.quoteId,
    detail: { recommendedQuoteId: recommended.quoteId, recommendedLanded: recommended.landedTotal, savingsIdr: spread, quotesCount: rows.length },
    draftTitle: L(lang, `Usulan pilihan pemasok — ${recommended.vendor}`, `Proposed supplier choice — ${recommended.vendor}`),
    draftText,
    approveLabel: L(lang, `Setujui & pilih ${recommended.vendor}`, `Approve & choose ${recommended.vendor}`),
    targetIds: [recommended.quoteId],
    suggestions: [
      L(lang, 'Kenapa UD Sentosa Pack tidak bisa dipakai?', 'Why can UD Sentosa Pack not be used?'),
      L(lang, 'Detail penawaran PT Kemasan Prima', 'Details for PT Kemasan Prima'),
      L(lang, 'Detail penawaran CV Pack Jaya', 'Details for CV Pack Jaya'),
    ],
  };
}

/* ===== PR & GR/GD: pencocokan bahan, jumlah, outlet ===== */

export interface PrDraftLine {
  sku: string;
  itemName: string;
  qty: number;
  unit: string;
  unitPrice: number;
  estTotal: number;
  vendor: string;
}

export interface PrQueryResult extends BackOfficeQueryResult {
  prItems?: PrDraftLine[];
  prOutlet?: string;
  blocked?: boolean;
}

export interface GrAction {
  type: 'gr' | 'gd';
  refPo: string;
  sku: string;
  itemName: string;
  unit: string;
  receivedQty: number;
  orderedQty: number;
  shortfall: number;
  counterparty: string;
  currentStock: number;
  newStock: number;
}

export interface GrQueryResult extends BackOfficeQueryResult {
  grAction?: GrAction;
  blocked?: boolean;
}

function erpItemTokens(name: string): string[] {
  return name.toLowerCase().split(/[^a-z]+/).filter((t) => t.length >= 3);
}

export function findErpItem(inventory: ErpInventorySeedRow[], text: string): ErpInventorySeedRow | undefined {
  const lower = ` ${text.toLowerCase()} `;
  let best: ErpInventorySeedRow | undefined;
  let bestScore = 0;
  for (const item of inventory) {
    if (lower.includes(item.sku.toLowerCase())) return item;
    let score = 0;
    for (const tok of erpItemTokens(item.itemName)) {
      if (new RegExp(`\\b${tok}\\b`).test(lower)) score += 1;
    }
    if (score > bestScore) { bestScore = score; best = item; }
  }
  return bestScore > 0 ? best : undefined;
}

function qtyForUnit(text: string, unit: string): number | null {
  const m = text.match(new RegExp(`(\\d+)\\s*${unit}\\b`, 'i'));
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

function firstQty(text: string): number | null {
  const cleaned = text.replace(/\b(?:PR|PO|GR|GD)-\d{4}-\d{3}\b/gi, ' ');
  const m = cleaned.match(/\b(\d{1,5})\b/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

function outletFromText(text: string): string {
  const m = text.match(/\bOutlet\s+[A-Za-z]+/i);
  if (m) {
    const parts = m[0].split(/\s+/);
    return `Outlet ${parts[1].charAt(0).toUpperCase()}${parts[1].slice(1).toLowerCase()}`;
  }
  if (/dapur pusat/i.test(text)) return 'Dapur Pusat';
  if (/gudang pusat/i.test(text)) return 'Gudang Pusat';
  return 'Gudang Pusat';
}

export function evaluatePrQuery(
  inventory: ErpInventorySeedRow[],
  requests: PurchaseRequestSeedRow[],
  queryText: string,
  lang: Lang,
): PrQueryResult {
  const lower = queryText.toLowerCase();
  const lowItems = inventory.filter((r) => r.stockQty < r.minStock);
  const lowLines = lowItems.map((r) => `- **${r.itemName}**: stok ${r.stockQty} ${r.unit}, batas aman ${r.minStock} ${r.unit} (kurang ${r.minStock - r.stockQty} ${r.unit})`).join('\n');
  const inspectSuggestions = [
    L(lang, 'Buatkan PR untuk semua bahan yang stoknya menipis', 'Create a PR for all low-stock items'),
    L(lang, 'Buat PR Beras Pandan Wangi 20 sak', 'Create a PR for Pandan Wangi Rice 20 sacks'),
    L(lang, 'Cek daftar PR sekarang', 'Check the PR list now'),
  ];
  const mentionsPr = /\bpr\b|permintaan beli|purchase request/i.test(queryText);
  const wantsCreate = /\b(buat|buatkan|siapkan|bikin|prepare|create)\b/i.test(queryText);
  const wantsBulk = /(menipis|low.?stock)/i.test(queryText) && (wantsCreate || /semua bahan/i.test(queryText)) && (mentionsPr || /semua bahan/i.test(queryText));
  const wantsInspect = /stok apa|yang menipis|cek daftar pr|daftar pr|status stok|stok gudang|lihat.*\bpr\b/i.test(queryText);

  if (!wantsBulk && !wantsInspect && wantsCreate && mentionsPr) {
    const item = findErpItem(inventory, queryText);
    if (!item) {
      const names = inventory.map((r) => r.itemName).join(', ');
      return {
        text: L(lang,
          `Saya belum menemukan bahan itu di stok gudang. Bahan yang ada: ${names}.\nYang perlu Anda putuskan: sebutkan bahannya, misalnya “Buat PR Beras Pandan Wangi 20 sak”.`,
          `I could not find that item in warehouse stock. Available items: ${names}.\nWhat you need to decide: name the item, for example “Create a PR for Pandan Wangi Rice 20 sacks”.`),
        sqlKind: 'all',
        detail: { mode: 'unknown-item' },
        blocked: true,
        suggestions: inspectSuggestions,
        targetIds: [],
      };
    }
    const qty = qtyForUnit(queryText, item.unit) ?? firstQty(queryText) ?? (item.stockQty < item.minStock ? item.minStock - item.stockQty : item.minStock);
    const estTotal = qty * item.unitPrice;
    const level = approvalLevelFor(estTotal);
    const outlet = outletFromText(queryText);
    const over = estTotal > PR_BUDGET_LIMIT_IDR;
    const line: PrDraftLine = { sku: item.sku, itemName: item.itemName, qty, unit: item.unit, unitPrice: item.unitPrice, estTotal, vendor: item.preferredVendor };
    const draftText = L(lang,
      `Permintaan beli (PR) untuk ${outlet}:\n- ${item.itemName}: ${qty} ${item.unit} × ${rp(item.unitPrice)} = ${rp(estTotal)} dari ${item.preferredVendor}\nTotal perkiraan ${rp(estTotal)}.${over ? `\nPerhatian: total ini melewati batas ACC Manajer Operasional (${rp(PR_BUDGET_LIMIT_IDR)}), jadi perlu persetujuan Direktur & Keuangan.` : `\nPersetujuan: ${level} (dalam batas ACC Manajer Operasional ${rp(PR_BUDGET_LIMIT_IDR)}).`}\nTidak ada data ERP yang berubah sebelum Anda setuju.`,
      `Purchase request (PR) for ${outlet}:\n- ${item.itemName}: ${qty} ${item.unit} × ${rp(item.unitPrice)} = ${rp(estTotal)} from ${item.preferredVendor}\nEstimated total ${rp(estTotal)}.${over ? `\nPlease note: this total is above the Operations Manager approval limit (${rp(PR_BUDGET_LIMIT_IDR)}), so Director & Finance approval is needed.` : `\nApproval: ${level} (within the Operations Manager limit of ${rp(PR_BUDGET_LIMIT_IDR)}).`}\nNo ERP data changes before you approve.`);
    return {
      text: L(lang,
        `Stok **${item.itemName}** sekarang ${item.stockQty} ${item.unit} (batas aman ${item.minStock} ${item.unit}). Saya siapkan PR ${qty} ${item.unit} untuk ${outlet} — total perkiraan **${rp(estTotal)}**${over ? `, melewati batas ACC Manajer Operasional ${rp(PR_BUDGET_LIMIT_IDR)} sehingga perlu persetujuan Direktur & Keuangan` : `, persetujuan Manajer Operasional`}. Artinya PR ini belum tercatat di ERP sampai Anda menyetujuinya.\nYang perlu Anda putuskan: setuju catat PR ini di ERP?`,
        `Stock of **${item.itemName}** is now ${item.stockQty} ${item.unit} (safe limit ${item.minStock} ${item.unit}). I prepared a PR for ${qty} ${item.unit} for ${outlet} — estimated total **${rp(estTotal)}**${over ? `, above the Operations Manager limit of ${rp(PR_BUDGET_LIMIT_IDR)}, so Director & Finance approval is needed` : `, Operations Manager approval`}. This PR is not recorded in the ERP yet until you approve it.\nWhat you need to decide: do you agree to record this PR in the ERP?`),
      sqlKind: 'one',
      focusId: item.sku,
      detail: { mode: 'create-single', lines: [line], estTotal, approvalLevel: level, outlet },
      prItems: [line],
      prOutlet: outlet,
      draftTitle: L(lang, `Draf PR — ${item.itemName} ${qty} ${item.unit} untuk ${outlet}`, `PR draft — ${item.itemName} ${qty} ${item.unit} for ${outlet}`),
      draftText,
      approveLabel: L(lang, 'Setujui & catat PR di ERP', 'Approve & record PR in ERP'),
      targetIds: [item.sku],
      suggestions: [
        L(lang, 'Stok apa saja yang menipis?', 'Which items are running low?'),
        L(lang, 'Cek daftar PR sekarang', 'Check the PR list now'),
        L(lang, 'Buat PR Minyak Goreng 15 jerigen', 'Create a PR for Cooking Oil 15 jerrycans'),
      ],
    };
  }

  if (wantsBulk) {
    const lines: PrDraftLine[] = lowItems.map((r) => ({
      sku: r.sku, itemName: r.itemName, qty: r.minStock - r.stockQty, unit: r.unit,
      unitPrice: r.unitPrice, estTotal: (r.minStock - r.stockQty) * r.unitPrice, vendor: r.preferredVendor,
    }));
    const estTotal = lines.reduce((acc, l) => acc + l.estTotal, 0);
    const level = approvalLevelFor(estTotal);
    const over = estTotal > PR_BUDGET_LIMIT_IDR;
    const outlet = outletFromText(queryText);
    const draftText = L(lang,
      `Draf PR gabungan untuk bahan stok menipis (untuk ${outlet}):\n${lines.map((l) => `- ${l.itemName}: ${l.qty} ${l.unit} × ${rp(l.unitPrice)} = ${rp(l.estTotal)} dari ${l.vendor}`).join('\n')}\nTotal perkiraan ${rp(estTotal)}.${over ? `\nPerhatian: total ini melewati batas ACC Manajer Operasional (${rp(PR_BUDGET_LIMIT_IDR)}), jadi perlu persetujuan Direktur & Keuangan.` : `\nPersetujuan: ${level} (dalam batas ACC Manajer Operasional ${rp(PR_BUDGET_LIMIT_IDR)}).`}\nTidak ada data ERP yang berubah sebelum Anda setuju.`,
      `Combined PR draft for low-stock items (for ${outlet}):\n${lines.map((l) => `- ${l.itemName}: ${l.qty} ${l.unit} × ${rp(l.unitPrice)} = ${rp(l.estTotal)} from ${l.vendor}`).join('\n')}\nEstimated total ${rp(estTotal)}.${over ? `\nPlease note: this total is above the Operations Manager approval limit (${rp(PR_BUDGET_LIMIT_IDR)}), so Director & Finance approval is needed.` : `\nApproval: ${level} (within the Operations Manager limit of ${rp(PR_BUDGET_LIMIT_IDR)}).`}\nNo ERP data changes before you approve.`);
    return {
      text: lines.length > 0
        ? L(lang,
          `Ada **${lines.length} bahan** di bawah batas aman:\n${lowLines}\nSaya hitung jumlah tambahan sampai batas aman untuk tiap bahan. Total draf PR gabungan **${rp(estTotal)}**${over ? `, melewati batas ACC Manajer Operasional ${rp(PR_BUDGET_LIMIT_IDR)} sehingga perlu persetujuan Direktur & Keuangan` : `, persetujuan Manajer Operasional`}. Artinya PR belum tercatat di ERP sampai Anda menyetujuinya.\nYang perlu Anda putuskan: setuju catat PR gabungan ini di ERP?`,
          `**${lines.length} items** are below the safe limit:\n${lowLines}\nI calculated the top-up quantity to the safe limit for each item. The combined PR draft totals **${rp(estTotal)}**${over ? `, above the Operations Manager limit of ${rp(PR_BUDGET_LIMIT_IDR)}, so Director & Finance approval is needed` : `, Operations Manager approval`}. The PR is not recorded in the ERP yet until you approve it.\nWhat you need to decide: do you agree to record this combined PR in the ERP?`)
        : L(lang, 'Tidak ada bahan di bawah batas aman saat ini, jadi PR gabungan tidak perlu dibuat.\nYang perlu Anda putuskan: tidak ada — stok gudang masih aman.', 'No items are below the safe limit right now, so no combined PR is needed.\nWhat you need to decide: nothing — warehouse stock is still safe.'),
      sqlKind: 'all',
      detail: { mode: 'create-bulk', lines, estTotal, approvalLevel: level, outlet, lowStockCount: lines.length },
      prItems: lines.length > 0 ? lines : undefined,
      prOutlet: outlet,
      draftTitle: lines.length > 0 ? L(lang, `Draf PR gabungan — ${lines.length} bahan stok menipis`, `Combined PR draft — ${lines.length} low-stock items`) : undefined,
      draftText: lines.length > 0 ? draftText : undefined,
      approveLabel: lines.length > 0 ? L(lang, 'Setujui & catat PR di ERP', 'Approve & record PR in ERP') : undefined,
      targetIds: lines.map((l) => l.sku),
      suggestions: inspectSuggestions,
    };
  }

  const prLines = requests.map((r) => `- **${r.prId}** — ${r.itemName} ${r.qty} ${r.unit} untuk ${r.outlet}, ${rp(r.estTotal)}, status “${r.status}”`).join('\n');
  if (/daftar pr|cek daftar/i.test(queryText)) {
    return {
      text: L(lang,
        `Di ERP sekarang tercatat ${requests.length} PR:\n${prLines}\nYang perlu Anda putuskan: mau lanjutkan PR yang menunggu ACC, atau siapkan PR baru untuk bahan yang menipis?`,
        `The ERP now has ${requests.length} PRs:\n${prLines}\nWhat you need to decide: continue the PR waiting for approval, or prepare a new PR for low items?`),
      sqlKind: 'all',
      detail: { mode: 'inspect-pr', requests },
      suggestions: inspectSuggestions,
      targetIds: requests.map((r) => r.prId),
    };
  }
  return {
    text: lowItems.length > 0
      ? L(lang,
        `Ada **${lowItems.length} bahan** di bawah batas aman di Gudang Pusat:\n${lowLines}\nArtinya bahan itu perlu dipesan lagi sebelum habis. Saya bisa siapkan draf PR-nya sekarang.\nYang perlu Anda putuskan: buatkan PR untuk bahan yang menipis ini?`,
        `**${lowItems.length} items** are below the safe limit at the central warehouse:\n${lowLines}\nThat means those items need reordering before they run out. I can prepare a PR draft now.\nWhat you need to decide: should I create a PR for these low items?`)
      : L(lang, 'Semua stok gudang masih di atas batas aman.\nYang perlu Anda putuskan: tidak ada PR baru yang perlu dibuat.', 'All warehouse stock is still above the safe limit.\nWhat you need to decide: no new PR is needed.'),
    sqlKind: 'all',
    detail: { mode: 'inspect-low', lowStock: lowItems },
    suggestions: inspectSuggestions,
    targetIds: lowItems.map((r) => r.sku),
  };
}

export function evaluateGrQuery(
  rows: GoodsReceiptSeedRow[],
  inventory: ErpInventorySeedRow[],
  queryText: string,
  lang: Lang,
): GrQueryResult {
  const lower = queryText.toLowerCase();
  const poMatch = queryText.toUpperCase().match(/\b(?:PO|GR|GD)-\d{4}-\d{3}\b/);
  const openPos = rows.filter((r) => r.docType === 'PO_OPEN' && r.receivedQty < r.orderedQty);
  const inspectSuggestions = [
    L(lang, 'Catat terima sebagian PO-2026-118 (92/100)', 'Record partial receipt PO-2026-118 (92/100)'),
    L(lang, 'Catat terima penuh PO-2026-120', 'Record full receipt PO-2026-120'),
    L(lang, 'Catat kirim 5 sak beras ke Outlet Bintaro', 'Record dispatch of 5 sacks of rice to Outlet Bintaro'),
  ];
  const isGd = /\bkirim\b|dispatch|antar ke outlet|ke outlet/i.test(queryText) && !/\bterima\b/i.test(queryText);
  if (isGd) {
    const item = findErpItem(inventory, queryText);
    const qty = item ? (qtyForUnit(queryText, item.unit) ?? firstQty(queryText)) : firstQty(queryText);
    const outlet = outletFromText(queryText);
    if (!item || qty === null) {
      const names = inventory.map((r) => `${r.itemName} (${r.stockQty} ${r.unit})`).join(', ');
      return {
        text: L(lang,
          `Saya belum bisa mencatat kirim ini karena bahan atau jumlahnya belum jelas. Stok gudang: ${names}.\nYang perlu Anda putuskan: sebutkan bahan dan jumlahnya, misalnya “Catat kirim 5 sak beras ke Outlet Bintaro”.`,
          `I cannot record this dispatch yet because the item or quantity is not clear. Warehouse stock: ${names}.\nWhat you need to decide: name the item and quantity, for example “Record dispatch of 5 sacks of rice to Outlet Bintaro”.`),
        sqlKind: 'all', detail: { mode: 'gd-unknown' }, blocked: true, suggestions: inspectSuggestions, targetIds: [],
      };
    }
    if (qty > item.stockQty) {
      return {
        text: L(lang,
          `**Pengiriman ditahan.** Anda minta kirim ${qty} ${item.unit} ${item.itemName} ke ${outlet}, tetapi stok di Gudang Pusat hanya ${item.stockQty} ${item.unit}. Artinya pengiriman ini tidak bisa dicatat apa adanya — stok gudang akan minus kalau diteruskan.\nYang perlu Anda putuskan: kirim paling banyak ${item.stockQty} ${item.unit} yang tersedia, atau tunggu terima barang dulu?`,
          `**Dispatch held.** You asked to dispatch ${qty} ${item.unit} of ${item.itemName} to ${outlet}, but central warehouse stock is only ${item.stockQty} ${item.unit}. That means this dispatch cannot be recorded as-is — warehouse stock would go negative if it continued.\nWhat you need to decide: dispatch at most the available ${item.stockQty} ${item.unit}, or wait for a goods receipt first?`),
        sqlKind: 'one', focusId: item.sku,
        detail: { mode: 'gd-blocked', sku: item.sku, qty, stockQty: item.stockQty, outlet },
        blocked: true, suggestions: inspectSuggestions, targetIds: [item.sku],
      };
    }
    const remaining = item.stockQty - qty;
    const action: GrAction = {
      type: 'gd', refPo: '', sku: item.sku, itemName: item.itemName, unit: item.unit,
      receivedQty: qty, orderedQty: qty, shortfall: 0, counterparty: outlet,
      currentStock: item.stockQty, newStock: remaining,
    };
    const draftText = L(lang,
      `Catat kirim barang (GD) dari Gudang Pusat:\n- ${item.itemName}: kirim ${qty} ${item.unit} ke ${outlet}\n- Stok gudang sekarang ${item.stockQty} ${item.unit}, sisa setelah kirim ${remaining} ${item.unit}\nTidak ada data ERP yang berubah sebelum Anda setuju.`,
      `Record goods dispatch (GD) from the central warehouse:\n- ${item.itemName}: dispatch ${qty} ${item.unit} to ${outlet}\n- Warehouse stock now ${item.stockQty} ${item.unit}, remaining after dispatch ${remaining} ${item.unit}\nNo ERP data changes before you approve.`);
    return {
      text: L(lang,
        `Stok **${item.itemName}** di Gudang Pusat ${item.stockQty} ${item.unit}, cukup untuk kirim ${qty} ${item.unit} ke ${outlet}. Setelah kirim, sisa stok jadi ${remaining} ${item.unit}. Artinya GD ini belum tercatat di ERP sampai Anda menyetujuinya.\nYang perlu Anda putuskan: setuju catat kirim ini di ERP?`,
        `Stock of **${item.itemName}** at the central warehouse is ${item.stockQty} ${item.unit}, enough to dispatch ${qty} ${item.unit} to ${outlet}. After dispatch, remaining stock is ${remaining} ${item.unit}. This GD is not recorded in the ERP yet until you approve it.\nWhat you need to decide: do you agree to record this dispatch in the ERP?`),
      sqlKind: 'one', focusId: item.sku,
      detail: { mode: 'create-gd', action },
      grAction: action,
      draftTitle: L(lang, `Draf kirim barang (GD) — ${qty} ${item.unit} ke ${outlet}`, `Goods dispatch draft (GD) — ${qty} ${item.unit} to ${outlet}`),
      draftText,
      approveLabel: L(lang, 'Setujui & catat kirim di ERP', 'Approve & record dispatch in ERP'),
      targetIds: [item.sku],
      suggestions: inspectSuggestions,
    };
  }

  const wantsGr = /\bterima\b|catat.*\bgr\b|goods receipt|barang datang/i.test(queryText);
  if (poMatch && wantsGr) {
    const poId = poMatch[0].toUpperCase();
    const po = rows.find((r) => r.docId.toUpperCase() === poId && r.docType === 'PO_OPEN');
    if (!po) {
      const list = openPos.map((r) => `${r.docId} (${r.itemName} ${r.receivedQty}/${r.orderedQty} ${r.unit})`).join(', ');
      return {
        text: L(lang,
          `PO ${poId} tidak ada di daftar PO terbuka. PO yang masih menunggu barang: ${list}.\nYang perlu Anda putuskan: pilih salah satu PO terbuka itu untuk dicatat terima barang?`,
          `PO ${poId} is not on the open PO list. POs still waiting for goods: ${list}.\nWhat you need to decide: pick one of those open POs to record a goods receipt?`),
        sqlKind: 'all', detail: { mode: 'gr-unknown-po', poId }, blocked: true, suggestions: inspectSuggestions, targetIds: [],
      };
    }
    let receivedQty: number | null = null;
    const slash = queryText.match(/(\d+)\s*(?:dari|\/)\s*\d+/i);
    const datang = queryText.match(/(?:datang|diterima|terima(?:nya)?|catat(?:\s+terima(?:\s+barang)?)?)\s+(\d+)/i);
    if (slash) receivedQty = Number(slash[1]);
    else if (datang) receivedQty = Number(datang[1]);
    else if (/penuh|full/i.test(queryText)) receivedQty = po.orderedQty - po.receivedQty;
    else receivedQty = po.orderedQty - po.receivedQty;
    if (!Number.isInteger(receivedQty) || receivedQty < 0 || receivedQty > po.orderedQty) {
      return {
        text: L(lang,
          `Jumlah terima untuk ${poId} tidak masuk akal: pesanan ${po.orderedQty} ${po.unit}, yang Anda sebutkan ${receivedQty}. Saya tidak mencatatnya.\nYang perlu Anda putuskan: sebutkan jumlah yang benar-benar datang, paling banyak ${po.orderedQty} ${po.unit}?`,
          `The received quantity for ${poId} does not make sense: ordered ${po.orderedQty} ${po.unit}, you mentioned ${receivedQty}. I will not record it.\nWhat you need to decide: state the quantity that actually arrived, at most ${po.orderedQty} ${po.unit}?`),
        sqlKind: 'one', focusId: po.docId, detail: { mode: 'gr-invalid-qty', poId, receivedQty }, blocked: true, suggestions: inspectSuggestions, targetIds: [po.docId],
      };
    }
    const totalReceived = po.receivedQty + receivedQty;
    const shortfall = Math.max(0, po.orderedQty - totalReceived);
    const item = inventory.find((r) => r.sku === po.sku);
    const currentStock = item?.stockQty ?? 0;
    const newStock = currentStock + receivedQty;
    const action: GrAction = {
      type: 'gr', refPo: po.docId, sku: po.sku, itemName: po.itemName, unit: po.unit,
      receivedQty, orderedQty: po.orderedQty, shortfall, counterparty: po.counterparty,
      currentStock, newStock,
    };
    const partial = shortfall > 0;
    const draftText = L(lang,
      `Catat terima barang (GR) untuk ${po.docId} dari ${po.counterparty}:\n- ${po.itemName}: pesan ${po.orderedQty} ${po.unit}, kali ini datang ${receivedQty} ${po.unit}${partial ? `\n- Perhatian: kurang ${shortfall} ${po.unit} dari pesanan — catat sebagai terima sebagian, tahan sisa ${shortfall} ${po.unit} dan minta pemasok mengirimkan sisanya atau memberi keterangan` : '\n- Diterima penuh sesuai pesanan'}\n- Stok gudang ${po.itemName} sekarang ${currentStock} ${po.unit}, setelah dicatat jadi ${newStock} ${po.unit}\nTidak ada data ERP yang berubah sebelum Anda setuju.`,
      `Record goods receipt (GR) for ${po.docId} from ${po.counterparty}:\n- ${po.itemName}: ordered ${po.orderedQty} ${po.unit}, this delivery ${receivedQty} ${po.unit}${partial ? `\n- Please note: short by ${shortfall} ${po.unit} — record as a partial receipt, hold the remaining ${shortfall} ${po.unit} and ask the supplier to send the rest or explain` : '\n- Received in full as ordered'}\n- Warehouse stock of ${po.itemName} is now ${currentStock} ${po.unit}, after recording it becomes ${newStock} ${po.unit}\nNo ERP data changes before you approve.`);
    return {
      text: L(lang,
        `PO **${po.docId}** (${po.counterparty}): pesan ${po.orderedQty} ${po.unit} ${po.itemName}, kali ini datang ${receivedQty} ${po.unit}.${partial ? ` Ada selisih kurang **${shortfall} ${po.unit}** — ini perlu dicatat sebagai terima sebagian agar sisa ${shortfall} ${po.unit} tetap ditagih ke pemasok.` : ' Jumlah ini penuh sesuai pesanan.'} Stok gudang akan berubah dari ${currentStock} ${po.unit} menjadi ${newStock} ${po.unit} setelah Anda menyetujui pencatatan ini.\nYang perlu Anda putuskan: setuju catat terima barang ini di ERP?`,
        `PO **${po.docId}** (${po.counterparty}): ordered ${po.orderedQty} ${po.unit} of ${po.itemName}, this delivery is ${receivedQty} ${po.unit}.${partial ? ` There is a shortfall of **${shortfall} ${po.unit}** — this must be recorded as a partial receipt so the remaining ${shortfall} ${po.unit} stays claimed from the supplier.` : ' This quantity is full as ordered.'} Warehouse stock will change from ${currentStock} ${po.unit} to ${newStock} ${po.unit} once you approve this recording.\nWhat you need to decide: do you agree to record this goods receipt in the ERP?`),
      sqlKind: 'one', focusId: po.docId,
      detail: { mode: 'create-gr', action },
      grAction: action,
      draftTitle: L(lang, `Draf terima barang (GR) — ${po.docId} ${receivedQty}/${po.orderedQty} ${po.unit}`, `Goods receipt draft (GR) — ${po.docId} ${receivedQty}/${po.orderedQty} ${po.unit}`),
      draftText,
      approveLabel: L(lang, 'Setujui & catat terima barang di ERP', 'Approve & record goods receipt in ERP'),
      targetIds: [po.docId],
      suggestions: inspectSuggestions,
    };
  }

  const list = openPos.map((r) => `- **${r.docId}** — ${r.itemName} dari ${r.counterparty}: sudah diterima ${r.receivedQty}/${r.orderedQty} ${r.unit}, status “${r.status}”`).join('\n');
  const grRows = rows.filter((r) => r.docType === 'GR').length;
  const gdRows = rows.filter((r) => r.docType === 'GD').length;
  return {
    text: L(lang,
      `Di gudang ada **${openPos.length} PO** yang masih menunggu barang:\n${list || '- Tidak ada PO terbuka'}\nSudah tercatat ${grRows} terima barang (GR) dan ${gdRows} kirim ke outlet (GD). Artinya dua PO di atas belum masuk stok sampai barangnya datang dan dicatat.\nYang perlu Anda putuskan: catat terima barang untuk PO yang mana?`,
      `The warehouse has **${openPos.length} PO(s)** still waiting for goods:\n${list || '- No open PO'}\nRecorded so far: ${grRows} goods receipt(s) (GR) and ${gdRows} dispatch(es) to outlets (GD). Those POs above are not in stock until the goods arrive and are recorded.\nWhat you need to decide: record a goods receipt for which PO?`),
    sqlKind: 'all',
    detail: { mode: 'inspect-gr', openPos: openPos.map((r) => r.docId) },
    suggestions: inspectSuggestions,
    targetIds: openPos.map((r) => r.docId),
  };
}

/* ===== Riset eksternal pendukung ACC: snapshot deterministik Rp 0 (tanpa API berbayar) ===== */

export const HARGA_PASAR_LABEL = 'Simulasi riset pasar · data pembanding';
export const REPUTASI_VENDOR_LABEL = 'Simulasi riset vendor';

export interface HargaPasarComparator {
  label: string;
  price: number;
  priceLabel: string;
  note: string;
}

export interface HargaPasarSnapshotView {
  label: string;
  item: string;
  snapshotKind: 'beras-25kg' | 'generik';
  agreedUnitPrice: number | null;
  agreedUnitPriceLabel: string | null;
  billedUnitPrice: number | null;
  billedUnitPriceLabel: string | null;
  comparators: HargaPasarComparator[];
  minPrice: number;
  minPriceLabel: string;
  medianPrice: number;
  medianPriceLabel: string;
  maxPrice: number;
  maxPriceLabel: string;
  vsMedianPct: number;
  vsMedianDirection: 'above' | 'below' | 'equal';
  summary: string;
  source: 'worker-snapshot';
  cached: true;
  externalCalls: 0;
}

export interface ReputasiVendorSnapshotView {
  label: string;
  vendorName: string;
  snapshotKind: 'sumber-pangan' | 'netral';
  status: 'Perlu perhatian' | 'Netral';
  rating: number | null;
  ratingCount: number;
  lateDeliveries90d: number;
  deliveryTotal90d: number;
  invoiceDiscrepancies90d: number;
  notes: string[];
  notesEn: string[];
  flags: string[];
  flagsEn: string[];
  recommendation: string;
  recommendationEn: string;
  source: 'worker-snapshot';
  cached: true;
  externalCalls: 0;
}

/** Empat pembanding pasar anonim untuk beras premium/Pandan Wangi 25 kg. */
const HARGA_BERAS_25KG_COMPARATORS: Array<{ label: string; price: number; note: string }> = [
  { label: 'Pembanding pasar 1', price: 366_000, note: 'Grosir, kemasan 25 kg (anonim)' },
  { label: 'Pembanding pasar 2', price: 378_000, note: 'Distributor lokal, kemasan 25 kg (anonim)' },
  { label: 'Pembanding pasar 3', price: 390_000, note: 'Toko grosir, kemasan 25 kg (anonim)' },
  { label: 'Pembanding pasar 4', price: 402_000, note: 'Eceran, kemasan 25 kg (anonim)' },
];

function deterministicHash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

function roundPrice(n: number, step = 500): number {
  return Math.max(step, Math.round(n / step) * step);
}

function cleanUnitPrice(v: number | null | undefined): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : null;
}

function signedPctLabel(n: number): string {
  return `${n > 0 ? '+' : ''}${n.toFixed(1).replace('.', ',')}%`;
}

function pctVsMedian(ref: number, median: number): number {
  if (!Number.isFinite(median) || median === 0) return 0;
  return Math.round(((ref - median) / median) * 1000) / 10;
}

/** Snapshot harga pasar deterministik. Tidak memanggil API eksternal; datanya statis di Worker. */
export function buildHargaPasarSnapshot(input: {
  item: string;
  agreedUnitPrice?: number | null;
  billedUnitPrice?: number | null;
}): HargaPasarSnapshotView {
  const item = input.item.trim();
  const agreed = cleanUnitPrice(input.agreedUnitPrice);
  const billed = cleanUnitPrice(input.billedUnitPrice);
  const normalized = item.toLowerCase().replace(/\s+/g, ' ');
  const isBeras25 = /beras (premium|pandan wangi) 25 ?kg/.test(normalized);
  let raw: Array<{ label: string; price: number; note: string }>;
  if (isBeras25) {
    raw = HARGA_BERAS_25KG_COMPARATORS;
  } else {
    const base = agreed ?? billed ?? roundPrice(80_000 + (deterministicHash(normalized) % 180) * 1_000);
    raw = [
      { label: 'Pembanding pasar 1', price: roundPrice(base * 0.94), note: 'Pembanding anonim (snapshot contoh)' },
      { label: 'Pembanding pasar 2', price: roundPrice(base * 0.98), note: 'Pembanding anonim (snapshot contoh)' },
      { label: 'Pembanding pasar 3', price: roundPrice(base * 1.04), note: 'Pembanding anonim (snapshot contoh)' },
      { label: 'Pembanding pasar 4', price: roundPrice(base * 1.09), note: 'Pembanding anonim (snapshot contoh)' },
    ];
  }
  const comparators: HargaPasarComparator[] = raw
    .map((c) => ({ ...c, priceLabel: rp(c.price) }))
    .sort((a, b) => a.price - b.price || a.label.localeCompare(b.label, 'id'));
  const minPrice = comparators[0].price;
  const maxPrice = comparators[comparators.length - 1].price;
  const medianPrice = Math.round((comparators[1].price + comparators[2].price) / 2);
  const reference = billed ?? agreed ?? medianPrice;
  const vsMedianPct = pctVsMedian(reference, medianPrice);
  const vsMedianDirection: HargaPasarSnapshotView['vsMedianDirection'] =
    vsMedianPct > 0 ? 'above' : vsMedianPct < 0 ? 'below' : 'equal';
  const agreedPct = agreed !== null ? pctVsMedian(agreed, medianPrice) : null;
  const priceNote = agreed !== null && billed !== null
    ? `Harga PO ${rp(agreed)} (${signedPctLabel(agreedPct ?? 0)} vs median); harga ditagih ${rp(billed)} (${signedPctLabel(vsMedianPct)} vs median).`
    : billed !== null
      ? `Harga ditagih ${rp(billed)} (${signedPctLabel(vsMedianPct)} vs median).`
      : agreed !== null
        ? `Harga PO ${rp(agreed)} (${signedPctLabel(vsMedianPct)} vs median).`
        : 'Belum ada harga PO atau tagihan; median dipakai sebagai acuan awal.';
  const summary = `${HARGA_PASAR_LABEL}: ${item} — 4 pembanding anonim berkisar ${rp(minPrice)}–${rp(maxPrice)}, median ${rp(medianPrice)}. ${priceNote}`;
  return {
    label: HARGA_PASAR_LABEL,
    item,
    snapshotKind: isBeras25 ? 'beras-25kg' : 'generik',
    agreedUnitPrice: agreed,
    agreedUnitPriceLabel: agreed === null ? null : rp(agreed),
    billedUnitPrice: billed,
    billedUnitPriceLabel: billed === null ? null : rp(billed),
    comparators,
    minPrice,
    minPriceLabel: rp(minPrice),
    medianPrice,
    medianPriceLabel: rp(medianPrice),
    maxPrice,
    maxPriceLabel: rp(maxPrice),
    vsMedianPct,
    vsMedianDirection,
    summary,
    source: 'worker-snapshot',
    cached: true,
    externalCalls: 0,
  };
}

/** Snapshot reputasi vendor deterministik. PT Sumber Pangan = perlu perhatian; vendor lain netral. */
export function buildReputasiVendorSnapshot(vendorName: string): ReputasiVendorSnapshotView {
  const name = vendorName.trim();
  if (/\bsumber\s+pangan\b/i.test(name)) {
    return {
      label: REPUTASI_VENDOR_LABEL,
      vendorName: name,
      snapshotKind: 'sumber-pangan',
      status: 'Perlu perhatian',
      rating: 3.1,
      ratingCount: 24,
      lateDeliveries90d: 3,
      deliveryTotal90d: 8,
      invoiceDiscrepancies90d: 2,
      notes: [
        'Keterlambatan: 3 dari 8 pengiriman dalam 90 hari terakhir (rata-rata 2 hari).',
        'Selisih faktur: 2 laporan harga di atas PO dalam 90 hari terakhir; 1 belum selesai.',
      ],
      notesEn: [
        'Late deliveries: 3 of 8 deliveries in the last 90 days (2 days late on average).',
        'Invoice discrepancies: 2 reports of prices above the PO in the last 90 days; 1 still open.',
      ],
      flags: [
        'Keterlambatan pengiriman 3× dalam 90 hari terakhir',
        'Selisih faktur 2× dalam 90 hari terakhir',
      ],
      flagsEn: [
        'Late deliveries 3× in the last 90 days',
        'Invoice discrepancies 2× in the last 90 days',
      ],
      recommendation: 'Cek ulang bukti terima barang dan harga PO sebelum ACC; minta konfirmasi tertulis pemasok atas selisih yang belum selesai.',
      recommendationEn: 'Recheck delivery proof and PO price before ACC; ask the supplier for written confirmation on the unresolved discrepancy.',
      source: 'worker-snapshot',
      cached: true,
      externalCalls: 0,
    };
  }
  return {
    label: REPUTASI_VENDOR_LABEL,
    vendorName: name,
    snapshotKind: 'netral',
    status: 'Netral',
    rating: null,
    ratingCount: 0,
    lateDeliveries90d: 0,
    deliveryTotal90d: 0,
    invoiceDiscrepancies90d: 0,
    notes: ['Belum ada catatan keterlambatan atau selisih faktur pada snapshot contoh 90 hari terakhir.'],
    notesEn: ['No late-delivery or invoice-discrepancy records for this vendor in the sample 90-day snapshot.'],
    flags: [],
    flagsEn: [],
    recommendation: 'Tidak ada bendera risiko khusus di snapshot contoh; tetap cocokkan PO, surat jalan, dan tagihan sebelum ACC.',
    recommendationEn: 'No special risk flag in the sample snapshot; still match the PO, delivery note, and bill before ACC.',
    source: 'worker-snapshot',
    cached: true,
    externalCalls: 0,
  };
}
