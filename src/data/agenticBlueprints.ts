import type { Lang } from '@/lib/i18n';
import type { ShowcaseCategoryId } from './agenticShowcase';

/**
 * 31 blueprint alur showcase (kind: 'blueprint'). Blueprint adalah contoh alur
 * kerja nyata yang disajikan sebagai kartu + tampilan fokus; membukanya tidak
 * menjalankan simulasi dan tidak memanggil API apa pun. Tiap item menunggu
 * ACC staf sebelum ada tindakan lanjutan di dunia nyata.
 */

export type BlueprintPreviewKind = 'metric' | 'rows' | 'bars' | 'checklist' | 'timeline' | 'table';

export type BlueprintRowTone = 'neutral' | 'warn' | 'danger' | 'success';

export interface BlueprintPreviewRow {
  label: Record<Lang, string>;
  value: string;
  tone?: BlueprintRowTone;
  barPct?: number;
}

export interface BlueprintPreviewData {
  title: Record<Lang, string>;
  chip: Record<Lang, string>;
  headline: string;
  headlineLabel: Record<Lang, string>;
  rows: BlueprintPreviewRow[];
  footnote: Record<Lang, string>;
}

export interface BlueprintStep {
  title: Record<Lang, string>;
  text: Record<Lang, string>;
}

export interface BlueprintShowcaseItem {
  id: string;
  kind: 'blueprint';
  category: Exclude<ShowcaseCategoryId, 'file-sendiri'>;
  preview: 'blueprint';
  previewKind: BlueprintPreviewKind;
  previewData: BlueprintPreviewData;
  title: Record<Lang, string>;
  summary: Record<Lang, string>;
  tags: Record<Lang, string>;
  sampleInput: Record<Lang, string>;
  steps: [BlueprintStep, BlueprintStep, BlueprintStep];
  sampleOutput: Record<Lang, string>;
  approvalGate: Record<Lang, string>;
  kuonPrompt: Record<Lang, string>;
  relatedIds: string[];
}

/** Compact bilingual record helper for the long catalog below. */
const t = (id: string, en: string): Record<Lang, string> => ({ id, en });

