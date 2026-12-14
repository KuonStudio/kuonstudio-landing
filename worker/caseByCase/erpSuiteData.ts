/**
 * Data contoh, evaluasi deterministik, dan pembangun panel untuk 4 modul
 * ERP lanjutan di ruang demo (/agentic-flow):
 * 1. Produksi Dapur (WO) — production-order
 * 2. Penjualan & Kasir (POS) — sales-pos
 * 3. Anggaran & Realisasi — budget-control
 * 4. Aset Tetap & Penyusutan — fixed-assets
 *
 * Semua angka pada balasan berasal dari baris sesi yang diteruskan ke
 * evaluator (dibaca dari tabel sesi oleh pemanggil), tidak pernah dikarang.
 */

import type { Lang } from './types';
import type { BackOfficeQueryResult } from './backOfficeData';
import type { ErpInventorySeedRow } from './backOfficeData';

const L = (lang: Lang, id: string, en: string) => (lang === 'id' ? id : en);
const rp = (n: number): string => `Rp${Math.round(n).toLocaleString('id-ID')}`;
/** Selisih bertanda dengan format -Rp480.000 (bukan Rp-480.000). */
const rpSigned = (n: number): string => (n < 0 ? `-${rp(Math.abs(n))}` : rp(n));
const round2 = (n: number): number => Math.round(n * 100) / 100;
const fmtQty = (n: number, lang: Lang): string => {
  const r = round2(n);
  if (Number.isInteger(r)) return String(r);
  return r.toFixed(2).replace(/0$/, '').replace('.', lang === 'id' ? ',' : '.');
};
const fmtPct = (n: number, lang: Lang): string =>
  `${n.toFixed(1).replace('.', lang === 'id' ? ',' : '.')}%`;

/* ================= 1. Produksi Dapur (WO) ================= */

export interface ProductionOrderSeedRow {
  woId: string;
  productName: string;
  targetQty: number;
  unit: string;
  ingredientSku: string;
  ingredientName: string;
  ingredientPerUnit: number;
  ingredientUnit: string;
  estCogsTotal: number;
  outlet: string;
  status: string;
  note: string;
  isNew?: boolean;
  createdAt: string;
}

export interface ProductionAction {
  type: 'create' | 'complete';
  woId?: string;
  productName: string;
  targetQty: number;
  unit: string;
  ingredientSku: string;
  ingredientName: string;
  ingredientPerUnit: number;
  ingredientUnit: string;
  requiredQty: number;
  currentStock: number;
  newStock: number;
  ingredientCostIdr: number;
  estCogsTotal: number;
  outlet: string;
}

export interface ProductionQueryResult extends BackOfficeQueryResult {
  productionAction?: ProductionAction;
  blocked?: boolean;
}

export function seedProductionOrders(): ProductionOrderSeedRow[] {
  return [
    { woId: 'WO-2026-031', productName: 'Saus Sambal Nusantara', targetQty: 80, unit: 'kg', ingredientSku: 'SKU-MYK-18', ingredientName: 'Minyak Goreng 18L', ingredientPerUnit: 0.05, ingredientUnit: 'jerigen', estCogsTotal: 2_880_000, outlet: 'Dapur Pusat', status: 'Selesai diproduksi', note: 'Sudah diproduksi di Dapur Pusat', isNew: false, createdAt: '2026-05-28 08:00' },
    { woId: 'WO-2026-032', productName: 'Ayam Ungkep Siap Goreng', targetQty: 40, unit: 'kg', ingredientSku: 'SKU-AYM-01', ingredientName: 'Ayam Fillet Dada', ingredientPerUnit: 1, ingredientUnit: 'kg', estCogsTotal: 2_560_000, outlet: 'Dapur Pusat', status: 'Menunggu bahan', note: 'Menunggu Ayam Fillet Dada dari gudang', isNew: false, createdAt: '2026-05-30 08:00' },
    { woId: 'WO-2026-033', productName: 'Nasi Liwet Siap Saji', targetQty: 100, unit: 'porsi', ingredientSku: 'SKU-BRS-25', ingredientName: 'Beras Pandan Wangi 25 kg', ingredientPerUnit: 0.02, ingredientUnit: 'sak', estCogsTotal: 1_150_000, outlet: 'Dapur Pusat', status: 'Terjadwal', note: 'Terjadwal di Dapur Pusat', isNew: false, createdAt: '2026-05-31 08:00' },
  ];
}

interface ProductionRecipe {
  keys: string[];
  productName: string;
  unit: string;
  ingredientSku: string;
  ingredientPerUnit: number;
  cogsPerUnit: number;
}

const PRODUCTION_RECIPES: ProductionRecipe[] = [
  { keys: ['nasi liwet'], productName: 'Nasi Liwet Siap Saji', unit: 'porsi', ingredientSku: 'SKU-BRS-25', ingredientPerUnit: 0.02, cogsPerUnit: 11_500 },
  { keys: ['ayam ungkep'], productName: 'Ayam Ungkep Siap Goreng', unit: 'kg', ingredientSku: 'SKU-AYM-01', ingredientPerUnit: 1, cogsPerUnit: 64_000 },
  { keys: ['saus sambal', 'sambal nusantara'], productName: 'Saus Sambal Nusantara', unit: 'kg', ingredientSku: 'SKU-MYK-18', ingredientPerUnit: 0.05, cogsPerUnit: 36_000 },
];

function findProductionRecipe(text: string): ProductionRecipe | undefined {
  const lower = text.toLowerCase();
  return PRODUCTION_RECIPES.find((r) => r.keys.some((k) => lower.includes(k)));
}

