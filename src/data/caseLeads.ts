import type { Lang } from '@/lib/i18n';

/**
 * Paragraf pembuka ringkas (2 kalimat) per use case untuk halaman /kasus/:slug.
 * Gaya Location Intelligence: masalah inti + cara kerja & batas ACC dalam sekali baca.
 */
export const CASE_LEADS: Record<string, Record<Lang, string>> = {
  'rekonsiliasi-invoice-ap': {
    id: 'Staf AP mengetik ulang faktur, PO, dan surat jalan lalu mencocokkannya manual. Kuon 1 mengekstrak ketiganya dan menandai selisih sebelum posting — ACC staf AP tetap diperlukan.',
    en: 'AP staff retype every invoice, PO, and delivery note, then match all three by hand. Kuon 1 extracts the documents and flags differences before posting — AP staff approval is still required.',
  },
  'tutup-buku-anomali-jurnal': {
    id: 'Jurnal koreksi dan selisih HPP menumpuk di akhir bulan, sementara anomali kecil bisa lolos ke audit. Kuon 1 membaca GL dan subledger, menandai lonjakan tidak wajar, lalu menyiapkan koreksi untuk ACC.',
    en: 'Correction journals and COGS differences pile up at month-end, while small anomalies can slip into the audit. Kuon 1 reads the GL and subledgers, flags unusual jumps, and prepares corrections for approval.',
  },
  'kontrol-food-cost-stok-fnb': {
    id: 'Resep, harga beli, dan stok tiap outlet tersebar di spreadsheet terpisah. Kuon 1 memetakan penjualan ke bahan, mengurutkan varians food cost, dan mengusulkan koreksi yang menunggu ACC manajer.',
    en: 'Recipes, purchase prices, and per-outlet stock live in separate spreadsheets. Kuon 1 maps sales to ingredients, ranks food cost variances, and proposes corrections that wait for manager approval.',
  },
  'analisis-ulasan-retensi-ritel': {
    id: 'Keluhan pelanggan menumpuk di marketplace, Google, dan media sosial dalam bahasa sehari-hari. Kuon 1 merapikan ulasan, mengelompokkan masalah per SKU dan cabang, lalu menyiapkan ringkasan dan balasan untuk ACC.',
    en: 'Customer complaints pile up across marketplaces, Google, and social media in everyday language. Kuon 1 normalises reviews, groups issues by SKU and outlet, and prepares summaries and replies for approval.',
  },
  'audit-kepatuhan-kontrak-vendor': {
    id: 'Draf kontrak pemasok menumpuk di kotak masuk hukum, dan klausul berisiko baru terlihat setelah ditandatangani. Kuon 1 mencocokkan tiap pasal dengan aturan perusahaan dan menandai penyimpangan untuk ditinjau tim hukum.',
    en: 'Vendor drafts sit in the legal inbox, and risky clauses only surface after signature. Kuon 1 checks each clause against company policy and flags deviations for the legal team to review.',
  },
  'asisten-sop-audit-internal': {
    id: 'Menjelang audit, tim memburu pasal SOP yang relevan di puluhan dokumen — kutipan yang salah lebih berbahaya daripada tidak menjawab. Kuon 1 menjawab hanya dari SOP yang berlaku dengan rujukan pasal eksak, dan menandai pertanyaan yang belum terdokumentasi.',
    en: 'Before an audit, teams hunt for the relevant SOP clauses across dozens of documents — a wrong citation is more dangerous than no answer. Kuon 1 answers only from effective SOPs with exact clause citations and flags questions that remain undocumented.',
  },
  'triase-komplain-whatsapp-order': {
    id: 'Ratusan chat pelanggan masuk tiap hari dan dijawab manual dari ingatan. Kuon 1 mengelompokkan maksud pesan, mengecek order dan stok di POS/ERP, lalu menyiapkan draf balasan sebelum ACC.',
    en: 'Hundreds of customer chats arrive daily and are answered by hand from memory. Kuon 1 classifies message intent, checks orders and stock in POS/ERP, and drafts replies before approval.',
  },
  'perbandingan-penawaran-vendor-rfq': {
    id: 'Tiga supplier menjawab RFQ yang sama dengan format, satuan, dan syarat berbeda. Kuon 1 mengekstrak semua penawaran ke satu tabel evaluasi, membandingkan total, dan menandai pilihan termurah yang aman untuk ACC.',
    en: 'Three suppliers answer the same RFQ in different formats, units, and terms. Kuon 1 extracts every quote into one evaluation table, compares totals, and flags the cheapest safe option for approval.',
  },
  'verifikasi-surat-jalan-logistik': {
    id: 'Surat jalan kertas dari puluhan pengiriman baru diperiksa berminggu-minggu kemudian, saat selisih sudah sulit ditagihkan. Kuon 1 membaca surat jalan begitu kembali, mencocokkannya dengan PO, dan menyiapkan klaim selisih untuk ACC.',
    en: 'Paper delivery notes from dozens of shipments are checked weeks later, when differences are hard to claim. Kuon 1 reads each note as it returns, matches it to the PO, and prepares a short-shipment claim for approval.',
  },
  'troubleshooting-mesin-sop-pabrik': {
    id: 'Teknisi berdiri di depan mesin yang berhenti sambil membolak-balik manual ratusan halaman. Kuon 1 membaca gejala dan kode error, mencari langkah di manual dan SOP keselamatan, lalu mengutip sumbernya untuk diputuskan teknisi.',
    en: 'A technician stands in front of a stopped machine flipping through hundreds of manual pages. Kuon 1 reads the symptoms and error code, finds the steps in the manual and safety SOPs, then cites the source for the technician to decide.',
  },
  'ringkasan-rekam-medis-klaim-klinik': {
    id: 'Dokter menulis catatan panjang di sela antrean pasien, lalu staf menebak kelengkapan berkas klaim. Kuon 1 menyusun draf ringkasan terstruktur dan memeriksa kelengkapan klaim di server klinik; verifikasi tenaga medis tetap wajib.',
    en: 'Doctors write long notes between patient queues, then staff guess at claim-file completeness. Kuon 1 drafts structured summaries and checks claim completeness on the clinic server; clinical verification remains mandatory.',
  },
  'onboarding-pengetahuan-turnover-hr': {
    id: 'Staf senior terus menjawab pertanyaan yang sama, sementara karyawan baru butuh panduan sesuai perannya. Kuon 1 menjawab dari SOP per departemen dengan rujukan pasal dan menandai pertanyaan yang belum terdokumentasi.',
    en: 'Senior staff keep answering the same questions while new hires need guidance for their role. Kuon 1 answers from department SOPs with clause citations and flags questions that are still undocumented.',
  },
};