export const BLUEPRINT_SHOWCASE: BlueprintShowcaseItem[] = [
  // ── Operasional & F&B ──────────────────────────────────────────────
  {
    id: 'suhu-cold-chain-waste',
    kind: 'blueprint',
    category: 'operasional-fnb',
    preview: 'blueprint',
    previewKind: 'metric',
    previewData: {
      title: t('Cold chain · 3 outlet', 'Cold chain · 3 outlets'),
      chip: t('Cek dulu', 'Check first'),
      headline: '8,4°C',
      headlineLabel: t('Suhu freezer Outlet B · batas ≤ 8°C', 'Outlet B freezer · limit ≤ 8°C'),
      rows: [
        { label: t('Freezer B semalam', 'Freezer B overnight'), value: '6 jam > 8°C', tone: 'danger', barPct: 86 },
        { label: t('Chiller A', 'Chiller A'), value: '3,1°C', tone: 'success', barPct: 32 },
        { label: t('Estimasi waste hari ini', 'Estimated waste today'), value: 'Rp640rb', tone: 'warn', barPct: 54 },
      ],
      footnote: t('2 bahan berisiko dibuang, 1 masih bisa diselamatkan', '2 ingredients at risk, 1 can still be saved'),
    },
    title: t('Pantau suhu cold-chain & waste harian', 'Cold-chain temperature & daily waste watch'),
    summary: t(
      'Baca log suhu freezer dan chiller tiap outlet, tandai bahan yang berisiko terbuang, lalu usulkan pemakaian atau pembuangan — supervisor dapur yang memutuskan.',
      'Read freezer and chiller logs for every outlet, flag ingredients at risk of being wasted, then propose use or disposal — the kitchen supervisor decides.',
    ),
    tags: t('Log suhu · Waste · ACC dapur', 'Temperature log · Waste · Kitchen approval'),
    sampleInput: t(
      'Log suhu hari ini:\n• Outlet A chiller 3,1°C (aman)\n• Outlet B freezer 8,4°C sejak 02.10 (±6 jam)\n• Isi freezer B: ayam 12 kg, ikan 6 kg, es krim 4 pack\nCatatan teknisi: pintu freezer kurang rapat.',
      'Today\u2019s temperature log:\n• Outlet A chiller 3.1°C (safe)\n• Outlet B freezer 8.4°C from 02:10 (±6 hours)\n• Freezer B contents: chicken 12 kg, fish 6 kg, ice cream 4 packs\nTechnician note: freezer door not sealing well.',
    ),
    steps: [
      {
        title: t('Baca log suhu tiap outlet', 'Read each outlet\u2019s temperature log'),
        text: t('Bandingkan suhu dengan batas aman dan hitung berapa lama melewati batas.', 'Compare temperatures with the safe limit and count how long each breach lasted.'),
      },
      {
        title: t('Kelompokkan bahan per risiko', 'Group ingredients by risk'),
        text: t('Pisahkan bahan yang wajib dibuang, bisa segera diolah, dan masih aman dipakai.', 'Separate ingredients that must be discarded, can be cooked right away, and are still safe to use.'),
      },
      {
        title: t('Susun draf waste & perbaikan', 'Draft waste & repair actions'),
        text: t('Siapkan daftar waste hari ini dan usul servis pintu freezer untuk ACC dapur.', 'Prepare today\u2019s waste list and a freezer-door repair request for kitchen approval.'),
      },
    ],
    sampleOutput: t(
      'Draf selesai: ikan 6 kg dan es krim 2 pack ditandai dibuang (Rp640rb), ayam 12 kg diolah hari ini juga. Usul servis segel pintu freezer B. Metrik: 1 outlet berisiko, 3 item terdampak.',
      'Draft ready: fish 6 kg and 2 ice-cream packs flagged for disposal (Rp640k), chicken 12 kg to be cooked today. Freezer-door seal repair proposed. Metrics: 1 outlet at risk, 3 items affected.',
    ),
    approvalGate: t(
      'Supervisor dapur menyetujui daftar buang/pakai dan usul servis sebelum ada bahan yang dibuang atau teknisi dipanggil.',
      'The kitchen supervisor approves the discard/use list and repair request before anything is thrown away or a technician is booked.',
    ),
    kuonPrompt: t(
      'Tolong buat alur pantau suhu cold-chain: baca log suhu 3 outlet, tandai bahan berisiko waste, dan siapkan draf untuk ACC supervisor dapur.',
      'Build a cold-chain temperature watch: read the 3 outlets\u2019 logs, flag ingredients at risk of waste, and draft actions for the kitchen supervisor\u2019s approval.',
    ),
    relatedIds: ['food-cost-fnb', 'goods-receipt', 'purchase-request'],
  },
  {
    id: 'rekonsiliasi-promo-ojol',
    kind: 'blueprint',
    category: 'operasional-fnb',
    preview: 'blueprint',
    previewKind: 'table',
    previewData: {
      title: t('Settlement ojol · Mei', 'Delivery-platform settlements · May'),
      chip: t('3 platform', '3 platforms'),
      headline: 'Rp4,2 jt',
      headlineLabel: t('Selisih settlement Mei · 3 platform', 'May settlement gap · 3 platforms'),
      rows: [
        { label: t('GoFood', 'GoFood'), value: 'Rp1,9 jt', tone: 'danger', barPct: 78 },
        { label: t('GrabFood', 'GrabFood'), value: 'Rp1,4 jt', tone: 'warn', barPct: 56 },
        { label: t('ShopeeFood', 'ShopeeFood'), value: 'Rp0,9 jt', tone: 'neutral', barPct: 38 },
      ],
      footnote: t('Promo ditanggung platform belum masuk semua', 'Some platform-funded promos not yet credited'),
    },
    title: t('Rekonsiliasi promo GoFood, GrabFood & ShopeeFood', 'Reconcile GoFood, GrabFood & ShopeeFood promos'),
    summary: t(
      'Cocokkan settlement tiap platform ojol dengan omzet kasir dan promo yang ditanggung platform, lalu tandai selisihnya sebelum tutup buku.',
      'Match each delivery platform\u2019s settlement against POS takings and platform-funded promos, then flag the gaps before month-end close.',
    ),
    tags: t('Settlement · Promo ojol · ACC', 'Settlements · Delivery promos · Approval'),
    sampleInput: t(
      'Settlement Mei: GoFood Rp86,4 jt, GrabFood Rp61,2 jt, ShopeeFood Rp38,7 jt.\nPOS tercatat: GoFood Rp84,5 jt, GrabFood Rp59,8 jt, ShopeeFood Rp37,8 jt.\nPromo platform bulan ini: GoFood Rp2,3 jt, GrabFood Rp1,1 jt.',
      'May settlements: GoFood Rp86.4m, GrabFood Rp61.2m, ShopeeFood Rp38.7m.\nPOS recorded: GoFood Rp84.5m, GrabFood Rp59.8m, ShopeeFood Rp37.8m.\nPlatform promos this month: GoFood Rp2.3m, GrabFood Rp1.1m.',
    ),
    steps: [
      {
        title: t('Pasangkan settlement dengan POS', 'Pair settlements with POS records'),
        text: t('Kelompokkan per platform dan hitung selisih terhadap omzet kasir.', 'Group by platform and compute the gap against POS takings.'),
      },
      {
        title: t('Pisahkan promo platform & potongan', 'Separate platform promos & fees'),
        text: t('Tandai bagian selisih yang wajar (promo platform, komisi) dari yang belum jelas.', 'Separate explainable gaps (platform promos, commission) from unexplained ones.'),
      },
      {
        title: t('Siapkan jurnal koreksi draf', 'Draft correcting journals'),
        text: t('Susun daftar selisih dan draf jurnal untuk diperiksa keuangan.', 'List the gaps and draft journals for finance to check.'),
      },
    ],
    sampleOutput: t(
      'Draf rekonsiliasi: selisih bersih Rp4,2 jt — Rp3,1 jt promo platform yang belum terpasang rapi, Rp1,1 jt menunggu bukti potongan GrabFood. Metrik: 3 platform, 9 baris selisih.',
      'Reconciliation draft: net gap Rp4.2m — Rp3.1m platform promos not yet neatly matched, Rp1.1m awaiting GrabFood fee evidence. Metrics: 3 platforms, 9 gap lines.',
    ),
    approvalGate: t(
      'Staf keuangan menyetujui jurnal koreksi dan daftar pertanyaan ke platform sebelum angka masuk tutup buku.',
      'Finance staff approve the correcting journals and the platform query list before numbers enter the month-end close.',
    ),
    kuonPrompt: t(
      'Tolong buat alur rekonsiliasi settlement GoFood, GrabFood, dan ShopeeFood dengan POS, pisahkan promo platform, lalu siapkan draf selisih untuk ACC keuangan.',
      'Build a GoFood/GrabFood/ShopeeFood settlement reconciliation against POS, separate platform promos, and draft the gaps for finance approval.',
    ),
    relatedIds: ['sales-pos', 'tutup-buku-gl', 'pengadaan-restoran'],
  },
  {
    id: 'jadwal-shift-lembur',
    kind: 'blueprint',
    category: 'operasional-fnb',
    preview: 'blueprint',
    previewKind: 'timeline',
    previewData: {
      title: t('Shift Sabtu · 4 outlet', 'Saturday shifts · 4 outlets'),
      chip: t('2 lembur', '2 overtime'),
      headline: '7 orang',
      headlineLabel: t('Kekurangan shift Sabtu · 4 outlet', 'Saturday shift shortfall · 4 outlets'),
      rows: [
        { label: t('Outlet Sudirman', 'Sudirman outlet'), value: '−2 orang', tone: 'danger' },
        { label: t('Outlet Kemang', 'Kemang outlet'), value: 'lembur 3 jam', tone: 'warn' },
        { label: t('Outlet Bekasi', 'Bekasi outlet'), value: 'lengkap', tone: 'success' },
      ],
      footnote: t('2 staf sudah 6 hari berturut-turut', '2 staff have worked 6 days straight'),
    },
    title: t('Susun jadwal shift & lembur multi-outlet', 'Plan multi-outlet shifts & overtime'),
    summary: t(
      'Susun kebutuhan shift dari jadwal ramai tiap outlet, tandai kekurangan orang dan lembur berlebih, lalu ajukan jadwal draf ke area manager.',
      'Build shift needs from each outlet\u2019s peak hours, flag short staffing and excess overtime, then submit a draft roster to the area manager.',
    ),
    tags: t('Jadwal shift · Lembur · ACC', 'Rostering · Overtime · Approval'),
    sampleInput: t(
      'Jam ramai: Sabtu 11.00–14.00 dan 18.00–21.00 di semua outlet.\nStaf tersedia Sabtu: Sudirman 6 dari 8 orang, Kemang 7 dari 8, Bekasi lengkap.\nAturan: maks. 5 hari kerja berturut-turut, lembur maks. 3 jam/hari.',
      'Peak hours: Saturday 11:00–14:00 and 18:00–21:00 at every outlet.\nSaturday staff available: Sudirman 6 of 8, Kemang 7 of 8, Bekasi complete.\nRules: max 5 consecutive working days, overtime max 3 hours/day.',
    ),
    steps: [
      {
        title: t('Petakan kebutuhan per outlet', 'Map needs per outlet'),
        text: t('Hitung jumlah staf ideal saat jam ramai dari pola kunjungan.', 'Calculate ideal staffing during peak hours from visit patterns.'),
      },
      {
        title: t('Cek kekurangan & aturan kerja', 'Check shortfalls & work rules'),
        text: t('Tandai outlet kurang orang, lembur berlebih, dan hari kerja berturut-turut.', 'Flag short-staffed outlets, excess overtime, and long consecutive-day runs.'),
      },
      {
        title: t('Susun draf jadwal usulan', 'Draft a proposed roster'),
        text: t('Siapkan jadwal yang menyeimbangkan beban, menunggu ACC area manager.', 'Prepare a balanced draft roster that waits for the area manager\u2019s approval.'),
      },
    ],
    sampleOutput: t(
      'Draf jadwal Sabtu: Sudirman butuh 2 orang (lembur 3 jam untuk 2 staf), Kemang 1 orang. 2 staf digeser dari Bekasi pagi. Metrik: 3 usul lembur, 2 peringatan hari berturut-turut.',
      'Saturday roster draft: Sudirman needs 2 people (3h overtime for 2 staff), Kemang 1 person. 2 staff shifted from Bekasi mornings. Metrics: 3 overtime proposals, 2 consecutive-day warnings.',
    ),
    approvalGate: t(
      'Area manager menyetujui jadwal, lembur, dan rotasi antar-outlet sebelum jadwal dibagikan ke staf.',
      'The area manager approves the roster, overtime, and cross-outlet rotations before the schedule is shared with staff.',
    ),
    kuonPrompt: t(
      'Tolong buat alur penyusunan jadwal shift multi-outlet: petakan jam ramai, tandai kekurangan dan lembur berlebih, lalu siapkan draf jadwal untuk ACC area manager.',
      'Build a multi-outlet rostering flow: map peak hours, flag shortfalls and excess overtime, then draft a roster for the area manager\u2019s approval.',
    ),
    relatedIds: ['reservasi-salon', 'tanya-sdm'],
  },
  {
    id: 'audit-resep-hpp-menu',
    kind: 'blueprint',
    category: 'operasional-fnb',
    preview: 'blueprint',
    previewKind: 'bars',
    previewData: {
      title: t('HPP menu baru · Ayam Geprek S', 'New menu COGS · Ayam Geprek S'),
      chip: t('HPP 31%', 'COGS 31%'),
      headline: '31%',
      headlineLabel: t('HPP Ayam Geprek Spesial · target ≤ 30%', 'Ayam Geprek Spesial COGS · target ≤ 30%'),
      rows: [
        { label: t('Ayam fillet 150 g', 'Chicken fillet 150 g'), value: 'Rp9.800', tone: 'warn', barPct: 62 },
        { label: t('Sambal & lalap', 'Sambal & garnish'), value: 'Rp3.400', tone: 'neutral', barPct: 28 },
        { label: t('Kemasan', 'Packaging'), value: 'Rp1.600', tone: 'neutral', barPct: 14 },
      ],
      footnote: t('Harga jual Rp48rb · margin masih tipis', 'Selling price Rp48k · margin still thin'),
    },
    title: t('Audit resep & HPP menu baru', 'Audit recipes & costing for new menus'),
    summary: t(
      'Hitung HPP menu baru dari resep, harga bahan terkini, dan porsi uji dapur, lalu tandai menu yang marginnya tipis sebelum diluncurkan.',
      'Cost a new menu from its recipe, current ingredient prices, and test-kitchen portions, then flag thin-margin items before launch.',
    ),
    tags: t('Resep · HPP · ACC menu', 'Recipes · COGS · Menu approval'),
    sampleInput: t(
      'Menu usulan "Ayam Geprek Spesial", harga jual Rp48.000.\nResep per porsi: ayam fillet 150 g, cabai 20 g, bawang 10 g, nasi 150 g, kemasan 1 set.\nHarga bahan terakhir: ayam Rp65rb/kg, cabai Rp40rb/kg, kemasan Rp1.600/set.',
      'Proposed menu "Ayam Geprek Spesial", selling price Rp48,000.\nPer-portion recipe: chicken fillet 150 g, chili 20 g, shallot 10 g, rice 150 g, 1 packaging set.\nLatest ingredient prices: chicken Rp65k/kg, chili Rp40k/kg, packaging Rp1,600/set.',
    ),
    steps: [
      {
        title: t('Hitung HPP dari resep & harga terkini', 'Cost the recipe at current prices'),
        text: t('Kalikan takaran tiap bahan dengan harga pasar terakhir dan jumlahkan.', 'Multiply each ingredient quantity by its latest market price and sum them.'),
      },
      {
        title: t('Bandingkan dengan target & menu lama', 'Compare with target & existing menus'),
        text: t('Tandai menu yang HPP-nya melewati target margin atau boros di satu bahan.', 'Flag menus whose COGS breached the margin target or lean heavily on one ingredient.'),
      },
      {
        title: t('Siapkan opsi perbaikan resep', 'Prepare recipe-fix options'),
        text: t('Usulkan penyesuaian porsi atau harga jual untuk diputuskan chef.', 'Propose portion or price adjustments for the chef to decide.'),
      },
    ],
    sampleOutput: t(
      'Hitungan draf: HPP Rp14.800 (31% dari harga jual), ayam menyumbang 66% biaya. Usul: porsi ayam 130 g atau harga Rp52rb. Metrik: 5 bahan terhitung, 1 menu menunggu ACC chef.',
      'Draft costing: COGS Rp14,800 (31% of selling price), chicken is 66% of cost. Options: 130 g chicken portion or Rp52k price. Metrics: 5 ingredients costed, 1 menu awaiting chef approval.',
    ),
    approvalGate: t(
      'Head chef menyetujui resep final, porsi, dan harga jual sebelum menu masuk daftar POS.',
      'The head chef approves the final recipe, portions, and selling price before the menu enters the POS.',
    ),
    kuonPrompt: t(
      'Tolong buat alur audit resep & HPP menu baru: hitung biaya per porsi dari harga bahan terkini, bandingkan target margin, lalu siapkan opsi perbaikan untuk ACC chef.',
      'Build a new-menu recipe & COGS audit: cost each portion at current ingredient prices, compare with the margin target, and draft fixes for chef approval.',
    ),
    relatedIds: ['food-cost-fnb', 'production-order'],
  },
  {
    id: 'rekap-komplain-ulasan-cabang',
    kind: 'blueprint',
    category: 'operasional-fnb',
    preview: 'blueprint',
    previewKind: 'rows',
    previewData: {
      title: t('Ulasan minggu ini · 6 cabang', 'This week\u2019s reviews · 6 branches'),
      chip: t('12 mendesak', '12 urgent'),
      headline: '47',
      headlineLabel: t('Ulasan baru minggu ini · 6 cabang', 'New reviews this week · 6 branches'),
      rows: [
        { label: t('Cabang Sudirman', 'Sudirman branch'), value: '18 ulasan · 2★ avg', tone: 'danger' },
        { label: t('Keluhan terbanyak', 'Most common complaint'), value: 'Antre lama', tone: 'warn' },
        { label: t('Balasan menunggu', 'Replies waiting'), value: '23 draf', tone: 'neutral' },
      ],
      footnote: t('3 cabang turun rating minggu ini', '3 branches dropped in rating this week'),
    },
    title: t('Rekap komplain & ulasan cabang mingguan', 'Weekly branch complaints & reviews recap'),
    summary: t(
      'Rangkum ulasan dan komplain semua cabang per minggu, urutkan cabang yang turun, lalu siapkan balasan dan perbaikan untuk ACC manajer area.',
      'Summarise every branch\u2019s reviews and complaints weekly, rank declining branches, then prepare replies and fixes for the area manager\u2019s approval.',
    ),
    tags: t('Ulasan · Per cabang · ACC balasan', 'Reviews · By branch · Reply approval'),
    sampleInput: t(
      'Minggu ini masuk 47 ulasan baru: Sudirman 18 (avg 2★), Kemang 11 (3★), Bekasi 9 (4★), lainnya 9.\nKeluhan Sudirman: antre 25 menit (9×), pesanan tertukar (5×), AC panas (4×).\nBelum ada balasan untuk 23 ulasan.',
      '47 new reviews this week: Sudirman 18 (avg 2★), Kemang 11 (3★), Bekasi 9 (4★), others 9.\nSudirman complaints: 25-minute waits (9×), wrong orders (5×), hot AC (4×).\n23 reviews still have no reply.',
    ),
    steps: [
      {
        title: t('Kelompokkan ulasan per cabang & tema', 'Group reviews by branch & theme'),
        text: t('Hitung jumlah, rating rata-rata, dan tema keluhan terbanyak tiap cabang.', 'Count reviews, average rating, and top complaint themes per branch.'),
      },
      {
        title: t('Urutkan cabang yang perlu intervensi', 'Rank branches needing intervention'),
        text: t('Tandai cabang yang ratingnya turun dan keluhan yang berulang.', 'Flag branches with falling ratings and recurring complaints.'),
      },
      {
        title: t('Siapkan draf balasan & perbaikan', 'Draft replies & fixes'),
        text: t('Susun balasan untuk ulasan mendesak dan usul perbaikan operasional.', 'Draft replies for urgent reviews and propose operational fixes.'),
      },
    ],
    sampleOutput: t(
      'Rekap draf: Sudirman terburuk (18 ulasan, antre lama dominan), 23 draf balasan siap diperiksa. Usul tambah 1 kasir jam makan siang di Sudirman. Metrik: 47 ulasan, 3 tema utama.',
      'Draft recap: Sudirman worst (18 reviews, long waits dominant), 23 reply drafts ready to review. Add 1 cashier at lunch peak in Sudirman. Metrics: 47 reviews, 3 main themes.',
    ),
    approvalGate: t(
      'Manajer area menyetujui balasan publik dan perubahan operasional cabang sebelum dipasang atau dibagikan.',
      'The area manager approves public replies and branch operational changes before they are posted or shared.',
    ),
    kuonPrompt: t(
      'Tolong buat alur rekap komplain & ulasan cabang mingguan: kelompokkan per cabang dan tema, urutkan yang turun, lalu siapkan draf balasan untuk ACC manajer area.',
      'Build a weekly branch complaint & review recap: group by branch and theme, rank decliners, and draft replies for the area manager\u2019s approval.',
    ),
    relatedIds: ['ulasan-kedai-kopi', 'keluhan-toko-online'],
  },
  // ── Pengadaan & Keuangan ───────────────────────────────────────────
  {
    id: 'cek-harga-pasar-tender',
    kind: 'blueprint',
    category: 'pengadaan-keuangan',
    preview: 'blueprint',
    previewKind: 'bars',
    previewData: {
      title: t('Tender kemasan · 4 supplier', 'Packaging tender · 4 suppliers'),
      chip: t('Termurah aman', 'Cheapest safe'),
      headline: 'Rp1,29 jt',
      headlineLabel: t('Penawaran termurah aman · 1.000 box', 'Cheapest safe offer · 1,000 boxes'),
      rows: [
        { label: t('Mitra Box', 'Mitra Box'), value: 'Rp1.290.000', tone: 'success', barPct: 100 },
        { label: t('Sinar Kemas', 'Sinar Kemas'), value: 'Rp1.340.000', tone: 'neutral', barPct: 88 },
        { label: t('Harga pasar wajar', 'Fair market price'), value: 'Rp1,35 jt', tone: 'warn', barPct: 82 },
      ],
      footnote: t('Sudah termasuk ongkir & pajak', 'Shipping & tax included'),
    },
    title: t('Cek harga pasar & bandingkan tender supplier', 'Check market prices & compare supplier tenders'),
    summary: t(
      'Bandingkan penawaran tender dengan harga pasar wajar termasuk ongkir dan pajak, lalu tandai penawaran termurah yang aman untuk ACC pengadaan.',
      'Compare tender offers with fair market prices including shipping and tax, then flag the cheapest safe offer for procurement approval.',
    ),
    tags: t('Tender · Harga pasar · ACC', 'Tenders · Market prices · Approval'),
    sampleInput: t(
      'RFQ 1.000 box makanan: Mitra Box Rp1.290.000, Sinar Kemas Rp1.340.000, Pack Nusantara Rp1.410.000, Dua Jaya Rp1.520.000.\nSemua harga sudah termasuk ongkir dan pajak.\nHarga pasar wajar box sejenis: ±Rp1.350.000 per 1.000 pcs.',
      'RFQ for 1,000 food boxes: Mitra Box Rp1,290,000, Sinar Kemas Rp1,340,000, Pack Nusantara Rp1,410,000, Dua Jaya Rp1,520,000.\nAll prices include shipping and tax.\nFair market price for similar boxes: ±Rp1,350,000 per 1,000 pcs.',
    ),
    steps: [
      {
        title: t('Normalisasi semua penawaran', 'Normalise every offer'),
        text: t('Samakan satuan, ongkir, pajak, dan syarat bayar agar bisa dibandingkan.', 'Align units, shipping, tax, and payment terms so offers are comparable.'),
      },
      {
        title: t('Bandingkan dengan harga pasar', 'Compare with market prices'),
        text: t('Tandai penawaran di atas pasar dan yang janggal terlalu murah.', 'Flag offers above market and any suspiciously cheap ones.'),
      },
      {
        title: t('Susun rekomendasi tender', 'Draft a tender recommendation'),
        text: t('Siapkan pilihan termurah yang aman beserta alasannya untuk ACC.', 'Prepare the cheapest safe pick with reasons for approval.'),
      },
    ],
    sampleOutput: t(
      'Rekomendasi draf: Mitra Box Rp1.290.000 (di bawah pasar 4%, syarat bayar 30 hari). Dua Jaya di atas pasar 13% — perlu pertanyaan. Metrik: 4 penawaran, hemat ±Rp60rb dari pasar.',
      'Draft recommendation: Mitra Box Rp1,290,000 (4% below market, 30-day terms). Dua Jaya is 13% above market — needs a query. Metrics: 4 offers, saved ±Rp60k vs market.',
    ),
    approvalGate: t(
      'Tim pengadaan menyetujui pemenang tender dan alasan pemilihannya sebelum PO diterbitkan ke supplier.',
      'Procurement approves the tender winner and rationale before a PO is issued to the supplier.',
    ),
    kuonPrompt: t(
      'Tolong buat alur cek harga pasar & bandingkan tender supplier: normalisasi ongkir dan pajak, bandingkan dengan pasar, lalu siapkan rekomendasi untuk ACC pengadaan.',
      'Build a market-price & tender comparison flow: normalise shipping and tax, compare with the market, and draft a recommendation for procurement approval.',
    ),
    relatedIds: ['evaluasi-rfq', 'purchase-request', 'pengadaan-restoran'],
  },
  {
    id: 'pengingat-piutang-ar',
    kind: 'blueprint',
    category: 'pengadaan-keuangan',
    preview: 'blueprint',
    previewKind: 'timeline',
    previewData: {
      title: t('Piutang · 18 pelanggan', 'Receivables · 18 customers'),
      chip: t('7 jatuh tempo', '7 due'),
      headline: 'Rp218 jt',
      headlineLabel: t('Total piutang belum tertagih · Mei', 'Total outstanding receivables · May'),
      rows: [
        { label: t('Jatuh tempo < 7 hari', 'Due in < 7 days'), value: 'Rp64 jt · 5 cust', tone: 'warn' },
        { label: t('Lewat > 30 hari', 'Overdue > 30 days'), value: 'Rp41 jt · 3 cust', tone: 'danger' },
        { label: t('Rencana penagihan minggu ini', 'This week\u2019s collection plan'), value: '9 draf', tone: 'neutral' },
      ],
      footnote: t('2 pelanggan minta perpanjangan tempo', '2 customers asked for extended terms'),
    },
    title: t('Ingatkan piutang jatuh tempo bertahap', 'Staged reminders for due receivables'),
    summary: t(
      'Susun daftar piutang per tingkat jatuh tempo, siapkan pengingat sopan bertahap untuk tiap pelanggan, lalu staf keuangan yang mengirim setelah ACC.',
      'List receivables by due-date stage, draft polite staged reminders for each customer, then finance staff send them after approval.',
    ),
    tags: t('Piutang · Penagihan · ACC', 'Receivables · Collection · Approval'),
    sampleInput: t(
      'Piutang Mei: total Rp218 jt dari 18 pelanggan.\nJatuh tempo < 7 hari: Rp64 jt (5 pelanggan). Lewat > 30 hari: Rp41 jt (3 pelanggan).\n2 pelanggan sudah minta perpanjangan tempo lewat email.',
      'May receivables: Rp218m total from 18 customers.\nDue in < 7 days: Rp64m (5 customers). Overdue > 30 days: Rp41m (3 customers).\n2 customers have emailed asking for extended terms.',
    ),
    steps: [
      {
        title: t('Kelompokkan piutang per tahap', 'Group receivables by stage'),
        text: t('Urutkan dari belum jatuh tempo sampai lewat 30 hari beserta nilainya.', 'Order from not-yet-due to over-30-days with amounts.'),
      },
      {
        title: t('Siapkan pengingat bertahap', 'Draft staged reminders'),
        text: t('Nada pengingat disesuaikan: ramah sebelum jatuh tempo, tegas setelah lewat.', 'Match reminder tone: friendly before due, firmer after.'),
      },
      {
        title: t('Daftar ACC & perpanjangan', 'Approval & extension list'),
        text: t('Tandai pelanggan yang minta perpanjangan untuk diputuskan terpisah.', 'Flag customers asking for extensions for a separate decision.'),
      },
    ],
    sampleOutput: t(
      'Draf siap: 9 pengingat bertahap (5 ramah, 4 tegas) dan 2 usul perpanjangan tempo menunggu ACC. Metrik: Rp218 jt terpetakan, Rp41 jt prioritas penagihan.',
      'Drafts ready: 9 staged reminders (5 friendly, 4 firmer) and 2 extension proposals awaiting approval. Metrics: Rp218m mapped, Rp41m collection priority.',
    ),
    approvalGate: t(
      'Staf keuangan menyetujui isi dan penerima tiap pengingat sebelum pesan dikirim ke pelanggan.',
      'Finance staff approve every reminder\u2019s wording and recipient before any message is sent to a customer.',
    ),
    kuonPrompt: t(
      'Tolong buat alur pengingat piutang bertahap: kelompokkan piutang per jatuh tempo, siapkan draf pengingat sopan, lalu berhenti untuk ACC staf keuangan.',
      'Build a staged receivables reminder flow: group receivables by due date, draft polite reminders, then stop for finance staff approval.',
    ),
    relatedIds: ['budget-control', 'tutup-buku-gl'],
  },
  {
    id: 'mutasi-bank-qris-edc',
    kind: 'blueprint',
    category: 'pengadaan-keuangan',
    preview: 'blueprint',
    previewKind: 'table',
    previewData: {
      title: t('Mutasi bank · 1–7 Mei', 'Bank mutations · 1–7 May'),
      chip: t('4 belum cocok', '4 unmatched'),
      headline: 'Rp96,4 jt',
      headlineLabel: t('Settlement QRIS+EDC seminggu · 4 outlet', 'QRIS+EDC settlements in a week · 4 outlets'),
      rows: [
        { label: t('QRIS masuk', 'QRIS in'), value: 'Rp61,2 jt', tone: 'success', barPct: 64 },
        { label: t('EDC masuk', 'EDC in'), value: 'Rp35,2 jt', tone: 'success', barPct: 36 },
        { label: t('Belum ada padanan', 'No matching entry'), value: 'Rp1,8 jt', tone: 'warn', barPct: 12 },
      ],
      footnote: t('1 settlement tertunda 2 hari dari bank', '1 settlement delayed 2 days by the bank'),
    },
    title: t('Cocokkan mutasi bank dengan settlement QRIS & EDC', 'Match bank mutations vs QRIS & EDC settlements'),
    summary: t(
      'Pasangkan mutasi rekening dengan settlement QRIS dan EDC tiap outlet, tandai yang belum ada padanan, lalu siapkan jurnal penerimaan untuk ACC.',
      'Pair account mutations with QRIS and EDC settlements per outlet, flag unmatched entries, then draft receipt journals for approval.',
    ),
    tags: t('Mutasi bank · QRIS/EDC · ACC', 'Bank mutations · QRIS/EDC · Approval'),
    sampleInput: t(
      'Mutasi masuk 1–7 Mei: Rp96,4 jt total.\nSettlement QRIS Rp61,2 jt, EDC Rp35,2 jt (4 outlet).\nAda 4 baris mutasi Rp1,8 jt tanpa padanan settlement; 1 settlement EDC tertunda 2 hari.',
      'Incoming mutations 1–7 May: Rp96.4m total.\nQRIS settlements Rp61.2m, EDC Rp35.2m (4 outlets).\n4 mutation lines worth Rp1.8m have no settlement match; 1 EDC settlement delayed 2 days.',
    ),
    steps: [
      {
        title: t('Pasangkan mutasi dengan settlement', 'Pair mutations with settlements'),
        text: t('Cocokkan nilai dan tanggal mutasi dengan batch QRIS/EDC per outlet.', 'Match mutation amounts and dates with QRIS/EDC batches per outlet.'),
      },
      {
        title: t('Tandai yang belum ada padanan', 'Flag unmatched entries'),
        text: t('Pisahkan keterlambatan bank dari selisih yang perlu ditanya.', 'Separate bank delays from gaps that need querying.'),
      },
      {
        title: t('Siapkan jurnal penerimaan draf', 'Draft receipt journals'),
        text: t('Susun jurnal per outlet yang menunggu ACC keuangan.', 'Prepare per-outlet journals that wait for finance approval.'),
      },
    ],
    sampleOutput: t(
      'Hasil draf: Rp94,6 jt cocok, Rp1,8 jt (4 baris) menunggu konfirmasi bank, 1 settlement tertunda terkonfirmasi jadwalnya. Metrik: 96% cocok otomatis.',
      'Draft result: Rp94.6m matched, Rp1.8m (4 lines) awaiting bank confirmation, 1 delayed settlement\u2019s timing confirmed. Metrics: 96% auto-matched.',
    ),
    approvalGate: t(
      'Staf keuangan menyetujui jurnal penerimaan dan daftar pertanyaan ke bank sebelum posting.',
      'Finance staff approve receipt journals and bank query list before posting.',
    ),
    kuonPrompt: t(
      'Tolong buat alur pencocokan mutasi bank vs settlement QRIS/EDC: pasangkan per outlet, tandai yang belum cocok, lalu siapkan jurnal draf untuk ACC keuangan.',
      'Build a bank-mutation vs QRIS/EDC settlement matching flow: pair per outlet, flag unmatched entries, and draft journals for finance approval.',
    ),
    relatedIds: ['sales-pos', 'tutup-buku-gl', 'budget-control'],
  },
  {
    id: 'cek-faktur-pajak',
    kind: 'blueprint',
    category: 'pengadaan-keuangan',
    preview: 'blueprint',
    previewKind: 'checklist',
    previewData: {
      title: t('e-Faktur · April', 'e-Faktur · April'),
      chip: t('3 perlu tindak', '3 need action'),
      headline: '128',
      headlineLabel: t('Faktur diperiksa · April', 'Invoices checked · April'),
      rows: [
        { label: t('NPWP tidak cocok', 'NPWP mismatch'), value: '2 faktur', tone: 'danger' },
        { label: t('PPh 23 belum dipotong', 'PPh 23 not withheld'), value: '1 faktur', tone: 'warn' },
        { label: t('Lolos & siap lapor', 'Clear & ready to file'), value: '125 faktur', tone: 'success' },
      ],
      footnote: t('Masa pajak April ditutup akhir minggu', 'April tax period closes end of week'),
    },
    title: t('Periksa faktur pajak e-Faktur & PPh 23', 'Check e-Faktur tax invoices & PPh 23'),
    summary: t(
      'Periksa kesesuaian NPWP, nilai pajak, dan pemotongan PPh 23 pada faktur pemasok, lalu tandai yang harus dibetulkan sebelum lapor pajak.',
      'Check NPWP match, tax amounts, and PPh 23 withholding on supplier invoices, then flag items to fix before filing.',
    ),
    tags: t('e-Faktur · PPh 23 · ACC pajak', 'e-Faktur · PPh 23 · Tax approval'),
    sampleInput: t(
      'Faktur pajak April: 128 faktur dari 34 pemasok.\n2 faktur NPWP-nya tidak cocok dengan master pemasok.\n1 faktur jasa Rp85 jt belum ada bukti potong PPh 23.',
      'April tax invoices: 128 invoices from 34 suppliers.\n2 invoices have NPWPs that do not match the supplier master.\n1 service invoice of Rp85m lacks PPh 23 withholding proof.',
    ),
    steps: [
      {
        title: t('Periksa identitas & nilai faktur', 'Check invoice identity & amounts'),
        text: t('Cocokkan NPWP, nama, dan dasar kena pajak dengan data pemasok.', 'Match NPWP, name, and taxable base against supplier records.'),
      },
      {
        title: t('Periksa potongan PPh 23', 'Check PPh 23 withholding'),
        text: t('Tandai faktur jasa yang wajib dipotong tapi bukti potongnya belum ada.', 'Flag service invoices that must be withheld but lack proof.'),
      },
      {
        title: t('Susun daftar koreksi pajak', 'List tax corrections'),
        text: t('Siapkan daftar faktur bermasalah dan langkah koreksinya untuk ACC.', 'Prepare the problem-invoice list and correction steps for approval.'),
      },
    ],
    sampleOutput: t(
      'Hasil draf: 125 faktur siap lapor, 2 NPWP perlu dikonfirmasi ke pemasok, 1 bukti potong PPh 23 diminta. Metrik: 128 diperiksa, 3 tindakan.',
      'Draft result: 125 invoices ready to file, 2 NPWPs to confirm with suppliers, 1 PPh 23 proof requested. Metrics: 128 checked, 3 actions.',
    ),
    approvalGate: t(
      'Staf pajak menyetujui daftar koreksi dan surat permintaan bukti potong sebelum lapor SPT.',
      'Tax staff approve corrections and withholding-proof requests before filing the return.',
    ),
    kuonPrompt: t(
      'Tolong buat alur pengecekan e-Faktur & PPh 23: periksa NPWP dan potongan pajak tiap faktur, tandai yang harus dikoreksi, lalu siapkan daftar untuk ACC staf pajak.',
      'Build an e-Faktur & PPh 23 checking flow: verify NPWP and withholding on every invoice, flag corrections, and list them for tax staff approval.',
    ),
    relatedIds: ['pengadaan-restoran', 'tutup-buku-gl'],
  },
  {
    id: 'ringkasan-arus-kas-owner',
    kind: 'blueprint',
    category: 'pengadaan-keuangan',
    preview: 'blueprint',
    previewKind: 'metric',
    previewData: {
      title: t('Arus kas · minggu ini', 'Cash flow · this week'),
      chip: t('Saldo cukup', 'Balance OK'),
      headline: '+Rp42 jt',
      headlineLabel: t('Arus kas bersih minggu ini · 4 outlet', 'Net cash flow this week · 4 outlets'),
      rows: [
        { label: t('Kas masuk terbesar', 'Largest inflow'), value: 'Rp310 jt', tone: 'success', barPct: 72 },
        { label: t('Bayar supplier Jumat', 'Supplier payment Friday'), value: 'Rp186 jt', tone: 'warn', barPct: 48 },
        { label: t('Saldo akhir draf', 'Draft ending balance'), value: 'Rp264 jt', tone: 'neutral' },
      ],
      footnote: t('Gaji akhir bulan butuh Rp210 jt', 'Month-end payroll needs Rp210m'),
    },
    title: t('Ringkas arus kas mingguan untuk owner', 'Weekly cash-flow summary for owners'),
    summary: t(
      'Susun arus kas masuk dan keluar seminggu dari mutasi dan jadwal bayar, lalu sajikan ringkasan satu halaman untuk owner sebelum keputusan besar.',
      'Assemble a week of inflows and outflows from mutations and payment schedules, then present a one-page summary for the owner before big decisions.',
    ),
    tags: t('Arus kas · Owner · ACC baca', 'Cash flow · Owner · Read & approve'),
    sampleInput: t(
      'Mutasi minggu ini: masuk Rp310 jt (QRIS, EDC, transfer pelanggan).\nKeluar terjadwal: supplier Rp186 jt Jumat, sewa Rp45 jt, listrik Rp12 jt.\nAkhir bulan: gaji Rp210 jt. Saldo awal minggu Rp228 jt.',
      'This week\u2019s mutations: Rp310m in (QRIS, EDC, customer transfers).\nScheduled outflows: suppliers Rp186m Friday, rent Rp45m, utilities Rp12m.\nMonth-end: payroll Rp210m. Opening balance Rp228m.',
    ),
    steps: [
      {
        title: t('Kumpulkan masuk & keluar terjadwal', 'Gather inflows & scheduled outflows'),
        text: t('Ambil mutasi minggu ini dan jadwal bayar yang jatuh pada minggu yang sama.', 'Take this week\u2019s mutations and payments scheduled for the same week.'),
      },
      {
        title: t('Sorot pos besar & tanggal kritis', 'Highlight big items & critical dates'),
        text: t('Tandai hari saldo terendah dan kewajiban besar terdekat.', 'Flag the lowest-balance day and the nearest large obligation.'),
      },
      {
        title: t('Susun ringkasan satu halaman', 'Write a one-page summary'),
        text: t('Sajikan saldo awal, masuk, keluar, dan saldo akhir dalam format pendek.', 'Present opening, inflows, outflows, and closing balances briefly.'),
      },
    ],
    sampleOutput: t(
      'Ringkasan draf: saldo akhir Rp264 jt, titik terendah Rp78 jt pada hari gajian sebelum transfer masuk. Metrik: 3 pos keluar besar, 1 tanggal kritis ditandai.',
      'Draft summary: closing balance Rp264m, lowest point Rp78m on payday before inbound transfers. Metrics: 3 large outflows, 1 critical date flagged.',
    ),
    approvalGate: t(
      'Owner membaca dan menyetujui ringkasan (atau meminta penyesuaian) sebelum ada pembayaran besar dijadwalkan ulang.',
      'The owner reads and approves the summary (or asks for adjustments) before any large payment is rescheduled.',
    ),
    kuonPrompt: t(
      'Tolong buat alur ringkasan arus kas mingguan untuk owner: gabungkan mutasi dan jadwal bayar, tandai tanggal kritis, lalu siapkan ringkasan satu halaman untuk ACC owner.',
      'Build a weekly cash-flow summary for owners: combine mutations and payment schedules, flag critical dates, and draft a one-page summary for owner approval.',
    ),
    relatedIds: ['budget-control', 'mutasi-bank-qris-edc', 'pengingat-piutang-ar'],
  },
  {
    id: 'audit-reimburse-dinas',
    kind: 'blueprint',
    category: 'pengadaan-keuangan',
    preview: 'blueprint',
    previewKind: 'checklist',
    previewData: {
      title: t('Reimburse · Mei', 'Reimbursements · May'),
      chip: t('4 perlu koreksi', '4 to correct'),
      headline: '63',
      headlineLabel: t('Klaim reimburse diperiksa · Mei', 'Reimbursement claims checked · May'),
      rows: [
        { label: t('Tanpa bukti', 'Missing receipts'), value: '3 klaim', tone: 'danger' },
        { label: t('Di atas plafon dinas', 'Above travel cap'), value: '1 klaim', tone: 'warn' },
        { label: t('Lolos & siap bayar', 'Clear & ready to pay'), value: '59 klaim', tone: 'success' },
      ],
      footnote: t('Total klaim Mei Rp38,6 jt', 'May claims total Rp38.6m'),
    },
    title: t('Audit klaim reimburse & perjalanan dinas', 'Audit reimbursement & business-trip claims'),
    summary: t(
      'Periksa bukti, plafon, dan kesesuaian klaim reimburse serta dinas dengan kebijakan, lalu tandai yang harus dikembalikan sebelum dibayar.',
      'Check receipts, caps, and policy fit for reimbursement and trip claims, then flag items to return before payout.',
    ),
    tags: t('Reimburse · Dinas · ACC bayar', 'Reimbursements · Trips · Pay approval'),
    sampleInput: t(
      'Klaim Mei: 63 klaim, total Rp38,6 jt.\n3 klaim tanpa bukti belanja. 1 klaim hotel Rp1,9 jt (plafon Rp1,2 jt/malam).\nKebijakan: bukti wajib untuk klaim > Rp100rb.',
      'May claims: 63 claims, Rp38.6m total.\n3 claims have no receipts. 1 hotel claim Rp1.9m (cap Rp1.2m/night).\nPolicy: receipts mandatory for claims over Rp100k.',
    ),
    steps: [
      {
        title: t('Periksa bukti tiap klaim', 'Check receipts on every claim'),
        text: t('Pastikan ada bukti belanja untuk klaim di atas ambang kebijakan.', 'Ensure receipts exist for claims above the policy threshold.'),
      },
      {
        title: t('Bandingkan dengan plafon kebijakan', 'Compare against policy caps'),
        text: t('Tandai klaim yang melebihi plafon hotel atau uang harian dinas.', 'Flag claims exceeding hotel or daily-allowance caps.'),
      },
      {
        title: t('Susun daftar bayar & kembalikan', 'List pay vs return items'),
        text: t('Pisahkan klaim siap bayar dari yang perlu dilengkapi dulu.', 'Separate payable claims from those needing completion first.'),
      },
    ],
    sampleOutput: t(
      'Hasil draf: 59 klaim siap bayar Rp35,1 jt, 3 diminta bukti, 1 selisih plafon Rp700rb dikoreksi. Metrik: 63 diperiksa, 4 tindakan.',
      'Draft result: 59 claims payable Rp35.1m, 3 asked for receipts, 1 cap excess Rp700k corrected. Metrics: 63 checked, 4 actions.',
    ),
    approvalGate: t(
      'HRD/keuangan menyetujui daftar bayar dan permintaan bukti sebelum transfer reimburse dilakukan.',
      'HR/finance approve the payable list and receipt requests before reimbursement transfers are made.',
    ),
    kuonPrompt: t(
      'Tolong buat alur audit klaim reimburse & dinas: periksa bukti dan plafon tiap klaim, pisahkan siap bayar vs perlu dilengkapi, lalu siapkan daftar untuk ACC keuangan.',
      'Build a reimbursement & trip-claim audit flow: check receipts and caps per claim, separate payable from incomplete, and list them for finance approval.',
    ),
    relatedIds: ['pengadaan-restoran', 'cek-faktur-pajak', 'tutup-buku-gl'],
  },
  // ── Pelayanan & SDM ────────────────────────────────────────────────
  {
    id: 'skrining-cv-wawancara',
    kind: 'blueprint',
    category: 'pelayanan-sdm',
    preview: 'blueprint',
    previewKind: 'rows',
    previewData: {
      title: t('Lowongan kasir · 42 CV', 'Cashier vacancy · 42 CVs'),
      chip: t('8 kandidat cocok', '8 matching'),
      headline: '42 CV',
      headlineLabel: t('Lamaran masuk lowongan kasir', 'Applications for the cashier vacancy'),
      rows: [
        { label: t('Sesuai syarat wajib', 'Meet mandatory requirements'), value: '11 orang', tone: 'success' },
        { label: t('Siap wawancara', 'Ready to interview'), value: '8 orang', tone: 'neutral' },
        { label: t('Slot wawancara kosong', 'Open interview slots'), value: 'Rabu 3 slot', tone: 'warn' },
      ],
      footnote: t('2 kandidat belum tentu domisili', '2 candidates\u2019 location unconfirmed'),
    },
    title: t('Skrining CV & jadwalkan wawancara kandidat', 'Screen CVs & schedule candidate interviews'),
    summary: t(
      'Periksa CV terhadap syarat wajib lowongan, urutkan kandidat yang paling cocok, lalu usulkan jadwal wawancara untuk ACC rekruter.',
      'Check CVs against mandatory vacancy requirements, rank the best fits, then propose interview times for recruiter approval.',
    ),
    tags: t('Skrining CV · Wawancara · ACC', 'CV screening · Interviews · Approval'),
    sampleInput: t(
      'Lowongan kasir: minimal SMA, pengalaman kasir 1 tahun, domisili Jakarta Selatan, bersedia shift malam.\n42 CV masuk. Slot wawancara kosong: Rabu 10.00, 13.00, 15.00.',
      'Cashier vacancy: min. high-school diploma, 1 year cashier experience, domiciled in South Jakarta, willing to work night shifts.\n42 CVs received. Open interview slots: Wed 10:00, 13:00, 15:00.',
    ),
    steps: [
      {
        title: t('Periksa syarat wajib tiap CV', 'Check mandatory requirements per CV'),
        text: t('Tandai CV yang gagal syarat wajib tanpa membaca kesan umum.', 'Flag CVs failing mandatory requirements before general impressions.'),
      },
      {
        title: t('Urutkan kandidat paling cocok', 'Rank the best-matching candidates'),
        text: t('Susun daftar pendek berdasarkan pengalaman dan kecocokan jadwal.', 'Shortlist by experience and shift-time fit.'),
      },
      {
        title: t('Usulkan jadwal wawancara', 'Propose interview times'),
        text: t('Pasangkan kandidat teratas dengan slot kosong untuk ACC rekruter.', 'Match top candidates with open slots for recruiter approval.'),
      },
    ],
    sampleOutput: t(
      'Draf daftar pendek: 11 CV lolos syarat wajib, 8 diusulkan wawancara Rabu. Metrik: 42 diperiksa, 8 kandidat, 3 slot terpakai dari usulan.',
      'Shortlist draft: 11 CVs pass mandatory checks, 8 proposed for Wednesday interviews. Metrics: 42 checked, 8 candidates, 3 slots proposed.',
    ),
    approvalGate: t(
      'Rekruter menyetujui daftar pendek dan jadwal sebelum undangan wawancara dikirim ke kandidat.',
      'The recruiter approves the shortlist and schedule before interview invitations are sent to candidates.',
    ),
    kuonPrompt: t(
      'Tolong buat alur skrining CV & jadwal wawancara: periksa syarat wajib 42 CV, urutkan yang cocok, lalu usulkan jadwal wawancara untuk ACC rekruter.',
      'Build a CV screening & interview scheduling flow: check mandatory requirements across 42 CVs, rank fits, and propose interview times for recruiter approval.',
    ),
    relatedIds: ['tanya-sdm', 'jadwal-shift-lembur'],
  },
  {
    id: 'rekap-absensi-cuti',
    kind: 'blueprint',
    category: 'pelayanan-sdm',
    preview: 'blueprint',
    previewKind: 'table',
    previewData: {
      title: t('Absensi · minggu ini', 'Attendance · this week'),
      chip: t('6 perlu cek', '6 to check'),
      headline: '184',
      headlineLabel: t('Staf dengan absensi tercatat minggu ini', 'Staff with attendance recorded this week'),
      rows: [
        { label: t('Cuti & izin disetujui', 'Approved leave & permits'), value: '14 orang', tone: 'success' },
        { label: t('Tanpa keterangan', 'Unexplained absence'), value: '3 orang', tone: 'danger' },
        { label: t('Terlambat > 15 mnt', 'Late > 15 min'), value: '12×', tone: 'warn' },
      ],
      footnote: t('3 staf belum tap-in 2 hari berturut', '3 staff missed tap-in 2 days running'),
    },
    title: t('Rekap absensi, cuti & izin harian', 'Daily attendance, leave & permit recap'),
    summary: t(
      'Rangkum kehadiran, cuti, dan izin harian dari mesin absen dan pengajuan staf, lalu tandai yang tanpa keterangan untuk dicek atasan.',
      'Summarise daily presence, leave, and permits from the attendance machine and staff requests, then flag unexplained items for managers to check.',
    ),
    tags: t('Absensi · Cuti/izin · ACC', 'Attendance · Leave · Approval'),
    sampleInput: t(
      'Minggu ini: 184 staf tercatat hadir dari 196 staf aktif.\nCuti/izin disetujui 14 orang. Tanpa keterangan 3 orang (2 hari).\nTerlambat > 15 menit tercatat 12 kali di 5 orang.',
      'This week: 184 of 196 active staff recorded present.\nApproved leave/permits: 14 people. Unexplained absence: 3 people (2 days).\nLate > 15 minutes recorded 12 times across 5 people.',
    ),
    steps: [
      {
        title: t('Pasangkan absen dengan pengajuan', 'Match attendance with requests'),
        text: t('Cocokkan tap-in harian dengan cuti dan izin yang sudah disetujui.', 'Match daily tap-ins with approved leave and permit requests.'),
      },
      {
        title: t('Tandai yang tanpa keterangan', 'Flag unexplained absences'),
        text: t('Urutkan staf tanpa tap-in dan yang terlambat berulang.', 'List staff with missing tap-ins and repeated lateness.'),
      },
      {
        title: t('Susun rekap untuk atasan', 'Compile the manager recap'),
        text: t('Siapkan ringkasan per unit yang menunggu konfirmasi atasan.', 'Prepare a per-unit summary awaiting manager confirmation.'),
      },
    ],
    sampleOutput: t(
      'Rekap draf: 3 tanpa keterangan perlu dicek, 12 keterlambatan terpusat di 5 orang. Metrik: 184 hadir, 14 cuti/izin, 6 item perlu tindak lanjut.',
      'Draft recap: 3 unexplained to check, 12 late arrivals concentrated in 5 people. Metrics: 184 present, 14 on leave/permit, 6 follow-ups.',
    ),
    approvalGate: t(
      'Atasan tiap unit menyetujui rekap dan status tanpa keterangan sebelum masuk penilaian kehadiran bulanan.',
      'Each unit manager approves the recap and unexplained statuses before they enter monthly attendance scoring.',
    ),
    kuonPrompt: t(
      'Tolong buat alur rekap absensi, cuti & izin harian: pasangkan tap-in dengan pengajuan, tandai yang tanpa keterangan, lalu siapkan rekap untuk ACC atasan unit.',
      'Build a daily attendance, leave & permit recap flow: match tap-ins with requests, flag unexplained items, and prepare a recap for unit-manager approval.',
    ),
    relatedIds: ['tanya-sdm', 'jadwal-shift-lembur', 'skrining-cv-wawancara'],
  },
  {
    id: 'pengingat-kontrak-pkwt',
    kind: 'blueprint',
    category: 'pelayanan-sdm',
    preview: 'blueprint',
    previewKind: 'timeline',
    previewData: {
      title: t('Kontrak · 90 hari ke depan', 'Contracts · next 90 days'),
      chip: t('9 berakhir', '9 expiring'),
      headline: '9 orang',
      headlineLabel: t('Kontrak berakhir dalam 90 hari', 'Contracts expiring within 90 days'),
      rows: [
        { label: t('Berakhir < 30 hari', 'Expiring < 30 days'), value: '4 orang', tone: 'danger' },
        { label: t('PKWT bulan ke-24', 'PKWT month 24'), value: '2 orang', tone: 'warn' },
        { label: t('Dokumen belum lengkap', 'Incomplete documents'), value: '3 orang', tone: 'neutral' },
      ],
      footnote: t('Keputusan perpanjang H-30 sebelum habis', 'Extension decisions due 30 days prior'),
    },
    title: t('Ingatkan perpanjangan kontrak & PKWT', 'Contract & fixed-term (PKWT) renewal reminders'),
    summary: t(
      'Pantau tanggal berakhir kontrak dan masa PKWT tiap staf, siapkan pengingat bertahap dan daftar dokumennya, lalu HR yang memutuskan perpanjangan.',
      'Watch every staff contract end date and PKWT duration, draft staged reminders and document lists, then HR decides on extensions.',
    ),
    tags: t('Kontrak · PKWT · ACC HR', 'Contracts · PKWT · HR approval'),
    sampleInput: t(
      'Staf aktif 196 orang. Kontrak berakhir < 30 hari: 4 orang. 30–90 hari: 5 orang.\n2 staf PKWT memasuki bulan ke-24. 3 staf dokumen pendukungnya belum lengkap.',
      '196 active staff. Contracts ending < 30 days: 4 people. 30–90 days: 5 people.\n2 PKWT staff entering month 24. 3 staff have incomplete supporting documents.',
    ),
    steps: [
      {
        title: t('Petakan tanggal berakhir kontrak', 'Map contract end dates'),
        text: t('Urutkan kontrak dari yang paling dekat berakhir beserta jenisnya.', 'Order contracts by nearest end date with their type.'),
      },
      {
        title: t('Cek masa PKWT & kelengkapan dokumen', 'Check PKWT duration & documents'),
        text: t('Tandai staf di batas masa PKWT dan yang dokumennya kurang.', 'Flag staff at PKWT limits and those missing documents.'),
      },
      {
        title: t('Susun jadwal pengingat & keputusan', 'Draft reminder & decision schedule'),
        text: t('Siapkan pengingat H-60/H-30 dan daftar usul perpanjangan untuk HR.', 'Prepare H-60/H-30 reminders and an extension proposal list for HR.'),
      },
    ],
    sampleOutput: t(
      'Draf siap: 9 kontrak terpetakan (4 mendesak), 2 perlu keputusan status PKWT, 3 dokumen dikejar. Metrik: pengingat H-60 untuk 9 orang, H-30 untuk 4 orang.',
      'Draft ready: 9 contracts mapped (4 urgent), 2 need PKWT status decisions, 3 document chases. Metrics: H-60 reminders for 9, H-30 for 4.',
    ),
    approvalGate: t(
      'HR menyetujui usul perpanjang/tidak dan isi pengingat sebelum surat atau pesan dikirim ke staf dan atasan.',
      'HR approves extend/not proposals and reminder wording before letters or messages go to staff and managers.',
    ),
    kuonPrompt: t(
      'Tolong buat alur pengingat kontrak & PKWT: petakan tanggal berakhir 90 hari ke depan, cek dokumen, lalu siapkan jadwal pengingat untuk ACC HR.',
      'Build a contract & PKWT reminder flow: map end dates over the next 90 days, check documents, and draft a reminder schedule for HR approval.',
    ),
    relatedIds: ['tanya-sdm', 'rekap-absensi-cuti', 'skrining-cv-wawancara'],
  },
  {
    id: 'faq-cs-produk-stok',
    kind: 'blueprint',
    category: 'pelayanan-sdm',
    preview: 'blueprint',
    previewKind: 'checklist',
    previewData: {
      title: t('Chat CS · hari ini', 'Support chats · today'),
      chip: t('Draf · ACC', 'Draft · approval'),
      headline: '38',
      headlineLabel: t('Pertanyaan FAQ hari ini · produk & stok', 'FAQ questions today · products & stock'),
      rows: [
        { label: t('Stok habis ditanyakan', 'Out-of-stock asked'), value: '9×', tone: 'warn' },
        { label: t('Dijawab dari katalog', 'Answered from catalog'), value: '31 draf', tone: 'success' },
        { label: t('Belum ada di katalog', 'Not in catalog'), value: '7 item', tone: 'danger' },
      ],
      footnote: t('Tidak ada balasan terkirim tanpa ACC CS', 'No reply sent without support approval'),
    },
    title: t('Jawab FAQ produk & stok untuk CS', 'Draft product & stock FAQ answers for support'),
    summary: t(
      'Jawab pertanyaan produk dan stok dari katalog terkini, tandai item yang tidak ada di katalog, lalu CS memeriksa setiap draf sebelum dikirim.',
      'Answer product and stock questions from the current catalog, flag items missing from it, then support checks every draft before sending.',
    ),
    tags: t('FAQ CS · Katalog · ACC kirim', 'Support FAQ · Catalog · Send approval'),
    sampleInput: t(
      'Chat pelanggan hari ini (38): "Ayam fillet masih ada?", "Bisa pesan 40 kotak Jumat?", "Ada sambal botolan?"\nKatalog: ayam fillet tersedia, sambal botolan tidak ada di katalog.\nStok dapur Jumat: kapasitas tersisa 25 slot.',
      'Today\u2019s customer chats (38): "Is chicken fillet available?", "Can I order 40 boxes for Friday?", "Do you sell bottled sambal?"\nCatalog: chicken fillet available, bottled sambal not in catalog.\nFriday kitchen stock: 25 slots remaining.',
    ),
    steps: [
      {
        title: t('Cocokkan pertanyaan dengan katalog', 'Match questions to the catalog'),
        text: t('Periksa produk, harga, dan stok terkini untuk tiap pertanyaan.', 'Check current products, prices, and stock for each question.'),
      },
      {
        title: t('Tandai yang tidak ada di katalog', 'Flag items not in the catalog'),
        text: t('Pisahkan pertanyaan yang jawabannya belum terdokumentasi.', 'Separate questions whose answers are not documented yet.'),
      },
      {
        title: t('Susun draf balasan CS', 'Draft support replies'),
        text: t('Siapkan balasan singkat yang menunggu ACC CS sebelum terkirim.', 'Prepare short replies that wait for support approval before sending.'),
      },
    ],
    sampleOutput: t(
      'Draf siap: 31 balasan dari katalog, 7 item ditandai belum ada (termasuk sambal botolan). Metrik: 38 pertanyaan, akurasi katalog 82%.',
      'Drafts ready: 31 catalog-based replies, 7 items flagged undocumented (incl. bottled sambal). Metrics: 38 questions, 82% catalog coverage.',
    ),
    approvalGate: t(
      'CS memeriksa dan menyetujui tiap balasan sebelum pesan dikirim; item di luar katalog ditanya dulu ke pemilik katalog.',
      'Support checks and approves every reply before sending; off-catalog items are queried with the catalog owner first.',
    ),
    kuonPrompt: t(
      'Tolong buat alur jawaban FAQ produk & stok untuk CS: jawab dari katalog terkini, tandai item di luar katalog, lalu siapkan draf balasan untuk ACC CS.',
      'Build a product & stock FAQ draft flow for support: answer from the current catalog, flag off-catalog items, and draft replies for support approval.',
    ),
    relatedIds: ['keluhan-toko-online', 'chat-katering'],
  },
  {
    id: 'jadwal-teknisi-servis',
    kind: 'blueprint',
    category: 'pelayanan-sdm',
    preview: 'blueprint',
    previewKind: 'timeline',
    previewData: {
      title: t('Servis lapangan · minggu ini', 'Field service · this week'),
      chip: t('12 tugas', '12 jobs'),
      headline: '12 tugas',
      headlineLabel: t('Kunjungan servis minggu ini · 3 teknisi', 'Service visits this week · 3 technicians'),
      rows: [
        { label: t('Servis berkala jatuh tempo', 'Scheduled maintenance due'), value: '5 unit', tone: 'warn' },
        { label: t('Perbaikan mendesak', 'Urgent repairs'), value: '2 unit', tone: 'danger' },
        { label: t('Teknisi terdekat per zona', 'Nearest technician per zone'), value: '3 zona', tone: 'success' },
      ],
      footnote: t('1 kunjungan butuh suku cadang khusus', '1 visit needs a special spare part'),
    },
    title: t('Jadwalkan teknisi lapangan & servis berkala', 'Schedule field technicians & periodic service'),
    summary: t(
      'Pasangkan tugas servis berkala dan perbaikan dengan teknisi terdekat per zona, tandai yang butuh suku cadang, lalu koordinator menyetujui rute hariannya.',
      'Pair scheduled maintenance and repair jobs with the nearest technician per zone, flag spare-part needs, then the coordinator approves daily routes.',
    ),
    tags: t('Teknisi · Servis berkala · ACC', 'Technicians · Maintenance · Approval'),
    sampleInput: t(
      'Minggu ini: 12 tugas — 5 servis berkala, 5 perbaikan ringan, 2 mendesak.\nTeknisi: A (Jakarta Utara), B (Jakarta Selatan), C (Bekasi). 1 unit butuh kompresor khusus.\nJam kerja teknisi: 08.00–17.00, maks. 4 kunjungan/hari.',
      'This week: 12 jobs — 5 scheduled services, 5 light repairs, 2 urgent.\nTechnicians: A (North Jakarta), B (South Jakarta), C (Bekasi). 1 unit needs a special compressor.\nTechnician hours: 08:00–17:00, max 4 visits/day.',
    ),
    steps: [
      {
        title: t('Kelompokkan tugas per zona & urgensi', 'Group jobs by zone & urgency'),
        text: t('Urutkan tugas mendesak lebih dulu, lalu servis berkala per wilayah.', 'Order urgent jobs first, then scheduled services by area.'),
      },
      {
        title: t('Pasangkan dengan teknisi terdekat', 'Pair with the nearest technician'),
        text: t('Periksa beban harian dan kebutuhan suku cadang tiap tugas.', 'Check daily load and spare-part needs per job.'),
      },
      {
        title: t('Susun rute harian draf', 'Draft daily routes'),
        text: t('Siapkan urutan kunjungan harian untuk ACC koordinator lapangan.', 'Prepare daily visit orders for the field coordinator\u2019s approval.'),
      },
    ],
    sampleOutput: t(
      'Rute draf siap: 12 tugas terbagi 4/4/4 per teknisi, 2 mendesak didahulukan Senin pagi, 1 kompresor diminta dari gudang. Metrik: 3 zona, 0 hari kelebihan beban.',
      'Draft routes ready: 12 jobs split 4/4/4 per technician, 2 urgent first on Monday morning, 1 compressor requested from the warehouse. Metrics: 3 zones, 0 overloaded days.',
    ),
    approvalGate: t(
      'Koordinator lapangan menyetujui rute, penugasan, dan pengambilan suku cadang sebelum teknisi berangkat.',
      'The field coordinator approves routes, assignments, and spare-part pickups before technicians depart.',
    ),
    kuonPrompt: t(
      'Tolong buat alur penjadwalan teknisi lapangan: kelompokkan tugas per zona, pasangkan teknisi terdekat, tandai suku cadang, lalu siapkan rute untuk ACC koordinator.',
      'Build a field-technician scheduling flow: group jobs by zone, pair nearest technicians, flag spare parts, and draft routes for coordinator approval.',
    ),
    relatedIds: ['fixed-assets', 'reservasi-salon'],
  },
  // ── Klinik & Faskes ────────────────────────────────────────────────
  {
    id: 'pengingat-kontrol-dokter',
    kind: 'blueprint',
    category: 'klinik-faskes',
    preview: 'blueprint',
    previewKind: 'timeline',
    previewData: {
      title: t('Kontrol · Kamis–Jumat', 'Follow-ups · Thu–Fri'),
      chip: t('24 pengingat', '24 reminders'),
      headline: '24 pasien',
      headlineLabel: t('Jadwal kontrol Kamis–Jumat minggu ini', 'Follow-up visits Thu–Fri this week'),
      rows: [
        { label: t('Belum konfirmasi hadir', 'Attendance unconfirmed'), value: '7 pasien', tone: 'warn' },
        { label: t('Perlu puasa/lab dulu', 'Need fasting/labs first'), value: '3 pasien', tone: 'danger' },
        { label: t('Slot dokter penuh', 'Doctor slots full'), value: 'Dr. Sari', tone: 'neutral' },
      ],
      footnote: t('Pengingat dikirim staf, bukan otomatis', 'Reminders sent by staff, never automatic'),
    },
    title: t('Ingatkan kontrol & jadwal dokter pasien', 'Remind patients of follow-ups & doctor schedules'),
    summary: t(
      'Susun daftar kontrol pasien dari jadwal dokter minggu ini, siapkan pengingat dan persiapan tiap pasien, lalu staf pendaftaran yang mengirim setelah ACC.',
      'List patient follow-ups from this week\u2019s doctor schedules, draft reminders and per-patient preparations, then registration staff send them after approval.',
    ),
    tags: t('Kontrol pasien · Jadwal dokter · ACC', 'Follow-ups · Schedules · Approval'),
    sampleInput: t(
      'Jadwal kontrol Kamis–Jumat: 24 pasien (Dr. Sari 10, Dr. Budi 8, Dr. Ani 6).\nBelum konfirmasi: 7 pasien. Perlu lab puasa sebelum kontrol: 3 pasien.\nSlot Dr. Sari Kamis sudah penuh.',
      'Thu–Fri follow-ups: 24 patients (Dr. Sari 10, Dr. Budi 8, Dr. Ani 6).\nUnconfirmed: 7 patients. Need fasting labs before visits: 3 patients.\nDr. Sari\u2019s Thursday slots are full.',
    ),
    steps: [
      {
        title: t('Susun daftar kontrol per dokter', 'List follow-ups per doctor'),
        text: t('Kelompokkan pasien menurut dokter dan hari kontrolnya.', 'Group patients by doctor and visit day.'),
      },
      {
        title: t('Siapkan pengingat & persiapan', 'Draft reminders & preparations'),
        text: t('Tulis pengingat per pasien, termasuk lab/puasa bila diminta dokter.', 'Write per-patient reminders, including labs/fasting when the doctor asked.'),
      },
      {
        title: t('Tandai yang belum konfirmasi', 'Flag unconfirmed patients'),
        text: t('Pisahkan pasien yang perlu ditelepon ulang sebelum hari H.', 'Separate patients needing a repeat call before the day.'),
      },
    ],
    sampleOutput: t(
      'Draf siap: 24 pengingat (7 prioritas telepon ulang, 3 berisi instruksi lab puasa). Metrik: 3 dokter, 0 slot ganda dari draf penjadwalan.',
      'Drafts ready: 24 reminders (7 priority re-calls, 3 with fasting-lab instructions). Metrics: 3 doctors, 0 double-bookings in the draft.',
    ),
    approvalGate: t(
      'Staf pendaftaran menyetujui isi pengingat tiap pasien sebelum pesan dikirim; perubahan jadwal dokter selalu dikonfirmasi staf.',
      'Registration staff approve every patient reminder before sending; doctor schedule changes are always confirmed by staff.',
    ),
    kuonPrompt: t(
      'Tolong buat alur pengingat kontrol pasien: susun daftar per dokter, siapkan pengingat dan persiapan lab, lalu berhenti untuk ACC staf pendaftaran.',
      'Build a patient follow-up reminder flow: list visits per doctor, draft reminders and lab preparations, then stop for registration staff approval.',
    ),
    relatedIds: ['reservasi-salon', 'pengingat-piutang-ar'],
  },
  {
    id: 'stok-obat-expiry',
    kind: 'blueprint',
    category: 'klinik-faskes',
    preview: 'blueprint',
    previewKind: 'metric',
    previewData: {
      title: t('Apotek klinik · stok obat', 'Clinic pharmacy · medicine stock'),
      chip: t('6 item kritis', '6 critical'),
      headline: '6 item',
      headlineLabel: t('Obat mendekati kedaluwarsa (< 60 hari)', 'Medicines nearing expiry (< 60 days)'),
      rows: [
        { label: t('Kedaluwarsa < 30 hari', 'Expiring < 30 days'), value: '2 item', tone: 'danger', barPct: 84 },
        { label: t('Stok di bawah batas', 'Below minimum stock'), value: '4 item', tone: 'warn', barPct: 52 },
        { label: t('Nilai berisiko (Rp)', 'Value at risk (Rp)'), value: 'Rp7,4 jt', tone: 'neutral', barPct: 30 },
      ],
      footnote: t('Usul pakai dulu untuk resep yang cocok', 'Prefer using first for matching prescriptions'),
    },
    title: t('Cek stok obat mendekati kedaluwarsa', 'Check medicine stock nearing expiry'),
    summary: t(
      'Periksa tanggal kedaluwarsa dan sisa stok obat apotek, urutkan yang paling berisiko, lalu apoteker memutuskan pemakaian, retur, atau pemusnahan.',
      'Check medicine expiry dates and remaining stock, rank the riskiest items, then the pharmacist decides on use, return, or disposal.',
    ),
    tags: t('Stok obat · Kedaluwarsa · ACC apoteker', 'Medicine stock · Expiry · Pharmacist approval'),
    sampleInput: t(
      'Apotek klinik: 214 item obat tercatat.\nKedaluwarsa < 30 hari: 2 item (Rp2,1 jt). 30–60 hari: 4 item (Rp5,3 jt).\nStok di bawah batas minimum: 4 item resep harian.',
      'Clinic pharmacy: 214 medicine items recorded.\nExpiring < 30 days: 2 items (Rp2.1m). 30–60 days: 4 items (Rp5.3m).\nBelow minimum stock: 4 daily-prescription items.',
    ),
    steps: [
      {
        title: t('Urutkan obat per kedaluwarsa', 'Order medicines by expiry'),
        text: t('Hitung sisa hari dan nilai stok untuk tiap item yang mendekati batas.', 'Compute days left and stock value for items nearing the limit.'),
      },
      {
        title: t('Periksa stok di bawah batas aman', 'Check stock below safe levels'),
        text: t('Tandai obat harian yang sisa stoknya menipis sekaligus.', 'Flag daily medicines whose stock is running thin.'),
      },
      {
        title: t('Susun usul tindak lanjut', 'Draft follow-up proposals'),
        text: t('Usulkan urutan pemakaian, retur ke distributor, atau pemusnahan.', 'Propose usage order, distributor returns, or disposal.'),
      },
    ],
    sampleOutput: t(
      'Draf selesai: 6 item berisiko Rp7,4 jt — 2 item diutamakan pakai minggu ini, 1 retur distributor, 4 item diusulkan pesan ulang. Metrik: 214 item terperiksa.',
      'Draft done: 6 at-risk items worth Rp7.4m — 2 prioritised for use this week, 1 distributor return, 4 reorder proposals. Metrics: 214 items checked.',
    ),
    approvalGate: t(
      'Apoteker menyetujui daftar pakai/retur/musnah dan pesanan ulang sebelum obat dipindahkan atau dimusnahkan.',
      'The pharmacist approves use/return/disposal lists and reorders before any medicine is moved or destroyed.',
    ),
    kuonPrompt: t(
      'Tolong buat alur cek stok obat mendekati kedaluwarsa: urutkan per tanggal kedaluwarsa dan nilai, tandai stok tipis, lalu siapkan usul untuk ACC apoteker.',
      'Build a medicine-expiry watch flow: order by expiry date and value, flag thin stock, and draft proposals for pharmacist approval.',
    ),
    relatedIds: ['purchase-request', 'goods-receipt'],
  },
  {
    id: 'verifikasi-klaim-bpjs',
    kind: 'blueprint',
    category: 'klinik-faskes',
    preview: 'blueprint',
    previewKind: 'checklist',
    previewData: {
      title: t('Klaim BPJS · batch Mei', 'BPJS claims · May batch'),
      chip: t('5 berkas kurang', '5 incomplete'),
      headline: '92 berkas',
      headlineLabel: t('Berkas klaim diperiksa batch Mei', 'Claim files checked in the May batch'),
      rows: [
        { label: t('SEP/resume belum ada', 'Missing SEP/resume'), value: '3 berkas', tone: 'danger' },
        { label: t('Tanda tangan kurang', 'Missing signatures'), value: '2 berkas', tone: 'warn' },
        { label: t('Lolos & siap kirim', 'Clear & ready to send'), value: '87 berkas', tone: 'success' },
      ],
      footnote: t('Batas kirim batch Jumat ini', 'Batch submission deadline this Friday'),
    },
    title: t('Verifikasi berkas klaim BPJS & asuransi sebelum kirim', 'Verify BPJS & insurance claim files before submission'),
    summary: t(
      'Periksa kelengkapan berkas klaim BPJS dan asuransi swasta per pasien, tandai dokumen yang kurang, lalu petugas klaim yang mengirim batch-nya.',
      'Check each patient\u2019s BPJS and private-insurance claim completeness, flag missing documents, then the claim officer submits the batch.',
    ),
    tags: t('Klaim BPJS · Berkas · ACC petugas', 'BPJS claims · Documents · Officer approval'),
    sampleInput: t(
      'Batch Mei: 92 berkas klaim (BPJS 74, asuransi swasta 18).\nKurang SEP/resume medis: 3 berkas. Tanda tangan dokter belum lengkap: 2 berkas.\nBatas kirim: Jumat ini.',
      'May batch: 92 claim files (BPJS 74, private insurance 18).\nMissing SEP/medical resume: 3 files. Incomplete doctor signatures: 2 files.\nSubmission deadline: this Friday.',
    ),
    steps: [
      {
        title: t('Periksa kelengkapan per berkas', 'Check completeness per file'),
        text: t('Cocokkan SEP, resume, resep, dan tanda tangan untuk tiap pasien.', 'Match SEP, resume, prescriptions, and signatures per patient.'),
      },
      {
        title: t('Kelompokkan kekurangan dokumen', 'Group missing documents'),
        text: t('Urutkan berkas menurut dokumen yang kurang agar mudah dikejar.', 'Order files by missing document so chasing is easy.'),
      },
      {
        title: t('Siapkan daftar siap kirim', 'List files ready to submit'),
        text: t('Pisahkan berkas lengkap dari yang menunggu pelengkap untuk ACC.', 'Separate complete files from those awaiting documents for approval.'),
      },
    ],
    sampleOutput: t(
      'Hasil draf: 87 berkas siap kirim, 5 ditahan (3 SEP/resume, 2 tanda tangan). Metrik: 92 diperiksa, nilai batch Rp184 jt.',
      'Draft result: 87 files ready to send, 5 held (3 SEP/resume, 2 signatures). Metrics: 92 checked, batch value Rp184m.',
    ),
    approvalGate: t(
      'Petugas klaim menyetujui daftar kirim dan daftar kekurangan sebelum batch dikirim ke BPJS/asuransi.',
      'The claim officer approves the send list and shortage list before the batch goes to BPJS/insurer.',
    ),
    kuonPrompt: t(
      'Tolong buat alur verifikasi berkas klaim BPJS & asuransi: periksa kelengkapan tiap berkas, tandai yang kurang, lalu siapkan daftar siap kirim untuk ACC petugas klaim.',
      'Build a BPJS & insurance claim verification flow: check every file\u2019s completeness, flag gaps, and list ready-to-send files for claim-officer approval.',
    ),
    relatedIds: ['pengadaan-restoran', 'cek-faktur-pajak'],
  },
  {
    id: 'keluhan-waktu-tunggu-poli',
    kind: 'blueprint',
    category: 'klinik-faskes',
    preview: 'blueprint',
    previewKind: 'bars',
    previewData: {
      title: t('Poli umum · minggu ini', 'General clinic · this week'),
      chip: t('Antre panjang', 'Long queues'),
      headline: '38 mnt',
      headlineLabel: t('Rata-rata waktu tunggu poli umum', 'Average waiting time · general clinic'),
      rows: [
        { label: t('Senin pagi (puncak)', 'Monday morning (peak)'), value: '52 mnt', tone: 'danger', barPct: 92 },
        { label: t('Rabu–Jumat', 'Wed–Fri'), value: '24 mnt', tone: 'warn', barPct: 48 },
        { label: t('Keluhan antre terbanyak', 'Top queue complaint'), value: '11×', tone: 'neutral' },
      ],
      footnote: t('Pasien membatalkan 9 kunjungan minggu ini', 'Patients cancelled 9 visits this week'),
    },
    title: t('Ringkas keluhan & waktu tunggu poliklinik', 'Summarise clinic complaints & waiting times'),
    summary: t(
      'Rangkum keluhan pasien dan waktu tunggu tiap poli per minggu, sorot jam tersibuk yang bermasalah, lalu usulkan perbaikan jadwal untuk ACC manajemen klinik.',
      'Summarise patient complaints and waiting times per clinic weekly, highlight troubled peak hours, then propose schedule fixes for clinic management approval.',
    ),
    tags: t('Waktu tunggu · Keluhan · ACC', 'Waiting times · Complaints · Approval'),
    sampleInput: t(
      'Poli umum minggu ini: rata-rata tunggu 38 menit, Senin pagi 52 menit.\nKeluhan terbanyak: antre lama (11×), jadwal dokter berubah tanpa kabar (4×).\n9 pasien membatalkan kunjungan minggu ini.',
      'General clinic this week: 38-minute average wait, 52 minutes Monday morning.\nTop complaints: long queues (11×), doctor schedule changes without notice (4×).\n9 patients cancelled visits this week.',
    ),
    steps: [
      {
        title: t('Hitung waktu tunggu per poli & jam', 'Compute waits per clinic & hour'),
        text: t('Rata-ratakan waktu tunggu dan temukan jam dengan antrean terpanjang.', 'Average waiting times and find the longest-queue hours.'),
      },
      {
        title: t('Kelompokkan keluhan pasien', 'Group patient complaints'),
        text: t('Urutkan tema keluhan terbanyak beserta jumlahnya.', 'Rank complaint themes by count.'),
      },
      {
        title: t('Susun usul perbaikan jadwal', 'Draft schedule improvements'),
        text: t('Usulkan penambahan loket atau geser jam dokter pada puncak antrean.', 'Propose extra counters or shifted doctor hours at peak queues.'),
      },
    ],
    sampleOutput: t(
      'Rekap draf: Senin pagi terburuk (52 mnt), antre lama 11 keluhan. Usul tambah 1 loket Senin 08.00–11.00 dan kabar jadwal H-1. Metrik: 5 poli, 9 pembatalan.',
      'Draft recap: Monday morning worst (52 min), 11 long-queue complaints. Add 1 counter Mon 08:00–11:00 and day-before schedule notices. Metrics: 5 clinics, 9 cancellations.',
    ),
    approvalGate: t(
      'Manajemen klinik menyetujui perubahan jadwal dokter/loket sebelum diumumkan ke pasien dan staf poli.',
      'Clinic management approves doctor/counter schedule changes before they are announced to patients and clinic staff.',
    ),
    kuonPrompt: t(
      'Tolong buat alur ringkasan keluhan & waktu tunggu poli: hitung tunggu per poli dan jam, kelompokkan keluhan, lalu siapkan usul perbaikan untuk ACC manajemen klinik.',
      'Build a clinic complaint & waiting-time summary flow: compute waits per clinic and hour, group complaints, and draft fixes for clinic management approval.',
    ),
    relatedIds: ['rekap-komplain-ulasan-cabang', 'pengingat-kontrol-dokter'],
  },
  // ── Ritel, Distribusi & Logistik ───────────────────────────────────
  {
    id: 'pantau-harga-reseller',
    kind: 'blueprint',
    category: 'ritel-logistik',
    preview: 'blueprint',
    previewKind: 'table',
    previewData: {
      title: t('Harga reseller · 22 toko', 'Reseller prices · 22 stores'),
      chip: t('4 di bawah HET', '4 below MAP'),
      headline: '4 toko',
      headlineLabel: t('Reseller menjual di bawah harga acuan', 'Resellers selling below the reference price'),
      rows: [
        { label: t('Terendah ditemukan', 'Lowest found'), value: 'Rp41rb', tone: 'danger' },
        { label: t('HET resmi', 'Official retail price'), value: 'Rp45rb', tone: 'neutral' },
        { label: t('Promo kompetitor minggu ini', 'Competitor promos this week'), value: '6 listing', tone: 'warn' },
      ],
      footnote: t('2 toko sudah 3× diingatkan', '2 stores reminded 3 times already'),
    },
    title: t('Pantau harga jual reseller & promo kompetitor', 'Watch reseller prices & competitor promos'),
    summary: t(
      'Kumpulkan harga jual reseller dan listing promo kompetitor, tandai yang di bawah harga acuan, lalu tim sales yang menegur atau menindaklanjuti.',
      'Collect reseller selling prices and competitor promo listings, flag below-reference pricing, then the sales team follows up.',
    ),
    tags: t('Harga reseller · Kompetitor · ACC sales', 'Reseller prices · Competitors · Sales approval'),
    sampleInput: t(
      'Harga acuan (HET) produk A: Rp45.000. Pantauan 22 reseller minggu ini.\n4 toko menjual Rp41.000–Rp43.000. 2 toko sudah diingatkan 3×.\nKompetitor memasang 6 listing promo "beli 2 gratis 1".',
      'Reference price (MAP) for product A: Rp45,000. 22 resellers monitored this week.\n4 stores sell at Rp41,000–Rp43,000. 2 stores already reminded 3×.\nCompetitors posted 6 "buy 2 get 1" promo listings.',
    ),
    steps: [
      {
        title: t('Kumpulkan harga semua reseller', 'Collect every reseller\u2019s price'),
        text: t('Catat harga jual dan promo aktif dari listing marketplace tiap toko.', 'Record selling prices and active promos from each store\u2019s marketplace listings.'),
      },
      {
        title: t('Tandai yang di bawah harga acuan', 'Flag below-reference pricing'),
        text: t('Urutkan pelanggar dari yang paling jauh di bawah HET.', 'Rank violators by distance below the reference price.'),
      },
      {
        title: t('Siapkan daftar tindak lanjut sales', 'Draft sales follow-up list'),
        text: t('Susun pesan teguran dan catatan promo kompetitor untuk ACC sales.', 'Draft warning messages and competitor-promo notes for sales approval.'),
      },
    ],
    sampleOutput: t(
      'Draf selesai: 4 toko di bawah HET (terendah Rp41rb), 2 perlu eskalasi. Ringkasan 6 promo kompetitor terlampir. Metrik: 22 toko dipantau.',
      'Draft done: 4 stores below reference (lowest Rp41k), 2 need escalation. 6 competitor promos summarised. Metrics: 22 stores monitored.',
    ),
    approvalGate: t(
      'Tim sales menyetujui teguran dan eskalasi ke tiap reseller sebelum pesan dikirim atau sanksi diterapkan.',
      'The sales team approves warnings and escalations before messages are sent or sanctions applied.',
    ),
    kuonPrompt: t(
      'Tolong buat alur pantau harga reseller & promo kompetitor: kumpulkan harga 22 toko, tandai yang di bawah HET, lalu siapkan daftar tindak lanjut untuk ACC sales.',
      'Build a reseller-price & competitor-promo watch: collect 22 stores\u2019 prices, flag below-reference sellers, and draft follow-ups for sales approval.',
    ),
    relatedIds: ['sales-pos', 'keluhan-toko-online'],
  },
  {
    id: 'prediksi-reorder-sku',
    kind: 'blueprint',
    category: 'ritel-logistik',
    preview: 'blueprint',
    previewKind: 'bars',
    previewData: {
      title: t('SKU laris · 340 item', 'Best sellers · 340 items'),
      chip: t('7 SKU kritis', '7 critical SKUs'),
      headline: '7 SKU',
      headlineLabel: t('SKU laris akan habis < 7 hari', 'Best-selling SKUs running out in < 7 days'),
      rows: [
        { label: t('SKU-A102 · mie instan', 'SKU-A102 · instant noodles'), value: '4 hari lagi', tone: 'danger', barPct: 88 },
        { label: t('SKU-B077 · kopi sachet', 'SKU-B077 · coffee sachets'), value: '6 hari lagi', tone: 'warn', barPct: 64 },
        { label: t('Usulan reorder minggu ini', 'Reorder proposals this week'), value: 'Rp58 jt', tone: 'neutral' },
      ],
      footnote: t('Lead time supplier rata-rata 5 hari', 'Average supplier lead time is 5 days'),
    },
    title: t('Prediksi reorder SKU laris sebelum kehabisan', 'Forecast reorders for best-selling SKUs'),
    summary: t(
      'Hitung sisa hari stok SKU laris dari laju penjualan dan waktu tunggu supplier, lalu usulkan pesanan ulang sebelum rak kosong — pembelian tetap ACC manajer.',
      'Estimate days of stock left for best sellers from sales velocity and supplier lead times, then propose reorders before shelves empty — purchasing still approves.',
    ),
    tags: t('Reorder SKU · Prakiraan stok · ACC', 'SKU reorders · Stock forecast · Approval'),
    sampleInput: t(
      'Penjualan 14 hari terakhir: SKU-A102 rata-rata 42 pcs/hari, stok tersisa 170 pcs.\nSKU-B077 rata-rata 25 pcs/hari, stok 150 pcs. Lead time supplier ±5 hari.\n340 SKU dipantau, 7 di antaranya menipis.',
      'Last 14 days\u2019 sales: SKU-A102 averages 42 pcs/day, 170 pcs left.\nSKU-B077 averages 25 pcs/day, 150 pcs left. Supplier lead time ±5 days.\n340 SKUs monitored, 7 running thin.',
    ),
    steps: [
      {
        title: t('Hitung sisa hari tiap SKU laris', 'Compute days left per best seller'),
        text: t('Bagi sisa stok dengan laju penjualan harian rata-rata.', 'Divide remaining stock by average daily sales velocity.'),
      },
      {
        title: t('Bandingkan dengan lead time supplier', 'Compare with supplier lead time'),
        text: t('Tandai SKU yang akan habis sebelum pesanan baru datang.', 'Flag SKUs that would run out before new stock arrives.'),
      },
      {
        title: t('Susun usulan reorder draf', 'Draft reorder proposals'),
        text: t('Hitung jumlah pesan ulang berdasarkan penjualan dan sisa stok.', 'Calculate reorder quantities from sales and remaining stock.'),
      },
    ],
    sampleOutput: t(
      'Usulan draf: 7 SKU pesan ulang total Rp58 jt, SKU-A102 paling mendesak (4 hari). Metrik: 340 SKU dipantau, 7 kritis, lead time 5 hari.',
      'Draft proposals: 7 SKUs to reorder totalling Rp58m, SKU-A102 most urgent (4 days). Metrics: 340 SKUs monitored, 7 critical, 5-day lead time.',
    ),
    approvalGate: t(
      'Manajer pembelian menyetujui jumlah dan supplier tiap reorder sebelum PO diterbitkan.',
      'The purchasing manager approves every reorder quantity and supplier before POs are issued.',
    ),
    kuonPrompt: t(
      'Tolong buat alur prediksi reorder SKU: hitung sisa hari stok laris vs lead time supplier, tandai yang kritis, lalu siapkan usulan reorder untuk ACC pembelian.',
      'Build a SKU reorder forecasting flow: compute days of stock vs supplier lead time, flag critical SKUs, and draft reorder proposals for purchasing approval.',
    ),
    relatedIds: ['purchase-request', 'goods-receipt'],
  },
  {
    id: 'lacak-kiriman-eskalasi',
    kind: 'blueprint',
    category: 'ritel-logistik',
    preview: 'blueprint',
    previewKind: 'timeline',
    previewData: {
      title: t('Paket berjalan · 3 ekspedisi', 'Parcels in transit · 3 couriers'),
      chip: t('5 tertahan', '5 stuck'),
      headline: '5 paket',
      headlineLabel: t('Tertahan > 3 hari dari estimasi', 'Stuck > 3 days past estimate'),
      rows: [
        { label: t('Hub Jakarta–Cikarang', 'Jakarta–Cikarang hub'), value: '3 paket', tone: 'danger' },
        { label: t('Menunggu pickup', 'Awaiting pickup'), value: '2 paket', tone: 'warn' },
        { label: t('Sudah sampai minggu ini', 'Delivered this week'), value: '148 paket', tone: 'success' },
      ],
      footnote: t('2 pelanggan sudah bertanya status', '2 customers already asked for status'),
    },
    title: t('Lacak kiriman ekspedisi & eskalasi paket tertahan', 'Track courier shipments & escalate stuck parcels'),
    summary: t(
      'Pantau status resi dari beberapa ekspedisi, tandai paket yang tertahan melewati estimasi, lalu siapkan eskalasi dan balasan pelanggan untuk ACC admin.',
      'Monitor tracking numbers across couriers, flag parcels stuck beyond estimates, then draft escalations and customer replies for admin approval.',
    ),
    tags: t('Resi · Eskalasi · ACC admin', 'Tracking · Escalations · Admin approval'),
    sampleInput: t(
      'Paket berjalan: 155 resi (JNE 70, SiCepat 52, AnterAja 33).\nTertahan > 3 hari dari estimasi: 5 paket (3 di hub Cikarang, 2 menunggu pickup).\n2 pelanggan sudah menanyakan status kiriman.',
      'In transit: 155 tracking numbers (JNE 70, SiCepat 52, AnterAja 33).\nStuck > 3 days past estimate: 5 parcels (3 at Cikarang hub, 2 awaiting pickup).\n2 customers have asked about delivery status.',
    ),
    steps: [
      {
        title: t('Periksa status tiap resi', 'Check every tracking number'),
        text: t('Kelompokkan paket per ekspedisi dan titik terakhir perjalanan.', 'Group parcels by courier and last known location.'),
      },
      {
        title: t('Tandai paket tertahan', 'Flag stuck parcels'),
        text: t('Urutkan paket yang melewati estimasi dan paling lama tertahan.', 'Rank parcels past estimate and stuck the longest.'),
      },
      {
        title: t('Siapkan eskalasi & balasan draf', 'Draft escalations & replies'),
        text: t('Susun pertanyaan ke ekspedisi dan balasan status untuk pelanggan.', 'Draft courier queries and status replies for customers.'),
      },
    ],
    sampleOutput: t(
      'Draf siap: 5 eskalasi (3 hub Cikarang, 2 pickup), 2 balasan pelanggan menunggu ACC. Metrik: 155 paket dipantau, 148 tiba minggu ini.',
      'Drafts ready: 5 escalations (3 Cikarang hub, 2 pickups), 2 customer replies awaiting approval. Metrics: 155 parcels monitored, 148 delivered this week.',
    ),
    approvalGate: t(
      'Admin gudang menyetujui eskalasi ke ekspedisi dan balasan ke pelanggan sebelum keduanya dikirim.',
      'Warehouse admin approves courier escalations and customer replies before either is sent.',
    ),
    kuonPrompt: t(
      'Tolong buat alur pelacakan kiriman & eskalasi paket tertahan: pantau resi 3 ekspedisi, tandai yang tertahan, lalu siapkan eskalasi dan balasan untuk ACC admin.',
      'Build a shipment-tracking & stuck-parcel escalation flow: monitor 3 couriers\u2019 tracking, flag stuck parcels, and draft escalations and replies for admin approval.',
    ),
    relatedIds: ['goods-receipt', 'keluhan-toko-online'],
  },
  {
    id: 'surat-jalan-barang-rusak',
    kind: 'blueprint',
    category: 'ritel-logistik',
    preview: 'blueprint',
    previewKind: 'table',
    previewData: {
      title: t('Surat jalan · minggu ini', 'Delivery notes · this week'),
      chip: t('3 klaim draf', '3 draft claims'),
      headline: 'Rp6,8 jt',
      headlineLabel: t('Nilai barang rusak/kurang minggu ini', 'Damaged/short goods value this week'),
      rows: [
        { label: t('SJ-2214 · kresek bocor', 'DN-2214 · torn sacks'), value: 'Rp3,1 jt', tone: 'danger' },
        { label: t('SJ-2220 · kurang 4 dus', 'DN-2220 · 4 cartons short'), value: 'Rp2,4 jt', tone: 'warn' },
        { label: t('SJ lain cocok', 'Other notes match'), value: '41 SJ', tone: 'success' },
      ],
      footnote: t('Foto bukti wajib untuk klaim', 'Photo evidence required for claims'),
    },
    title: t('Periksa surat jalan & klaim barang rusak gudang', 'Check delivery notes & warehouse damage claims'),
    summary: t(
      'Cocokkan surat jalan dengan barang diterima dan bukti foto kerusakan, hitung nilai klaimnya, lalu kepala gudang menyetujui klaim sebelum diajukan ke ekspedisi.',
      'Match delivery notes against received goods and damage photos, value the claims, then the warehouse head approves them before filing with the courier.',
    ),
    tags: t('Surat jalan · Klaim rusak · ACC gudang', 'Delivery notes · Damage claims · Warehouse approval'),
    sampleInput: t(
      'Minggu ini 43 surat jalan. SJ-2214: kresek bocor 12 sak (Rp3,1 jt, foto terlampir).\nSJ-2220: kurang 4 dus dari muatan (Rp2,4 jt). Nilai klaim lain Rp1,3 jt.\n41 surat jalan lain cocok tanpa catatan.',
      '43 delivery notes this week. DN-2214: 12 torn sacks (Rp3.1m, photos attached).\nDN-2220: 4 cartons short (Rp2.4m). Other claims Rp1.3m.\nThe other 41 delivery notes match with no notes.',
    ),
    steps: [
      {
        title: t('Cocokkan surat jalan dengan penerimaan', 'Match notes with goods received'),
        text: t('Bandingkan jumlah di surat jalan dengan hasil bongkar dan hitungan gudang.', 'Compare noted quantities with unloading counts.'),
      },
      {
        title: t('Verifikasi bukti kerusakan', 'Verify damage evidence'),
        text: t('Periksa foto dan catatan kondisi untuk tiap klaim yang diajukan.', 'Check photos and condition notes for every proposed claim.'),
      },
      {
        title: t('Hitung nilai klaim draf', 'Value the draft claims'),
        text: t('Jumlahkan nilai per surat jalan dan siapkan berkas klaimnya.', 'Sum values per note and assemble claim files.'),
      },
    ],
    sampleOutput: t(
      'Berkas draf siap: 3 klaim total Rp6,8 jt (terbesar SJ-2214 Rp3,1 jt) dengan foto terlampir. Metrik: 43 surat jalan, 41 cocok.',
      'Draft files ready: 3 claims totalling Rp6.8m (largest DN-2214 Rp3.1m) with photos. Metrics: 43 notes, 41 matched.',
    ),
    approvalGate: t(
      'Kepala gudang menyetujui isi dan nilai klaim sebelum berkas diajukan ke ekspedisi atau asuransi.',
      'The warehouse head approves claim contents and values before files are submitted to the courier or insurer.',
    ),
    kuonPrompt: t(
      'Tolong buat alur pemeriksaan surat jalan & klaim barang rusak: cocokkan dengan penerimaan dan foto bukti, hitung nilai klaim, lalu siapkan berkas untuk ACC kepala gudang.',
      'Build a delivery-note & damage-claim checking flow: match against receipts and photo evidence, value the claims, and prepare files for warehouse-head approval.',
    ),
    relatedIds: ['goods-receipt', 'pengadaan-restoran'],
  },
  {
    id: 'verifikasi-kredit-toko',
    kind: 'blueprint',
    category: 'ritel-logistik',
    preview: 'blueprint',
    previewKind: 'metric',
    previewData: {
      title: t('Order toko · hari ini', 'Store orders · today'),
      chip: t('2 perlu cek', '2 to check'),
      headline: 'Rp132 jt',
      headlineLabel: t('Nilai order baru hari ini · 17 toko', 'New order value today · 17 stores'),
      rows: [
        { label: t('Melewati batas kredit', 'Over credit limit'), value: '1 toko', tone: 'danger', barPct: 88 },
        { label: t('Ada piutang lewat tempo', 'Has overdue receivables'), value: '1 toko', tone: 'warn', barPct: 56 },
        { label: t('Lolos & bisa dikirim', 'Clear to ship'), value: '15 toko', tone: 'success', barPct: 40 },
      ],
      footnote: t('Tahan kirim sampai ada keputusan', 'Hold shipment until a decision is made'),
    },
    title: t('Verifikasi batas kredit toko sebelum kirim order', 'Verify store credit limits before dispatch'),
    summary: t(
      'Periksa sisa batas kredit dan piutang tiap toko terhadap order barunya, tandai yang harus ditahan, lalu tim kredit memutuskan kirim atau tahan.',
      'Check each store\u2019s remaining credit limit and receivables against its new order, flag holds, then the credit team decides ship or hold.',
    ),
    tags: t('Batas kredit · Order · ACC kirim', 'Credit limits · Orders · Ship approval'),
    sampleInput: t(
      'Order hari ini: 17 toko, total Rp132 jt.\nToko Berkah: sisa kredit Rp8 jt, order baru Rp26 jt. Toko Sinar: piutang lewat tempo Rp19 jt.\n15 toko lain masih dalam batas kredit.',
      'Today\u2019s orders: 17 stores, Rp132m total.\nBerkah store: Rp8m credit headroom, new order Rp26m. Sinar store: Rp19m overdue receivables.\nThe other 15 stores are within credit limits.',
    ),
    steps: [
      {
        title: t('Hitung sisa kredit tiap toko', 'Compute each store\u2019s headroom'),
        text: t('Kurangi batas kredit dengan piutang berjalan dan order baru.', 'Subtract outstanding receivables and new orders from credit limits.'),
      },
      {
        title: t('Tandai yang melewati batas/tempo', 'Flag limit or overdue breaches'),
        text: t('Urutkan toko yang ordernya tidak muat di sisa kreditnya.', 'Rank stores whose orders do not fit their remaining credit.'),
      },
      {
        title: t('Siapkan daftar kirim vs tahan', 'Draft ship vs hold lists'),
        text: t('Pisahkan order siap kirim dari yang menunggu keputusan kredit.', 'Separate ready-to-ship orders from those awaiting credit decisions.'),
      },
    ],
    sampleOutput: t(
      'Hasil draf: 15 toko siap kirim, 2 ditahan (Berkah lewat Rp18 jt, Sinar piutang lewat tempo Rp19 jt). Metrik: 17 order, Rp132 jt.',
      'Draft result: 15 stores ready to ship, 2 held (Berkah Rp18m over, Sinar Rp19m overdue). Metrics: 17 orders, Rp132m.',
    ),
    approvalGate: t(
      'Tim kredit menyetujui daftar kirim dan penahanan order sebelum gudang menyiapkan barangnya.',
      'The credit team approves ship/hold lists before the warehouse prepares the goods.',
    ),
    kuonPrompt: t(
      'Tolong buat alur verifikasi batas kredit toko: periksa sisa kredit vs order baru tiap toko, tandai yang harus ditahan, lalu siapkan daftar kirim untuk ACC tim kredit.',
      'Build a store credit-limit verification flow: check headroom vs new orders per store, flag holds, and draft ship lists for credit-team approval.',
    ),
    relatedIds: ['pengingat-piutang-ar', 'goods-receipt'],
  },
  // ── Manufaktur, Properti & Legal/Sales B2B ──────────────────────────
  {
    id: 'cek-klausul-nda-kontrak',
    kind: 'blueprint',
    category: 'manufaktur-legal-b2b',
    preview: 'blueprint',
    previewKind: 'checklist',
    previewData: {
      title: t('Draf NDA vendor · 6 halaman', 'Vendor NDA draft · 6 pages'),
      chip: t('3 pasal risiko', '3 risky clauses'),
      headline: '3 pasal',
      headlineLabel: t('Klausul berisiko di draf NDA vendor', 'Risky clauses in the vendor NDA draft'),
      rows: [
        { label: t('Bab 4 · ganti rugi tak terbatas', 'Ch. 4 · uncapped damages'), value: 'Tinggi', tone: 'danger' },
        { label: t('Bab 2 · definisi terlalu luas', 'Ch. 2 · over-broad definition'), value: 'Sedang', tone: 'warn' },
        { label: t('Pasal lain standar', 'Other clauses standard'), value: '9 pasal', tone: 'success' },
      ],
      footnote: t('Tidak ada pasal disetujui agen', 'No clause approved by the agent'),
    },
    title: t('Periksa klausul berisiko di draf NDA & kontrak vendor', 'Flag risky clauses in vendor NDAs & contracts'),
    summary: t(
      'Bacakan draf NDA atau kontrak vendor pasal demi pasal, tandai klausul yang berisiko bagi perusahaan, lalu legal internal yang memutuskan redaksinya.',
      'Read a vendor NDA or contract clause by clause, flag clauses risky to the company, then in-house legal decides the wording.',
    ),
    tags: t('NDA/kontrak · Klausul risiko · ACC legal', 'NDAs/contracts · Risk clauses · Legal approval'),
    sampleInput: t(
      'Draf NDA vendor (6 halaman): Bab 2 definisi "informasi rahasia" mencakup semua data proyek.\nBab 4: ganti rugi tanpa batas untuk semua pelanggaran.\nMasa berlaku rahasia 10 tahun setelah kontrak berakhir.',
      'Vendor NDA draft (6 pages): Ch. 2 defines "confidential information" as all project data.\nCh. 4: uncapped damages for any breach.\nConfidentiality lasts 10 years after contract end.',
    ),
    steps: [
      {
        title: t('Bacakan draf pasal demi pasal', 'Read the draft clause by clause'),
        text: t('Petakan kewajiban, larangan, dan konsekuensi di tiap bab kontrak.', 'Map obligations, prohibitions, and consequences in every chapter.'),
      },
      {
        title: t('Tandai klausul di luar standar', 'Flag off-standard clauses'),
        text: t('Sorot klausul yang memperluas risiko dibanding template perusahaan.', 'Highlight clauses expanding risk versus the company template.'),
      },
      {
        title: t('Siapkan daftar pertanyaan legal', 'Draft a legal question list'),
        text: t('Susun pasal bermasalah dengan risiko dan usul redaksi untuk ACC legal.', 'List problem clauses with risks and suggested wording for legal approval.'),
      },
    ],
    sampleOutput: t(
      'Catatan draf: Bab 4 risiko tinggi (ganti rugi tak terbatas), Bab 2 sedang (definisi terlalu luas), masa 10 tahun perlu dipangkas. Metrik: 12 pasal diperiksa, 3 ditandai.',
      'Draft notes: Ch. 4 high risk (uncapped damages), Ch. 2 medium (over-broad definition), 10-year term should shrink. Metrics: 12 clauses checked, 3 flagged.',
    ),
    approvalGate: t(
      'Legal internal menyetujui catatan klausul dan redaksi usulan sebelum draf dikembalikan ke vendor.',
      'In-house legal approves clause notes and proposed wording before the draft goes back to the vendor.',
    ),
    kuonPrompt: t(
      'Tolong buat alur pemeriksaan klausul NDA/kontrak vendor: bacakan pasal demi pasal, tandai yang berisiko vs template, lalu siapkan daftar pertanyaan untuk ACC legal.',
      'Build a vendor NDA/contract clause-review flow: read clause by clause, flag risks vs template, and draft questions for legal approval.',
    ),
    relatedIds: ['pengadaan-restoran', 'cek-harga-pasar-tender'],
  },
  {
    id: 'progres-proyek-serah-terima',
    kind: 'blueprint',
    category: 'manufaktur-legal-b2b',
    preview: 'blueprint',
    previewKind: 'timeline',
    previewData: {
      title: t('Proyek ruko · 62% selesai', 'Shophouse project · 62% done'),
      chip: t('BAST draf', 'Handover draft'),
      headline: '62%',
      headlineLabel: t('Progres fisik proyek ruko 12 unit', 'Physical progress · 12-unit shophouse project'),
      rows: [
        { label: t('Pekerjaan tertunda', 'Delayed work items'), value: '4 item', tone: 'warn', barPct: 54 },
        { label: t('Foto progres minggu ini', 'Progress photos this week'), value: '38 foto', tone: 'success' },
        { label: t('Cacat minor tercatat', 'Minor defects logged'), value: '7 titik', tone: 'neutral' },
      ],
      footnote: t('Serah terima menunggu ACC pengawas', 'Handover waits for supervisor approval'),
    },
    title: t('Susun laporan progres proyek & serah terima kontraktor', 'Draft project progress & contractor handover reports'),
    summary: t(
      'Rangkum progres fisik dari laporan harian dan foto lapangan, tandai pekerjaan tertunda dan cacat, lalu siapkan berita acara serah terima untuk ACC pengawas.',
      'Summarise physical progress from daily reports and site photos, flag delayed work and defects, then draft a handover report for supervisor approval.',
    ),
    tags: t('Progres proyek · BAST · ACC pengawas', 'Progress · Handover · Supervisor approval'),
    sampleInput: t(
      'Proyek ruko 12 unit, minggu ke-9 dari 16 minggu. Progres fisik tercatat 62%.\nTertunda: instalasi listrik lantai 2, pengecatan luar (menunggu material).\nCacat minor: 7 titik cat dan kusen perlu perapihan. Foto lapangan 38 minggu ini.',
      '12-unit shophouse project, week 9 of 16. Recorded physical progress 62%.\nDelayed: 2nd-floor electrical installation, exterior painting (awaiting materials).\nMinor defects: 7 paint/frame touch-ups. 38 site photos this week.',
    ),
    steps: [
      {
        title: t('Rangkum progres dari laporan harian', 'Summarise progress from daily reports'),
        text: t('Hitung persen selesai per pekerjaan terhadap rencana mingguannya.', 'Compute percent complete per work item against the weekly plan.'),
      },
      {
        title: t('Tandai tertunda & cacat lapangan', 'Flag delays & site defects'),
        text: t('Pisahkan pekerjaan tertunda dari cacat minor yang tercatat di foto.', 'Separate delayed items from minor defects recorded in photos.'),
      },
      {
        title: t('Susun draf berita acara serah terima', 'Draft the handover minutes'),
        text: t('Siapkan daftar pekerjaan selesai, sisa, dan cacat untuk ACC pengawas.', 'List completed, remaining, and defect items for supervisor approval.'),
      },
    ],
    sampleOutput: t(
      'Draf laporan: progres 62%, 4 item tertunda, 7 cacat minor untuk diperbaiki kontraktor sebelum BAST. Metrik: 38 foto, minggu ke-9 dari 16.',
      'Report draft: 62% progress, 4 delayed items, 7 minor defects for the contractor to fix before handover. Metrics: 38 photos, week 9 of 16.',
    ),
    approvalGate: t(
      'Pengawas proyek menyetujui progres, daftar cacat, dan draf BAST sebelum ditandatangani bersama kontraktor.',
      'The project supervisor approves progress, defect lists, and the draft handover minutes before joint signing with the contractor.',
    ),
    kuonPrompt: t(
      'Tolong buat alur laporan progres proyek & serah terima kontraktor: rangkum laporan harian dan foto, tandai tertunda/cacat, lalu siapkan draf BAST untuk ACC pengawas.',
      'Build a project-progress & contractor-handover flow: summarise daily reports and photos, flag delays/defects, and draft handover minutes for supervisor approval.',
    ),
    relatedIds: ['fixed-assets', 'goods-receipt'],
  },
  {
    id: 'briefing-klien-b2b',
    kind: 'blueprint',
    category: 'manufaktur-legal-b2b',
    preview: 'blueprint',
    previewKind: 'rows',
    previewData: {
      title: t('Calon klien · PT Manufaktur X', 'Prospect · PT Manufaktur X'),
      chip: t('Meeting Kamis', 'Thursday meeting'),
      headline: '3 sinyal',
      headlineLabel: t('Sinyal kebutuhan dari riwayat interaksi', 'Need signals from interaction history'),
      rows: [
        { label: t('Unduh katalog otomasi', 'Downloaded automation catalog'), value: '2×', tone: 'success' },
        { label: t('Tanya harga lini 2', 'Asked line-2 pricing'), value: 'Email', tone: 'warn' },
        { label: t('Kontak terakhir', 'Last contact'), value: '14 hari lalu', tone: 'neutral' },
      ],
      footnote: t('Briefing 1 halaman untuk sales', 'One-page briefing for sales'),
    },
    title: t('Susun briefing calon klien B2B sebelum meeting sales', 'Prepare B2B prospect briefings before sales meetings'),
    summary: t(
      'Rangkum riwayat interaksi, kebutuhan tersirat, dan tebakan keberatan calon klien B2B menjadi briefing satu halaman agar sales datang lebih siap.',
      'Summarise interaction history, implied needs, and likely objections of a B2B prospect into a one-page briefing so sales arrives prepared.',
    ),
    tags: t('Briefing B2B · Sales · ACC', 'B2B briefing · Sales · Approval'),
    sampleInput: t(
      'Calon klien: PT Manufaktur X (500 karyawan, Cikarang).\nRiwayat: unduh katalog otomasi 2×, email tanya harga lini produksi 2, ikut webinar Maret.\nTerakhir dihubungi sales 14 hari lalu; meeting direncanakan Kamis.',
      'Prospect: PT Manufaktur X (500 employees, Cikarang).\nHistory: downloaded the automation catalog twice, emailed asking line-2 pricing, joined the March webinar.\nLast contacted by sales 14 days ago; meeting planned Thursday.',
    ),
    steps: [
      {
        title: t('Rangkum riwayat interaksi klien', 'Summarise the client\u2019s interaction history'),
        text: t('Urutkan unduhan, email, acara, dan kontak terakhir dari catatan CRM.', 'Order downloads, emails, events, and last contact from CRM notes.'),
      },
      {
        title: t('Tandai kebutuhan & keberatan tersirat', 'Spot implied needs & objections'),
        text: t('Bedakan kebutuhan yang terucap dari kekhawatiran yang belum terucap.', 'Separate stated needs from unspoken concerns.'),
      },
      {
        title: t('Susun briefing satu halaman', 'Write a one-page briefing'),
        text: t('Siapkan poin pembuka, bukti relevan, dan pertanyaan untuk meeting.', 'Prepare opener points, relevant proof, and meeting questions.'),
      },
    ],
    sampleOutput: t(
      'Briefing draf: sinyal terkuat dari pertanyaan harga lini 2; keberatan probable soal waktu implementasi. Metrik: 6 interaksi dirangkum, 3 pertanyaan meeting disiapkan.',
      'Briefing draft: strongest signal is the line-2 pricing question; likely objection is implementation time. Metrics: 6 interactions summarised, 3 meeting questions prepared.',
    ),
    approvalGate: t(
      'Sales yang akan meeting memeriksa dan menyetujui briefing ini sebelum dipakai; agen tidak menghubungi klien sendiri.',
      'The attending salesperson checks and approves this briefing before use; the agent never contacts the client itself.',
    ),
    kuonPrompt: t(
      'Tolong buat alur briefing calon klien B2B: rangkum riwayat interaksi dan sinyal kebutuhan, siapkan keberatan probable, lalu susun briefing satu halaman untuk ACC sales.',
      'Build a B2B prospect briefing flow: summarise interaction history and need signals, note likely objections, and draft a one-page briefing for sales approval.',
    ),
    relatedIds: ['draf-proposal-penawaran-b2b', 'cek-harga-pasar-tender'],
  },
  {
    id: 'perawatan-preventif-mesin',
    kind: 'blueprint',
    category: 'manufaktur-legal-b2b',
    preview: 'blueprint',
    previewKind: 'timeline',
    previewData: {
      title: t('Mesin produksi · 18 unit', 'Production machines · 18 units'),
      chip: t('3 jatuh tempo', '3 due'),
      headline: '3 mesin',
      headlineLabel: t('Perawatan preventif jatuh tempo minggu ini', 'Preventive maintenance due this week'),
      rows: [
        { label: t('M-04 · ganti oli + filter', 'M-04 · oil + filter change'), value: 'Besok', tone: 'danger' },
        { label: t('M-11 · kalibrasi sensor', 'M-11 · sensor calibration'), value: 'Jumat', tone: 'warn' },
        { label: t('Suku cadang siap', 'Spare parts ready'), value: '2 dari 3', tone: 'neutral' },
      ],
      footnote: t('Jadwal produksi tidak boleh terganggu', 'Production schedule must not be disrupted'),
    },
    title: t('Pantau perawatan preventif mesin produksi', 'Monitor preventive machine maintenance'),
    summary: t(
      'Pantau jam pakai dan jadwal servis tiap mesin, tandai yang jatuh tempo dan suku cadangnya belum siap, lalu kepala maintenance menyetujui jadwal hentinya.',
      'Watch usage hours and service schedules per machine, flag due items and unready spare parts, then the maintenance head approves stoppage windows.',
    ),
    tags: t('Preventif mesin · Servis · ACC', 'Preventive maintenance · Service · Approval'),
    sampleInput: t(
      '18 mesin produksi. M-04: 1.980 jam pakai (batas servis 2.000), oli & filter belum di gudang.\nM-11 kalibrasi jatuh tempo Jumat. M-02 lolos, servis berikutnya 3 minggu lagi.\nJadwal produksi padat sampai Sabtu.',
      '18 production machines. M-04: 1,980 usage hours (service limit 2,000), oil & filter not yet stocked.\nM-11 calibration due Friday. M-02 clear, next service in 3 weeks.\nProduction schedule is packed until Saturday.',
    ),
    steps: [
      {
        title: t('Petakan jam pakai tiap mesin', 'Map usage hours per machine'),
        text: t('Bandingkan jam pakai terakhir dengan interval servis tiap unit.', 'Compare latest usage hours with each unit\u2019s service interval.'),
      },
      {
        title: t('Cek suku cadang & jadwal produksi', 'Check spare parts & production schedule'),
        text: t('Tandai unit jatuh tempo yang suku cadangnya belum tersedia.', 'Flag due units whose spare parts are not yet available.'),
      },
      {
        title: t('Susun jadwal henti draf', 'Draft stoppage windows'),
        text: t('Usulkan jendela perawatan yang tidak bentrok target produksi.', 'Propose maintenance windows that do not clash with production targets.'),
      },
    ],
    sampleOutput: t(
      'Jadwal draf: 3 mesin jatuh tempo minggu ini, M-04 perlu oli/filter segera. Usul henti bergilir malam hari. Metrik: 18 mesin dipantau, 3 tindakan.',
      'Draft schedule: 3 machines due this week, M-04 needs oil/filter urgently. Rolling night stoppages proposed. Metrics: 18 machines watched, 3 actions.',
    ),
    approvalGate: t(
      'Kepala maintenance menyetujui jadwal henti dan permintaan suku cadang sebelum mesin dimatikan untuk servis.',
      'The maintenance head approves stoppage windows and spare-part requests before any machine is stopped for service.',
    ),
    kuonPrompt: t(
      'Tolong buat alur pantau perawatan preventif mesin: petakan jam pakai 18 mesin, tandai jatuh tempo dan suku cadang, lalu siapkan jadwal henti untuk ACC kepala maintenance.',
      'Build a preventive-maintenance watch flow: map 18 machines\u2019 usage hours, flag due dates and spare parts, and draft stoppage windows for maintenance-head approval.',
    ),
    relatedIds: ['fixed-assets', 'jadwal-teknisi-servis'],
  },
  {
    id: 'audit-dokumen-kepatuhan',
    kind: 'blueprint',
    category: 'manufaktur-legal-b2b',
    preview: 'blueprint',
    previewKind: 'checklist',
    previewData: {
      title: t('Sertifikat · 14 dokumen', 'Certificates · 14 documents'),
      chip: t('2 segera perpanjang', '2 renew soon'),
      headline: '14 dokumen',
      headlineLabel: t('Dokumen kepatuhan & izin terdaftar', 'Compliance documents & licences registered'),
      rows: [
        { label: t('Halal habis < 60 hari', 'Halal expires < 60 days'), value: '1 sertifikat', tone: 'danger' },
        { label: t('BPOM menunggu data', 'BPOM awaiting data'), value: '1 produk', tone: 'warn' },
        { label: t('Masih berlaku aman', 'Valid & safe'), value: '12 dokumen', tone: 'success' },
      ],
      footnote: t('Pengingat H-90, H-60, H-30 bertahap', 'Staged H-90, H-60, H-30 reminders'),
    },
    title: t('Audit dokumen kepatuhan, halal/BPOM & izin usaha', 'Audit compliance, halal/BPOM & business licences'),
    summary: t(
      'Inventarisir sertifikat halal, BPOM, dan izin usaha beserta tanggal habisnya, tandai yang mendekati habis, lalu compliance officer yang memproses perpanjangan.',
      'Inventory halal, BPOM, and business licences with expiry dates, flag near-expiry items, then the compliance officer processes renewals.',
    ),
    tags: t('Kepatuhan · Halal/BPOM · ACC', 'Compliance · Halal/BPOM · Approval'),
    sampleInput: t(
      'Dokumen terdaftar: 14 (sertifikat halal 3 produk, BPOM 5 produk, NIB & izin usaha 6).\nHalal produk A habis dalam 48 hari. 1 produk BPOM menunggu data uji.\n12 dokumen lain berlaku > 6 bulan.',
      'Registered documents: 14 (halal certs for 3 products, BPOM for 5, NIB & business licences 6).\nProduct A halal expires in 48 days. 1 BPOM product awaits test data.\nThe other 12 documents are valid for > 6 months.',
    ),
    steps: [
      {
        title: t('Inventarisir semua dokumen & izin', 'Inventory every document & licence'),
        text: t('Catat nomor, produk terkait, dan tanggal habis tiap sertifikat.', 'Record numbers, related products, and expiry dates per certificate.'),
      },
      {
        title: t('Urutkan per masa berlaku', 'Order by remaining validity'),
        text: t('Tandai dokumen yang habis < 90 hari dan yang datanya kurang.', 'Flag documents expiring < 90 days and those missing data.'),
      },
      {
        title: t('Susun kalender perpanjangan draf', 'Draft a renewal calendar'),
        text: t('Siapkan pengingat bertahap dan daftar berkas perpanjangan untuk ACC.', 'Prepare staged reminders and renewal file lists for approval.'),
      },
    ],
    sampleOutput: t(
      'Kalender draf: halal A prioritas (48 hari), 1 BPOM dikejar datanya, 12 aman. Metrik: 14 dokumen, pengingat H-90/H-60/H-30 terjadwal.',
      'Draft calendar: halal A priority (48 days), 1 BPOM data chase, 12 safe. Metrics: 14 documents, H-90/H-60/H-30 reminders scheduled.',
    ),
    approvalGate: t(
      'Compliance officer menyetujui daftar perpanjangan dan berkas yang diajukan sebelum dokumen apa pun diperbarui ke lembaga penerbit.',
      'The compliance officer approves renewal lists and submission files before anything is renewed with issuing bodies.',
    ),
    kuonPrompt: t(
      'Tolong buat alur audit dokumen kepatuhan: inventarisir halal, BPOM, dan izin usaha beserta tanggal habis, tandai yang mendekati habis, lalu siapkan kalender perpanjangan untuk ACC compliance.',
      'Build a compliance-document audit flow: inventory halal, BPOM, and business licences with expiry dates, flag near-expiry items, and draft a renewal calendar for compliance approval.',
    ),
    relatedIds: ['cek-klausul-nda-kontrak', 'verifikasi-klaim-bpjs'],
  },
  {
    id: 'draf-proposal-penawaran-b2b',
    kind: 'blueprint',
    category: 'manufaktur-legal-b2b',
    preview: 'blueprint',
    previewKind: 'rows',
    previewData: {
      title: t('Proposal · PT Logistik Y', 'Proposal · PT Logistik Y'),
      chip: t('Draf · ACC', 'Draft · approval'),
      headline: 'Rp486 jt',
      headlineLabel: t('Nilai estimasi proposal B2B · 12 bulan', 'B2B proposal estimate · 12 months'),
      rows: [
        { label: t('Layanan inti', 'Core service'), value: 'Rp390 jt', tone: 'neutral', barPct: 80 },
        { label: t('Implementasi awal', 'Initial setup'), value: 'Rp66 jt', tone: 'warn', barPct: 24 },
        { label: t('Syarat bayar usulan', 'Proposed terms'), value: '30 hari', tone: 'success' },
      ],
      footnote: t('Harga final menunggu ACC manajer', 'Final price waits for manager approval'),
    },
    title: t('Susun draf proposal & estimasi penawaran B2B', 'Draft B2B proposals & price estimates'),
    summary: t(
      'Susun draf proposal B2B dari kebutuhan klien, daftar layanan, dan estimasi harga bertahap, lalu manajer memeriksa angka dan syaratnya sebelum dikirim.',
      'Draft a B2B proposal from client needs, the service list, and staged price estimates, then the manager checks figures and terms before sending.',
    ),
    tags: t('Proposal B2B · Estimasi · ACC manajer', 'B2B proposals · Estimates · Manager approval'),
    sampleInput: t(
      'Kebutuhan PT Logistik Y: otomasi rekonsiliasi 3 gudang, 40 pengguna.\nLayanan: setup + langganan 12 bulan + pelatihan 2 sesi.\nAcuan harga internal: setup Rp55–70 jt, langganan Rp27,5 jt/bulan. Syarat bayar standar 30 hari.',
      'PT Logistik Y needs: reconciliation automation for 3 warehouses, 40 users.\nServices: setup + 12-month subscription + 2 training sessions.\nInternal pricing reference: setup Rp55–70m, subscription Rp27.5m/month. Standard terms 30 days.',
    ),
    steps: [
      {
        title: t('Petakan kebutuhan jadi cakupan', 'Map needs into scope'),
        text: t('Ubah kebutuhan klien menjadi daftar layanan dan asumsi yang jelas.', 'Turn client needs into a service list with explicit assumptions.'),
      },
      {
        title: t('Susun estimasi harga bertahap', 'Build staged price estimates'),
        text: t('Hitung setup, langganan, dan opsi tambahan dari daftar harga internal.', 'Cost setup, subscription, and add-ons from internal price lists.'),
      },
      {
        title: t('Susun draf dokumen proposal', 'Draft the proposal document'),
        text: t('Tulis struktur proposal dan syarat yang menunggu ACC manajer.', 'Write the proposal structure and terms that wait for manager approval.'),
      },
    ],
    sampleOutput: t(
      'Draf proposal siap: estimasi Rp486 jt/12 bulan (setup Rp66 jt + langganan Rp27,5 jt/bln + pelatihan). Metrik: 3 gudang, 40 pengguna, syarat 30 hari.',
      'Proposal draft ready: Rp486m/12-month estimate (Rp66m setup + Rp27.5m/month subscription + training). Metrics: 3 warehouses, 40 users, 30-day terms.',
    ),
    approvalGate: t(
      'Manajer menyetujui cakupan, angka estimasi, dan syarat bayar sebelum proposal dikirim ke calon klien.',
      'The manager approves scope, estimates, and payment terms before the proposal is sent to the prospect.',
    ),
    kuonPrompt: t(
      'Tolong buat alur draf proposal & estimasi B2B: petakan kebutuhan jadi cakupan, hitung estimasi dari harga internal, lalu siapkan draf proposal untuk ACC manajer.',
      'Build a B2B proposal & estimate draft flow: map needs into scope, cost estimates from internal pricing, and draft a proposal document for manager approval.',
    ),
    relatedIds: ['briefing-klien-b2b', 'evaluasi-rfq'],
  },
];