function parseTargetQty(text: string, unit: string): number | null {
  const cleaned = text.replace(/\bWO-\d{4}-\d{3}\b/gi, ' ').replace(/\b20\d{2}\b/g, ' ');
  const unitMatch = cleaned.match(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*${unit}\\b`, 'i'));
  const anyMatch = unitMatch ?? cleaned.match(/(\d+(?:[.,]\d+)?)/);
  if (!anyMatch) return null;
  const n = Number(anyMatch[1].replace(',', '.'));
  return Number.isFinite(n) && n >= 1 ? n : null;
}

function productionOutletFromText(text: string): string {
  const m = text.match(/\bOutlet\s+[A-Za-z]+/i);
  if (m) {
    const parts = m[0].split(/\s+/);
    return `Outlet ${parts[1].charAt(0).toUpperCase()}${parts[1].slice(1).toLowerCase()}`;
  }
  return 'Dapur Pusat';
}

export function evaluateProductionQuery(
  rows: ProductionOrderSeedRow[],
  inventory: ErpInventorySeedRow[],
  queryText: string,
  lang: Lang,
): ProductionQueryResult {
  const suggestions = [
    L(lang, 'Buat perintah produksi 150 porsi Nasi Liwet untuk Dapur Pusat', 'Create a production order for 150 portions of Nasi Liwet for the central kitchen'),
    L(lang, 'Catat hasil produksi WO-2026-033 selesai', 'Record production result WO-2026-033 as done'),
    L(lang, 'Buat perintah produksi 40 kg Ayam Ungkep untuk Dapur Pusat', 'Create a production order for 40 kg of Ayam Ungkep for the central kitchen'),
  ];
  const woMatch = queryText.toUpperCase().match(/\bWO-\d{4}-\d{3}\b/);
  const isCompleteIntent = /(selesai|hasil produksi|selesaikan|finish)/i.test(queryText);

  if (woMatch) {
    const wo = rows.find((r) => r.woId.toUpperCase() === woMatch[0]);
    if (!wo) {
      const ids = rows.map((r) => r.woId).join(', ');
      return {
        text: L(lang,
          `Perintah produksi ${woMatch[0]} tidak ada di daftar. Yang ada: ${ids}.\nYang perlu Anda putuskan: pilih salah satu perintah itu, atau buat perintah produksi baru?`,
          `Production order ${woMatch[0]} is not on the list. Available: ${ids}.\nWhat you need to decide: pick one of those orders, or create a new production order?`),
        sqlKind: 'all', detail: { mode: 'wo-unknown', woId: woMatch[0] }, blocked: true, suggestions, targetIds: [],
      };
    }
    if (isCompleteIntent) {
      if (wo.status === 'Selesai diproduksi') {
        return {
          text: L(lang,
            `Perintah **${wo.woId}** (${wo.productName}, ${fmtQty(wo.targetQty, lang)} ${wo.unit}) sudah berstatus “Selesai diproduksi”, jadi hasil produksi tidak dicatat ganda dan bahan tidak dipotong lagi.\nYang perlu Anda putuskan: tidak ada — perintah ini sudah selesai.`,
            `Order **${wo.woId}** (${wo.productName}, ${fmtQty(wo.targetQty, lang)} ${wo.unit}) is already “Selesai diproduksi”, so the result is not recorded twice and ingredients are not deducted again.\nWhat you need to decide: nothing — this order is done.`),
          sqlKind: 'one', focusId: wo.woId, detail: { mode: 'complete-already-done', woId: wo.woId }, blocked: true, suggestions, targetIds: [wo.woId],
        };
      }
      const requiredQty = round2(wo.targetQty * wo.ingredientPerUnit);
      const inv = inventory.find((r) => r.sku === wo.ingredientSku);
      const currentStock = inv?.stockQty ?? 0;
      const ingredientCostIdr = Math.round(requiredQty * (inv?.unitPrice ?? 0));
      if (requiredQty > currentStock) {
        return {
          text: L(lang,
            `**Hasil produksi ${wo.woId} ditahan.** Untuk menyelesaikan ${fmtQty(wo.targetQty, lang)} ${wo.unit} ${wo.productName} butuh ${fmtQty(requiredQty, lang)} ${wo.ingredientUnit} ${wo.ingredientName} (${wo.ingredientSku}), tetapi stok gudang hanya tersedia ${fmtQty(currentStock, lang)} ${wo.ingredientUnit} — kurang ${fmtQty(round2(requiredQty - currentStock), lang)} ${wo.ingredientUnit}.\nArtinya bahan tidak cukup untuk mencatat selesai. Buat dulu PR di Permintaan Beli (PR) untuk ${wo.ingredientName}, lalu catat hasilnya lagi setelah barang datang.\nYang perlu Anda putuskan: buat PR bahan dulu, atau tunda penyelesaian ${wo.woId}?`,
            `**Production result ${wo.woId} is held.** Finishing ${fmtQty(wo.targetQty, lang)} ${wo.unit} of ${wo.productName} needs ${fmtQty(requiredQty, lang)} ${wo.ingredientUnit} of ${wo.ingredientName} (${wo.ingredientSku}), but warehouse stock is only ${fmtQty(currentStock, lang)} ${wo.ingredientUnit} available — short ${fmtQty(round2(requiredQty - currentStock), lang)} ${wo.ingredientUnit}.\nThat means ingredients are not enough to record completion. First create a PR in Purchase Request (PR) for ${wo.ingredientName}, then record the result again after the goods arrive.\nWhat you need to decide: create the ingredient PR first, or delay finishing ${wo.woId}?`),
          sqlKind: 'one', focusId: wo.woId,
          detail: { mode: 'complete-blocked', woId: wo.woId, requiredQty, currentStock, shortfall: round2(requiredQty - currentStock) },
          blocked: true, suggestions, targetIds: [wo.woId],
        };
      }
      const action: ProductionAction = {
        type: 'complete', woId: wo.woId, productName: wo.productName, targetQty: wo.targetQty, unit: wo.unit,
        ingredientSku: wo.ingredientSku, ingredientName: wo.ingredientName, ingredientPerUnit: wo.ingredientPerUnit,
        ingredientUnit: wo.ingredientUnit, requiredQty, currentStock, newStock: round2(currentStock - requiredQty),
        ingredientCostIdr, estCogsTotal: wo.estCogsTotal, outlet: wo.outlet,
      };
      const draftText = L(lang,
        `Catat hasil produksi selesai untuk ${wo.woId}:\n- Produk: ${wo.productName} — target ${fmtQty(wo.targetQty, lang)} ${wo.unit} di ${wo.outlet}\n- Bahan yang dipotong: ${fmtQty(requiredQty, lang)} ${wo.ingredientUnit} ${wo.ingredientName} (${wo.ingredientSku}) × ${rp(inv?.unitPrice ?? 0)} = ${rp(ingredientCostIdr)}\n- Estimasi HPP total perintah ini ${rp(wo.estCogsTotal)}\n- Stok gudang ${wo.ingredientName} sekarang ${fmtQty(currentStock, lang)} ${wo.ingredientUnit}, sisa setelah dicatat ${fmtQty(action.newStock, lang)} ${wo.ingredientUnit}\n- Status ${wo.woId} berubah menjadi “Selesai diproduksi”\nTidak ada data ERP yang berubah sebelum Anda setuju.`,
        `Record the production result as done for ${wo.woId}:\n- Product: ${wo.productName} — target ${fmtQty(wo.targetQty, lang)} ${wo.unit} at ${wo.outlet}\n- Ingredient deducted: ${fmtQty(requiredQty, lang)} ${wo.ingredientUnit} ${wo.ingredientName} (${wo.ingredientSku}) × ${rp(inv?.unitPrice ?? 0)} = ${rp(ingredientCostIdr)}\n- Estimated total cost of this order ${rp(wo.estCogsTotal)}\n- Warehouse stock of ${wo.ingredientName} is now ${fmtQty(currentStock, lang)} ${wo.ingredientUnit}, remaining after recording ${fmtQty(action.newStock, lang)} ${wo.ingredientUnit}\n- Status of ${wo.woId} changes to “Selesai diproduksi”\nNo ERP data changes before you approve.`);
      return {
        text: L(lang,
          `Perintah **${wo.woId}** (${wo.productName}, target ${fmtQty(wo.targetQty, lang)} ${wo.unit} di ${wo.outlet}) masih berstatus “${wo.status}”. Untuk mencatatnya selesai, bahan ${wo.ingredientName} dipotong ${fmtQty(requiredQty, lang)} ${wo.ingredientUnit} — stok gudang berubah dari ${fmtQty(currentStock, lang)} ${wo.ingredientUnit} menjadi ${fmtQty(action.newStock, lang)} ${wo.ingredientUnit}. Estimasi HPP perintah ini ${rp(wo.estCogsTotal)}.\nYang perlu Anda putuskan: setuju catat hasil produksi ${wo.woId} selesai di ERP?`,
          `Order **${wo.woId}** (${wo.productName}, target ${fmtQty(wo.targetQty, lang)} ${wo.unit} at ${wo.outlet}) is still “${wo.status}”. To record it as done, ${wo.ingredientName} stock is deducted by ${fmtQty(requiredQty, lang)} ${wo.ingredientUnit} — warehouse stock changes from ${fmtQty(currentStock, lang)} ${wo.ingredientUnit} to ${fmtQty(action.newStock, lang)} ${wo.ingredientUnit}. Estimated cost of this order is ${rp(wo.estCogsTotal)}.\nWhat you need to decide: do you agree to record production result ${wo.woId} as done in the ERP?`),
        sqlKind: 'one', focusId: wo.woId, detail: { mode: 'complete', action },
        productionAction: action,
        draftTitle: L(lang, `Draf catat hasil produksi — ${wo.woId} selesai`, `Production result draft — ${wo.woId} done`),
        draftText,
        approveLabel: L(lang, 'Setujui & catat hasil produksi di ERP', 'Approve & record the production result in the ERP'),
        targetIds: [wo.woId], suggestions,
      };
    }
    const inv = inventory.find((r) => r.sku === wo.ingredientSku);
    const requiredQty = round2(wo.targetQty * wo.ingredientPerUnit);
    return {
      text: L(lang,
        `Perintah **${wo.woId}** — ${wo.productName}: target ${fmtQty(wo.targetQty, lang)} ${wo.unit} di ${wo.outlet}, estimasi HPP ${rp(wo.estCogsTotal)}, status “${wo.status}”. Bahan utama ${wo.ingredientName} (${wo.ingredientSku}) yang dibutuhkan ${fmtQty(requiredQty, lang)} ${wo.ingredientUnit}; stok gudang sekarang ${fmtQty(inv?.stockQty ?? 0, lang)} ${wo.ingredientUnit}. Catatan: ${wo.note}.\nYang perlu Anda putuskan: catat hasilnya selesai, atau buat perintah produksi baru?`,
        `Order **${wo.woId}** — ${wo.productName}: target ${fmtQty(wo.targetQty, lang)} ${wo.unit} at ${wo.outlet}, estimated cost ${rp(wo.estCogsTotal)}, status “${wo.status}”. Main ingredient ${wo.ingredientName} (${wo.ingredientSku}) needed is ${fmtQty(requiredQty, lang)} ${wo.ingredientUnit}; warehouse stock is now ${fmtQty(inv?.stockQty ?? 0, lang)} ${wo.ingredientUnit}. Note: ${wo.note}.\nWhat you need to decide: record its result as done, or create a new production order?`),
      sqlKind: 'one', focusId: wo.woId, detail: { mode: 'inspect-one', wo },
      targetIds: [wo.woId], suggestions,
    };
  }

  const wantsCreate = /(buat|buatkan|siapkan|bikin|jalankan|mulai|create|prepare)/i.test(queryText)
    && /(perintah produksi|produksi|work order)/i.test(queryText);
  const recipe = findProductionRecipe(queryText);
  if (wantsCreate && recipe) {
    const targetQty = parseTargetQty(queryText, recipe.unit);
    const outlet = productionOutletFromText(queryText);
    if (targetQty === null) {
      return {
        text: L(lang,
          `Jumlah produksi ${recipe.productName} belum jelas. Sebutkan jumlahnya, misalnya “Buat perintah produksi 150 porsi Nasi Liwet untuk Dapur Pusat”.\nYang perlu Anda putuskan: berapa ${recipe.unit} yang mau dibuat?`,
          `The quantity for ${recipe.productName} is not clear yet. State the quantity, for example “Create a production order for 150 portions of Nasi Liwet for the central kitchen”.\nWhat you need to decide: how many ${recipe.unit} should be made?`),
        sqlKind: 'all', detail: { mode: 'create-unknown-qty', productName: recipe.productName }, blocked: true, suggestions, targetIds: [],
      };
    }
    const requiredQty = round2(targetQty * recipe.ingredientPerUnit);
    const inv = inventory.find((r) => r.sku === recipe.ingredientSku);
    const currentStock = inv?.stockQty ?? 0;
    const ingredientCostIdr = Math.round(requiredQty * (inv?.unitPrice ?? 0));
    const estCogsTotal = Math.round(targetQty * recipe.cogsPerUnit);
    const ingredientName = inv?.itemName ?? recipe.ingredientSku;
    const ingredientUnit = inv?.unit ?? '';
    if (requiredQty > currentStock) {
      return {
        text: L(lang,
          `**Perintah produksi ditahan — bahan tidak cukup.** Anda minta ${fmtQty(targetQty, lang)} ${recipe.unit} ${recipe.productName}, butuh ${fmtQty(requiredQty, lang)} ${ingredientUnit} ${ingredientName} (${recipe.ingredientSku}), tetapi stok gudang hanya tersedia ${fmtQty(currentStock, lang)} ${ingredientUnit} — kurang ${fmtQty(round2(requiredQty - currentStock), lang)} ${ingredientUnit}.\nArtinya perintah ini tidak bisa dibuat apa adanya: stok gudang akan minus kalau diteruskan. Saran saya: buat dulu PR di Permintaan Beli (PR) untuk ${ingredientName} sebesar ${fmtQty(round2(requiredQty - currentStock), lang)} ${ingredientUnit} lagi, lalu buat perintah produksinya setelah barang datang.\nYang perlu Anda putuskan: buat PR bahan dulu di Permintaan Beli (PR), atau kecilkan jumlah produksinya sampai muat stok ${fmtQty(currentStock, lang)} ${ingredientUnit} itu?`,
          `**Production order held — ingredients are short.** You asked for ${fmtQty(targetQty, lang)} ${recipe.unit} of ${recipe.productName}, which needs ${fmtQty(requiredQty, lang)} ${ingredientUnit} of ${ingredientName} (${recipe.ingredientSku}), but warehouse stock is only ${fmtQty(currentStock, lang)} ${ingredientUnit} available — short ${fmtQty(round2(requiredQty - currentStock), lang)} ${ingredientUnit}.\nThat means this order cannot be created as-is: warehouse stock would go negative if it continued. My suggestion: first create a PR in Purchase Request (PR) for another ${fmtQty(round2(requiredQty - currentStock), lang)} ${ingredientUnit} of ${ingredientName}, then create the production order after the goods arrive.\nWhat you need to decide: create the ingredient PR first in Purchase Request (PR), or reduce the production quantity to fit that ${fmtQty(currentStock, lang)} ${ingredientUnit} stock?`),
        sqlKind: 'one', focusId: recipe.ingredientSku,
        detail: { mode: 'create-blocked', productName: recipe.productName, targetQty, requiredQty, currentStock, shortfall: round2(requiredQty - currentStock), sku: recipe.ingredientSku },
        blocked: true, suggestions, targetIds: [recipe.ingredientSku],
      };
    }
    const action: ProductionAction = {
      type: 'create', productName: recipe.productName, targetQty, unit: recipe.unit,
      ingredientSku: recipe.ingredientSku, ingredientName, ingredientPerUnit: recipe.ingredientPerUnit,
      ingredientUnit, requiredQty, currentStock, newStock: round2(currentStock - requiredQty),
      ingredientCostIdr, estCogsTotal, outlet,
    };
    const draftText = L(lang,
      `Perintah produksi (WO) baru untuk ${outlet}:\n- Produk: ${recipe.productName} — target ${fmtQty(targetQty, lang)} ${recipe.unit}\n- Bahan utama: ${ingredientName} (${recipe.ingredientSku}) — butuh ${fmtQty(requiredQty, lang)} ${ingredientUnit} × ${rp(inv?.unitPrice ?? 0)} = ${rp(ingredientCostIdr)}\n- Estimasi HPP total: ${rp(estCogsTotal)} (${fmtQty(targetQty, lang)} ${recipe.unit} × ${rp(recipe.cogsPerUnit)})\n- Stok gudang ${ingredientName} sekarang ${fmtQty(currentStock, lang)} ${ingredientUnit}, sisa setelah bahan dipotong ${fmtQty(action.newStock, lang)} ${ingredientUnit}\n- Status setelah dicatat: “Tercatat & bahan dipotong”\nTidak ada data ERP yang berubah sebelum Anda setuju.`,
      `New production order (WO) for ${outlet}:\n- Product: ${recipe.productName} — target ${fmtQty(targetQty, lang)} ${recipe.unit}\n- Main ingredient: ${ingredientName} (${recipe.ingredientSku}) — needs ${fmtQty(requiredQty, lang)} ${ingredientUnit} × ${rp(inv?.unitPrice ?? 0)} = ${rp(ingredientCostIdr)}\n- Estimated total cost: ${rp(estCogsTotal)} (${fmtQty(targetQty, lang)} ${recipe.unit} × ${rp(recipe.cogsPerUnit)})\n- Warehouse stock of ${ingredientName} is now ${fmtQty(currentStock, lang)} ${ingredientUnit}, remaining after the ingredient is deducted ${fmtQty(action.newStock, lang)} ${ingredientUnit}\n- Status after recording: “Tercatat & bahan dipotong”\nNo ERP data changes before you approve.`);
    return {
      text: L(lang,
        `Stok bahan utama **${ingredientName}** (${recipe.ingredientSku}) cukup: tersedia ${fmtQty(currentStock, lang)} ${ingredientUnit}, butuh ${fmtQty(requiredQty, lang)} ${ingredientUnit} untuk ${fmtQty(targetQty, lang)} ${recipe.unit} ${recipe.productName} di ${outlet}. Estimasi HPP total **${rp(estCogsTotal)}**, dan stok gudang berubah dari ${fmtQty(currentStock, lang)} ${ingredientUnit} menjadi ${fmtQty(action.newStock, lang)} ${ingredientUnit} setelah bahan dipotong. Artinya perintah produksi ini belum tercatat di ERP sampai Anda menyetujuinya.\nYang perlu Anda putuskan: setuju buat perintah produksi ini di ERP?`,
        `Main ingredient stock of **${ingredientName}** (${recipe.ingredientSku}) is enough: ${fmtQty(currentStock, lang)} ${ingredientUnit} available, ${fmtQty(requiredQty, lang)} ${ingredientUnit} needed for ${fmtQty(targetQty, lang)} ${recipe.unit} of ${recipe.productName} at ${outlet}. Estimated total cost is **${rp(estCogsTotal)}**, and warehouse stock changes from ${fmtQty(currentStock, lang)} ${ingredientUnit} to ${fmtQty(action.newStock, lang)} ${ingredientUnit} after the ingredient is deducted. This production order is not recorded in the ERP yet until you approve it.\nWhat you need to decide: do you agree to create this production order in the ERP?`),
      sqlKind: 'one', focusId: recipe.ingredientSku, detail: { mode: 'create', action },
      productionAction: action,
      draftTitle: L(lang, `Draf perintah produksi — ${recipe.productName} ${fmtQty(targetQty, lang)} ${recipe.unit}`, `Production order draft — ${recipe.productName} ${fmtQty(targetQty, lang)} ${recipe.unit}`),
      draftText,
      approveLabel: L(lang, 'Setujui & buat perintah produksi di ERP', 'Approve & create the production order in the ERP'),
      targetIds: [recipe.ingredientSku], suggestions,
    };
  }

  if (wantsCreate && !recipe) {
    const names = PRODUCTION_RECIPES.map((r) => r.productName).join(', ');
    return {
      text: L(lang,
        `Saya belum menemukan produk itu di resep produksi. Produk yang bisa dibuat: ${names}.\nYang perlu Anda putuskan: sebutkan produknya, misalnya “Buat perintah produksi 150 porsi Nasi Liwet untuk Dapur Pusat”.`,
        `I could not find that product in the production recipes. Products that can be made: ${names}.\nWhat you need to decide: name the product, for example “Create a production order for 150 portions of Nasi Liwet for the central kitchen”.`),
      sqlKind: 'all', detail: { mode: 'create-unknown-product' }, blocked: true, suggestions, targetIds: [],
    };
  }

  const lines = rows.map((r) => `- **${r.woId}** — ${r.productName} ${fmtQty(r.targetQty, lang)} ${r.unit} di ${r.outlet}, estimasi HPP ${rp(r.estCogsTotal)}, status “${r.status}”`).join('\n');
  const waiting = rows.filter((r) => r.status !== 'Selesai diproduksi');
  return {
    text: L(lang,
      `Di ERP sekarang tercatat ${rows.length} perintah produksi:\n${lines}\n${waiting.length > 0 ? `Ada ${waiting.length} perintah yang belum selesai — yang terjadwal bisa langsung dicatat hasilnya selesai bila produksinya sudah beres.` : 'Semua perintah produksi sudah selesai.'}\nYang perlu Anda putuskan: buat perintah produksi baru, atau catat hasil perintah yang terjadwal selesai?`,
      `The ERP now has ${rows.length} production orders:\n${lines}\n${waiting.length > 0 ? `${waiting.length} order(s) are not finished yet — a scheduled one can have its result recorded as done straight away when production is finished.` : 'All production orders are done.'}\nWhat you need to decide: create a new production order, or record the scheduled order's result as done?`),
    sqlKind: 'all', detail: { mode: 'inspect-all', rows: rows.map((r) => r.woId) },
    targetIds: rows.map((r) => r.woId), suggestions,
  };
}

