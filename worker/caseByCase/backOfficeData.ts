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
