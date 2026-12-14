/**
 * Data contoh, evaluasi deterministik, dan pembangun panel untuk 3 kasus
 * Back-Office & Dokumen di sandbox SQLite (/agentic-flow Dual-Mode Workspace):
 * 1. Tutup Buku & Anomali Jurnal (tutup-buku-gl)
 * 2. Food Cost & Varians Stok F&B (food-cost-fnb)
 * 3. Evaluasi Penawaran Vendor / RFQ (evaluasi-rfq)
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
      accountName: 'HPP Bahan Baku',
      counterpartCode: '7-1100',
      amount: 18_500_000,
      status: 'anomaly',
      flagReason: 'Posting 23:47 ke lawan akun tidak lazim 7-1100 tanpa memo; HPP Outlet A naik +21% (Rp86jt vs Rp71jt) saat penjualan hanya +4%.',
      memo: '',
      reviewed: false,
    },
    {
      journalId: 'J-5520',
      postingDate: '2026-05-30',
      postingTime: '19:12',
      outlet: 'Kantor Pusat',
      accountCode: '9-9999',
      accountName: 'Akun Perantara',
      counterpartCode: '1-1200',
      amount: 12_000_000,
      status: 'anomaly',
      flagReason: 'Saldo menggantung 2 bulan sejak Maret tanpa jurnal balik atau lampiran penyelesaian.',
      memo: 'Penampungan sementara Maret',
      reviewed: false,
    },
    {
      journalId: 'J-5521',
      postingDate: '2026-05-30',
      postingTime: '15:20',
      outlet: 'Kantor Pusat',
      accountCode: '6-2100',
      accountName: 'Jurnal Balik Beban',
      counterpartCode: '2-1300',
      amount: 7_250_000,
      status: 'missing_evidence',
      flagReason: 'Memo tersedia, tetapi lampiran bukti ACC atasan belum terpasang (abstain — bukan dinyatakan salah).',
      memo: 'Jurnal balik akrual Mei',
      reviewed: false,
    },
    {
      journalId: 'J-5518',
      postingDate: '2026-05-28',
      postingTime: '10:15',
      outlet: 'Outlet B',
      accountCode: '5-1100',
      accountName: 'HPP Bahan Baku',
      counterpartCode: '1-1400',
      amount: 42_300_000,
      status: 'clean',
      flagReason: 'Cocok dengan subledger stok (selisih Rp0).',
      memo: 'Pemakaian bahan Mei Outlet B',
      reviewed: false,
    },
    {
      journalId: 'J-5522',
      postingDate: '2026-05-30',
      postingTime: '11:05',
      outlet: 'Outlet A',
      accountCode: '4-1100',
      accountName: 'Penjualan POS',
      counterpartCode: '1-1100',
      amount: 164_500_000,
      status: 'clean',
      flagReason: 'Cocok dengan rekap settlement POS Mei.',
      memo: 'Rekap penjualan POS Mei',
      reviewed: false,
    },
    {
      journalId: 'J-5523',
      postingDate: '2026-05-30',
      postingTime: '14:30',
      outlet: 'Kantor Pusat',
      accountCode: '6-1100',
      accountName: 'Beban Gaji',
      counterpartCode: '1-1100',
      amount: 168_250_000,
      status: 'clean',
      flagReason: 'Sesuai daftar payroll disetujui HR & Finance.',
      memo: 'Payroll Mei 2026',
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
      paymentTerms: 'TOP 30 hari',
      certCompliant: true,
      complianceNote: 'Sertifikat Halal & Food-Grade aktif',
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
      paymentTerms: 'DP 50%',
      certCompliant: true,
      complianceNote: 'Sertifikat Food-Grade aktif (+PPN 11%)',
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
      paymentTerms: 'TOP 14 hari',
      certCompliant: true,
      complianceNote: 'Sertifikat Halal & Food-Grade aktif · Ongkir gratis',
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
      paymentTerms: 'Tunai / COD',
      certCompliant: false,
      complianceNote: 'Sertifikat food-grade kedaluwarsa — tidak patuh',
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
    periodLabel: 'GL Mei 2026',
    hppCompareLabel: 'Outlet A HPP Rp86.000.000 vs Rp71.000.000 (+21%) · POS +4%',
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
    periodLabel: 'Minggu 3 · Mei 2026',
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
      ? L(lang, 'Anomali Kritis', 'Critical Anomaly')
      : focus.status === 'missing_evidence'
        ? L(lang, 'Abstain · Bukti ACC kurang', 'Abstain · Missing supervisor approval')
        : L(lang, 'Bersih · Cocok subledger', 'Clean · Matches subledger');
    const draftTitle = L(lang, `Checklist & tindak lanjut ${focus.journalId}`, `Checklist & follow-up for ${focus.journalId}`);
    const draftText = focus.status === 'clean'
      ? L(lang, `Tandai jurnal ${focus.journalId} (${focus.outlet}, ${rp(focus.amount)}) siap tutup buku Mei 2026. Tidak ada perubahan jurnal otomatis.`, `Mark journal ${focus.journalId} (${focus.outlet}, ${rp(focus.amount)}) close-ready for May 2026. No automatic journal edit.`)
      : focus.status === 'missing_evidence'
        ? L(lang, `Tahan penutupan ${focus.journalId} (${rp(focus.amount)}, ${focus.accountName}): minta lampiran bukti ACC atasan ke pem-posting sebelum masuk batch tutup buku. Jurnal tidak diubah otomatis.`, `Hold ${focus.journalId} (${rp(focus.amount)}, ${focus.accountName}) from close: request supervisor approval evidence from the poster before closing. No automatic journal edit.`)
        : L(lang, `Eskalasi tutup buku ${focus.journalId} (${focus.outlet}, ${rp(focus.amount)}, posting ${focus.postingTime} → lawan akun ${focus.counterpartCode}): wajib jelaskan dasar memo dan verifikasi subledger sebelum ACC tutup buku. Jurnal koreksi menunggu manajer keuangan.`, `Month-end escalation ${focus.journalId} (${focus.outlet}, ${rp(focus.amount)}, posted ${focus.postingTime} → counterpart ${focus.counterpartCode}): require supporting memo and subledger reconciliation before close approval. Correction awaits finance manager sign-off.`);
    return {
      text: L(
        lang,
        `Jurnal **${focus.journalId}** (${focus.outlet} · ${focus.postingDate} ${focus.postingTime}): akun ${focus.accountCode} ${focus.accountName} ke ${focus.counterpartCode} sebesar **${rp(focus.amount)}**. Status: **${statusText}**. Catatan: ${focus.flagReason} Daftar tindak lanjut siap di kartu bawah untuk ACC staf.`,
        `Journal **${focus.journalId}** (${focus.outlet} · ${focus.postingDate} ${focus.postingTime}): account ${focus.accountCode} ${focus.accountName} to ${focus.counterpartCode} for **${rp(focus.amount)}**. Status: **${statusText}**. Note: ${focus.flagReason} The follow-up checklist is ready on the card below for staff approval.`,
      ),
      sqlKind: 'one',
      focusId: focus.journalId,
      detail: focus,
      draftTitle,
      draftText,
      approveLabel: L(lang, `Setujui checklist ${focus.journalId}`, `Approve ${focus.journalId} checklist`),
      targetIds: [focus.journalId],
      suggestions: [
        L(lang, 'Audit semua anomali tutup buku', 'Audit all month-end anomalies'),
        L(lang, 'Cek J-5520 akun perantara', 'Check J-5520 hanging account'),
        L(lang, 'Cek J-5521 bukti kurang', 'Check J-5521 missing evidence'),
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
    `Daftar periksa tutup buku GL Mei 2026:\n1) J-5519 (Rp18.500.000, Outlet A): minta memo koreksi & cek ulang HPP Outlet A (Rp86.000.000 vs Rp71.000.000, naik +21% saat POS +4%).\n2) J-5520 (Rp12.000.000, Akun 9-9999): jadwalkan jurnal balik penyelesaian saldo sejak Maret.\n3) J-5521 (Rp7.250.000): status abstain — lengkapi bukti ACC atasan sebelum posting tutup buku.\nTidak ada jurnal diubah sebelum ACC manajer keuangan.`,
    `May 2026 GL close checklist:\n1) J-5519 (Rp18,500,000, Outlet A): request memo & recount Outlet A COGS (Rp86,000,000 vs Rp71,000,000, +21% while POS +4%).\n2) J-5520 (Rp12,000,000, Acct 9-9999): schedule clearing reversal for balance hanging since March.\n3) J-5521 (Rp7,250,000): abstain status — attach supervisor approval before close.\nNo journal is posted before finance manager approval.`,
  );
  return {
    text: L(
      lang,
      `Dari ${rows.length} jurnal GL Mei 2026, ada **${anomalies.length} anomali kritis** dan **${missing.length} baris abstain karena bukti kurang** (Outlet A mencatat lonjakan HPP +21% saat penjualan +4%):\n${lines}\n\nDaftar periksa pra-tutup buku sudah disiapkan di kartu bawah.`,
      `Across ${rows.length} May 2026 GL journals, **${anomalies.length} critical anomalies** and **${missing.length} abstain row missing evidence** were flagged (Outlet A COGS rose +21% while sales grew +4%):\n${lines}\n\nThe pre-close checklist is prepared on the card below.`,
    ),
    sqlKind: 'all',
    detail: { total: rows.length, anomalies: anomalies.map((a) => a.journalId), abstain: missing.map((m) => m.journalId) },
    draftTitle: L(lang, 'Checklist pra-tutup buku GL Mei 2026', 'May 2026 GL pre-close checklist'),
    draftText,
    approveLabel: L(lang, 'Setujui checklist tutup buku', 'Approve close checklist'),
    targetIds: flaggedIds,
    suggestions: [
      L(lang, 'Audit jurnal J-5519', 'Audit journal J-5519'),
      L(lang, 'Audit jurnal J-5520', 'Audit journal J-5520'),
      L(lang, 'Cek status abstain J-5521', 'Check abstain status J-5521'),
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
  const bulletLines = scoped.map((r) =>
    `- **${r.outlet} · ${r.ingredient}**: teoretis ${fmtDec(r.theoreticalQty, lang)} ${r.unit} → aktual ${fmtDec(r.actualQty, lang)} ${r.unit} (**+${fmtDec(r.varianceQty, lang)} ${r.unit} / +${fmtDec(r.variancePct, lang)}% · ${rp(r.varianceIdr)}**)`
  ).join('\n');

  if (matchedOutlet) {
    const allOk = overRows.length === 0;
    const draftTitle = L(
      lang,
      allOk ? `Konfirmasi Food Cost ${matchedOutlet} (dalam batas)` : `Instruksi takar ulang porsi — ${matchedOutlet}`,
      allOk ? `Confirm ${matchedOutlet} Food Cost (within tolerance)` : `Portion recalibration instruction — ${matchedOutlet}`,
    );
    const draftText = allOk
      ? L(lang, `${matchedOutlet} berada dalam batas toleransi 2% (total varians ${rp(totalVar)}; waste tercatat). Tidak ada pembekuan PO atau koreksi resep.`, `${matchedOutlet} is within the 2% tolerance (total variance ${rp(totalVar)}; waste logged). No PO freeze or recipe change needed.`)
      : L(lang, `Tindak lanjut ${matchedOutlet} (total varians ${rp(totalVar)}): minta kepala dapur takar ulang porsi sesuai resep standar (${overRows.map((r) => `${r.ingredient}: +${fmtDec(r.varianceQty, lang)} ${r.unit}`).join('; ')}), wajibkan catat waste harian, dan tahan PO tambahan hingga disetujui manajer outlet.`, `Follow-up ${matchedOutlet} (total variance ${rp(totalVar)}): instruct head cook to recalibrate portions to standard recipe (${overRows.map((r) => `${r.ingredient}: +${fmtDec(r.varianceQty, lang)} ${r.unit}`).join('; ')}), enforce daily waste logging, and hold extra POs pending outlet manager approval.`);
    return {
      text: L(
        lang,
        `Ringkasan food cost **${matchedOutlet}** (total varians **${rp(totalVar)}**):\n${bulletLines}\n\n${allOk ? 'Semua bahan berada dalam toleransi ≤2%.' : `${overRows.length} bahan melewati batas toleransi 2% — instruksi tindak lanjut siap disetujui di kartu bawah.`}`,
        `Food cost summary for **${matchedOutlet}** (total variance **${rp(totalVar)}**):\n${bulletLines}\n\n${allOk ? 'All ingredients are within the ≤2% tolerance.' : `${overRows.length} ingredients exceed the 2% tolerance — follow-up instruction is ready on the card below.`}`,
      ),
      sqlKind: 'outlet',
      focusOutlet: matchedOutlet,
      detail: { outlet: matchedOutlet, totalVarianceIdr: totalVar, overCount: overRows.length, rows: scoped },
      draftTitle,
      draftText,
      approveLabel: allOk
        ? L(lang, `Catat hasil bersih ${matchedOutlet}`, `Log clean result for ${matchedOutlet}`)
        : L(lang, `Setujui instruksi ${matchedOutlet}`, `Approve ${matchedOutlet} instruction`),
      targetIds: scoped.map((r) => r.rowId),
      suggestions: [
        L(lang, 'Bandingkan semua outlet', 'Compare all outlets'),
        matchedOutlet !== 'Outlet Sudirman' ? L(lang, 'Cek varians Outlet Sudirman', 'Check Outlet Sudirman variance') : L(lang, 'Cek varians Outlet Bintaro', 'Check Outlet Bintaro variance'),
        L(lang, 'Cek Outlet Kemang yang stabil', 'Check stable Outlet Kemang'),
      ],
    };
  }

  const draftText = L(
    lang,
    `Audit Food Cost Minggu 3 Mei 2026 (total varians ${rp(totalVar)}, toleransi 2%):\n- Outlet Sudirman mencatat penyimpangan terbesar Rp627.000 (Ayam +11,3%, Beras +10,0%, Cabai +29,0%, waste tercatat Rp0).\n- Outlet Bintaro: Minyak goreng +19,6% (Rp99.000).\n- Outlet Kemang: dalam batas wajar ≤1,4%.\nTindak lanjut: takar ulang porsi di Sudirman & Bintaro dan tahan PO tambahan sebelum ACC manajer outlet.`,
    `Food Cost Audit Week 3 May 2026 (total variance ${rp(totalVar)}, 2% tolerance):\n- Outlet Sudirman shows the largest gap Rp627,000 (Chicken +11.3%, Rice +10.0%, Chili +29.0%, logged waste Rp0).\n- Outlet Bintaro: Cooking oil +19.6% (Rp99,000).\n- Outlet Kemang: within ≤1.4% tolerance.\nAction: recalibrate portions at Sudirman & Bintaro and hold extra POs pending outlet manager sign-off.`,
  );
  return {
    text: L(
      lang,
      `Audit food cost 3 outlet menemukan total varians **${rp(totalVar)}** dengan **${overRows.length} bahan melewati batas toleransi 2%** (tertinggi di **Outlet Sudirman** sebesar Rp627.000, sementara **Outlet Kemang** stabil di bawah 1,5%):\n${bulletLines}`,
      `Multi-outlet food cost audit found **${rp(totalVar)}** total variance with **${overRows.length} items above the 2% tolerance** (highest at **Outlet Sudirman** at Rp627,000, while **Outlet Kemang** stays under 1.5%):\n${bulletLines}`,
    ),
    sqlKind: 'all',
    detail: { totalVarianceIdr: totalVar, overCount: overRows.length, outlets: ['Outlet Sudirman', 'Outlet Bintaro', 'Outlet Kemang'] },
    draftTitle: L(lang, 'Instruksi takar ulang Food Cost & hold PO', 'Food Cost recalibration & PO-hold draft'),
    draftText,
    approveLabel: L(lang, 'Setujui instruksi tindak lanjut', 'Approve follow-up instruction'),
    targetIds: overRows.map((r) => r.rowId),
    suggestions: [
      L(lang, 'Cek varians Outlet Sudirman', 'Check Outlet Sudirman variance'),
      L(lang, 'Cek varians Outlet Bintaro', 'Check Outlet Bintaro variance'),
      L(lang, 'Cek Outlet Kemang yang normal', 'Check Outlet Kemang baseline'),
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
    const taxNote = focus.taxIncluded ? L(lang, 'termasuk PPN', 'incl. VAT') : L(lang, 'belum PPN (+11%)', 'excl. VAT (+11%)');
    const draftTitle = canAward
      ? L(lang, `Draf rekomendasi award — ${focus.vendor} (${focus.quoteId})`, `Award recommendation draft — ${focus.vendor} (${focus.quoteId})`)
      : L(lang, `Tolak & minta dokumen kepatuhan — ${focus.vendor}`, `Reject & request compliance docs — ${focus.vendor}`);
    const draftText = canAward
      ? L(lang, `Rekomendasi award RFQ-2026-041 ke ${focus.vendor} (${focus.quoteId}): 500 unit Kemasan Food-Grade 750ml, harga satuan ${rp(focus.unitPrice)} (${taxNote}), ongkir ${focus.shippingIdr === 0 ? 'gratis' : rp(focus.shippingIdr)}, total landed cost ${rp(focus.landedTotal)}, lead time ${focus.leadTimeDays} hari, syarat ${focus.paymentTerms}. Menunggu ACC manajer procurement sebelum menerbitkan PO.`, `Award recommendation for RFQ-2026-041 to ${focus.vendor} (${focus.quoteId}): 500 units Food-Grade 750ml Packaging, unit price ${rp(focus.unitPrice)} (${taxNote}), shipping ${focus.shippingIdr === 0 ? 'free' : rp(focus.shippingIdr)}, landed total ${rp(focus.landedTotal)}, lead time ${focus.leadTimeDays} days, terms ${focus.paymentTerms}. Pending procurement manager approval before PO issuance.`)
      : L(lang, `Tahan/tolak penawaran ${focus.vendor} (${focus.quoteId}): meskipun harga satuan tampak ${rp(focus.unitPrice)}, PPN 11% dan ongkir ${rp(focus.shippingIdr)} membuat landed cost menjadi ${rp(focus.landedTotal)} dan sertifikat food-grade tidak patuh (${focus.complianceNote}). Minta perpanjangan sertifikat sebelum dievaluasi ulang.`, `Hold/reject quote from ${focus.vendor} (${focus.quoteId}): despite unit price ${rp(focus.unitPrice)}, +11% VAT and ${rp(focus.shippingIdr)} shipping raise landed cost to ${rp(focus.landedTotal)} and compliance fails (${focus.complianceNote}). Request valid certification before re-evaluation.`);
    return {
      text: L(
        lang,
        `**${focus.vendor}** (${focus.quoteId}): ${rp(focus.unitPrice)}/unit (${taxNote}), ongkir ${focus.shippingIdr === 0 ? 'Rp0 (gratis)' : rp(focus.shippingIdr)}, **landed cost ${rp(focus.landedTotal)}**, lead time ${focus.leadTimeDays} hari, ${focus.paymentTerms}. Kepatuhan: ${focus.complianceNote}.`,
        `**${focus.vendor}** (${focus.quoteId}): ${rp(focus.unitPrice)}/unit (${taxNote}), shipping ${focus.shippingIdr === 0 ? 'Rp0 (free)' : rp(focus.shippingIdr)}, **landed cost ${rp(focus.landedTotal)}**, ${focus.leadTimeDays}-day lead time, ${focus.paymentTerms}. Compliance: ${focus.complianceNote}.`,
      ),
      sqlKind: 'one',
      focusId: canAward ? focus.quoteId : recommended.quoteId,
      detail: focus,
      draftTitle,
      draftText,
      approveLabel: canAward
        ? L(lang, `Setujui rekomendasi ${focus.quoteId}`, `Approve ${focus.quoteId} recommendation`)
        : L(lang, `Catat penolakan ${focus.quoteId}`, `Log ${focus.quoteId} rejection`),
      targetIds: [canAward ? focus.quoteId : recommended.quoteId],
      suggestions: [
        L(lang, 'Bandingkan semua 4 penawaran RFQ', 'Compare all 4 RFQ quotes'),
        L(lang, 'Kenapa UD Sentosa Pack tidak lolos?', 'Why did UD Sentosa Pack fail?'),
        L(lang, 'Cek penawaran PT Kemasan Prima', 'Check PT Kemasan Prima quote'),
      ],
    };
  }

  const lines = [...rows]
    .sort((a, b) => Number(b.certCompliant) - Number(a.certCompliant) || a.landedTotal - b.landedTotal)
    .map((r) => {
      const badge = !r.certCompliant ? L(lang, 'Tidak patuh', 'Non-compliant') : r.quoteId === recommended.quoteId ? L(lang, 'Rekomendasi', 'Recommended') : L(lang, 'Patuh', 'Compliant');
      return `- **${r.vendor}** (${r.quoteId}) — landed **${rp(r.landedTotal)}**, ${r.leadTimeDays} hari, ${r.paymentTerms} (${badge})`;
    })
    .join('\n');
  const draftText = L(
    lang,
    `Evaluasi RFQ-2026-041 (500 unit Kemasan Food-Grade 750ml):\nRekomendasi utama: ${recommended.vendor} (${recommended.quoteId}) dengan landed cost terendah yang patuh ${rp(recommended.landedTotal)} (hemat ${rp(spread)} dibanding penawaran patuh tertinggi ${highestCompliant.vendor} ${rp(highestCompliant.landedTotal)}), lead time 2 hari, TOP 14 hari, sertifikat aktif.\nMenunggu ACC manajer procurement sebelum membuat PO.`,
    `RFQ-2026-041 evaluation (500 units Food-Grade 750ml Packaging):\nPrimary recommendation: ${recommended.vendor} (${recommended.quoteId}) with the lowest compliant landed cost ${rp(recommended.landedTotal)} (saving ${rp(spread)} vs highest compliant quote ${highestCompliant.vendor} ${rp(highestCompliant.landedTotal)}), 2-day lead time, TOP 14 days, active certificates.\nPending procurement manager sign-off before issuing PO.`,
  );
  return {
    text: L(
      lang,
      `Normalisasi landed cost (harga satuan + PPN 11% + ongkir) untuk **RFQ-2026-041**: **${recommended.vendor} (${recommended.quoteId})** terbaik di **${rp(recommended.landedTotal)}** (hemat ${rp(spread)} dibanding opsi patuh termahal):\n${lines}`,
      `Normalized landed cost (unit price + 11% VAT + shipping) for **RFQ-2026-041**: **${recommended.vendor} (${recommended.quoteId})** ranks best at **${rp(recommended.landedTotal)}** (saving ${rp(spread)} vs highest compliant quote):\n${lines}`,
    ),
    sqlKind: 'all',
    focusId: recommended.quoteId,
    detail: { recommendedQuoteId: recommended.quoteId, recommendedLanded: recommended.landedTotal, savingsIdr: spread, quotesCount: rows.length },
    draftTitle: L(lang, `Draf award RFQ-2026-041 → ${recommended.vendor}`, `RFQ-2026-041 award draft → ${recommended.vendor}`),
    draftText,
    approveLabel: L(lang, `Setujui rekomendasi ${recommended.vendor}`, `Approve ${recommended.vendor} award`),
    targetIds: [recommended.quoteId],
    suggestions: [
      L(lang, 'Kenapa UD Sentosa Pack ditolak?', 'Why is UD Sentosa Pack rejected?'),
      L(lang, 'Detail penawaran PT Kemasan Prima', 'Details for PT Kemasan Prima'),
      L(lang, 'Detail penawaran CV Pack Jaya', 'Details for CV Pack Jaya'),
    ],
  };
}