export interface ProductionRowView extends ProductionOrderSeedRow {
  isNew: boolean;
  targetLabel: string;
  requiredQty: number;
  requiredLabel: string;
  estCogsLabel: string;
}

export interface ProductionPanelView {
  total: number;
  completedCount: number;
  waitingCount: number;
  scheduledCount: number;
  rows: ProductionRowView[];
}

export function buildProductionPanel(rows: ProductionOrderSeedRow[]): ProductionPanelView {
  const mapped: ProductionRowView[] = rows.map((r) => {
    const requiredQty = round2(r.targetQty * r.ingredientPerUnit);
    return {
      ...r,
      isNew: Boolean(r.isNew),
      targetLabel: `${fmtQty(r.targetQty, 'id')} ${r.unit}`,
      requiredQty,
      requiredLabel: `${fmtQty(requiredQty, 'id')} ${r.ingredientUnit}`,
      estCogsLabel: rp(r.estCogsTotal),
    };
  });
  return {
    total: mapped.length,
    completedCount: mapped.filter((r) => r.status === 'Selesai diproduksi').length,
    waitingCount: mapped.filter((r) => r.status === 'Menunggu bahan').length,
    scheduledCount: mapped.filter((r) => r.status === 'Terjadwal').length,
    rows: mapped,
  };
}

/* ================= 2. Penjualan & Kasir (POS) ================= */

export interface SalesDailySeedRow {
  shiftId: string;
  shiftDate: string;
  outlet: string;
  posTotal: number;
  cashExpected: number;
  cashActual: number;
  qrisTotal: number;
  voidCount: number;
  voidIdr: number;
  varianceIdr: number;
  status: string;
  note: string;
  reconciled?: boolean;
  createdAt: string;
}

export interface SalesAction {
  shiftId: string;
  outlet: string;
  newStatus: string;
  varianceIdr: number;
  voidCount: number;
  posTotal: number;
  cashExpected: number;
  cashActual: number;
}

export interface SalesQueryResult extends BackOfficeQueryResult {
  salesAction?: SalesAction;
  blocked?: boolean;
}

export function seedSalesDaily(): SalesDailySeedRow[] {
  return [
    { shiftId: 'SHF-2026-201', shiftDate: '2026-05-30', outlet: 'Outlet Sudirman', posTotal: 24_800_000, cashExpected: 6_480_000, cashActual: 6_000_000, qrisTotal: 18_320_000, voidCount: 9, voidIdr: 645_000, varianceIdr: -480_000, status: 'selisih', note: 'Selisih setoran kas -Rp480.000 & 9 pembatalan transaksi di atas jam 21.00', reconciled: false, createdAt: '2026-05-30 22:00' },
    { shiftId: 'SHF-2026-202', shiftDate: '2026-05-30', outlet: 'Outlet Kemang', posTotal: 19_200_000, cashExpected: 5_100_000, cashActual: 5_100_000, qrisTotal: 14_100_000, voidCount: 1, voidIdr: 45_000, varianceIdr: 0, status: 'cocok', note: 'Setoran kas cocok dengan POS', reconciled: false, createdAt: '2026-05-30 22:05' },
    { shiftId: 'SHF-2026-203', shiftDate: '2026-05-30', outlet: 'Outlet Bintaro', posTotal: 14_650_000, cashExpected: 4_200_000, cashActual: 4_050_000, qrisTotal: 10_450_000, voidCount: 4, voidIdr: 290_000, varianceIdr: -150_000, status: 'selisih', note: 'Selisih kas -Rp150.000 belum ada bukti setor akhir', reconciled: false, createdAt: '2026-05-30 22:10' },
    { shiftId: 'SHF-2026-204', shiftDate: '2026-05-29', outlet: 'Outlet Kemang', posTotal: 18_400_000, cashExpected: 4_900_000, cashActual: 4_900_000, qrisTotal: 13_500_000, voidCount: 0, voidIdr: 0, varianceIdr: 0, status: 'tutup_shift', note: 'Shift sudah ditutup dan cocok', reconciled: true, createdAt: '2026-05-29 22:00' },
  ];
}

function salesActionFor(row: SalesDailySeedRow): SalesAction {
  return {
    shiftId: row.shiftId,
    outlet: row.outlet,
    newStatus: row.status === 'selisih' ? 'ditahan_cek_kasir' : 'tutup_shift',
    varianceIdr: row.varianceIdr,
    voidCount: row.voidCount,
    posTotal: row.posTotal,
    cashExpected: row.cashExpected,
    cashActual: row.cashActual,
  };
}

function salesDraftText(row: SalesDailySeedRow, action: SalesAction, lang: Lang): string {
  const isHold = action.newStatus === 'ditahan_cek_kasir';
  return L(lang,
    `Rekonsiliasi POS untuk shift ${row.shiftId} (${row.outlet}, ${row.shiftDate}):\n- Total penjualan POS ${rp(row.posTotal)} — tunai seharusnya ${rp(row.cashExpected)}, tunai diterima ${rp(row.cashActual)}, QRIS ${rp(row.qrisTotal)}\n- Selisih kas ${rpSigned(row.varianceIdr)} dan ${row.voidCount} void senilai ${rp(row.voidIdr)}\n- Catatan shift: ${row.note || '-'}\n${isHold
      ? `- Tindakan: tahan shift ini (status “ditahan_cek_kasir”) dan minta kasir memverifikasi setoran tunai sebelum dinyatakan beres\n`
      : `- Tindakan: tutup shift ini (status “tutup_shift”) karena setoran tunai sudah cocok dengan POS\n`}- Setelah disetujui, shift ini ditandai sudah direkonsiliasi di ERP sesi ini.\nTidak ada data ERP yang berubah sebelum Anda setuju.`,
    `POS reconciliation for shift ${row.shiftId} (${row.outlet}, ${row.shiftDate}):\n- POS sales total ${rp(row.posTotal)} — expected cash ${rp(row.cashExpected)}, cash received ${rp(row.cashActual)}, QRIS ${rp(row.qrisTotal)}\n- Cash variance ${rpSigned(row.varianceIdr)} and ${row.voidCount} void(s) worth ${rp(row.voidIdr)}\n- Shift note: ${row.note || '-'}\n${isHold
      ? `- Action: hold this shift (status “ditahan_cek_kasir”) and ask the cashier to verify the cash deposit before it is marked done\n`
      : `- Action: close this shift (status “tutup_shift”) because the cash deposit already matches the POS\n`}- Once approved, this shift is marked as reconciled in this session's ERP.\nNo ERP data changes before you approve.`);
}

export function evaluateSalesQuery(
  rows: SalesDailySeedRow[],
  queryText: string,
  lang: Lang,
): SalesQueryResult {
  const suggestions = [
    L(lang, 'Cek selisih penjualan & kasir semua cabang', 'Check sales and cashier variances at all branches'),
    L(lang, 'Audit shift SHF-2026-201 Outlet Sudirman', 'Audit shift SHF-2026-201 Outlet Sudirman'),
    L(lang, 'Tutup shift Outlet Kemang SHF-2026-202', 'Close the Outlet Kemang shift SHF-2026-202'),
  ];
  const totalPos = rows.reduce((acc, r) => acc + r.posTotal, 0);
  const shiftMatch = queryText.toUpperCase().match(/\bSHF-\d{4}-\d{3}\b/);

  if (shiftMatch) {
    const shift = rows.find((r) => r.shiftId.toUpperCase() === shiftMatch[0]);
    if (!shift) {
      const ids = rows.map((r) => r.shiftId).join(', ');
      return {
        text: L(lang,
          `Shift ${shiftMatch[0]} tidak ada di daftar. Shift yang tercatat: ${ids}.\nYang perlu Anda putuskan: pilih salah satu shift itu untuk diaudit?`,
          `Shift ${shiftMatch[0]} is not on the list. Recorded shifts: ${ids}.\nWhat you need to decide: pick one of those shifts to audit?`),
        sqlKind: 'all', detail: { mode: 'shift-unknown', shiftId: shiftMatch[0] }, blocked: true, suggestions, targetIds: [],
      };
    }
    if (shift.reconciled) {
      return {
        text: L(lang,
          `Shift **${shift.shiftId}** (${shift.outlet}, ${shift.shiftDate}) sudah direkonsiliasi dengan status “${shift.status}” — total POS ${rp(shift.posTotal)}, selisih kas ${rpSigned(shift.varianceIdr)}, ${shift.voidCount} void. Jadi shift ini tidak diproses ulang.\nYang perlu Anda putuskan: tidak ada — shift ini sudah tercatat beres di ERP.`,
          `Shift **${shift.shiftId}** (${shift.outlet}, ${shift.shiftDate}) is already reconciled with status “${shift.status}” — POS total ${rp(shift.posTotal)}, cash variance ${rpSigned(shift.varianceIdr)}, ${shift.voidCount} void(s). So this shift is not processed again.\nWhat you need to decide: nothing — this shift is already recorded as done in the ERP.`),
        sqlKind: 'one', focusId: shift.shiftId, detail: { mode: 'already-reconciled', shiftId: shift.shiftId }, blocked: true, suggestions, targetIds: [shift.shiftId],
      };
    }
    const action = salesActionFor(shift);
    const isHold = action.newStatus === 'ditahan_cek_kasir';
    return {
      text: L(lang,
        `Shift **${shift.shiftId}** (${shift.outlet}, ${shift.shiftDate}): total penjualan POS ${rp(shift.posTotal)}, tunai seharusnya ${rp(shift.cashExpected)}, tunai diterima ${rp(shift.cashActual)} — selisih kas **${rpSigned(shift.varianceIdr)}**${shift.voidCount > 0 ? `, dengan **${shift.voidCount} void** senilai ${rp(shift.voidIdr)}` : ''}. ${shift.note ? `Catatan: ${shift.note}. ` : ''}${isHold ? 'Artinya setoran tunai shift ini belum aman dinyatakan beres — tahan dulu sampai kasir memverifikasi setorannya.' : 'Tunai shift ini cocok dengan POS, jadi shiftnya aman ditutup.'}\nYang perlu Anda putuskan: ${isHold ? `setuju tahan shift ${shift.shiftId} untuk dicek kasirnya dulu?` : `setuju tutup shift ${shift.shiftId} ini?`}`,
        `Shift **${shift.shiftId}** (${shift.outlet}, ${shift.shiftDate}): POS sales total ${rp(shift.posTotal)}, expected cash ${rp(shift.cashExpected)}, cash received ${rp(shift.cashActual)} — cash variance **${rpSigned(shift.varianceIdr)}**${shift.voidCount > 0 ? `, with **${shift.voidCount} void(s)** worth ${rp(shift.voidIdr)}` : ''}. ${shift.note ? `Note: ${shift.note}. ` : ''}${isHold ? 'That means this shift\'s cash deposit is not yet safe to mark as done — hold it until the cashier verifies the deposit.' : 'This shift\'s cash matches the POS, so the shift is safe to close.'}\nWhat you need to decide: ${isHold ? `do you agree to hold shift ${shift.shiftId} for cashier verification first?` : `do you agree to close shift ${shift.shiftId}?`}`),
      sqlKind: 'one', focusId: shift.shiftId, detail: { mode: isHold ? 'hold-shift' : 'close-shift', action },
      salesAction: action,
      draftTitle: L(lang, isHold ? `Draf tahan shift — ${shift.shiftId} ${shift.outlet}` : `Draf tutup shift — ${shift.shiftId} ${shift.outlet}`, isHold ? `Hold-shift draft — ${shift.shiftId} ${shift.outlet}` : `Close-shift draft — ${shift.shiftId} ${shift.outlet}`),
      draftText: salesDraftText(shift, action, lang),
      approveLabel: L(lang, isHold ? 'Setujui & tahan shift untuk cek kasir' : 'Setujui & tutup shift ini', isHold ? 'Approve & hold the shift for cashier check' : 'Approve & close this shift'),
      targetIds: [shift.shiftId], suggestions,
    };
  }

  const selisihRows = rows.filter((r) => r.status === 'selisih' && !r.reconciled);
  const worst = [...selisihRows].sort((a, b) => Math.abs(b.varianceIdr) - Math.abs(a.varianceIdr))[0];
  const lines = rows.map((r) => `- **${r.shiftId}** (${r.outlet}, ${r.shiftDate}): POS ${rp(r.posTotal)}, selisih kas ${rpSigned(r.varianceIdr)}, ${r.voidCount} void, status “${r.status}”`).join('\n');
  if (!worst) {
    return {
      text: L(lang,
        `Total penjualan POS semua cabang **${rp(totalPos)}** dan tidak ada shift yang berselisih atau belum direkonsiliasi. Semua setoran kas sudah cocok dengan POS.\n${lines}\nYang perlu Anda putuskan: tidak ada — penjualan dan kasir semua cabang sudah beres.`,
        `Total POS sales across all branches is **${rp(totalPos)}** and no shift has a variance or is waiting to be reconciled. Every cash deposit already matches the POS.\n${lines}\nWhat you need to decide: nothing — sales and cashiers at all branches are done.`),
      sqlKind: 'all', detail: { mode: 'all-clean', totalPosIdr: totalPos },
      targetIds: rows.map((r) => r.shiftId), suggestions,
    };
  }
  const action = salesActionFor(worst);
  const selisihLines = selisihRows.map((r) => `- **${r.outlet}** (${r.shiftId}): selisih kas ${rpSigned(r.varianceIdr)}, ${r.voidCount} void senilai ${rp(r.voidIdr)}`).join('\n');
  return {
    text: L(lang,
      `Total penjualan POS semua cabang **${rp(totalPos)}** dari ${rows.length} shift. Ada ${selisihRows.length} shift yang berselisih:\n${selisihLines}\nArtinya: selisih terbesar ada di **${worst.outlet}** (${worst.shiftId}) sebesar ${rpSigned(worst.varianceIdr)} dengan ${worst.voidCount} void — setoran tunai shift itu perlu ditahan dan diverifikasi kasirnya dulu, bukan langsung dinyatakan beres.\nYang perlu Anda putuskan: setuju tahan shift ${worst.shiftId} ${worst.outlet} untuk dicek kasirnya dulu?`,
      `Total POS sales across all branches is **${rp(totalPos)}** from ${rows.length} shifts. ${selisihRows.length} shift(s) have variances:\n${selisihLines}\nThat means: the largest variance is at **${worst.outlet}** (${worst.shiftId}) of ${rpSigned(worst.varianceIdr)} with ${worst.voidCount} void(s) — that shift's cash deposit must be held and verified by the cashier first, not marked done straight away.\nWhat you need to decide: do you agree to hold shift ${worst.shiftId} ${worst.outlet} for cashier verification first?`),
    sqlKind: 'all', focusId: worst.shiftId, detail: { mode: 'audit-all', totalPosIdr: totalPos, action },
    salesAction: action,
    draftTitle: L(lang, `Draf tahan shift — ${worst.shiftId} ${worst.outlet}`, `Hold-shift draft — ${worst.shiftId} ${worst.outlet}`),
    draftText: salesDraftText(worst, action, lang),
    approveLabel: L(lang, 'Setujui & tahan shift untuk cek kasir', 'Approve & hold the shift for cashier check'),
    targetIds: [worst.shiftId], suggestions,
  };
}

export interface SalesRowView extends SalesDailySeedRow {
  reconciled: boolean;
  posLabel: string;
  cashExpectedLabel: string;
  cashActualLabel: string;
  qrisLabel: string;
  varianceLabel: string;
  voidLabel: string;
}

export interface SalesPanelView {
  totalPosIdr: number;
  totalPosLabel: string;
  selisihCount: number;
  reconciledCount: number;
  openCount: number;
  rows: SalesRowView[];
}

export function buildSalesPanel(rows: SalesDailySeedRow[]): SalesPanelView {
  const mapped: SalesRowView[] = rows.map((r) => ({
    ...r,
    reconciled: Boolean(r.reconciled),
    posLabel: rp(r.posTotal),
    cashExpectedLabel: rp(r.cashExpected),
    cashActualLabel: rp(r.cashActual),
    qrisLabel: rp(r.qrisTotal),
    varianceLabel: rpSigned(r.varianceIdr),
    voidLabel: `${r.voidCount} void · ${rp(r.voidIdr)}`,
  }));
  const totalPosIdr = mapped.reduce((acc, r) => acc + r.posTotal, 0);
  return {
    totalPosIdr,
    totalPosLabel: rp(totalPosIdr),
    selisihCount: mapped.filter((r) => r.status === 'selisih').length,
    reconciledCount: mapped.filter((r) => r.reconciled).length,
    openCount: mapped.filter((r) => !r.reconciled).length,
    rows: mapped,
  };
}

/* ================= 3. Anggaran & Realisasi ================= */

export interface BudgetSeedRow {
  budgetId: string;
  department: string;
  category: string;
  periodLabel: string;
  allocatedIdr: number;
  spentIdr: number;
  status: string;
  lastTransferNote: string;
  updatedAt: string;
}

export interface BudgetTransferAction {
  sourceBudgetId: string;
  targetBudgetId: string;
  amountIdr: number;
  sourceAllocatedBefore: number;
  sourceAllocatedAfter: number;
  targetAllocatedBefore: number;
  targetAllocatedAfter: number;
  sourceRemainingBefore: number;
}

export interface BudgetQueryResult extends BackOfficeQueryResult {
  budgetAction?: BudgetTransferAction;
  blocked?: boolean;
}

export function budgetUtilizationPct(allocatedIdr: number, spentIdr: number): number {
  if (allocatedIdr <= 0) return spentIdr > 0 ? 100 : 0;
  return Math.round((spentIdr / allocatedIdr) * 1000) / 10;
}

export function budgetStatusFor(allocatedIdr: number, spentIdr: number): string {
  if (allocatedIdr > 0 && spentIdr > allocatedIdr) return 'melebihi';
  const pct = budgetUtilizationPct(allocatedIdr, spentIdr);
  if (pct >= 90) return 'hampir_habis';
  return 'aman';
}

export function seedBudgets(): BudgetSeedRow[] {
  const base: Array<[string, string, string, number, number]> = [
    ['BDG-01', 'Dapur Pusat', 'Bahan Baku Utama', 80_000_000, 74_400_000],
    ['BDG-02', 'Operasional', 'Pemeliharaan & Servis Dapur', 12_000_000, 13_500_000],
    ['BDG-03', 'Pemasaran', 'Promosi & Iklan', 25_000_000, 11_000_000],
    ['BDG-04', 'Outlet', 'Kemasan & Perlengkapan', 18_000_000, 12_600_000],
  ];
  return base.map(([budgetId, department, category, allocatedIdr, spentIdr]) => ({
    budgetId, department, category, periodLabel: 'Mei 2026',
    allocatedIdr, spentIdr, status: budgetStatusFor(allocatedIdr, spentIdr),
    lastTransferNote: '', updatedAt: '2026-05-31 17:00',
  }));
}

const BUDGET_KEYWORDS: Array<{ budgetId: string; keywords: string[] }> = [
  { budgetId: 'BDG-01', keywords: ['bahan baku utama', 'bahan baku', 'dapur pusat'] },
  { budgetId: 'BDG-02', keywords: ['pemeliharaan', 'servis dapur', 'operasional'] },
  { budgetId: 'BDG-03', keywords: ['promosi & iklan', 'promosi', 'pemasaran', 'iklan'] },
  { budgetId: 'BDG-04', keywords: ['kemasan & perlengkapan', 'kemasan', 'perlengkapan'] },
];

function findBudgetInSegment(segment: string, rows: BudgetSeedRow[]): BudgetSeedRow | undefined {
  const upper = segment.toUpperCase();
  const idMatch = upper.match(/\bBDG-0[1-4]\b/);
  if (idMatch) {
    const byId = rows.find((r) => r.budgetId === idMatch[0]);
    if (byId) return byId;
  }
  const lower = segment.toLowerCase();
  let best: { row: BudgetSeedRow; pos: number } | undefined;
  for (const entry of BUDGET_KEYWORDS) {
    for (const kw of entry.keywords) {
      const pos = lower.indexOf(kw);
      if (pos >= 0 && (!best || pos < best.pos)) {
        const row = rows.find((r) => r.budgetId === entry.budgetId);
        if (row) best = { row, pos };
      }
    }
  }
  return best?.row;
}

function parseAmountIdr(text: string): number | null {
  const cleanToken = (token: string): number | null => {
    const t = token.trim().replace(/[.,]+$/, '');
    if (!t) return null;
    let n: number;
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) n = Number(t.replace(/\./g, ''));
    else if (t.includes(',') && t.includes('.')) n = Number(t.replace(/\./g, '').replace(',', '.'));
    else if (t.includes(',')) n = /^\d{1,3}(,\d{3})+$/.test(t) ? Number(t.replace(/,/g, '')) : Number(t.replace(',', '.'));
    else n = Number(t);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  };
  const juta = text.match(/(\d+(?:[.,]\d+)?)\s*(?:juta|jt)\b/i);
  if (juta) {
    const base = cleanToken(juta[1].replace(/\./g, '').replace(',', '.'));
    if (base !== null) return Math.round(base * 1_000_000);
  }
  const rpMatch = text.match(/rp\s*(\d[\d.,]*)/i);
  if (rpMatch) {
    const v = cleanToken(rpMatch[1]);
    if (v !== null) return v;
  }
  const dotted = text.match(/\b\d{1,3}(?:\.\d{3})+\b/);
  if (dotted) return cleanToken(dotted[0]);
  const plain = text.match(/(?:sebesar|anggaran|relokasi|geser|pindah)\D*(\d{4,})/i);
  if (plain) return cleanToken(plain[1]);
  return null;
}

export function evaluateBudgetQuery(
  rows: BudgetSeedRow[],
  queryText: string,
  lang: Lang,
): BudgetQueryResult {
  const suggestions = [
    L(lang, 'Pos anggaran mana yang hampir habis atau melebihi batas?', 'Which budget lines are almost out or over the limit?'),
    L(lang, 'Geser anggaran Rp5.000.000 dari Promosi & Iklan ke Pemeliharaan & Servis Dapur', 'Move Rp5,000,000 from Promotion & Ads to Kitchen Maintenance & Service'),
    L(lang, 'Relokasi Rp6.000.000 dari Pemasaran ke Bahan Baku Utama', 'Reallocate Rp6,000,000 from Marketing to Main Ingredients'),
  ];
  const wantsTransfer = /(geser|relokasi|pindah|transfer|alihkan)/i.test(queryText);

  if (wantsTransfer) {
    const amountIdr = parseAmountIdr(queryText);
    if (amountIdr === null) {
      return {
        text: L(lang,
          `Nominal geser anggaran belum terbaca. Sebutkan jumlahnya, misalnya “Geser anggaran Rp5.000.000 dari Promosi & Iklan ke Pemeliharaan & Servis Dapur”.\nYang perlu Anda putuskan: berapa rupiah yang mau digeser, dari pos mana ke pos mana?`,
          `The budget transfer amount could not be read. State the amount, for example “Move Rp5,000,000 from Promotion & Ads to Kitchen Maintenance & Service”.\nWhat you need to decide: how many rupiah should be moved, from which line to which line?`),
        sqlKind: 'all', detail: { mode: 'transfer-unknown-amount' }, blocked: true, suggestions, targetIds: [],
      };
    }
    const lower = queryText.toLowerCase();
    const dariIdx = lower.indexOf(' dari ');
    let source: BudgetSeedRow | undefined;
    let target: BudgetSeedRow | undefined;
    if (dariIdx >= 0) {
      const keIdx = lower.indexOf(' ke ', dariIdx);
      const sourceSeg = keIdx > dariIdx ? queryText.slice(dariIdx + 6, keIdx) : queryText.slice(dariIdx + 6);
      source = findBudgetInSegment(sourceSeg, rows);
      if (keIdx > dariIdx) target = findBudgetInSegment(queryText.slice(keIdx + 4), rows);
      if (!target) {
        const rest = queryText.slice(0, dariIdx) + queryText.slice(dariIdx + 6);
        target = findBudgetInSegment(rest, rows);
        if (target?.budgetId === source?.budgetId) target = undefined;
      }
    } else {
      const first = findBudgetInSegment(queryText, rows);
      source = first;
      if (first) {
        const withoutFirst = queryText.replace(first.budgetId, ' ').replace(first.category, ' ').replace(first.department, ' ');
        target = findBudgetInSegment(withoutFirst, rows);
        if (target?.budgetId === first.budgetId) target = undefined;
      }
    }
    if (!source || !target || source.budgetId === target.budgetId) {
      const list = rows.map((r) => `${r.budgetId} ${r.category} (${r.department})`).join(', ');
      return {
        text: L(lang,
          `Pos sumber atau pos tujuan geser anggaran belum jelas. Pos anggaran yang ada: ${list}.\nYang perlu Anda putuskan: sebutkan sumber dan tujuannya, misalnya “Geser anggaran Rp5.000.000 dari Promosi & Iklan ke Pemeliharaan & Servis Dapur”.`,
          `The source or destination budget line is not clear yet. Available budget lines: ${list}.\nWhat you need to decide: name the source and destination, for example “Move Rp5,000,000 from Promotion & Ads to Kitchen Maintenance & Service”.`),
        sqlKind: 'all', detail: { mode: 'transfer-unknown-lines', amountIdr }, blocked: true, suggestions, targetIds: [],
      };
    }
    const sourceRemainingBefore = source.allocatedIdr - source.spentIdr;
    if (amountIdr > sourceRemainingBefore) {
      return {
        text: L(lang,
          `**Geser anggaran ditolak — sisa pos sumber tidak cukup.** Anda minta geser ${rp(amountIdr)} dari ${source.category} (${source.department}, ${rp(source.allocatedIdr)} teralokasi, sudah terpakai ${rp(source.spentIdr)}), tetapi sisa anggaran pos itu hanya **${rp(sourceRemainingBefore)}**. Artinya ${rp(amountIdr - sourceRemainingBefore)} dari permintaan ini tidak punya sumbernya.\nYang perlu Anda putuskan: geser paling banyak ${rp(sourceRemainingBefore)} dari ${source.category}, cari pos sumber lain, atau minta tambah alokasi anggaran?`,
          `**Budget transfer rejected — the source line's remaining budget is not enough.** You asked to move ${rp(amountIdr)} from ${source.category} (${source.department}, ${rp(source.allocatedIdr)} allocated, ${rp(source.spentIdr)} already spent), but that line's remaining budget is only **${rp(sourceRemainingBefore)}**. That means ${rp(amountIdr - sourceRemainingBefore)} of this request has no source.\nWhat you need to decide: move at most ${rp(sourceRemainingBefore)} from ${source.category}, find another source line, or ask for more budget allocation?`),
        sqlKind: 'one', focusId: source.budgetId,
        detail: { mode: 'transfer-blocked', sourceBudgetId: source.budgetId, targetBudgetId: target.budgetId, amountIdr, sourceRemainingBefore },
        blocked: true, suggestions, targetIds: [source.budgetId],
      };
    }
    const sourceAllocatedAfter = source.allocatedIdr - amountIdr;
    const targetAllocatedAfter = target.allocatedIdr + amountIdr;
    const action: BudgetTransferAction = {
      sourceBudgetId: source.budgetId, targetBudgetId: target.budgetId, amountIdr,
      sourceAllocatedBefore: source.allocatedIdr, sourceAllocatedAfter,
      targetAllocatedBefore: target.allocatedIdr, targetAllocatedAfter,
      sourceRemainingBefore,
    };
    const sourceStatusAfter = budgetStatusFor(sourceAllocatedAfter, source.spentIdr);
    const targetStatusAfter = budgetStatusFor(targetAllocatedAfter, target.spentIdr);
    const statusLabel = (s: string) => s === 'melebihi'
      ? L(lang, 'melebihi batas', 'over the limit')
      : s === 'hampir_habis' ? L(lang, 'hampir habis', 'almost out') : L(lang, 'aman', 'safe');
    const draftText = L(lang,
      `Geser anggaran ${rp(amountIdr)}:\n- Sumber ${source.budgetId} ${source.category} (${source.department}): alokasi ${rp(source.allocatedIdr)} → ${rp(sourceAllocatedAfter)}, terpakai ${rp(source.spentIdr)} — pemakaian ${fmtPct(budgetUtilizationPct(source.allocatedIdr, source.spentIdr), lang)} → ${fmtPct(budgetUtilizationPct(sourceAllocatedAfter, source.spentIdr), lang)}, status setelahnya ${statusLabel(sourceStatusAfter)}\n- Tujuan ${target.budgetId} ${target.category} (${target.department}): alokasi ${rp(target.allocatedIdr)} → ${rp(targetAllocatedAfter)}, terpakai ${rp(target.spentIdr)} — pemakaian ${fmtPct(budgetUtilizationPct(target.allocatedIdr, target.spentIdr), lang)} → ${fmtPct(budgetUtilizationPct(targetAllocatedAfter, target.spentIdr), lang)}, status setelahnya ${statusLabel(targetStatusAfter)}\nTotal alokasi tidak berubah — hanya pindah pos. Tidak ada data ERP yang berubah sebelum Anda setuju.`,
      `Move budget ${rp(amountIdr)}:\n- Source ${source.budgetId} ${source.category} (${source.department}): allocation ${rp(source.allocatedIdr)} → ${rp(sourceAllocatedAfter)}, spent ${rp(source.spentIdr)} — usage ${fmtPct(budgetUtilizationPct(source.allocatedIdr, source.spentIdr), lang)} → ${fmtPct(budgetUtilizationPct(sourceAllocatedAfter, source.spentIdr), lang)}, status afterwards ${statusLabel(sourceStatusAfter)}\n- Destination ${target.budgetId} ${target.category} (${target.department}): allocation ${rp(target.allocatedIdr)} → ${rp(targetAllocatedAfter)}, spent ${rp(target.spentIdr)} — usage ${fmtPct(budgetUtilizationPct(target.allocatedIdr, target.spentIdr), lang)} → ${fmtPct(budgetUtilizationPct(targetAllocatedAfter, target.spentIdr), lang)}, status afterwards ${statusLabel(targetStatusAfter)}\nTotal allocation does not change — it only moves lines. No ERP data changes before you approve.`);
    return {
      text: L(lang,
        `Sisa ${source.category} (${source.budgetId}) sekarang **${rp(sourceRemainingBefore)}** dari alokasi ${rp(source.allocatedIdr)}, jadi geser ${rp(amountIdr)} ke ${target.category} (${target.budgetId}) masih ada sumbernya. Setelah digeser: ${source.category} jadi ${rp(sourceAllocatedAfter)} (pemakaian ${fmtPct(budgetUtilizationPct(sourceAllocatedAfter, source.spentIdr), lang)}, status ${statusLabel(sourceStatusAfter)}) dan ${target.category} jadi ${rp(targetAllocatedAfter)} (pemakaian ${fmtPct(budgetUtilizationPct(targetAllocatedAfter, target.spentIdr), lang)}, status ${statusLabel(targetStatusAfter)}). Artinya geser anggaran ini belum tercatat di ERP sampai Anda menyetujuinya.\nYang perlu Anda putuskan: setuju geser ${rp(amountIdr)} dari ${source.category} ke ${target.category}?`,
        `Remaining ${source.category} (${source.budgetId}) is now **${rp(sourceRemainingBefore)}** of ${rp(source.allocatedIdr)} allocated, so moving ${rp(amountIdr)} to ${target.category} (${target.budgetId}) still has a source. After the move: ${source.category} becomes ${rp(sourceAllocatedAfter)} (usage ${fmtPct(budgetUtilizationPct(sourceAllocatedAfter, source.spentIdr), lang)}, status ${statusLabel(sourceStatusAfter)}) and ${target.category} becomes ${rp(targetAllocatedAfter)} (usage ${fmtPct(budgetUtilizationPct(targetAllocatedAfter, target.spentIdr), lang)}, status ${statusLabel(targetStatusAfter)}). This budget move is not recorded in the ERP yet until you approve it.\nWhat you need to decide: do you agree to move ${rp(amountIdr)} from ${source.category} to ${target.category}?`),
      sqlKind: 'one', focusId: source.budgetId, detail: { mode: 'transfer', action },
      budgetAction: action,
      draftTitle: L(lang, `Draf geser anggaran — ${source.category} ke ${target.category}`, `Budget move draft — ${source.category} to ${target.category}`),
      draftText,
      approveLabel: L(lang, 'Setujui & geser anggaran di ERP', 'Approve & move the budget in the ERP'),
      targetIds: [source.budgetId, target.budgetId], suggestions,
    };
  }

  const focus = findBudgetInSegment(queryText, rows);
  const asksAlerts = /(hampir habis|melebihi|lewat batas|batas|peringatan|alert)/i.test(queryText);
  if (focus && !asksAlerts) {
    const pct = budgetUtilizationPct(focus.allocatedIdr, focus.spentIdr);
    const status = budgetStatusFor(focus.allocatedIdr, focus.spentIdr);
    const statusText = status === 'melebihi'
      ? L(lang, 'melebihi batas', 'over the limit')
      : status === 'hampir_habis' ? L(lang, 'hampir habis', 'almost out') : L(lang, 'aman', 'safe');
    return {
      text: L(lang,
        `Anggaran **${focus.budgetId} ${focus.category}** (${focus.department}, ${focus.periodLabel}): teralokasi ${rp(focus.allocatedIdr)}, sudah terpakai ${rp(focus.spentIdr)} (**${fmtPct(pct, lang)}**, status ${statusText}), sisa ${rp(focus.allocatedIdr - focus.spentIdr)}.${focus.lastTransferNote ? ` Catatan geser terakhir: ${focus.lastTransferNote}.` : ''}\nYang perlu Anda putuskan: cukup dipantau, atau mau geser anggaran ke pos ini / dari pos ini?`,
        `Budget **${focus.budgetId} ${focus.category}** (${focus.department}, ${focus.periodLabel}): allocated ${rp(focus.allocatedIdr)}, already spent ${rp(focus.spentIdr)} (**${fmtPct(pct, lang)}**, status ${statusText}), remaining ${rp(focus.allocatedIdr - focus.spentIdr)}.${focus.lastTransferNote ? ` Last transfer note: ${focus.lastTransferNote}.` : ''}\nWhat you need to decide: just monitor it, or move budget into / out of this line?`),
      sqlKind: 'one', focusId: focus.budgetId, detail: { mode: 'inspect-one', budgetId: focus.budgetId, utilizationPct: pct, status },
      targetIds: [focus.budgetId], suggestions,
    };
  }

  const alerts = rows.filter((r) => budgetStatusFor(r.allocatedIdr, r.spentIdr) !== 'aman');
  const lines = rows.map((r) => {
    const pct = budgetUtilizationPct(r.allocatedIdr, r.spentIdr);
    const st = budgetStatusFor(r.allocatedIdr, r.spentIdr);
    const stText = st === 'melebihi' ? L(lang, 'melebihi batas', 'over the limit') : st === 'hampir_habis' ? L(lang, 'hampir habis', 'almost out') : L(lang, 'aman', 'safe');
    return `- **${r.budgetId} ${r.category}** (${r.department}): terpakai ${rp(r.spentIdr)} dari ${rp(r.allocatedIdr)} — **${fmtPct(pct, lang)}**, status ${stText}, sisa ${rp(r.allocatedIdr - r.spentIdr)}`;
  }).join('\n');
  return {
    text: alerts.length > 0
      ? L(lang,
        `Anggaran ${rows[0]?.periodLabel ?? ''} yang perlu diperhatikan:\n${alerts.map((r) => `- **${r.budgetId} ${r.category}** (${r.department}): ${fmtPct(budgetUtilizationPct(r.allocatedIdr, r.spentIdr), lang)} terpakai — ${budgetStatusFor(r.allocatedIdr, r.spentIdr) === 'melebihi' ? 'sudah melebihi batas' : 'hampir habis'}`).join('\n')}\nArtinya pos-pos itu tidak bisa dipakai belanja lagi apa adanya tanpa digeser dari pos lain yang masih punya sisa. Saya bisa siapkan geser anggarannya — lihat kartu saran di bawah.\n${lines}\nYang perlu Anda putuskan: geser anggaran dari pos yang masih aman ke pos yang hampir habis / melebihi itu?`,
        `Budget lines for ${rows[0]?.periodLabel ?? ''} to watch:\n${alerts.map((r) => `- **${r.budgetId} ${r.category}** (${r.department}): ${fmtPct(budgetUtilizationPct(r.allocatedIdr, r.spentIdr), lang)} spent — ${budgetStatusFor(r.allocatedIdr, r.spentIdr) === 'melebihi' ? 'already over the limit' : 'almost out'}`).join('\n')}\nThat means those lines cannot be used for more spending as-is without a move from another line that still has room left. I can prepare the budget move — see the suggestions below.\n${lines}\nWhat you need to decide: move budget from a line that is still safe to the almost-out / over-limit line?`)
      : L(lang,
        `Semua pos anggaran ${rows[0]?.periodLabel ?? ''} masih aman.\n${lines}\nYang perlu Anda putuskan: tidak ada geser anggaran yang perlu disiapkan sekarang.`,
        `All budget lines for ${rows[0]?.periodLabel ?? ''} are still safe.\n${lines}\nWhat you need to decide: no budget move needs preparing right now.`),
    sqlKind: 'all', detail: { mode: 'inspect-all', alerts: alerts.map((r) => r.budgetId) },
    targetIds: rows.map((r) => r.budgetId), suggestions,
  };
}

export interface BudgetRowView extends BudgetSeedRow {
  allocatedLabel: string;
  spentLabel: string;
  remainingLabel: string;
  remainingIdr: number;
  utilizationPct: number;
  utilizationLabel: string;
}

export interface BudgetPanelView {
  periodLabel: string;
  totalAllocatedLabel: string;
  totalSpentLabel: string;
  alertCount: number;
  overCount: number;
  rows: BudgetRowView[];
}

export function buildBudgetPanel(rows: BudgetSeedRow[]): BudgetPanelView {
  const mapped: BudgetRowView[] = rows.map((r) => {
    const pct = budgetUtilizationPct(r.allocatedIdr, r.spentIdr);
    return {
      ...r,
      allocatedLabel: rp(r.allocatedIdr),
      spentLabel: rp(r.spentIdr),
      remainingLabel: rp(r.allocatedIdr - r.spentIdr),
      remainingIdr: r.allocatedIdr - r.spentIdr,
      utilizationPct: pct,
      utilizationLabel: fmtPct(pct, 'id'),
    };
  });
  return {
    periodLabel: rows[0]?.periodLabel ?? 'Mei 2026',
    totalAllocatedLabel: rp(mapped.reduce((acc, r) => acc + r.allocatedIdr, 0)),
    totalSpentLabel: rp(mapped.reduce((acc, r) => acc + r.spentIdr, 0)),
    alertCount: mapped.filter((r) => r.status === 'melebihi' || r.status === 'hampir_habis').length,
    overCount: mapped.filter((r) => r.status === 'melebihi').length,
    rows: mapped,
  };
}

/* ================= 4. Aset Tetap & Penyusutan ================= */

export interface FixedAssetSeedRow {
  assetId: string;
  assetName: string;
  location: string;
  acquireDate: string;
  costIdr: number;
  usefulLifeMonths: number;
  monthlyDeprIdr: number;
  bookValueIdr: number;
  maintenanceDue?: boolean;
  deprPosted?: boolean;
  status: string;
  updatedAt: string;
}

export interface AssetDeprAction {
  assetIds: string[];
  totalDeprIdr: number;
  periodLabel: string;
  serviceAssetIds: string[];
}

export interface AssetQueryResult extends BackOfficeQueryResult {
  assetAction?: AssetDeprAction;
  blocked?: boolean;
}

export function seedFixedAssets(): FixedAssetSeedRow[] {
  return [
    { assetId: 'AST-001', assetName: 'Mesin Espresso 2 Group', location: 'Outlet Kemang', acquireDate: '2024-06-01', costIdr: 72_000_000, usefulLifeMonths: 48, monthlyDeprIdr: 1_500_000, bookValueIdr: 37_500_000, maintenanceDue: false, deprPosted: false, status: 'aktif', updatedAt: '2026-05-31 17:00' },
    { assetId: 'AST-002', assetName: 'Chiller Dapur 4 Pintu', location: 'Dapur Pusat', acquireDate: '2023-11-01', costIdr: 48_000_000, usefulLifeMonths: 48, monthlyDeprIdr: 1_000_000, bookValueIdr: 18_000_000, maintenanceDue: true, deprPosted: false, status: 'perlu_servis', updatedAt: '2026-05-31 17:00' },
    { assetId: 'AST-003', assetName: 'Oven Konveksi Industri', location: 'Dapur Pusat', acquireDate: '2024-01-01', costIdr: 60_000_000, usefulLifeMonths: 60, monthlyDeprIdr: 1_000_000, bookValueIdr: 32_000_000, maintenanceDue: false, deprPosted: false, status: 'aktif', updatedAt: '2026-05-31 17:00' },
    { assetId: 'AST-004', assetName: 'Motor Box Pengiriman', location: 'Gudang Pusat', acquireDate: '2023-05-01', costIdr: 24_000_000, usefulLifeMonths: 48, monthlyDeprIdr: 500_000, bookValueIdr: 6_000_000, maintenanceDue: true, deprPosted: false, status: 'perlu_servis', updatedAt: '2026-05-31 17:00' },
  ];
}

export function evaluateFixedAssetQuery(
  rows: FixedAssetSeedRow[],
  queryText: string,
  lang: Lang,
): AssetQueryResult {
  const suggestions = [
    L(lang, 'Hitung & siapkan jurnal penyusutan aset bulan Mei 2026', 'Calculate & prepare the May 2026 asset depreciation journal'),
    L(lang, 'Aset mana yang perlu servis?', 'Which assets need servicing?'),
    L(lang, 'Cek aset AST-002 Chiller Dapur 4 Pintu', 'Check asset AST-002 Chiller Dapur 4 Pintu'),
  ];
  const periodLabel = 'Mei 2026';
  const serviceRows = rows.filter((r) => r.maintenanceDue);
  const unposted = rows.filter((r) => !r.deprPosted);
  const totalUnpostedDepr = unposted.reduce((acc, r) => acc + r.monthlyDeprIdr, 0);
  const serviceLines = serviceRows.map((r) => `- **${r.assetId} ${r.assetName}** (${r.location}): nilai buku ${rp(r.bookValueIdr)}, penyusutan per bulan ${rp(r.monthlyDeprIdr)}`).join('\n');
  const wantsPost = /(jurnal|posting|diposting|poskan)/i.test(queryText)
    || /(hitung|siapkan|catat)[\s\S]{0,60}penyusutan/i.test(queryText)
    || /penyusutan[\s\S]{0,40}(mei|bulan ini|posting)/i.test(queryText);
  const wantsService = /(perlu servis|perlu service|servis|service|maintenance)/i.test(queryText);
  const assetMatch = queryText.toUpperCase().match(/\bAST-\d{3}\b/);
  const focus = assetMatch ? rows.find((r) => r.assetId.toUpperCase() === assetMatch[0]) : undefined;

  if (assetMatch && !focus) {
    const ids = rows.map((r) => r.assetId).join(', ');
    return {
      text: L(lang,
        `Aset ${assetMatch[0]} tidak ada di daftar. Aset yang tercatat: ${ids}.\nYang perlu Anda putuskan: pilih salah satu aset itu untuk dicek?`,
        `Asset ${assetMatch[0]} is not on the list. Recorded assets: ${ids}.\nWhat you need to decide: pick one of those assets to check?`),
      sqlKind: 'all', detail: { mode: 'asset-unknown', assetId: assetMatch[0] }, blocked: true, suggestions, targetIds: [],
    };
  }

  if (wantsPost) {
    if (unposted.length === 0) {
      return {
        text: L(lang,
          `Penyusutan aset **${periodLabel} sudah diposting** untuk semua ${rows.length} aset — jurnalnya sudah dicatat dan nilai bukunya sudah dikurangi. Jadi penyusutan ${periodLabel} tidak dibuat ganda.\nYang perlu Anda putuskan: tidak ada — tunggu periode berikutnya untuk posting penyusutan selanjutnya.`,
          `**${periodLabel} asset depreciation is already posted** for all ${rows.length} assets — its journal has been recorded and book values have been reduced. So ${periodLabel} depreciation will not be created twice.\nWhat you need to decide: nothing — wait for the next period for the next depreciation posting.`),
        sqlKind: 'all', detail: { mode: 'depr-already-posted', periodLabel, postedCount: rows.length },
        blocked: true, suggestions, targetIds: rows.map((r) => r.assetId),
      };
    }
    const action: AssetDeprAction = {
      assetIds: unposted.map((r) => r.assetId),
      totalDeprIdr: totalUnpostedDepr,
      periodLabel,
      serviceAssetIds: serviceRows.map((r) => r.assetId),
    };
    const assetLines = unposted.map((r) => `- ${r.assetId} ${r.assetName}: nilai buku ${rp(r.bookValueIdr)} → ${rp(Math.max(0, r.bookValueIdr - r.monthlyDeprIdr))} (penyusutan ${rp(r.monthlyDeprIdr)})`).join('\n');
    const draftText = L(lang,
      `Jurnal penyusutan aset ${periodLabel} untuk ${unposted.length} aset yang belum diposting:\n${assetLines}\nTotal penyusutan ${periodLabel}: ${rp(totalUnpostedDepr)}\nJurnalnya:\n- Debit: Beban Penyusutan Aset ${rp(totalUnpostedDepr)}\n- Kredit: Akumulasi Penyusutan ${rp(totalUnpostedDepr)}\n${serviceRows.length > 0 ? `Perhatian servis: ${serviceRows.map((r) => `${r.assetId} ${r.assetName}`).join('; ')} perlu servis — penjadwalan servisnya terpisah dari jurnal ini.\n` : ''}Setelah disetujui, semua aset di atas ditandai sudah diposting untuk ${periodLabel} dan nilai bukunya berkurang sebesar penyusutan bulan ini. Tidak ada data ERP yang berubah sebelum Anda setuju.`,
      `Asset depreciation journal for ${periodLabel} for ${unposted.length} not-yet-posted assets:\n${assetLines}\nTotal ${periodLabel} depreciation: ${rp(totalUnpostedDepr)}\nThe journal:\n- Debit: Depreciation Expense ${rp(totalUnpostedDepr)}\n- Credit: Accumulated Depreciation ${rp(totalUnpostedDepr)}\n${serviceRows.length > 0 ? `Service attention: ${serviceRows.map((r) => `${r.assetId} ${r.assetName}`).join('; ')} need servicing — scheduling their service is separate from this journal.\n` : ''}Once approved, all assets above are marked as posted for ${periodLabel} and their book values decrease by this month's depreciation. No ERP data changes before you approve.`);
    return {
      text: L(lang,
        `Penyusutan **${periodLabel}** untuk ${unposted.length} aset yang belum diposting totalnya **${rp(totalUnpostedDepr)}** — jurnalnya Debit Beban Penyusutan Aset ${rp(totalUnpostedDepr)} / Kredit Akumulasi Penyusutan ${rp(totalUnpostedDepr)}.${serviceRows.length > 0 ? ` Ada ${serviceRows.length} aset yang perlu servis: ${serviceRows.map((r) => r.assetId).join(', ')}.` : ''} Artinya jurnal ini belum dicatat di ERP sampai Anda menyetujuinya.\nYang perlu Anda putuskan: setuju posting jurnal penyusutan ${periodLabel} sebesar ${rp(totalUnpostedDepr)} ini?`,
        `**${periodLabel}** depreciation for ${unposted.length} not-yet-posted assets totals **${rp(totalUnpostedDepr)}** — the journal is Debit Depreciation Expense ${rp(totalUnpostedDepr)} / Credit Accumulated Depreciation ${rp(totalUnpostedDepr)}.${serviceRows.length > 0 ? ` ${serviceRows.length} asset(s) need servicing: ${serviceRows.map((r) => r.assetId).join(', ')}.` : ''} This journal is not recorded in the ERP yet until you approve it.\nWhat you need to decide: do you agree to post this ${periodLabel} depreciation journal of ${rp(totalUnpostedDepr)}?`),
      sqlKind: 'all', focusId: unposted[0]?.assetId, detail: { mode: 'post-depr', action },
      assetAction: action,
      draftTitle: L(lang, `Draf jurnal penyusutan aset — ${periodLabel}`, `Asset depreciation journal draft — ${periodLabel}`),
      draftText,
      approveLabel: L(lang, 'Setujui & posting jurnal penyusutan di ERP', 'Approve & post the depreciation journal in the ERP'),
      targetIds: unposted.map((r) => r.assetId), suggestions,
    };
  }

  if (focus) {
    return {
      text: L(lang,
        `Aset **${focus.assetId} ${focus.assetName}** (${focus.location}): diperoleh ${focus.acquireDate}, harga perolehan ${rp(focus.costIdr)}, umur ekonomis ${focus.usefulLifeMonths} bulan, penyusutan per bulan ${rp(focus.monthlyDeprIdr)}, nilai buku ${rp(focus.bookValueIdr)}, status “${focus.status}”${focus.maintenanceDue ? ' — aset ini perlu servis' : ''}${focus.deprPosted ? `, penyusutan ${periodLabel} sudah diposting` : `, penyusutan ${periodLabel} belum diposting`}.\nYang perlu Anda putuskan: jadwalkan servisnya sekarang, atau cukup ikutkan di jurnal penyusutan ${periodLabel}?`,
        `Asset **${focus.assetId} ${focus.assetName}** (${focus.location}): acquired ${focus.acquireDate}, cost ${rp(focus.costIdr)}, useful life ${focus.usefulLifeMonths} months, monthly depreciation ${rp(focus.monthlyDeprIdr)}, book value ${rp(focus.bookValueIdr)}, status “${focus.status}”${focus.maintenanceDue ? ' — this asset needs servicing' : ''}${focus.deprPosted ? `, ${periodLabel} depreciation is already posted` : `, ${periodLabel} depreciation is not posted yet`}.\nWhat you need to decide: schedule its service now, or just include it in the ${periodLabel} depreciation journal?`),
      sqlKind: 'one', focusId: focus.assetId, detail: { mode: 'inspect-one', assetId: focus.assetId },
      targetIds: [focus.assetId], suggestions,
    };
  }

  if (wantsService) {
    return {
      text: serviceRows.length > 0
        ? L(lang,
          `Ada **${serviceRows.length} aset yang perlu servis**:\n${serviceLines}\nArtinya jadwal servis kedua aset ini perlu diatur terpisah — posting penyusutan di bawah tidak otomatis menjadwalkan servisnya.\nYang perlu Anda putuskan: jadwalkan servis untuk ${serviceRows.map((r) => r.assetId).join(' dan ')} itu sekarang, atau posting penyusutan ${periodLabel}nya dulu?`,
          `**${serviceRows.length} asset(s) need servicing**:\n${serviceLines}\nThat means a service schedule for these assets needs arranging separately — posting depreciation below does not schedule their service automatically.\nWhat you need to decide: schedule servicing for ${serviceRows.map((r) => r.assetId).join(' and ')} now, or post their ${periodLabel} depreciation first?`)
        : L(lang,
          'Tidak ada aset yang perlu servis saat ini. Semua aset masih dalam status aktif.\nYang perlu Anda putuskan: tidak ada jadwal servis yang perlu diatur sekarang.',
          'No assets need servicing right now. All assets are still active.\nWhat you need to decide: no service schedule needs arranging right now.'),
      sqlKind: 'all', detail: { mode: 'inspect-service', serviceAssetIds: serviceRows.map((r) => r.assetId) },
      targetIds: serviceRows.map((r) => r.assetId), suggestions,
    };
  }

  const postedCount = rows.filter((r) => r.deprPosted).length;
  return {
    text: L(lang,
      `Di ERP tercatat ${rows.length} aset tetap (total nilai buku ${rp(rows.reduce((acc, r) => acc + r.bookValueIdr, 0))}). Penyusutan ${periodLabel} yang belum diposting: ${unposted.length} aset sebesar ${rp(totalUnpostedDepr)} per bulan${postedCount > 0 ? `; ${postedCount} aset sudah diposting` : ''}.${serviceRows.length > 0 ? ` Yang perlu servis: ${serviceRows.map((r) => r.assetId).join(', ')}.` : ''}\nYang perlu Anda putuskan: posting jurnal penyusutan ${periodLabel}nya sekarang, atau cek aset yang perlu servis dulu?`,
      `The ERP has ${rows.length} fixed assets (total book value ${rp(rows.reduce((acc, r) => acc + r.bookValueIdr, 0))}). Not-yet-posted ${periodLabel} depreciation: ${unposted.length} asset(s) totalling ${rp(totalUnpostedDepr)} per month${postedCount > 0 ? `; ${postedCount} asset(s) are already posted` : ''}.${serviceRows.length > 0 ? ` Needing servicing: ${serviceRows.map((r) => r.assetId).join(', ')}.` : ''}\nWhat you need to decide: post the ${periodLabel} depreciation journal now, or check which assets need servicing first?`),
    sqlKind: 'all', detail: { mode: 'inspect-all', totalUnpostedDeprIdr: totalUnpostedDepr, serviceAssetIds: serviceRows.map((r) => r.assetId) },
    targetIds: rows.map((r) => r.assetId), suggestions,
  };
}

export interface FixedAssetRowView extends FixedAssetSeedRow {
  maintenanceDue: boolean;
  deprPosted: boolean;
  costLabel: string;
  monthlyDeprLabel: string;
  bookValueLabel: string;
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

export function buildFixedAssetsPanel(rows: FixedAssetSeedRow[]): FixedAssetsPanelView {
  const mapped: FixedAssetRowView[] = rows.map((r) => ({
    ...r,
    maintenanceDue: Boolean(r.maintenanceDue),
    deprPosted: Boolean(r.deprPosted),
    costLabel: rp(r.costIdr),
    monthlyDeprLabel: rp(r.monthlyDeprIdr),
    bookValueLabel: rp(r.bookValueIdr),
  }));
  const unposted = mapped.filter((r) => !r.deprPosted);
  const totalMonthlyDeprIdr = unposted.reduce((acc, r) => acc + r.monthlyDeprIdr, 0);
  return {
    total: mapped.length,
    activeCount: mapped.filter((r) => r.status === 'aktif').length,
    serviceCount: mapped.filter((r) => r.maintenanceDue).length,
    postedCount: mapped.filter((r) => r.deprPosted).length,
    unpostedCount: unposted.length,
    totalMonthlyDeprIdr,
    totalMonthlyDeprLabel: rp(totalMonthlyDeprIdr),
    totalBookValueLabel: rp(mapped.reduce((acc, r) => acc + r.bookValueIdr, 0)),
    rows: mapped,
  };
}
