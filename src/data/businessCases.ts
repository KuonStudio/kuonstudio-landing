// Business Case Dossiers ("Riset Kasus") — research dossiers on where a local,
// private Kuon 1 deployment with a staff-approval harness fits real operations.
// Every case is written in Indonesian (`id`) and English (`en`). The system is
// always referred to as Kuon 1, local/private AI, agent harness, deterministic
// verification, and staff approval (ACC) on the internal company server.

export type SectorId =
  | 'keuangan'
  | 'fnb-ritel'
  | 'legal-kepatuhan'
  | 'operasional-cs'
  | 'logistik-manufaktur'
  | 'kesehatan-sdm';

export interface SectorMeta {
  sector: SectorId;
  idLabel: string;
  enLabel: string;
}

export const SECTORS: SectorMeta[] = [
  { sector: 'keuangan', idLabel: 'Keuangan & Akuntansi', enLabel: 'Finance & Accounting' },
  { sector: 'fnb-ritel', idLabel: 'F&B & Ritel', enLabel: 'F&B & Retail' },
  { sector: 'legal-kepatuhan', idLabel: 'Legal & Kepatuhan', enLabel: 'Legal & Compliance' },
  { sector: 'operasional-cs', idLabel: 'Operasional & CS', enLabel: 'Operations & CS' },
  { sector: 'logistik-manufaktur', idLabel: 'Logistik & Manufaktur', enLabel: 'Logistics & Manufacturing' },
  { sector: 'kesehatan-sdm', idLabel: 'Kesehatan & SDM', enLabel: 'Healthcare & HR' },
];

export interface SummaryStat {
  label: string;
  value: string;
}

export interface WorkflowStep {
  step: string;
  title: string;
  detail: string;
}

export interface CaseCopy {
  sectorLabel: string;
  title: string;
  subtitle: string;
  localAiTag: string;
  summaryStats: SummaryStat[];
  painPoint: { paragraphs: string[]; friction: string[] };
  whyLocalAi: string[];
  kuonSolution: { steps: WorkflowStep[]; blueprintSnippet: string };
  whereAiStops: string[];
  pilotCriteria: string[];
  prepItems: string[];
  tryPrompt: { prompt: string; mode: 'business' | 'general' };
}

export interface BusinessCase {
  slug: string;
  code: string;
  sector: SectorId;
  id: CaseCopy;
  en: CaseCopy;
}

export const BUSINESS_CASES: BusinessCase[] = [
  {
    slug: 'rekonsiliasi-invoice-ap',
    code: '01',
    sector: 'keuangan',
    id: {
      sectorLabel: 'Keuangan & Akuntansi',
      title: 'Rekonsiliasi faktur supplier tanpa ketik ulang',
      subtitle: 'Staf AP mengetik ulang setiap faktur, PO, dan surat jalan ke ERP — lalu tetap harus mencocokkan ketiganya manual satu per satu.',
      localAiTag: 'Tanpa unggah faktur ke cloud',
      summaryStats: [
        { label: 'Target uji 2 minggu', value: '100 faktur dari 3 supplier utama' },
        { label: 'Batas otonomi', value: 'Draf saja, posting menunggu ACC staf AP' },
        { label: 'Jalur integrasi', value: 'ERP lewat API resmi atau impor CSV terverifikasi' },
        { label: 'Kepatuhan & lokasi data', value: 'Dokumen di server internal, retensi sesuai kebijakan pajak' },
      ],
      painPoint: {
        paragraphs: [
          'Di perusahaan menengah, faktur supplier datang tidak seragam: PDF hasil scan, foto dari WhatsApp, kadang Excel lampiran email. Staf accounts payable mengetik nomor faktur, tanggal, item, jumlah, dan pajak ke ERP, lalu mencocokkan PO dan surat jalan secara manual. Pada volume 80 sampai 200 faktur sehari, pekerjaan ini menyedot sore hari dan tetap menyisakan antrean berkas yang belum diperiksa.',
          'Masalahnya bukan hanya lambat. Selisih kecil — jumlah di surat jalan kurang lima dari PO, harga berubah tanpa amandemen PO, nomor faktur yang sama muncul dua kali — sering baru ketahuan saat audit atau saat supplier menagih ulang. Setiap selisih berarti email bolak-balik, tunda pembayaran, dan risiko membayar barang yang belum diterima.',
        ],
        friction: [
          'Ketik ulang dari PDF berbeda format ke field ERP yang kaku, termasuk koreksi salah digit nomor faktur dan nominal.',
          'Pencocokan tiga dokumen satu per satu di layar terpisah; selisih harga dan kuantitas tidak punya satu daftar tunggal untuk ditindaklanjuti.',
          'Faktur duplikat atau faktur tanpa PO lolos karena pengecekan bergantung pada ingatan staf yang sedang kejar tenggat tutup buku.',
        ],
      },
      whyLocalAi: [
        'Faktur memuat harga beli, diskon supplier, NPWP, dan nomor rekening — data yang tidak pantas transit ke layanan cloud publik setiap hari. Karyawan yang frustrasi akan mengunggah PDF ke alat AI umum supaya pekerjaannya cepat; dari sudut perusahaan, itu kebocoran harga beli dan pola pembayaran yang bisa dipakai pesaing untuk menawar lebih murah.',
        'Kuon 1 dipasang di server internal perusahaan dan membaca ERP melalui jalur yang sudah ada (API resmi atau ekspor terjadwal), sehingga dokumen dan data pembayaran tidak meninggalkan jaringan kantor. Biaya juga terukur: volume faktur harian diproses dengan anggaran tetap, bukan kejutan tagihan token pada bulan dengan volume dokumen melonjak.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Ekstrak setiap dokumen', detail: 'Harness agen membaca PDF, foto, dan lampiran email, lalu mengekstrak nomor faktur, tanggal, item, kuantitas, harga, dan pajak ke satu format seragam — tanpa mengubah dokumen sumber.' },
          { step: '02', title: 'Cocokkan tiga arah', detail: 'Untuk setiap faktur, agen menarik PO dan surat jalan terkait dari ERP dan menandai kecocokan atau selisih per baris: kuantitas, harga satuan, dan total pajak.' },
          { step: '03', title: 'Tandai pengecualian, bukan menebak', detail: 'Selisih di luar toleransi yang disepakati — misalnya harga berubah atau kuantitas surat jalan kurang — masuk daftar pengecualian dengan bukti angka dari ketiga dokumen, siap ditanyakan ke supplier.' },
          { step: '04', title: 'Siapkan draf untuk ACC', detail: 'Faktur yang bersih disiapkan sebagai draf posting. Staf AP memeriksa ringkasan selisih nol atau daftar pengecualian, lalu menekan ACC sebelum jurnal masuk ERP.' },
        ],
        blueprintSnippet: `{
  "alur": "rekonsiliasi_invoice_ap",
  "masukan": ["pdf_faktur", "foto_surat_jalan", "po_dari_erp"],
  "cek": ["kuantitas_vs_po", "harga_satuan_vs_po", "faktur_duplikat", "total_pajak"],
  "keluaran": "draf_posting_atau_daftar_pengecualian",
  "acc_staf": "wajib_sebelum_posting"
}`,
      },
      whereAiStops: [
        'Agen tidak pernah memposting jurnal atau menjadwalkan pembayaran; posting dan pembayaran selalu menunggu ACC staf AP.',
        'Bila format faktur tidak terbaca meyakinkan atau PO terkait tidak ditemukan, agen menandai dokumen untuk pemeriksaan manusia dan berhenti — tidak mengarang baris.',
        'Perubahan toleransi selisih, misalnya harga naik 2%, hanya bisa disetujui supervisor, bukan diputuskan agen dari pola historis.',
        'Setiap keputusan cocok atau selisih tercatat di audit log bersama nilai dari ketiga dokumen, sehingga auditor bisa menelusur ulang.',
      ],
      pilotCriteria: [
        'Target uji: pada 100 faktur nyata dari tiga supplier, field kunci faktur terekstrak benar pada minimal 95 faktur dibanding hasil ketik staf.',
        'Target uji: daftar pengecualian menangkap selisih kuantitas dan harga yang sengaja ditanam pada sampel uji, tanpa ada yang lolos sebagai cocok.',
        'Target uji: waktu pencocokan per faktur turun dari hitungan menit manual menjadi di bawah satu menit pemeriksaan draf, terukur dari log waktu staf selama dua minggu.',
      ],
      prepItems: [
        '20–50 faktur, PO, dan surat jalan 1 bulan terakhir dari 3 supplier utama',
        'Akses read-only ERP atau export berkala / folder dokumen AP',
        '1 staf AP senior untuk memberi ACC selama uji 2 minggu',
      ],
      tryPrompt: { prompt: 'Faktur SUP-221: PO-118 tertulis 100 unit @ Rp45.000, surat jalan tertulis 95 unit, total faktur Rp4.500.000. Tolong cocokkan ketiganya dan tunjukkan selisihnya sebelum saya ACC posting.', mode: 'business' },
    },
    en: {
      sectorLabel: 'Finance & Accounting',
      title: 'Supplier invoice reconciliation without retyping',
      subtitle: 'AP staff retype every invoice, PO, and delivery note into the ERP — then still have to match all three by hand.',
      localAiTag: 'No invoice uploads to the cloud',
      summaryStats: [
        { label: '2-week pilot target', value: '100 invoices from 3 main suppliers' },
        { label: 'Autonomy limit', value: 'Drafts only, posting waits for AP staff approval' },
        { label: 'Integration path', value: 'ERP via official API or verified CSV import' },
        { label: 'Compliance & data location', value: 'Documents on the internal server, tax-policy retention' },
      ],
      painPoint: {
        paragraphs: [
          'At mid-sized companies, supplier invoices arrive in every shape: scanned PDFs, WhatsApp photos, sometimes a spreadsheet attached to an email. Accounts payable staff type invoice number, date, items, quantities, and tax into the ERP, then match PO and delivery note manually. At 80 to 200 invoices a day, the work eats the afternoon and still leaves a pile of unchecked files.',
          'Slowness is not the only problem. Small discrepancies — five units short on the delivery note, a price change without a PO amendment, the same invoice number arriving twice — often surface only at audit time or when the supplier bills again. Each discrepancy means email ping-pong, delayed payment, and the risk of paying for goods never received.',
        ],
        friction: [
          'Retyping from differently formatted PDFs into rigid ERP fields, including fixing mistyped invoice numbers and amounts.',
          'Matching three documents one screen at a time, with no single list of price and quantity differences to follow up on.',
          'Duplicate invoices or invoices without a PO slip through because checks depend on the memory of staff racing the month-end deadline.',
        ],
      },
      whyLocalAi: [
        'Invoices carry purchase prices, supplier discounts, tax IDs, and bank account numbers — data that should not transit a public cloud every day. A frustrated employee will upload a PDF to a generic AI tool to get work done faster; from the company’s side, that leaks purchase pricing and payment patterns a competitor could use to underbid.',
        'Kuon 1 runs on the company’s internal server and reads the ERP through existing paths (official API or scheduled exports), so documents and payment data never leave the office network. Cost is predictable too: daily invoice volume runs on a fixed budget, not a surprise token bill in a heavy document month.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Extract every document', detail: 'The agent harness reads PDFs, photos, and email attachments, then extracts invoice number, date, items, quantities, prices, and tax into one uniform format — without altering the source documents.' },
          { step: '02', title: 'Match three ways', detail: 'For each invoice, the agent pulls the related PO and delivery note from the ERP and marks line-by-line agreement or differences: quantity, unit price, and total tax.' },
          { step: '03', title: 'Flag exceptions, never guess', detail: 'Differences beyond the agreed tolerance — a changed price or a short delivery quantity — enter an exception list with the numbers from all three documents as evidence, ready to query with the supplier.' },
          { step: '04', title: 'Prepare a draft for approval', detail: 'Clean invoices become posting drafts. AP staff review the zero-difference summary or the exception list, then press approve before any journal enters the ERP.' },
        ],
        blueprintSnippet: `{
  "workflow": "ap_invoice_reconciliation",
  "inputs": ["invoice_pdf", "delivery_note_photo", "po_from_erp"],
  "checks": ["quantity_vs_po", "unit_price_vs_po", "duplicate_invoice", "total_tax"],
  "output": "posting_draft_or_exception_list",
  "staff_approval": "required_before_posting"
}`,
      },
      whereAiStops: [
        'The agent never posts journals or schedules payments; posting and payment always wait for AP staff approval.',
        'When an invoice format cannot be read confidently or no matching PO exists, the agent flags the document for human review and stops — it never invents lines.',
        'Tolerance changes, such as accepting a 2% price increase, require a supervisor decision, not an agent inference from history.',
        'Every match-or-difference verdict is recorded in the audit log with the values from all three documents, so auditors can retrace it.',
      ],
      pilotCriteria: [
        'Pilot target: across 100 real invoices from three suppliers, key fields are extracted correctly on at least 95 invoices versus staff typing.',
        'Pilot target: the exception list catches the quantity and price differences deliberately planted in the test sample, with none passing as matched.',
        'Pilot target: matching time per invoice falls from manual minutes to under one minute of draft review, measured from staff time logs over two weeks.',
      ],
      prepItems: [
        '20–50 recent invoices, POs, and delivery notes from your top 3 suppliers',
        'Read-only ERP access, a periodic export, or the AP document folder',
        'One senior AP staffer to approve during the 2-week pilot',
      ],
      tryPrompt: { prompt: 'Invoice SUP-221: PO-118 says 100 units @ Rp45,000, the delivery note says 95 units, invoice total Rp4,500,000. Please match all three and show the differences before I approve posting.', mode: 'business' },
    },
  },
  {
    slug: 'tutup-buku-anomali-jurnal',
    code: '02',
    sector: 'keuangan',
    id: {
      sectorLabel: 'Keuangan & Akuntansi',
      title: 'Tutup buku bulanan tanpa anomali jurnal yang lolos',
      subtitle: 'Jurnal koreksi dan selisih HPP menumpuk di akhir bulan, dan anomali kecil yang lolos hari ini menjadi temuan audit bulan depan.',
      localAiTag: 'Data GL tetap internal',
      summaryStats: [
        { label: 'Target uji 2 minggu', value: 'Satu siklus tutup buku pada satu entitas' },
        { label: 'Batas otonomi', value: 'Hanya menandai dan mengusulkan draf, tidak mengubah jurnal' },
        { label: 'Jalur integrasi', value: 'Ekspor GL dan subledger HPP dari ERP' },
        { label: 'Kepatuhan & lokasi data', value: 'Buku besar tidak meninggalkan server internal' },
      ],
      painPoint: {
        paragraphs: [
          'Menjelang tutup buku, tim keuangan menghabiskan hari-hari hanya untuk membuka baris jurnal satu per satu: jurnal manual koreksi, jurnal balik yang lupa dibuat, posting ganda, dan selisih antara stok gudang dengan HPP di buku besar. Pemeriksaan dilakukan dengan filter spreadsheet dan ingatan tentang pola bulan lalu.',
          'Anomali jarang berwujud dramatis. Satu jurnal pendapatan tanpa lawan piutang, satu HPP outlet yang melonjak karena resep tidak diperbarui, atau akun penampung dengan saldo menggantung dua bulan — semuanya kecil, semuanya mudah lolos dari akhir bulan yang sibuk, dan semuanya muncul kembali sebagai temuan audit atau koreksi pajak.',
        ],
        friction: [
          'Ribuan baris jurnal diperiksa mata manusia dalam jendela tutup buku yang pendek; kelelahan membuat baris ganjil terlewat.',
          'Selisih HPP dan margin per produk atau outlet tidak terlihat sampai laporan manajemen terbit, saat pilihan tindak lanjutnya sudah sempit.',
          'Jurnal koreksi ditulis tanpa referensi dokumen yang jelas, sehingga auditor bulan depan harus bertanya ulang dari awal.',
        ],
      },
      whyLocalAi: [
        'Buku besar adalah peta keuangan lengkap perusahaan: margin per produk, beban gaji, hutang, dan posisi kas. Mengunggah ekspor GL ke layanan AI publik demi menemukan anomali berarti menyerahkan peta itu keluar gedung; satu unggahan yang ceroboh sudah cukup merusak posisi negosiasi dengan supplier dan bank.',
        'Dengan Kuon 1 di server internal, agen membaca ekspor GL pada jaringan yang sama, menandai pola yang menyimpang dari kebiasaan akun itu sendiri, lalu berhenti. Verifikasi bersifat deterministik: tanda selalu menyertakan alasan angka yang bisa dihitung ulang staf, bukan firasat model.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Baca GL dan subledger', detail: 'Agen membaca jurnal bulan berjalan beserta subledger HPP atau stok, lalu membangun profil normal tiap akun: jam posting yang lazim, lawan akun yang biasa, dan kisaran nilai wajar.' },
          { step: '02', title: 'Tandai baris menyimpang', detail: 'Baris yang keluar dari profilnya — posting di luar jam biasa, lawan akun tidak lazim, nilai melonjak dari median akun — ditandai dengan alasan angkanya, bukan sekadar label anomali.' },
          { step: '03', title: 'Hubungkan ke bukti pendukung', detail: 'Setiap tanda ditarik ke dokumen sumbernya bila ada: berita acara stok untuk selisih HPP, memo koreksi untuk jurnal manual, persetujuan atasan untuk jurnal balik.' },
          { step: '04', title: 'Sajikan daftar periksa tutup buku', detail: 'Finance menerima daftar prioritas berisi baris yang wajib dijelaskan sebelum tutup, lengkap dengan usulan draf jurnal koreksi yang menunggu ACC.' },
        ],
        blueprintSnippet: `{
  "alur": "tutup_buku_anomali_jurnal",
  "masukan": ["gl_bulan_berjalan", "subledger_hpp", "berita_acara_stok"],
  "cek": ["profil_per_akun", "lawan_tidak_lazim", "posting_di_luar_jam", "saldo_menggantung"],
  "keluaran": "daftar_tanda + draf_jurnal_koreksi",
  "acc_staf": "wajib_sebelum_koreksi"
}`,
      },
      whereAiStops: [
        'Agen tidak mengubah, menghapus, atau memposting jurnal apa pun; agen hanya menandai dan mengusulkan draf koreksi.',
        'Bila alasan suatu baris tidak ditemukan di dokumen pendukung, agen menandainya sebagai belum terjelaskan dan menyerahkannya ke finance — bukan menebak motif posting.',
        'Koreksi yang menyentuh pajak atau laba berjalan selalu menunggu ACC manajer keuangan.',
        'Seluruh tanda dan keputusan staf tersimpan di audit log tutup buku, termasuk tanda yang akhirnya dinyatakan wajar.',
      ],
      pilotCriteria: [
        'Target uji: pada satu siklus tutup buku, daftar tanda menangkap anomali yang sengaja ditempatkan tim keuangan pada data uji dan mayoritas baris yang memang perlu penjelasan menurut reviewer senior.',
        'Target uji: setiap tanda menyertakan alasan angka dan dokumen pendukung, atau pernyataan belum terjelaskan, terverifikasi pada sampel tanda selama uji.',
        'Target uji: waktu penelusuran awal GL berkurang terukur dibanding siklus sebelumnya, tanpa menambah jumlah koreksi yang salah arah.',
      ],
      prepItems: [
        'Ekspor GL 1 bulan + subledger HPP/stok pada bulan yang sama',
        'Daftar jurnal manual & koreksi beserta memo pendukungnya',
        '1 reviewer finance senior untuk daftar periksa tutup buku',
      ],
      tryPrompt: { prompt: 'HPP outlet A bulan ini Rp86.000.000, bulan lalu Rp71.000.000, penjualan hanya naik 4%. Bantu susun daftar pertanyaan pemeriksaan sebelum tutup buku — angka mana yang wajib dijelaskan dulu?', mode: 'business' },
    },
    en: {
      sectorLabel: 'Finance & Accounting',
      title: 'Month-end close without slipped journal anomalies',
      subtitle: 'Correction journals and COGS differences pile up at month-end, and small anomalies that slip through today become audit findings next month.',
      localAiTag: 'GL data stays internal',
      summaryStats: [
        { label: '2-week pilot target', value: 'One close cycle for a single entity' },
        { label: 'Autonomy limit', value: 'Flags and draft proposals only, never edits journals' },
        { label: 'Integration path', value: 'GL and COGS subledger exports from the ERP' },
        { label: 'Compliance & data location', value: 'The general ledger never leaves the internal server' },
      ],
      painPoint: {
        paragraphs: [
          'As month-end approaches, finance teams spend days opening journal lines one by one: manual correction journals, reversal journals someone forgot to book, duplicate postings, and gaps between warehouse stock and COGS in the ledger. The review runs on spreadsheet filters and memory of last month’s patterns.',
          'Anomalies rarely look dramatic. A revenue journal with no receivable counterpart, one outlet’s COGS spiking because a recipe was never updated, or a clearing account hanging for two months — all small, all easy to miss in a busy close, and all back later as audit findings or tax corrections.',
        ],
        friction: [
          'Thousands of journal lines checked by human eyes inside a short close window; fatigue lets odd lines through.',
          'COGS and margin differences by product or outlet stay invisible until the management report lands, when response options are already narrow.',
          'Correction journals written without clear document references, so next month’s auditor has to ask everything all over again.',
        ],
      },
      whyLocalAi: [
        'The general ledger is the company’s complete financial map: margin by product, payroll load, payables, and cash position. Uploading a GL export to a public AI service to hunt anomalies means handing that map outside the building; one careless upload is enough to weaken negotiating positions with suppliers and banks.',
        'With Kuon 1 on the internal server, the agent reads the GL export on the same network, flags patterns that deviate from each account’s own habits, and stops. Verification is deterministic: every flag carries a recomputable numeric reason, not a model hunch.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Read the GL and subledgers', detail: 'The agent reads the current month’s journals plus COGS or stock subledgers, then builds a normal profile per account: usual posting hours, customary counterpart accounts, and a fair value range.' },
          { step: '02', title: 'Flag deviating lines', detail: 'Lines outside their profile — postings at unusual hours, uncommon counterparts, values spiking above the account median — are flagged with the numeric reason, not a bare anomaly label.' },
          { step: '03', title: 'Link to supporting evidence', detail: 'Each flag is tied to its source document when available: the stock count report for COGS differences, the correction memo for manual journals, supervisor approval for reversals.' },
          { step: '04', title: 'Present a close checklist', detail: 'Finance receives a prioritized list of lines that must be explained before close, with draft correction journals proposed and waiting for approval.' },
        ],
        blueprintSnippet: `{
  "workflow": "month_end_journal_anomalies",
  "inputs": ["current_month_gl", "cogs_subledger", "stock_count_report"],
  "checks": ["profile_per_account", "unusual_counterpart", "off_hours_posting", "hanging_balance"],
  "output": "flag_list + draft_correction_journals",
  "staff_approval": "required_before_correction"
}`,
      },
      whereAiStops: [
        'The agent never changes, deletes, or posts journals; it only flags and proposes correction drafts.',
        'When no supporting document explains a line, the agent marks it unexplained and hands it to finance — it never guesses the posting motive.',
        'Corrections touching tax or running profit always wait for the finance manager’s approval.',
        'Every flag and staff decision is kept in the close audit log, including flags ultimately cleared as legitimate.',
      ],
      pilotCriteria: [
        'Pilot target: within one close cycle, the flag list catches the anomalies the finance team deliberately planted in test data plus most lines the senior reviewer agrees needed explanation.',
        'Pilot target: every flag carries a numeric reason and supporting document, or an explicit unexplained mark, verified on a sample of flags during the pilot.',
        'Pilot target: initial GL exploration time measurably drops versus the previous cycle, without adding wrong-direction corrections.',
      ],
      prepItems: [
        'One month of GL export plus the matching COGS/stock subledger',
        'Manual and correction journals with their supporting memos',
        'One senior finance reviewer for the close checklist',
      ],
      tryPrompt: { prompt: 'Outlet A COGS is Rp86,000,000 this month versus Rp71,000,000 last month, while sales rose only 4%. Help me build a pre-close review checklist — which numbers must be explained first?', mode: 'business' },
    },
  },
  {
    slug: 'kontrol-food-cost-stok-fnb',
    code: '03',
    sector: 'fnb-ritel',
    id: {
      sectorLabel: 'F&B & Ritel',
      title: 'Food cost multi-outlet terkendali, resep tetap rahasia',
      subtitle: 'Resep, harga beli, dan stok tiap outlet hidup di spreadsheet terpisah — food cost baru ketahuan bocor setelah uangnya terlanjur keluar.',
      localAiTag: 'Rahasia HPP & resep',
      summaryStats: [
        { label: 'Target uji 2 minggu', value: '3 outlet, 20 menu dengan varians tertinggi' },
        { label: 'Batas otonomi', value: 'Draf PO dan draf koreksi resep, menunggu ACC manajer outlet' },
        { label: 'Jalur integrasi', value: 'POS, kartu stok, dan spreadsheet resep departemen' },
        { label: 'Kepatuhan & lokasi data', value: 'Resep dan HPP tidak meninggalkan server internal' },
      ],
      painPoint: {
        paragraphs: [
          'Grup F&B dengan belasan outlet biasanya menyimpan resep menu, takaran bahan, dan harga beli di spreadsheet yang dirawat orang berbeda-beda. Saat harga ayam naik di pasar, outlet A memperbarui HPP minggu ini, outlet B tiga minggu lagi. Manajer pusat baru melihat food cost menyimpang setelah laporan akhir bulan terbit — dan pada titik itu, satu bulan stok sudah terlanjur salah pesan dan salah porsi.',
          'Kebocoran juga datang dari lantai dapur, bukan hanya spreadsheet: porsi yang menyusut diam-diam saat kru berganti, waste yang tidak dicatat, dan bahan kedaluwarsa yang tetap dipakai. Tanpa pemetaan penjualan POS ke pemakaian bahan baku per resep, selisih teori dan aktual menumpuk menjadi satu angka besar yang tidak bisa dijelaskan ke pemilik.',
        ],
        friction: [
          'Harga beli berubah di pasar sementara HPP menu tetap memakai harga bulan lalu, sehingga margin dilaporkan lebih sehat dari kenyataan.',
          'Stok kartu dan stok fisik selisih terus-menerus; opname menemukan selisih, bukan penyebabnya.',
          'Draf PO bahan baku disusun manual per outlet dari ingatan kepala dapur, rawan pesan berlebih untuk bahan mudah rusak.',
        ],
      },
      whyLocalAi: [
        'Resep dengan gramasi eksak, struktur HPP, dan harga beli per supplier adalah rahasia dagang. Mengunggahnya ke AI cloud publik untuk menghitung ulang food cost berarti menyerahkan formula margin ke pihak ketiga — cukup satu mantan karyawan atau kompetitor yang mengaksesnya, posisi tawar hilang.',
        'Kuon 1 berjalan di server internal perusahaan yang sama dengan POS dan data stok, membaca resep dan harga beli pada jaringan lokal, dan mengembalikan draf analisis. Tidak ada gramasi resep atau harga supplier yang transit ke luar, dan staf outlet tetap bisa bekerja saat koneksi internet kantor bermasalah.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Petakan penjualan ke bahan', detail: 'Agen membaca penjualan POS dan resep terstandar tiap menu, lalu menghitung pemakaian bahan baku teoretis per outlet dan membandingkannya dengan mutasi kartu stok aktual.' },
          { step: '02', title: 'Urutkan varians per menu', detail: 'Menu dengan selisih pemakaian atau lonjakan HPP terbesar ditampilkan pertama, lengkap dengan kontribusi tiap bahan — misalnya ayam yang porsinya menyimpang dari gramasi resep.' },
          { step: '03', title: 'Usulkan koreksi terbatas', detail: 'Agen menyiapkan draf pembaruan harga beli dan draf daftar ulang takaran, tetapi tidak mengubah resep induk; perubahan resep selalu keputusan manajer operasional.' },
          { step: '04', title: 'Susun draf PO dari kebutuhan riil', detail: 'Berdasarkan stok tersisa, umur bahan, dan pola penjualan dua minggu terakhir, agen menyusun draf PO per outlet untuk diperiksa kepala dapur sebelum diteruskan ke purchasing.' },
        ],
        blueprintSnippet: `{
  "alur": "kontrol_food_cost_fnb",
  "masukan": ["penjualan_pos", "resep_standar", "kartu_stok", "harga_beli_terakhir"],
  "cek": ["pemakaian_teoritis_vs_aktual", "lonjakan_hpp_per_menu", "umur_stok_bahan"],
  "keluaran": "daftar_varians + draf_po_bahan",
  "acc_staf": "manajer_outlet_sebelum_po"
}`,
      },
      whereAiStops: [
        'Agen tidak mengubah resep induk, harga jual, atau kartu stok; ia hanya mengusulkan draf yang menunggu ACC manajer outlet.',
        'Bila penjualan POS dan resep tidak bisa dipetakan (menu musiman tanpa resep), agen menandainya belum terpetakan dan berhenti, bukan mengarang takaran.',
        'PO hanya menjadi draf — pengiriman ke supplier dan pembayaran selalu oleh purchasing manusia.',
        'Akses resep mengikuti peran: kru outlet hanya melihat takaran porsinya, harga beli dan HPP hanya untuk manajer dan finance.',
      ],
      pilotCriteria: [
        'Target uji: pada 3 outlet uji, daftar varians menunjuk menu dan bahan penyumbang selisih terbesar yang terkonfirmasi opname fisik selama dua minggu.',
        'Target uji: perhitungan pemakaian teoretis dari POS dan resep cocok dengan hitung ulang manual pada sampel menu uji, tanpa selisih formula.',
        'Target uji: draf PO yang disetujui manajer mengurangi pesan bahan mudah rusak berlebih dibanding dua minggu sebelumnya, terukur dari nilai waste tercatat.',
      ],
      prepItems: [
        'Data penjualan POS 2 minggu + resep standar menu terlaris',
        'Kartu stok / mutasi bahan baku outlet pilot',
        '1 kepala dapur atau manajer outlet untuk takar ulang dan ACC PO',
      ],
      tryPrompt: { prompt: 'Menu Nasi Ayam Geprek terjual 412 porsi minggu ini. Resep: nasi 150g, ayam 120g, sambal 30g. Stok berkurang: beras 68kg, ayam 55kg, cabai 16kg. Bantu hitung pemakaian teoretis dan selisihnya per bahan.', mode: 'business' },
    },
    en: {
      sectorLabel: 'F&B & Retail',
      title: 'Multi-outlet food cost under control, recipes stay secret',
      subtitle: 'Recipes, purchase prices, and per-outlet stock live in separate spreadsheets — food cost leaks are only visible after the money has gone.',
      localAiTag: 'COGS & recipe secrets',
      summaryStats: [
        { label: '2-week pilot target', value: '3 outlets, top 20 highest-variance menu items' },
        { label: 'Autonomy limit', value: 'Draft POs and draft recipe corrections, outlet manager approval required' },
        { label: 'Integration path', value: 'POS, stock cards, and department recipe sheets' },
        { label: 'Compliance & data location', value: 'Recipes and COGS never leave the internal server' },
      ],
      painPoint: {
        paragraphs: [
          'An F&B group with a dozen outlets usually keeps menu recipes, ingredient measures, and purchase prices in spreadsheets maintained by different people. When chicken prices jump at the market, outlet A updates COGS this week and outlet B three weeks later. Head office only sees food cost drifting after the month-end report — by then a month of stock has already been ordered and portioned wrong.',
          'Leakage also comes from the kitchen floor, not just spreadsheets: portions quietly shrinking when crews rotate, unrecorded waste, and expired ingredients still in use. Without mapping POS sales to ingredient usage per recipe, the theoretical-versus-actual gap accumulates into one large number nobody can explain to the owner.',
        ],
        friction: [
          'Purchase prices move at the market while menu COGS still uses last month’s prices, so reported margins look healthier than reality.',
          'Stock cards and physical stock disagree constantly; stocktaking finds the difference, never the cause.',
          'Raw material POs are drafted manually per outlet from the head cook’s memory, prone to over-ordering perishables.',
        ],
      },
      whyLocalAi: [
        'Exact-grammage recipes, COGS structures, and per-supplier purchase prices are trade secrets. Uploading them to a public cloud AI to recompute food cost means handing the margin formula to a third party — one former employee or competitor with access is enough to lose negotiating power.',
        'Kuon 1 runs on the same internal company server as the POS and stock data, reads recipes and purchase prices on the local network, and returns draft analysis. No recipe grammage or supplier price transits outside, and outlet staff keep working when the office internet drops.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Map sales to ingredients', detail: 'The agent reads POS sales and each menu’s standard recipe, computes theoretical ingredient usage per outlet, and compares it with actual stock-card movements.' },
          { step: '02', title: 'Rank variance by menu', detail: 'Menus with the largest usage gaps or COGS jumps surface first, broken down by ingredient contribution — for example chicken portions drifting from recipe grammage.' },
          { step: '03', title: 'Propose bounded corrections', detail: 'The agent prepares draft purchase-price updates and draft re-measure lists, but never edits the master recipe; recipe changes remain an operations manager decision.' },
          { step: '04', title: 'Draft POs from real need', detail: 'From remaining stock, ingredient shelf life, and the last two weeks of sales patterns, the agent drafts a PO per outlet for the head cook to check before purchasing sees it.' },
        ],
        blueprintSnippet: `{
  "workflow": "fnb_food_cost_control",
  "inputs": ["pos_sales", "standard_recipes", "stock_cards", "latest_purchase_prices"],
  "checks": ["theoretical_vs_actual_usage", "cogs_jump_per_menu", "ingredient_shelf_life"],
  "output": "variance_list + draft_ingredient_po",
  "staff_approval": "outlet_manager_before_po"
}`,
      },
      whereAiStops: [
        'The agent never edits master recipes, selling prices, or stock cards; it only proposes drafts that wait for the outlet manager’s approval.',
        'When POS sales cannot be mapped to a recipe (seasonal menu without a standard), the agent marks it unmapped and stops, rather than inventing measures.',
        'POs stay drafts — sending orders to suppliers and paying remain human purchasing tasks.',
        'Recipe access follows roles: outlet crew see only their portion measures, while purchase prices and COGS are limited to managers and finance.',
      ],
      pilotCriteria: [
        'Pilot target: across 3 pilot outlets, the variance list identifies the menus and ingredients behind the largest gaps, confirmed by physical stocktake over two weeks.',
        'Pilot target: theoretical-usage calculations from POS and recipes match manual recomputation on the sampled menu items, with no formula differences.',
        'Pilot target: manager-approved draft POs reduce over-ordering of perishables versus the prior two weeks, measured from recorded waste value.',
      ],
      prepItems: [
        '2 weeks of POS sales plus standard recipes for best-selling menus',
        'Stock cards / ingredient movements for the pilot outlet',
        'One head cook or outlet manager to re-measure and approve POs',
      ],
      tryPrompt: { prompt: 'Nasi Ayam Geprek sold 412 portions this week. Recipe: 150g rice, 120g chicken, 30g sambal. Stock decreased: 68kg rice, 55kg chicken, 16kg chili. Please compute theoretical usage and variance per ingredient.', mode: 'business' },
    },
  },
  {
    slug: 'analisis-ulasan-retensi-ritel',
    code: '04',
    sector: 'fnb-ritel',
    id: {
      sectorLabel: 'F&B & Ritel',
      title: 'Ribuan ulasan menjadi peta masalah per SKU dan cabang',
      subtitle: 'Keluhan pelanggan menumpuk di marketplace, Google, dan media sosial dengan bahasa slang — tidak ada yang punya waktu membacanya satu per satu.',
      localAiTag: 'Tanpa ekspor data konsumen',
      summaryStats: [
        { label: 'Target uji 2 minggu', value: '8.000 ulasan, 30 hari terakhir, semua platform' },
        { label: 'Batas otonomi', value: 'Peta masalah saja, tindak lanjut oleh manajer area' },
        { label: 'Jalur integrasi', value: 'Ekspor ulasan platform dan data POS per SKU' },
        { label: 'Kepatuhan & lokasi data', value: 'Teks ulasan diproses lokal, tanpa data identitas konsumen' },
      ],
      painPoint: {
        paragraphs: [
          'Ritel dan F&B menerima ulasan di marketplace, Google Maps, Instagram, dan TikTok setiap hari. Isinya spesifik dan bisa ditindaklanjuti — ayam dingin di cabang tertentu, susu kedaluwarsa dekat kasir, antrean layanan yang membengkak — tetapi tersebar di lima dasbor dengan bahasa Indonesia campuran slang, singkatan, dan emoji. Membacanya manual berarti memilih, dan pilihan manusia yang lelah selalu melewatkan pola.',
          'Akibatnya, masalah yang sama muncul berulang di cabang yang sama selama berbulan-bulan sebelum ada yang menyadarinya sebagai pola, bukan kumpulan komplain lepas. SKU bermasalah tetap dipesan, staf cabang yang dikeluhkan tetap ditugaskan di jam ramai, dan retensi pelanggan diam-diam turun karena alasan yang sebenarnya sudah ditulis pelanggan sendiri.',
        ],
        friction: [
          'Ribuan ulasan tidak terbaca tuntas; tim hanya membaca yang paling keras suaranya atau yang viral, bukan yang paling sering.',
          'Keluhan Bahasa Indonesia nonformal — singkatan, typo, slang daerah — lolos dari filter kata kunci sederhana.',
          'Tidak ada pemetaan keluhan ke SKU dan cabang, sehingga perbaikan diarahkan ke produk yang salah atau cabang yang salah.',
        ],
      },
      whyLocalAi: [
        'Ulasan pelanggan memuat nama akun, foto, lokasi, dan kadang nomor telepon atau keluhan kesehatan — data pribadi yang pengumpulannya dan pemindahannya ke luar negeri tunduk pada UU PDP No. 27/2022. Mengekspor ribuan ulasan mentah ke layanan AI cloud publik untuk diringkas adalah pemindahan data pribadi dalam skala besar tanpa kebutuhan nyata.',
        'Kuon 1 memproses teks ulasan di server internal: akun dinetralkan sebelum analisis, hasil akhirnya peta agregat per SKU dan cabang tanpa identitas konsumen. Tim ritel mendapat pola yang bisa ditindaklanjuti, sementara data pribadi pelanggan tidak pernah meninggalkan gedung.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Normalisasi teks ulasan', detail: 'Agen membaca ulasan apa adanya — slang, singkatan, dan typo termasuk — lalu menormalkannya ke tema keluhan atau pujian tanpa mengubah makna, dan menanggalkan identitas akun.' },
          { step: '02', title: 'Petakan ke SKU dan cabang', detail: 'Setiap tema dihubungkan ke produk dan cabang yang disebut atau tersirat, lalu dihitung frekuensinya; keluhan langka dibedakan dari keluhan sistemik yang berulang.' },
          { step: '03', title: 'Bedakan gejala dan pola', detail: 'Agen memisahkan insiden tunggal (satu hari, satu pelanggan marah) dari pola menetap (keluhan sama di cabang sama selama empat minggu) dan mengurutkan pola menurut frekuensi dan dampak ke rating.' },
          { step: '04', title: 'Serahkan peta tindak lanjut', detail: 'Manajer area menerima tabel prioritas: SKU atau cabang, tema keluhan, frekuensi, dan contoh ulasan teranonimkan — cukup untuk memutuskan perbaikan tanpa membuka ribuan teks mentah.' },
        ],
        blueprintSnippet: `{
  "alur": "peta_ulasan_per_sku_cabang",
  "masukan": ["ulasan_marketplace", "ulasan_google", "data_pos_per_sku"],
  "cek": ["normalisasi_bahasa_nonformal", "frekuensi_tema", "pola_berulang_4_minggu"],
  "keluaran": "tabel_prioritas_tanpa_identitas",
  "acc_staf": "manajer_area_sebelum_tindak_lanjut"
}`,
      },
      whereAiStops: [
        'Agen tidak menghubungi pelanggan, membalas ulasan, atau mengubah data POS; keluaran hanya peta masalah untuk keputusan manusia.',
        'Ulasan yang menyebut dugaan pelanggaran berat — keracunan, kekerasan, diskriminasi — ditandai khusus untuk ditangani manajer, bukan diringkas biasa.',
        'Bila cabang atau SKU disebut tidak jelas, agen menandainya ambigu dan tidak memaksakan pemetaan.',
        'Identitas akun dan data kontak tidak pernah masuk laporan; contoh ulasan selalu dalam bentuk teranonimkan.',
      ],
      pilotCriteria: [
        'Target uji: pada 8.000 ulasan uji, pengelompokan tema diverifikasi manual pada sampel acak dan mayoritas tema cocok dengan penilaian manusia.',
        'Target uji: pola berulang yang sudah dikenal operasional (misalnya keluhan dingin di cabang tertentu) muncul di urutan atas peta tanpa diberi tahu sebelumnya.',
        'Target uji: tidak ditemukan satu pun identitas akun atau kontak pribadi pada laporan pilot, dan tidak ada teks ulasan mentah yang terkirim ke luar jaringan.',
      ],
      prepItems: [
        'Ekspor ulasan 30 hari terakhir dari marketplace/Google (teranonimkan)',
        'Data POS per SKU dan cabang untuk pemetaan produk',
        '1 manajer area untuk memvalidasi peta masalah',
      ],
      tryPrompt: { prompt: 'Ringkas 5 ulasan ini jadi tema keluhan per produk: (1) ayamnya dingin bgt di Sudirman pdhl baru mateng (2) susunya expired, untung ketauan kasir (3) antre lamaaa bgt malem minggu (4) sambelnya beda rasanya dari biasanya (5) kasirnya ramah, packaging rapi. Cabang mana dan produk apa yang paling sering dikeluhkan?', mode: 'general' },
    },
    en: {
      sectorLabel: 'F&B & Retail',
      title: 'Thousands of reviews turned into an issue map by SKU and outlet',
      subtitle: 'Customer complaints pile up across marketplaces, Google, and social media in slang-heavy Indonesian — nobody has time to read them one by one.',
      localAiTag: 'No consumer data export',
      summaryStats: [
        { label: '2-week pilot target', value: '8,000 reviews, trailing 30 days, all platforms' },
        { label: 'Autonomy limit', value: 'Issue map only, follow-up by the area manager' },
        { label: 'Integration path', value: 'Platform review exports and POS data per SKU' },
        { label: 'Compliance & data location', value: 'Review text processed locally, no consumer identity data' },
      ],
      painPoint: {
        paragraphs: [
          'Retail and F&B teams receive reviews on marketplaces, Google Maps, Instagram, and TikTok every day. The content is specific and actionable — cold chicken at a particular outlet, expired milk near the register, swelling service queues — but scattered across five dashboards in Indonesian mixed with slang, abbreviations, and emoji. Reading manually means sampling, and tired humans always miss patterns.',
          'So the same problem resurfaces at the same outlet for months before anyone sees it as a pattern rather than loose complaints. The problem SKU keeps getting ordered, the complained-about staff member keeps working peak hours, and customer retention quietly falls for reasons customers already wrote down themselves.',
        ],
        friction: [
          'Thousands of reviews never get read fully; teams only see the loudest or the viral ones, not the most frequent.',
          'Informal Indonesian complaints — abbreviations, typos, regional slang — slip past simple keyword filters.',
          'No mapping from complaints to SKUs and outlets, so fixes land on the wrong product or the wrong branch.',
        ],
      },
      whyLocalAi: [
        'Customer reviews carry account names, photos, locations, and sometimes phone numbers or health complaints — personal data whose collection and cross-border transfer fall under Indonesia’s PDP Law No. 27/2022. Exporting thousands of raw reviews to a public cloud AI for summarization is large-scale personal-data transfer without real necessity.',
        'Kuon 1 processes review text on the internal server: accounts are neutralized before analysis, and the output is an aggregate map by SKU and outlet with no consumer identity. The retail team gets actionable patterns while customer personal data never leaves the building.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Normalize review text', detail: 'The agent reads reviews as written — slang, abbreviations, and typos included — normalizes them into complaint or praise themes without changing meaning, and strips account identity.' },
          { step: '02', title: 'Map to SKU and outlet', detail: 'Each theme is tied to the product and outlet mentioned or implied, then counted; rare complaints are separated from recurring systemic ones.' },
          { step: '03', title: 'Separate incidents from patterns', detail: 'The agent distinguishes one-off incidents (one day, one angry customer) from persistent patterns (the same complaint at the same outlet for four weeks), ranked by frequency and rating impact.' },
          { step: '04', title: 'Hand over an action map', detail: 'The area manager receives a priority table: SKU or outlet, complaint theme, frequency, and anonymized example reviews — enough to decide fixes without opening thousands of raw texts.' },
        ],
        blueprintSnippet: `{
  "workflow": "review_issue_map_by_sku_outlet",
  "inputs": ["marketplace_reviews", "google_reviews", "pos_data_per_sku"],
  "checks": ["informal_language_normalization", "theme_frequency", "recurring_pattern_4_weeks"],
  "output": "priority_table_without_identity",
  "staff_approval": "area_manager_before_follow_up"
}`,
      },
      whereAiStops: [
        'The agent never contacts customers, replies to reviews, or changes POS data; output is only an issue map for human decisions.',
        'Reviews alleging serious misconduct — food poisoning, violence, discrimination — are specially flagged for a manager, not ordinarily summarized.',
        'When the outlet or SKU is unclear, the agent marks the mapping ambiguous instead of forcing one.',
        'Account identities and contact details never enter reports; example reviews always appear in anonymized form.',
      ],
      pilotCriteria: [
        'Pilot target: across 8,000 test reviews, theme grouping is manually verified on a random sample and most themes agree with human judgment.',
        'Pilot target: operationally known recurring patterns (for example cold food at a specific outlet) surface at the top of the map without being pre-disclosed.',
        'Pilot target: zero account identities or private contacts appear in pilot reports, and no raw review text leaves the network.',
      ],
      prepItems: [
        'Trailing 30 days of review exports from marketplaces/Google (anonymized)',
        'POS data by SKU and branch for product mapping',
        'One area manager to validate the issue map',
      ],
      tryPrompt: { prompt: 'Summarize these 5 Indonesian reviews into complaint themes per product: (1) ayamnya dingin bgt di Sudirman pdhl baru mateng (2) susunya expired, untung ketauan kasir (3) antre lamaaa bgt malem minggu (4) sambelnya beda rasanya dari biasanya (5) kasirnya ramah, packaging rapi. Which outlet and product draw the most complaints?', mode: 'general' },
    },
  },
  {
    slug: 'audit-kepatuhan-kontrak-vendor',
    code: '05',
    sector: 'legal-kepatuhan',
    id: {
      sectorLabel: 'Legal & Kepatuhan',
      title: 'Review kontrak vendor mengikuti playbook internal',
      subtitle: 'Draf kontrak dari vendor menunggu di inbox legal berminggu-minggu, dan klausul risikonya baru ketahuan setelah tanda tangan.',
      localAiTag: 'Tanpa kebocoran kontrak',
      summaryStats: [
        { label: 'Target uji 2 minggu', value: '20 draf kontrak vendor dari 6 kategori berbeda' },
        { label: 'Batas otonomi', value: 'Tabel temuan saja, keputusan tetap di legal internal' },
        { label: 'Jalur integrasi', value: 'Playbook klausul internal dan arsip kontrak di DMS' },
        { label: 'Kepatuhan & lokasi data', value: 'Kontrak tidak meninggalkan server internal perusahaan' },
      ],
      painPoint: {
        paragraphs: [
          'Setiap vendor baru atau perpanjangan kontrak besar menghasilkan draf 20 sampai 60 halaman. Tim legal kecil membacanya sekuensial: periksa klausul batas tanggung jawab, penalti, kerahasiaan, perlindungan data pribadi, dan hak pemutusan. Draf menumpuk karena pekerjaan ini tidak bisa dibagi tanpa risiko tiap pembaca memakai standar berbeda.',
          'Yang berisiko bukan klausul yang jelas salah, melainkan klausul yang diam-diam menyimpang dari playbook: batas tanggung jawab dipagari lebih rendah dari standar, pemrosesan data pribadi tanpa klausul pengendali-prosesor, atau perpanjangan otomatis tanpa pemberitahuan. Klausul semacam itu lolos ketika reviewer lelah atau ketika tenggat bisnis menekan untuk segera tanda tangan.',
        ],
        friction: [
          'Review bergantung pada satu atau dua orang legal; antrean draf menunda pengadaan dan proyek berjalan tanpa kontrak final.',
          'Penyimpangan dari playbook internal tersembunyi dalam bahasa hukum yang berbeda-beda dari tiap vendor, sulit dibandingkan manual.',
          'Tidak ada catatan konsisten soal klausul apa yang pernah dinegosiasikan atau diterima, sehingga posisi yang sama dinegosiasikan ulang dari awal.',
        ],
      },
      whyLocalAi: [
        'Kontrak vendor memuat harga, struktur penalti, dan klausul kerahasiaan yang secara langsung memengaruhi posisi negosiasi perusahaan. Mengunggah draf ke AI cloud publik — apalagi alat yang dipakai pribadi karyawan — dapat membocorkan syarat yang belum final dan melemahkan tawar-menawar dengan vendor yang sama di meja sebelah.',
        'Kuon 1 membaca kontrak pada server internal, membandingkannya terhadap playbook klausul milik perusahaan sendiri yang tersimpan lokal, dan mengembalikan tabel temuan dengan kutipan pasal eksak. Dokumen tidak transit ke pihak ketiga, dan jejak review tercatat untuk audit internal.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Petakan klausul per kategori', detail: 'Agen memecah draf menjadi kategori playbook perusahaan — tanggung jawab, penalti, kerahasiaan, pemrosesan data pribadi, pemutusan, perpanjangan — dan menempatkan setiap pasal ke kategorinya.' },
          { step: '02', title: 'Bandingkan dengan playbook', detail: 'Setiap kategori dibandingkan dengan posisi standar, posisi boleh-negosiasi, dan garis merah perusahaan; penyimpangan ditandai beserta pasal eksak dari draf dan dari playbook.' },
          { step: '03', title: 'Urutkan menurut risiko bisnis', detail: 'Temuan diurutkan dari yang mengubah eksposur finansial atau hukum terbesar (batas tanggung jawab, penalti, alih data), bukan dari urutan halaman dokumen.' },
          { step: '04', title: 'Siapkan draf memo review', detail: 'Legal menerima tabel temuan berisi klausul, kutipan, penyimpangan, dan usulan redaksional — siap dibagikan ke bisnis tanpa membaca ulang 60 halaman.' },
        ],
        blueprintSnippet: `{
  "alur": "review_kontrak_vs_playbook",
  "masukan": ["draf_kontrak_vendor", "playbook_klausul_internal"],
  "cek": ["batas_tanggung_jawab", "penalti", "kerahasiaan", "prosesor_data_pribadi", "pemutusan"],
  "keluaran": "tabel_temuan_dengan_kutipan_pasal",
  "acc_staf": "legal_internal_sebelum_negosiasi"
}`,
      },
      whereAiStops: [
        'Agen tidak memberi nasihat hukum final dan tidak menyetujui kontrak apa pun; ia hanya memetakan penyimpangan dari playbook perusahaan sendiri.',
        'Bila klausul ambigu atau playbook tidak punya posisi untuk kategorinya, agen menandainya perlu keputusan legal dan berhenti — bukan memilih tafsir.',
        'Usulan redaksional adalah draf untuk reviewer manusia; pengiriman ke vendor selalu oleh staf legal.',
        'Kontrak yang melibatkan data pribadi spesifik atau regulasi sektor ditandai wajib eskalasi ke penasihat hukum eksternal bila playbook mensyaratkan.',
      ],
      pilotCriteria: [
        'Target uji: pada 20 draf uji, temuan klausul berisiko yang diketahui reviewer senior (termasuk penyimpangan yang sengaja ditanam) mayoritas tertangkap dengan kutipan pasal benar.',
        'Target uji: setiap temuan dapat ditelusur ke pasal draf dan pasal playbook dalam waktu kurang dari satu menit per temuan oleh reviewer manusia.',
        'Target uji: tidak ada draf kontrak pilot yang tersimpan atau terkirim di luar server internal, terverifikasi dari log akses dokumen.',
      ],
      prepItems: [
        '20–30 draf kontrak vendor terakhir + playbook internal versi berlaku',
        'Posisi standar: batas tanggung jawab, penalti, dan klausul data (DPA)',
        '1 penanggung jawab legal untuk ACC memo review',
      ],
      tryPrompt: { prompt: 'Draf kontrak vendor saya menulis: tanggung jawab penyedia dibatasi maksimal sebesar nilai 1 bulan invoice, data pribadi diproses tanpa klausul pengendali-prosesor, dan kontrak perpanjangan otomatis. Playbook kami mewajibkan batas tanggung jawab minimal 12 bulan invoice dan klausul prosesor data. Tolong petakan penyimpangannya dan pasal mana yang harus dinegosiasi dulu.', mode: 'general' },
    },
    en: {
      sectorLabel: 'Legal & Compliance',
      title: 'Vendor contract review against your internal playbook',
      subtitle: 'Vendor drafts sit in the legal inbox for weeks, and their risk clauses are only discovered after signature.',
      localAiTag: 'No contract leakage',
      summaryStats: [
        { label: '2-week pilot target', value: '20 vendor drafts across 6 contract categories' },
        { label: 'Autonomy limit', value: 'Findings table only, decisions stay with in-house legal' },
        { label: 'Integration path', value: 'Internal clause playbook and DMS contract archive' },
        { label: 'Compliance & data location', value: 'Contracts never leave the internal company server' },
      ],
      painPoint: {
        paragraphs: [
          'Every new vendor or major renewal produces a draft of 20 to 60 pages. A small legal team reads sequentially: liability caps, penalties, confidentiality, personal-data protection, termination rights. Drafts pile up because the work cannot be split without every reader applying a different standard.',
          'The real risk is not clauses that are obviously wrong, but clauses quietly deviating from the playbook: a liability cap set below standard, personal-data processing without controller-processor terms, auto-renewal without notice. Such clauses slip through when the reviewer is tired or business deadlines press for a quick signature.',
        ],
        friction: [
          'Review depends on one or two legal staff; the draft queue stalls procurement and projects run without final contracts.',
          'Deviations from the internal playbook hide inside each vendor’s different legal wording, hard to compare by hand.',
          'No consistent record of which clauses were ever negotiated or accepted, so the same position gets renegotiated from the beginning.',
        ],
      },
      whyLocalAi: [
        'Vendor contracts carry pricing, penalty structures, and confidentiality clauses that directly shape the company’s negotiating position. Uploading drafts to a public cloud AI — worse, to a personal employee tool — can leak not-yet-final terms and weaken bargaining with the same vendor at the next table.',
        'Kuon 1 reads contracts on the internal server, compares them against the company’s own locally stored clause playbook, and returns a findings table with exact clause citations. Documents never transit a third party, and the review trail is recorded for internal audit.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Map clauses by category', detail: 'The agent breaks the draft into the company playbook categories — liability, penalties, confidentiality, personal-data processing, termination, renewal — and places every clause into its category.' },
          { step: '02', title: 'Compare against the playbook', detail: 'Each category is checked against the company’s standard position, negotiable range, and red lines; deviations are flagged with the exact clause from both the draft and the playbook.' },
          { step: '03', title: 'Rank by business risk', detail: 'Findings are ordered by largest financial or legal exposure (liability caps, penalties, data transfers), not by document page order.' },
          { step: '04', title: 'Draft the review memo', detail: 'Legal receives a findings table with clause, quotation, deviation, and proposed wording — ready to share with the business without rereading 60 pages.' },
        ],
        blueprintSnippet: `{
  "workflow": "contract_review_vs_playbook",
  "inputs": ["vendor_contract_draft", "internal_clause_playbook"],
  "checks": ["liability_cap", "penalties", "confidentiality", "data_processor_terms", "termination"],
  "output": "findings_table_with_clause_quotes",
  "staff_approval": "in_house_legal_before_negotiation"
}`,
      },
      whereAiStops: [
        'The agent gives no final legal advice and approves no contracts; it only maps deviations from the company’s own playbook.',
        'When a clause is ambiguous or the playbook has no position for its category, the agent marks it as requiring a legal decision and stops — it never picks an interpretation.',
        'Proposed wording is a draft for a human reviewer; sending anything to the vendor is always done by legal staff.',
        'Contracts involving specific personal data or sector regulation are flagged for mandatory escalation to external counsel when the playbook requires it.',
      ],
      pilotCriteria: [
        'Pilot target: across 20 test drafts, most risky clauses known to the senior reviewer (including deliberately planted deviations) are caught with correct clause citations.',
        'Pilot target: a human reviewer can trace every finding to the draft clause and playbook clause in under one minute per finding.',
        'Pilot target: no pilot contract draft is stored or sent outside the internal server, verified from document access logs.',
      ],
      prepItems: [
        '20–30 recent vendor contract drafts plus the current internal playbook',
        'Standard positions: liability cap, penalties, and data clauses (DPA)',
        'One legal owner to approve the review memo',
      ],
      tryPrompt: { prompt: 'My vendor draft says: provider liability is capped at 1 month of invoices, personal data is processed without controller-processor terms, and the contract auto-renews. Our playbook requires a liability cap of at least 12 months of invoices and a data-processor clause. Please map the deviations and say which clauses to negotiate first.', mode: 'general' },
    },
  },
  {
    slug: 'asisten-sop-audit-internal',
    code: '06',
    sector: 'legal-kepatuhan',
    id: {
      sectorLabel: 'Legal & Kepatuhan',
      title: 'Asisten SOP dan bukti audit dengan sitasi pasal eksak',
      subtitle: 'Menjelang audit, tim memburu pasal SOP yang relevan di puluhan dokumen — dan jawaban yang salah kutip lebih berbahaya daripada tidak menjawab.',
      localAiTag: 'Sitasi pasal, guard abstain',
      summaryStats: [
        { label: 'Target uji 2 minggu', value: '50 pertanyaan audit nyata dari 3 departemen' },
        { label: 'Batas otonomi', value: 'Menjawab dengan sitasi atau abstain, tanpa menafsir baru' },
        { label: 'Jalur integrasi', value: 'Repositori SOP dan dokumen mutu di DMS internal' },
        { label: 'Kepatuhan & lokasi data', value: 'SOP internal tidak meninggalkan server perusahaan' },
      ],
      painPoint: {
        paragraphs: [
          'Perusahaan menengah menyimpan SOP dalam ratusan PDF dan dokumen pengolah kata: versi lama yang sudah diganti masih beredar, pasal yang sama ditulis dua departemen dengan redaksi berbeda, dan tidak ada indeks siapa pemilik tiap aturan. Ketika auditor internal atau eksternal bertanya, jawabannya bergantung pada siapa yang kebetulan ingat pasal mana.',
          'Dua minggu sebelum audit adalah periode paling mahal: tim quality dan compliance menghabiskan hari-hari hanya untuk menemukan bukti bahwa prosedur tertentu memang tertulis, mengumpulkan tangkapan layar bukti pelaksanaan, dan menyusun daftar yang bisa ditunjukkan auditor. Setiap pertanyaan sederhana — berapa lama retensi dokumen mutu, siapa yang berhak menyetujui penyimpangan — bertransformasi menjadi perburuan dokumen.',
        ],
        friction: [
          'Tidak ada satu pintu untuk bertanya ke seluruh SOP; staf harus tahu dokumen mana yang memuat jawabannya sebelum bisa bertanya.',
          'Versi kadaluarsa masih bisa dikutip sebagai jawaban, sehingga bukti audit yang diserahkan bisa berasal dari aturan yang sudah tidak berlaku.',
          'Jawaban AI umum yang percaya diri tetapi tanpa sitasi pasal menyesatkan tim audit lebih jauh daripada tidak menjawab sama sekali.',
        ],
      },
      whyLocalAi: [
        'SOP internal memuat struktur organisasi, batas kewenangan tanda tangan, harga transfer, dan detail proses yang tidak untuk konsumsi publik. Mengunggahnya ke AI cloud publik demi pencarian cepat membuka seluruh buku operasi perusahaan — termasuk dokumen yang oleh regulasi sektor memang wajib disimpan di dalam negeri atau di sistem terkendali.',
        'Kuon 1 dipasang di server internal dan hanya menjawab dari repositori SOP yang terkurasi: setiap jawaban membawa sitasi dokumen, nomor pasal, dan versi yang berlaku. Bila pasal yang relevan tidak ada, guard abstain membuat agen menyatakan tidak menemukan aturan — perilaku paling aman untuk konteks audit.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Indeks SOP yang berlaku saja', detail: 'Agen hanya mengindeks dokumen SOP versi berlaku beserta pemilik, nomor versi, dan tanggal efektif; versi lama ditandai tidak aktif dan tidak pernah dikutip sebagai jawaban.' },
          { step: '02', title: 'Jawab dengan sitasi pasal eksak', detail: 'Setiap jawaban menyertakan kutipan pasal, nama dokumen, dan nomor versi, sehingga auditor bisa memeriksa sumbernya dalam hitungan detik — verifikasi deterministik, bukan ringkasan bebas.' },
          { step: '03', title: 'Abstain bila aturan tidak ada', detail: 'Bila tidak ada pasal yang mengatur pertanyaan tersebut, agen menjawab tidak ditemukan di SOP berlaku dan menyarankan pemilik dokumen yang tepat untuk dimintai keputusan.' },
          { step: '04', title: 'Kumpulkan paket bukti audit', detail: 'Pertanyaan yang berulang selama persiapan audit dicatat sebagai daftar bukti: pasal terkait, dokumen pendukung yang diminta, dan status pemiliknya — siap diserahkan ke auditor.' },
        ],
        blueprintSnippet: `{
  "alur": "assistant_sop_abstain",
  "masukan": ["pertanyaan_staf", "repositori_sop_versi_berlaku"],
  "cek": ["pasal_ditemukan", "versi_masih_berlaku", "pemilik_dokumen"],
  "keluaran": "jawaban_dengan_sitasi_atau_abstain",
  "acc_staf": "pemilik_sop_untuk_tafsir_baru"
}`,
      },
      whereAiStops: [
        'Agen tidak membuat aturan baru dan tidak menafsir pasal yang ambigu; tafsir selalu milik pemilik SOP, dan agen hanya menunjukkannya.',
        'Bila pasal tidak ditemukan, agen abstain secara eksplisit — jawaban tanpa sitasi pasal yang berlaku dilarang oleh konfigurasi harness.',
        'Agen tidak mengubah, menerbitkan, atau menghapus dokumen SOP; penerbitan versi baru tetap lewat alur persetujuan DMS.',
        'Pertanyaan tentang urusan pribadi staf atau data sensitif di luar SOP tidak dijawab dan diarahkan ke pemilik proses yang berwenang.',
      ],
      pilotCriteria: [
        'Target uji: pada 50 pertanyaan audit nyata, setiap jawaban yang diberikan membawa sitasi pasal versi berlaku yang benar menurut pemilik dokumen.',
        'Target uji: pada pertanyaan yang memang tidak diatur SOP, agen abstain dan tidak mengarang pasal — terverifikasi pada set pertanyaan jebakan selama uji.',
        'Target uji: waktu menemukan pasal relevan untuk satu pertanyaan audit turun terukur dibanding pencarian manual, diukur dari log pertanyaan selama dua minggu.',
      ],
      prepItems: [
        'Daftar SOP versi berlaku beserta pemilik dan nomor versinya',
        'Contoh pertanyaan audit / bukti yang biasa diminta auditor',
        '1 pemilik dokumen senior untuk memutuskan celah SOP',
      ],
      tryPrompt: { prompt: 'Menurut SOP retensi dokumen yang berlaku, berapa lama dokumen mutu harus disimpan dan siapa yang menyetujui pemusnahannya? Tolong jawab dengan sitasi pasal dan nomor versinya — dan kalau tidak diatur, nyatakan tidak ditemukan.', mode: 'general' },
    },
    en: {
      sectorLabel: 'Legal & Compliance',
      title: 'SOP assistant and audit evidence with exact clause citations',
      subtitle: 'Before an audit, teams hunt for the relevant SOP clauses across dozens of documents — and a wrongly cited answer is more dangerous than no answer.',
      localAiTag: 'Clause citations, abstain guard',
      summaryStats: [
        { label: '2-week pilot target', value: '50 real audit questions from 3 departments' },
        { label: 'Autonomy limit', value: 'Answers with citations or abstains, never interprets anew' },
        { label: 'Integration path', value: 'SOP and quality-document repository in the internal DMS' },
        { label: 'Compliance & data location', value: 'Internal SOPs never leave the company server' },
      ],
      painPoint: {
        paragraphs: [
          'Mid-sized companies store SOPs in hundreds of PDFs and word-processor files: superseded versions still circulate, the same clause is written differently by two departments, and nobody indexes who owns each rule. When an internal or external auditor asks, the answer depends on who happens to remember which clause.',
          'The two weeks before an audit are the most expensive period: quality and compliance teams spend days just finding evidence that a procedure is actually written down, gathering implementation screenshots, and assembling a list to show the auditor. Every simple question — how long must quality documents be retained, who may approve deviations — turns into a document hunt.',
        ],
        friction: [
          'No single door for asking across all SOPs; staff must already know which document holds the answer before they can ask.',
          'Expired versions can still be quoted as answers, so submitted audit evidence may come from rules no longer in force.',
          'A confident generic AI answer without clause citations misleads the audit team further than saying nothing at all.',
        ],
      },
      whyLocalAi: [
        'Internal SOPs contain org structure, signature authority limits, transfer pricing, and process details not meant for public consumption. Uploading them to a public cloud AI for fast search opens the company’s entire operations book — including documents sector regulation may require be kept domestically or in controlled systems.',
        'Kuon 1 runs on the internal server and answers only from the curated SOP repository: every answer carries document citation, clause number, and effective version. When no relevant clause exists, the abstain guard makes the agent state that no rule was found — the safest behavior for audit contexts.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Index only effective SOPs', detail: 'The agent indexes only current-version SOP documents with owner, version number, and effective date; old versions are marked inactive and never quoted as answers.' },
          { step: '02', title: 'Answer with exact clause citations', detail: 'Every answer includes the clause quotation, document name, and version number, so an auditor can check the source in seconds — deterministic verification, not free-form summary.' },
          { step: '03', title: 'Abstain when no rule exists', detail: 'When no clause governs the question, the agent replies that nothing was found in the effective SOPs and points to the right document owner for a decision.' },
          { step: '04', title: 'Assemble the audit evidence pack', detail: 'Repeated questions during audit preparation are logged as an evidence list: related clauses, requested supporting documents, and owner status — ready to hand to the auditor.' },
        ],
        blueprintSnippet: `{
  "workflow": "sop_assistant_with_abstain",
  "inputs": ["staff_question", "effective_sop_repository"],
  "checks": ["clause_found", "version_still_effective", "document_owner"],
  "output": "cited_answer_or_abstain",
  "staff_approval": "sop_owner_for_new_interpretation"
}`,
      },
      whereAiStops: [
        'The agent creates no new rules and interprets no ambiguous clauses; interpretation always belongs to the SOP owner, and the agent only points to them.',
        'When no clause is found, the agent abstains explicitly — answers without a citation to an effective clause are blocked by harness configuration.',
        'The agent never edits, publishes, or deletes SOP documents; new versions follow the DMS approval flow.',
        'Questions about personal staff matters or sensitive data outside the SOPs go unanswered and are routed to the authorized process owner.',
      ],
      pilotCriteria: [
        'Pilot target: across 50 real audit questions, every answer given carries a correct citation to a clause in its effective version, per the document owner.',
        'Pilot target: on questions the SOPs genuinely do not govern, the agent abstains and invents no clauses — verified on a trap-question set during the pilot.',
        'Pilot target: time to find the relevant clause per audit question measurably drops versus manual search, measured from the question log over two weeks.',
      ],
      prepItems: [
        'List of effective SOPs with owners and version numbers',
        'Sample audit questions / evidence auditors usually request',
        'One senior document owner to decide SOP gaps',
      ],
      tryPrompt: { prompt: 'According to the effective document-retention SOP, how long must quality documents be kept and who approves their destruction? Please answer with the clause citation and version number — and if it is not governed, say not found.', mode: 'general' },
    },
  },
  {
    slug: 'triase-komplain-whatsapp-order',
    code: '07',
    sector: 'operasional-cs',
    id: {
      sectorLabel: 'Operasional & CS',
      title: 'Triase order dan komplain WhatsApp tersambung POS/ERP',
      subtitle: 'Ratusan chat pelanggan masuk setiap hari dan dijawab manual dari ingatan — stok berubah, order bergerak, dan admin tetap menebak.',
      localAiTag: 'Data chat tetap internal',
      summaryStats: [
        { label: 'Target uji 2 minggu', value: '500 percakapan WhatsApp dari 2 outlet' },
        { label: 'Batas otonomi', value: 'Draf balasan saja, kirim menunggu ACC admin' },
        { label: 'Jalur integrasi', value: 'WhatsApp Business API, POS, dan status order ERP' },
        { label: 'Kepatuhan & lokasi data', value: 'Isi chat dan data pelanggan di server internal (UU PDP)' },
      ],
      painPoint: {
        paragraphs: [
          'Bagi banyak bisnis Indonesia, WhatsApp adalah kanal order dan layanan utama. Pertanyaannya berulang: stok ada atau tidak, order nomor sekian sampai mana, diskon masih berlaku atau tidak, komplain barang rusak bagaimana penyelesaiannya. Admin menjawab dari ingatan, membuka POS di tab lain, lalu bertanya ke gudang lewat grup chat — tiga layar untuk satu balasan yang seharusnya sederhana.',
          'Di jam ramai antrean chat menumpuk dan balasan menjadi tidak konsisten: satu admin menjanjikan stok yang ternyata habis, admin lain menawarkan kompensasi di luar kewenangan. Pelanggan yang menunggu terlalu lama pergi ke kompetitor, bukan karena produknya kalah, tetapi karena jawabannya kalah cepat.',
        ],
        friction: [
          'Admin mengetik balasan berulang untuk pertanyaan yang jawabannya ada di POS dan ERP, dan tetap bisa salah karena stok berubah di menit yang sama.',
          'Komplain dan order baru tercampur dalam satu antrean tanpa prioritas; yang mendesak tenggelam di antara sapaan pagi.',
          'Janji kompensasi atau jadwal kirim dibuat lisan di chat tanpa tercatat sebagai keputusan, menyulitkan penanganan sengketa kemudian hari.',
        ],
      },
      whyLocalAi: [
        'Chat WhatsApp memuat nama, nomor telepon, alamat pengiriman, dan riwayat keluhan pelanggan — data pribadi yang pemrosesannya diatur UU PDP No. 27/2022. Meneruskannya ke AI cloud publik agar balasan ditulis otomatis berarti memindahkan data pelanggan ke prosesor di luar kendali perusahaan, dengan risiko retensi dan pelatihan ulang di pihak penyedia.',
        'Kuon 1 berjalan di server internal dan terhubung ke API WhatsApp Business serta POS/ERP perusahaan pada jaringan yang sama. Agen memeriksa status stok dan order yang sebenarnya, menyiapkan draf balasan yang akurat, lalu berhenti menunggu ACC admin — data pelanggan tidak pernah transit ke luar, dan setiap janji tercatat.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Kelompokkan maksud pesan', detail: 'Harness agen mengklasifikasikan setiap percakapan masuk: tanya stok, lacak order, komplain, nego harga, atau sapaan — lalu mengurutkannya menurut urgensi dan waktu tunggu pelanggan.' },
          { step: '02', title: 'Periksa kebenaran ke sistem', detail: 'Untuk tanya stok dan status order, agen menarik data terkini dari POS atau ERP sebelum menulis apa pun, sehingga draf balasan menyebut angka yang benar pada menit itu.' },
          { step: '03', title: 'Siapkan draf balasan siap ACC', detail: 'Admin menerima draf balasan per percakapan beserta ringkasan konteksnya (produk, status order, riwayat komplain) dan bisa mengubah nada atau angka sebelum mengirim.' },
          { step: '04', title: 'Catat keputusan di riwayat order', detail: 'Janji yang disetujui admin — jadwal kirim ulang, kompensasi, tukar barang — dicatat terstruktur pada riwayat pelanggan, bukan hilang sebagai teks chat bebas.' },
        ],
        blueprintSnippet: `{
  "alur": "triase_whatsapp_ke_pos_erp",
  "masukan": ["pesan_whatsapp_business", "stok_pos", "status_order_erp"],
  "cek": ["maksud_pesan", "stok_terkini", "batas_wewenang_kompensasi"],
  "keluaran": "draf_balasan + catatan_keputusan",
  "acc_staf": "admin_sebelum_kirim"
}`,
      },
      whereAiStops: [
        'Agen tidak pernah mengirim balasan langsung ke pelanggan; setiap pesan menunggu ACC admin, termasuk pesan sapaan.',
        'Kompensasi, diskon di luar tabel wewenang, dan janji jadwal kirim baru berhenti di draf dan menunggu persetujuan atasan.',
        'Bila stok atau status order tidak bisa dipastikan dari sistem, draf menyatakan belum terkonfirmasi dan meminta admin memeriksa — bukan berjanji.',
        'Percakapan yang mengandung ancaman hukum, tuduhan diskriminasi, atau keluhan kesehatan diteruskan ke manajer, bukan dibalas dari templat.',
      ],
      pilotCriteria: [
        'Target uji: pada 500 percakapan uji, klasifikasi maksud pesan cocok dengan penilaian admin manusia pada sampel yang diperiksa, terutama untuk kategori komplain.',
        'Target uji: setiap draf yang menyebut stok atau status order cocok dengan data POS/ERP pada menit draf dibuat, tanpa satupun janji stok fiktif pada sampel audit.',
        'Target uji: waktu respons pertama median turun terukur selama dua minggu pilot tanpa penurunan kepuasan yang terukur dari survei chat.',
      ],
      prepItems: [
        'Riwayat chat WhatsApp 2 minggu terakhir (order dan komplain)',
        'Akses read-only status stok/order dari POS atau ERP',
        '1 admin senior untuk ACC draf balasan dan kompensasi',
      ],
      tryPrompt: { prompt: 'Pelanggan chat: Saya pesan order #4821 kemarin, katanya ayamnya habis. Tolong bantu buat draf balasan: cek dulu status ordernya, jelaskan pilihan ganti produk dengan selisih harga jujur, dan jangan janji jadwal kirim baru sebelum saya ACC.', mode: 'business' },
    },
    en: {
      sectorLabel: 'Operations & CS',
      title: 'WhatsApp order and complaint triage connected to POS/ERP',
      subtitle: 'Hundreds of customer chats arrive daily and are answered by hand from memory — stock moves, orders progress, and admins still guess.',
      localAiTag: 'Chat data stays internal',
      summaryStats: [
        { label: '2-week pilot target', value: '500 WhatsApp conversations from 2 outlets' },
        { label: 'Autonomy limit', value: 'Reply drafts only, sending waits for admin approval' },
        { label: 'Integration path', value: 'WhatsApp Business API, POS, and ERP order status' },
        { label: 'Compliance & data location', value: 'Chat content and customer data on the internal server (PDP Law)' },
      ],
      painPoint: {
        paragraphs: [
          'For many Indonesian businesses, WhatsApp is the main ordering and service channel. The questions repeat: is it in stock, where is order so-and-so, is the discount still valid, how is a damaged-goods complaint resolved. Admins answer from memory, open the POS in another tab, then ask the warehouse in a group chat — three screens for one reply that should be simple.',
          'In busy hours the chat queue piles up and replies become inconsistent: one admin promises stock that turns out depleted, another offers compensation beyond their authority. Customers who wait too long leave for competitors — not because the product lost, but because the answer lost on speed.',
        ],
        friction: [
          'Admins retype repeated replies whose answers live in the POS and ERP, and can still be wrong because stock changed the same minute.',
          'Complaints and new orders mix in one unprioritized queue; urgent cases drown between morning greetings.',
          'Compensation promises or delivery schedules are made verbally in chat without being recorded as decisions, complicating later disputes.',
        ],
      },
      whyLocalAi: [
        'WhatsApp chats carry names, phone numbers, delivery addresses, and complaint histories — personal data governed by Indonesia’s PDP Law No. 27/2022. Forwarding them to a public cloud AI so replies write themselves means moving customer data to a processor outside company control, with retention and retraining risks at the provider.',
        'Kuon 1 runs on the internal server, connected to the company’s WhatsApp Business API and POS/ERP on the same network. The agent checks actual stock and order status, prepares accurate reply drafts, then stops for admin approval — customer data never transits outside, and every promise is recorded.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Classify message intent', detail: 'The agent harness classifies each incoming conversation: stock inquiry, order tracking, complaint, price negotiation, or greeting — then queues them by urgency and customer waiting time.' },
          { step: '02', title: 'Verify against systems', detail: 'For stock and order-status questions, the agent pulls current POS or ERP data before writing anything, so draft replies quote numbers correct at that minute.' },
          { step: '03', title: 'Prepare ready-to-approve drafts', detail: 'Admins receive a reply draft per conversation with its context summary (product, order status, complaint history) and can adjust tone or numbers before sending.' },
          { step: '04', title: 'Record decisions in order history', detail: 'Promises approved by admins — reshipment schedules, compensation, replacements — are logged structurally in the customer history, not lost as free chat text.' },
        ],
        blueprintSnippet: `{
  "workflow": "whatsapp_triage_to_pos_erp",
  "inputs": ["whatsapp_business_messages", "pos_stock", "erp_order_status"],
  "checks": ["message_intent", "current_stock", "compensation_authority_limit"],
  "output": "reply_drafts + decision_records",
  "staff_approval": "admin_before_sending"
}`,
      },
      whereAiStops: [
        'The agent never sends replies directly to customers; every message waits for admin approval, greetings included.',
        'Compensation amounts, off-table discounts, and new delivery promises stop at draft stage awaiting a supervisor.',
        'When stock or order status cannot be confirmed from the systems, the draft says unconfirmed and asks the admin to check — it never promises.',
        'Conversations containing legal threats, discrimination allegations, or health complaints are routed to a manager, not answered from templates.',
      ],
      pilotCriteria: [
        'Pilot target: across 500 test conversations, intent classification agrees with human admin judgment on the audited sample, especially for complaints.',
        'Pilot target: every draft quoting stock or order status matches POS/ERP data at draft creation time, with zero fictional-stock promises in the audit sample.',
        'Pilot target: median first-response time measurably drops over the two pilot weeks without a measurable satisfaction drop in chat surveys.',
      ],
      prepItems: [
        '2 weeks of WhatsApp history (orders and complaints)',
        'Read-only POS or ERP stock and order status access',
        'One senior admin to approve draft replies and compensation',
      ],
      tryPrompt: { prompt: 'A customer chats: I ordered #4821 yesterday and was told the chicken ran out. Please draft a reply: check the order status first, offer a substitute product with the honest price difference, and do not promise a new delivery time before I approve.', mode: 'business' },
    },
  },
  {
    slug: 'perbandingan-penawaran-vendor-rfq',
    code: '08',
    sector: 'operasional-cs',
    id: {
      sectorLabel: 'Operasional & CS',
      title: 'Penawaran RFQ dari banyak supplier menjadi satu tabel evaluasi',
      subtitle: 'Tiga supplier menjawab RFQ yang sama dengan format, satuan, dan syarat yang berbeda — membandingkannya manual memakan waktu berhari-hari.',
      localAiTag: 'Harga supplier tetap privat',
      summaryStats: [
        { label: 'Target uji 2 minggu', value: '3 paket RFQ dari 4 sampai 6 supplier' },
        { label: 'Batas otonomi', value: 'Tabel evaluasi saja, pemenang oleh manajemen' },
        { label: 'Jalur integrasi', value: 'Email, PDF, dan spreadsheet penawaran supplier' },
        { label: 'Kepatuhan & lokasi data', value: 'Harga penawaran tidak meninggalkan server internal' },
      ],
      painPoint: {
        paragraphs: [
          'Pengadaan rutin selalu dimulai dengan melelahkan: RFQ yang sama dikirim ke 4 sampai 6 supplier, dan jawabannya kembali dalam tiga format — spreadsheet dengan kolom sendiri-sendiri, PDF hasil pindai, dan isi email yang tidak rapi. Petugas purchasing mengetik ulang semuanya ke satu tabel pembanding, menormalkan satuan (per dus lawan per unit, per kg lawan per ton), dan menghitung total dengan syarat ongkir dan pajak yang tidak selalu sebanding.',
          'Hasilnya, perbandingan sering dilakukan atas harga satuan yang tampak, bukan biaya total yang sebenarnya. Syarat pembayaran, minimum order, waktu kirim, dan garansi tersembunyi di lampiran yang tidak sempat dibaca. Keputusan pemenang lalu tertunda berhari-hari, atau lebih buruk: diambil dari baris termurah yang ternyata paling mahal setelah ongkir dan penalti keterlambatan dihitung.',
        ],
        friction: [
          'Format penawaran berbeda-beda sehingga angka kunci — harga satuan, ongkir, pajak, syarat bayar — harus diburu manual di tiap berkas.',
          'Satuan dan spesifikasi tidak seragam; membandingkan harga per dus dengan per unit tanpa normalisasi menyesatkan keputusan.',
          'Syarat tersembunyi (minimum order, garansi, penalti, kesiapan kirim) tidak masuk tabel pembanding dan baru muncul saat kontrak berjalan.',
        ],
      },
      whyLocalAi: [
        'Penawaran supplier adalah data komersial paling sensitif dalam pengadaan: struktur harga, margin supplier, dan strategi diskonnya. Mengunggah kumpulan penawaran ke AI cloud publik untuk diringkas membuka seluruh lanskap harga pemasok perusahaan ke pihak ketiga — dan karyawan yang mengunggah ke alat pribadi atas inisiatif sendiri tetap membocorkannya meski niatnya membantu pekerjaan.',
        'Kuon 1 memproses berkas penawaran pada server internal perusahaan, menormalkannya ke satu tabel evaluasi dengan asumsi yang dinyatakan eksplisit, dan berhenti. Tidak ada harga supplier yang transit keluar, dan manajemen mengambil keputusan dari tabel yang bisa diaudit angka per angkanya.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Ekstrak semua penawaran', detail: 'Agen membaca PDF, spreadsheet, dan isi email dari semua supplier, lalu mengekstrak harga satuan, satuan, ongkir, pajak, syarat pembayaran, minimum order, dan waktu kirim ke format seragam.' },
          { step: '02', title: 'Normalisasi ke dasar yang sama', detail: 'Satuan dikonversi ke satuan RFQ, harga dibuat sebanding (termasuk atau tanpa pajak dan ongkir dinyatakan eksplisit), dan total kepemilikan dihitung dengan asumsi volume yang sama untuk semua supplier.' },
          { step: '03', title: 'Tandai syarat yang tidak apple-to-apple', detail: 'Perbedaan spesifikasi, garansi, dan penalti yang membuat perbandingan tidak setara ditandai di samping angka, bukan disembunyikan agar tabel terlihat rapi.' },
          { step: '04', title: 'Sajikan tabel untuk ACC manajemen', detail: 'Manajemen menerima satu tabel evaluasi dengan peringkat biaya total, catatan syarat tiap supplier, dan daftar klarifikasi yang disarankan sebelum pemenang diputuskan.' },
        ],
        blueprintSnippet: `{
  "alur": "normalisasi_penawaran_rfq",
  "masukan": ["pdf_penawaran", "spreadsheet_supplier", "email_penawaran"],
  "cek": ["normalisasi_satuan", "ongkir_dan_pajak", "syarat_bayar", "minimum_order"],
  "keluaran": "tabel_evaluasi_biaya_total",
  "acc_staf": "manajemen_sebelum_pilih_pemenang"
}`,
      },
      whereAiStops: [
        'Agen tidak memilih pemenang dan tidak menghubungi supplier; ia hanya menyiapkan tabel sebanding untuk keputusan manajemen.',
        'Bila satuan atau spesifikasi sebuah penawaran tidak bisa dinormalisasi dengan yakin, baris itu ditandai belum sebanding dan dikeluarkan dari peringkat — bukan dikonversi paksa.',
        'Asumsi perhitungan (volume, ongkir, pajak) selalu tertulis di tabel; agen berhenti dan meminta klarifikasi bila asumsi kunci tidak ada di berkas.',
        'Semua berkas penawaran dan tabel hasil tersimpan di server internal dengan akses terbatas per peran pengadaan.',
      ],
      pilotCriteria: [
        'Target uji: pada 3 paket RFQ uji, setiap angka di tabel evaluasi dapat ditelusur kembali ke baris sumber pada penawaran aslinya oleh reviewer purchasing.',
        'Target uji: total biaya hasil normalisasi cocok dengan hitung ulang manual purchasing pada sampel paket uji, termasuk perbedaan perlakuan ongkir dan pajak yang dinyatakan.',
        'Target uji: waktu penyusunan tabel pembanding turun terukur dibanding RFQ serupa sebelumnya, tanpa syarat tersembunyi yang lolos dari tabel pada pemeriksaan reviewer.',
      ],
      prepItems: [
        'Spek kebutuhan + penawaran vendor dari RFQ terakhir (20–50 baris item)',
        'Rincian wajib per penawaran: ongkir, garansi, dan tenggat kirim',
        '1 staf purchasing untuk klarifikasi dan ACC rekomendasi',
      ],
      tryPrompt: { prompt: 'Supplier A menawar Rp52.000 per dus isi 24 (belum ongkir, pajak terpisah). Supplier B menawar Rp2.300 per unit, ongkir gratis di atas 500 unit, pajak termasuk. Kebutuhan 1.200 unit, ongkir dari A Rp350.000. Tolong normalkan ke harga per unit dan biaya total yang sebanding.', mode: 'business' },
    },
    en: {
      sectorLabel: 'Operations & CS',
      title: 'RFQ quotes from many suppliers into one evaluation table',
      subtitle: 'Three suppliers answer the same RFQ in different formats, units, and terms — comparing them by hand takes days.',
      localAiTag: 'Supplier prices stay private',
      summaryStats: [
        { label: '2-week pilot target', value: '3 RFQ packages from 4 to 6 suppliers each' },
        { label: 'Autonomy limit', value: 'Evaluation table only, winner chosen by management' },
        { label: 'Integration path', value: 'Supplier emails, PDFs, and spreadsheets' },
        { label: 'Compliance & data location', value: 'Quote prices never leave the internal server' },
      ],
      painPoint: {
        paragraphs: [
          'Routine procurement always starts painfully: the same RFQ goes to 4 to 6 suppliers and returns in three formats — spreadsheets with bespoke columns, scanned PDFs, and messy email bodies. Purchasing staff retype everything into one comparison table, normalize units (per box versus per unit, per kg versus per ton), and total up freight and tax terms that are rarely comparable.',
          'The comparison therefore often runs on visible unit prices rather than true total cost. Payment terms, minimum orders, lead times, and warranties hide in attachments nobody had time to read. The winner decision is delayed for days — or worse, taken from the cheapest-looking row that proves most expensive once freight and late penalties are counted.',
        ],
        friction: [
          'Quote formats differ so widely that key numbers — unit price, freight, tax, payment terms — must be hunted manually in every file.',
          'Units and specifications are inconsistent; comparing per-box with per-unit prices without normalization misleads the decision.',
          'Hidden terms (minimum order, warranty, penalties, delivery readiness) never enter the comparison table and surface only mid-contract.',
        ],
      },
      whyLocalAi: [
        'Supplier quotes are procurement’s most sensitive commercial data: price structures, supplier margins, and discount strategies. Uploading a quote set to a public cloud AI for summarization exposes the company’s whole supplier price landscape to a third party — and an employee uploading to a personal tool on their own initiative leaks it just the same, however helpful the intent.',
        'Kuon 1 processes quote files on the internal company server, normalizes them into one evaluation table with explicitly stated assumptions, and stops. No supplier price transits outside, and management decides from a table whose every number can be audited.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Extract every quote', detail: 'The agent reads PDFs, spreadsheets, and email bodies from all suppliers, extracting unit price, unit of measure, freight, tax, payment terms, minimum order, and lead time into a uniform format.' },
          { step: '02', title: 'Normalize to a common basis', detail: 'Units are converted to the RFQ unit, prices made comparable (tax and freight treatment stated explicitly), and total cost computed at the same assumed volume for every supplier.' },
          { step: '03', title: 'Flag non-comparable terms', detail: 'Specification, warranty, and penalty differences that break comparability are flagged beside the numbers, not hidden to make the table look tidy.' },
          { step: '04', title: 'Present a management-ready table', detail: 'Management receives one evaluation table with total-cost ranking, per-supplier term notes, and a list of suggested clarifications before any winner is chosen.' },
        ],
        blueprintSnippet: `{
  "workflow": "rfq_quote_normalization",
  "inputs": ["quote_pdfs", "supplier_spreadsheets", "quote_emails"],
  "checks": ["unit_normalization", "freight_and_tax", "payment_terms", "minimum_order"],
  "output": "total_cost_evaluation_table",
  "staff_approval": "management_before_winner_selection"
}`,
      },
      whereAiStops: [
        'The agent picks no winner and contacts no suppliers; it only prepares a comparable table for management’s decision.',
        'When a quote’s unit or specification cannot be normalized confidently, that row is marked non-comparable and excluded from ranking — never force-converted.',
        'Calculation assumptions (volume, freight, tax) are always written on the table; the agent stops and requests clarification when a key assumption is absent from the files.',
        'All quote files and result tables stay on the internal server with role-limited procurement access.',
      ],
      pilotCriteria: [
        'Pilot target: across 3 test RFQ packages, every figure in the evaluation table traces back to its source line in the original quote by a purchasing reviewer.',
        'Pilot target: normalized total costs match purchasing’s manual recomputation on the sample packages, including stated freight and tax treatments.',
        'Pilot target: comparison-table preparation time measurably drops versus similar prior RFQs, with no hidden term escaping the table on reviewer inspection.',
      ],
      prepItems: [
        'Needs spec plus vendor bids from your last RFQ (20–50 line items)',
        'Mandatory per-bid breakdown: delivery, warranty, and lead time',
        'One purchasing staffer for clarifications and recommendation approval',
      ],
      tryPrompt: { prompt: 'Supplier A quotes Rp52,000 per box of 24 (freight excluded, tax separate). Supplier B quotes Rp2,300 per unit, free freight above 500 units, tax included. Need is 1,200 units; freight from A is Rp350,000. Please normalize to comparable per-unit prices and total costs.', mode: 'business' },
    },
  },
  {
    slug: 'verifikasi-surat-jalan-logistik',
    code: '09',
    sector: 'logistik-manufaktur',
    id: {
      sectorLabel: 'Logistik & Manufaktur',
      title: 'Verifikasi surat jalan dan klaim selisih kirim',
      subtitle: 'Surat jalan kertas dari puluhan pengiriman diperiksa manual berminggu-minggu kemudian — selisihnya sudah tidak bisa ditagihkan.',
      localAiTag: 'UU PDP · Data penerima',
      summaryStats: [
        { label: 'Target uji 2 minggu', value: '300 surat jalan dari 2 rute distribusi' },
        { label: 'Batas otonomi', value: 'Draf klaim saja, pengiriman klaim oleh staf logistik' },
        { label: 'Jalur integrasi', value: 'Foto surat jalan saat terima, manifes, dan ERP' },
        { label: 'Kepatuhan & lokasi data', value: 'Nama dan alamat penerima diproses lokal sesuai UU PDP' },
      ],
      painPoint: {
        paragraphs: [
          'Distribusi harian menghasilkan surat jalan kertas untuk setiap pengiriman. Petugas gudang memeriksa keberangkatan terhadap manifes, penerima menandatangani dan kadang mencatat selisih dengan tulisan tangan, lalu lembaran itu kembali ke kantor dan menunggu diperiksa. Pada volume ratusan surat jalan seminggu, pemeriksaan manual selalu tertinggal berminggu-minggu.',
          'Keterlambatan itu menghancurkan nilai klaim. Selisih kurang kirim, unit rusak, atau alamat salah yang baru disadari tiga minggu kemudian sulit dibuktikan: ingatan penerima memudar, barang sudah terpakai, dan fotonya pun tidak ada. Perusahaan akhirnya menyerap kerugian kecil-kecil yang jika dijumlahkan setara satu bulan gaji armada.',
        ],
        friction: [
          'Surat jalan kertas diperiksa terlambat dan satu per satu; selisih kuantitas terhadap manifes baru terlihat setelah jendela klaim ke kurir atau pelanggan lewat.',
          'Catatan tangan penerima — barang kurang, dus penyok — tidak pernah masuk sistem sehingga pola kerusakan per rute tidak terlihat.',
          'Data penerima berupa nama, alamat, dan nomor telepon tersebar di foto arsip tanpa perlindungan, padahal UU PDP mensyaratkan pengendalian data pribadi.',
        ],
      },
      whyLocalAi: [
        'Foto surat jalan memuat data pribadi penerima dan pola rute pengiriman yang bernilai komersial. Mengunggah ratusan foto itu ke AI cloud publik untuk dibaca berarti memindahkan data pribadi sesuai UU PDP No. 27/2022 ke prosesor asing, untuk pekerjaan yang seharusnya selesai di jaringan perusahaan sendiri.',
        'Kuon 1 membaca foto surat jalan dan manifes pada server internal, mencocokkan kuantitas dan kondisi terhadap order ERP, dan menyusun draf klaim selisih. Data penerima hanya dipakai untuk pencocokan lokal dan disamarkan pada laporan agregat, sesuai kewajiban perlindungan data pribadi.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Baca surat jalan saat kembali', detail: 'Foto surat jalan yang dikirim kurir saat penyerahan dibaca agen: nomor order, item dan kuantitas, kondisi barang, serta catatan tangan penerima — pada hari yang sama, bukan berminggu-minggu kemudian.' },
          { step: '02', title: 'Cocokkan terhadap manifes dan ERP', detail: 'Setiap surat jalan dibandingkan dengan manifes keberangkatan dan order di ERP; selisih kuantitas, item tertukar, dan catatan kerusakan ditandai per pengiriman.' },
          { step: '03', title: 'Kelompokkan pola per rute dan kurir', detail: 'Selisih yang berulang dikelompokkan menurut rute, kurir, dan jenis barang, sehingga masalah sistemik (rute dengan dus penyok berulang) terlihat terpisah dari insiden tunggal.' },
          { step: '04', title: 'Siapkan draf klaim siap ACC', detail: 'Staf logistik menerima draf klaim per pengiriman atau per pola, lengkap dengan bukti angka dan foto sumber, dan memutuskan mengirimkannya ke kurir atau pelanggan setelah ACC.' },
        ],
        blueprintSnippet: `{
  "alur": "verifikasi_surat_jalan",
  "masukan": ["foto_surat_jalan", "manifes_keberangkatan", "order_erp"],
  "cek": ["kuantitas_vs_manifes", "item_tertukar", "catatan_kerusakan"],
  "keluaran": "draf_klaim_selisih + peta_pola_rute",
  "acc_staf": "logistik_sebelum_klaim_dikirim"
}`,
      },
      whereAiStops: [
        'Agen tidak mengirim klaim dan tidak memotong pembayaran kurir; draf klaim menunggu ACC staf logistik.',
        'Bila foto buram atau tanda tangan dan catatan tidak terbaca yakin, agen menandai pemeriksaan manual dan berhenti — bukan menebak kuantitas.',
        'Data penerima tidak pernah masuk laporan agregat; pola rute dilaporkan tanpa nama, alamat, atau nomor telepon.',
        'Selisih yang melibatkan dugaan penggelapan atau manipulasi tanda tangan dieskalasi ke atasan, bukan hanya dicatat sebagai selisih biasa.',
      ],
      pilotCriteria: [
        'Target uji: pada 300 surat jalan uji, selisih kuantitas terhadap manifes yang terkonfirmasi petugas gudang mayoritas tertangkap pada hari foto diterima.',
        'Target uji: catatan kerusakan tulisan tangan pada sampel uji transkripnya cocok dengan bacaan manusia, dengan tanda tidak terbaca yang jujur pada foto buram.',
        'Target uji: tidak ditemukan data pribadi penerima pada laporan pola pilot, dan seluruh foto sumber tetap berada di server internal.',
      ],
      prepItems: [
        'Contoh surat jalan, foto POD, dan PO terkait 1 bulan terakhir',
        'Roster penerima terjadwal gudang untuk cek nama penandatangan',
        '1 kepala gudang untuk ACC berita acara selisih',
      ],
      tryPrompt: { prompt: 'Manifes berangkat: 120 dus minuman. Surat jalan bertanda terima: 114 dus, catatan tangan penerima: 6 dus dalamnya penyok. Tolong bantu petakan selisihnya dan susun draf pertanyaan klarifikasi untuk kurir sebelum saya ACC klaim.', mode: 'business' },
    },
    en: {
      sectorLabel: 'Logistics & Manufacturing',
      title: 'Delivery note verification and short-shipment claims',
      subtitle: 'Paper delivery notes from dozens of shipments are checked manually weeks later — by then the differences can no longer be claimed.',
      localAiTag: 'PDP Law · Recipient data',
      summaryStats: [
        { label: '2-week pilot target', value: '300 delivery notes across 2 distribution routes' },
        { label: 'Autonomy limit', value: 'Draft claims only, claim sending by logistics staff' },
        { label: 'Integration path', value: 'Delivery-note photos on receipt, manifests, and the ERP' },
        { label: 'Compliance & data location', value: 'Recipient names and addresses processed locally under the PDP Law' },
      ],
      painPoint: {
        paragraphs: [
          'Daily distribution generates a paper delivery note for every shipment. Warehouse staff check departures against the manifest, recipients sign and sometimes handwrite exceptions, then the sheets return to the office and wait to be checked. At hundreds of delivery notes a week, manual checking always lags weeks behind.',
          'The delay destroys claim value. Short quantities, damaged units, or wrong addresses noticed three weeks later are hard to prove: the recipient’s memory fades, goods are already consumed, and no photos exist. The company absorbs small losses that, summed, equal a month of fleet wages.',
        ],
        friction: [
          'Paper delivery notes are checked late and one by one; quantity differences against the manifest surface only after the claim window with couriers or customers has closed.',
          'Recipients’ handwritten notes — short items, crushed boxes — never enter any system, so damage patterns per route stay invisible.',
          'Recipient data (names, addresses, phone numbers) scatters across archive photos without protection, although the PDP Law requires personal-data safeguards.',
        ],
      },
      whyLocalAi: [
        'Delivery-note photos carry recipient personal data and commercially valuable route patterns. Uploading hundreds of those photos to a public cloud AI for reading means transferring personal data under Indonesia’s PDP Law No. 27/2022 to a foreign processor, for work that should finish inside the company network.',
        'Kuon 1 reads delivery-note photos and manifests on the internal server, matches quantities and conditions against ERP orders, and drafts shortage claims. Recipient data is used only for local matching and masked in aggregate reports, consistent with personal-data protection duties.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Read notes as they return', detail: 'The agent reads the delivery-note photo the courier sends at handover: order number, items and quantities, goods condition, and the recipient’s handwritten notes — the same day, not weeks later.' },
          { step: '02', title: 'Match manifest and ERP', detail: 'Each note is compared with the departure manifest and the ERP order; quantity shortages, swapped items, and damage notes are flagged per shipment.' },
          { step: '03', title: 'Group patterns by route and courier', detail: 'Recurring differences are grouped by route, courier, and product type, separating systemic problems (a route with repeated crushed boxes) from one-off incidents.' },
          { step: '04', title: 'Prepare claims for approval', detail: 'Logistics staff receive a draft claim per shipment or per pattern, with numeric evidence and source photos, and decide on sending to courier or customer after approval.' },
        ],
        blueprintSnippet: `{
  "workflow": "delivery_note_verification",
  "inputs": ["delivery_note_photos", "departure_manifests", "erp_orders"],
  "checks": ["quantity_vs_manifest", "swapped_items", "damage_notes"],
  "output": "draft_shortage_claims + route_pattern_map",
  "staff_approval": "logistics_before_claim_sent"
}`,
      },
      whereAiStops: [
        'The agent sends no claims and deducts no courier payments; claim drafts wait for logistics staff approval.',
        'When a photo is blurry or signatures and notes cannot be read confidently, the agent marks manual inspection and stops — it never guesses quantities.',
        'Recipient data never enters aggregate reports; route patterns are reported without names, addresses, or phone numbers.',
        'Differences suggesting embezzlement or signature manipulation escalate to a supervisor, not a routine shortage note.',
      ],
      pilotCriteria: [
        'Pilot target: across 300 test delivery notes, manifest quantity differences confirmed by warehouse staff are mostly caught the day the photo arrives.',
        'Pilot target: handwritten damage notes on the test sample transcribe in agreement with human reading, with honest unreadable marks on blurry photos.',
        'Pilot target: no recipient personal data appears in pilot pattern reports, and all source photos remain on the internal server.',
      ],
      prepItems: [
        'Sample delivery notes, POD photos, and matching POs from the last month',
        'Scheduled warehouse receiver roster for signature-name checks',
        'One warehouse head to approve discrepancy reports',
      ],
      tryPrompt: { prompt: 'Departure manifest: 120 boxes of drinks. Signed delivery note: 114 boxes, with a handwritten note from the recipient: 6 inner boxes crushed. Please map the discrepancies and draft clarification questions for the courier before I approve the claim.', mode: 'business' },
    },
  },
  {
    slug: 'troubleshooting-mesin-sop-pabrik',
    code: '10',
    sector: 'logistik-manufaktur',
    id: {
      sectorLabel: 'Logistik & Manufaktur',
      title: 'Kopilot manual mesin dan SOP keselamatan di lantai pabrik',
      subtitle: 'Teknisi berdiri di depan mesin yang berhenti sambil membolak-balik manual ratusan halaman — atau menelepon senior yang sedang di shift lain.',
      localAiTag: 'Offline pabrik',
      summaryStats: [
        { label: 'Target uji 2 minggu', value: '30 insiden troubleshooting pada 5 mesin kritis' },
        { label: 'Batas otonomi', value: 'Panduan langkah saja, tindakan fisik oleh teknisi berwenang' },
        { label: 'Jalur integrasi', value: 'Manual OEM, SOP HSE, dan riwayat perawatan di server lokal' },
        { label: 'Kepatuhan & lokasi data', value: 'Tidak bergantung internet, cocok untuk area tanpa sinyal' },
      ],
      painPoint: {
        paragraphs: [
          'Lantai pabrik adalah tempat terburuk untuk mencari jawaban: bising, berdebu, sebagian area tanpa sinyal, dan mesin yang berhenti menekan untuk segera jalan lagi. Manual OEM setebal ratusan halaman ditulis dalam bahasa teknis, kode error tidak konsisten antar model, dan SOP keselamatan kerja berada di dokumen terpisah yang jarang dibuka sebelum insiden pertama terjadi.',
          'Praktik yang muncul adalah pengetahuan lisan: teknisi senior diingat nomornya, trik-trik tidak tertulis diwariskan tidak konsisten, dan teknisi baru menebak urutan langkah yang aman. Untuk pekerjaan perawatan yang melibatkan energi terpasang dan bahan panas, tebakan bukan sekadar lambat — ia adalah risiko keselamatan dan risiko merusak mesin yang mahal.',
        ],
        friction: [
          'Kode error dan gejala mesin harus dicocokkan manual ke manual OEM yang panjang, sementara lini produksi menunggu.',
          'Instruksi keselamatan tersembunyi di dokumen terpisah; langkah perbaikan sering dibaca tanpa langkah pengamanannya.',
          'Pengetahuan troubleshooting orang senior tidak terdokumentasi, sehingga setiap insiden serupa diselesaikan dari awal oleh orang berbeda.',
        ],
      },
      whyLocalAi: [
        'Area pabrik sering tidak terjangkau internet yang andal, dan kebijakan keselamatan melarang banyak perangkat pribadi terhubung ke jaringan luar di lantai produksi. Mengirim foto pelat nama mesin, kode error, dan manual internal ke AI cloud publik juga membocorkan konfigurasi lini produksi yang merupakan rahasia proses manufaktur.',
        'Kuon 1 dipasang pada server internal pabrik dan hanya menjawab dari manual OEM serta SOP HSE yang diindeks lokal — berjalan tanpa internet pada jaringan lokal area pabrik. Setiap panduan langkah mengutip halaman manual dan pasal SOP keselamatan yang relevan, dan berhenti pada batas tindakan yang memerlukan wewenang khusus.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Terima gejala dan kode error', detail: 'Teknisi menyebutkan model mesin, kode error, dan gejala yang terlihat; agen mencocokkannya ke manual OEM dan riwayat perawatan mesin yang sama pada jaringan lokal.' },
          { step: '02', title: 'Sajikan langkah berurutan dengan pengaman', detail: 'Panduan disusun sebagai urutan langkah yang dapat diikuti di depan mesin, masing-masing didahului peringatan keselamatan dari SOP HSE yang relevan — bukan ringkasan bebas yang bisa melewatkan pengaman.' },
          { step: '03', title: 'Bedakan diagnosis dan spekulasi', detail: 'Penyebab yang didukung kode error dan riwayat perawatan dibedakan tegas dari kemungkinan yang belum terbukti; agen menyatakan penyebab yang belum bisa dipastikan sebagai belum terkonfirmasi.' },
          { step: '04', title: 'Catat insiden untuk pengetahuan tim', detail: 'Gejala, langkah yang berhasil, dan suku cadang terpakai dicatat ke riwayat mesin, sehingga insiden berikutnya pada mesin yang sama dimulai dari jawaban, bukan dari awal lagi.' },
        ],
        blueprintSnippet: `{
  "alur": "kopilot_troubleshooting_pabrik",
  "masukan": ["model_mesin", "kode_error", "gejala", "manual_oem", "sop_hse"],
  "cek": ["kecocokan_kode_error", "peringatan_keselamatan", "wewenang_tindakan"],
  "keluaran": "panduan_langkah_dengan_sitasi",
  "acc_staf": "teknisi_berwenang_dan_pengawas_hse"
}`,
      },
      whereAiStops: [
        'Agen tidak mengendalikan mesin dan tidak menyetujui pekerjaan berenergi; tindakan fisik selalu oleh teknisi berwenang dengan prosedur lockout-tagout yang berlaku.',
        'Bila kode error tidak ditemukan di manual mesin tersebut, agen abstain dan mengarahkan ke manual model yang benar atau ke senior — bukan meminjam jawaban model lain.',
        'Langkah yang menyentuh keselamatan dinyatakan berhenti dan menunggu pengawas HSE, tidak dilanjutkan sebagai saran optimasi waktu.',
        'Foto dan data konfigurasi mesin tidak meninggalkan server lokal pabrik; insiden dicatat tanpa parameter proses rahasia di luar kebutuhan perawatan.',
      ],
      pilotCriteria: [
        'Target uji: pada 30 insiden uji, panduan langkah yang diberikan cocok dengan tindakan yang akhirnya diambil teknisi senior pada mayoritas insiden, dan setiap langkah kritikal membawa sitasi manual atau SOP.',
        'Target uji: pada kode error yang sengaja tidak ada di manual uji, agen abstain dan tidak meminjam jawaban model lain — terverifikasi pada insiden jebakan.',
        'Target uji: waktu dari gejala dilaporkan sampai langkah pertama yang benar tersedia terukur turun selama pilot, tanpa insiden keselamatan yang terhubung dengan panduan selama uji.',
      ],
      prepItems: [
        'Log alarm dan SOP maintenance mesin pilot (versi berlaku)',
        'Catatan scrap / kerusakan terkait 1 bulan terakhir',
        '1 senior maintenance dan 1 supervisor shift untuk ACC restart',
      ],
      tryPrompt: { prompt: 'Mesin filler kami tampilkan kode E-217 dan berhenti di tengah siklus. Manual model ini: E-217 berarti tekanan vakum rendah, cek seal dan pompa vakum, matikan energi dulu sebelum membuka rumah vakum. Tolong susun langkah pemeriksaannya yang aman dengan urutan yang benar.', mode: 'general' },
    },
    en: {
      sectorLabel: 'Logistics & Manufacturing',
      title: 'Machine manual and safety SOP copilot on the factory floor',
      subtitle: 'A technician stands in front of a stopped machine flipping through hundreds of manual pages — or calling a senior on another shift.',
      localAiTag: 'Factory offline',
      summaryStats: [
        { label: '2-week pilot target', value: '30 troubleshooting incidents across 5 critical machines' },
        { label: 'Autonomy limit', value: 'Step guidance only, physical action by authorized technicians' },
        { label: 'Integration path', value: 'OEM manuals, HSE SOPs, and maintenance history on the local server' },
        { label: 'Compliance & data location', value: 'No internet dependency, suited to signal-free areas' },
      ],
      painPoint: {
        paragraphs: [
          'The factory floor is the worst place to look for answers: noisy, dusty, parts without signal, and a stopped machine pressuring everyone to restart it now. OEM manuals run to hundreds of pages in technical language, error codes differ between models, and safety SOPs live in separate documents rarely opened before the first incident.',
          'What emerges is oral knowledge: the senior technician’s number gets memorized, unwritten tricks pass down inconsistently, and new technicians guess the safe order of steps. For maintenance involving stored energy and hot materials, guessing is not merely slow — it is a safety risk and a risk to expensive machinery.',
        ],
        friction: [
          'Error codes and symptoms must be matched by hand into long OEM manuals while the production line waits.',
          'Safety instructions hide in separate documents; repair steps are often read without their protective steps.',
          'Senior technicians’ troubleshooting knowledge is undocumented, so each similar incident gets solved from the start by a different person.',
        ],
      },
      whyLocalAi: [
        'Factory areas often lack reliable internet, and safety policies bar many personal devices from outside networks on the production floor. Sending machine nameplate photos, error codes, and internal manuals to a public cloud AI also leaks production-line configuration, which is manufacturing process secrecy.',
        'Kuon 1 runs on the factory’s internal server and answers only from locally indexed OEM manuals and HSE SOPs — working without internet on the plant’s local network. Every step guide cites the relevant manual page and safety clause, and stops at actions requiring special authorization.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Receive symptoms and error codes', detail: 'The technician states machine model, error code, and visible symptoms; the agent matches them against the OEM manual and that same machine’s maintenance history on the local network.' },
          { step: '02', title: 'Present guarded step sequences', detail: 'Guidance is laid out as a followable sequence in front of the machine, each step preceded by the relevant HSE safety warning — not a free-form summary that can skip safeguards.' },
          { step: '03', title: 'Separate diagnosis from speculation', detail: 'Causes supported by error codes and maintenance history are sharply distinguished from unproven possibilities; the agent labels unconfirmable causes as unconfirmed.' },
          { step: '04', title: 'Log incidents for team knowledge', detail: 'Symptoms, successful steps, and parts consumed are recorded into the machine history, so the next incident on the same machine starts from answers instead of from zero.' },
        ],
        blueprintSnippet: `{
  "workflow": "factory_troubleshooting_copilot",
  "inputs": ["machine_model", "error_code", "symptoms", "oem_manual", "hse_sop"],
  "checks": ["error_code_match", "safety_warnings", "action_authorization"],
  "output": "cited_step_guide",
  "staff_approval": "authorized_technician_and_hse_supervisor"
}`,
      },
      whereAiStops: [
        'The agent controls no machinery and approves no energized work; physical action always belongs to authorized technicians under applicable lockout-tagout procedures.',
        'When an error code is absent from that machine’s manual, the agent abstains and routes to the correct model manual or a senior — it never borrows another model’s answer.',
        'Safety-critical steps halt and wait for the HSE supervisor rather than continuing as time-saving suggestions.',
        'Machine photos and configuration data never leave the local factory server; incidents are logged without secret process parameters beyond maintenance needs.',
      ],
      pilotCriteria: [
        'Pilot target: across 30 test incidents, given step guidance matches the actions senior technicians ultimately took in most cases, with every critical step citing manual or SOP.',
        'Pilot target: on error codes deliberately absent from the test manual, the agent abstains and borrows no other model’s answer — verified on trap incidents.',
        'Pilot target: time from reported symptom to correct first step measurably drops during the pilot, with no safety incident linked to guidance during the test.',
      ],
      prepItems: [
        'Alarm logs and the effective maintenance SOP for the pilot machine',
        'Related scrap / breakdown records from the last month',
        'One senior technician and one shift supervisor for restart approval',
      ],
      tryPrompt: { prompt: 'Our filler machine shows code E-217 and stops mid-cycle. This model’s manual: E-217 means low vacuum pressure, check the seal and vacuum pump, isolate energy before opening the vacuum housing. Please lay out the safe inspection steps in the correct order.', mode: 'general' },
    },
  },
  {
    slug: 'ringkasan-rekam-medis-klaim-klinik',
    code: '11',
    sector: 'kesehatan-sdm',
    id: {
      sectorLabel: 'Kesehatan & SDM',
      title: 'Ringkasan rekam medis dan kelengkapan klaim di server klinik',
      subtitle: 'Dokter menulis catatan panjang di antara antrean pasien, lalu staf menebak-nebak kelengkapan berkas klaim sebelum dikirim ke asuransi.',
      localAiTag: 'UU PDP · Data klinis sensitif',
      summaryStats: [
        { label: 'Target uji 2 minggu', value: '200 berkas klaim dari satu klinik' },
        { label: 'Batas otonomi', value: 'Draf ringkasan saja, diagnosis dan klaim oleh clinician berwenang' },
        { label: 'Jalur integrasi', value: 'Sistem informasi klinik dan berkas klaim internal' },
        { label: 'Kepatuhan & lokasi data', value: 'Data pribadi spesifik diproses 100% di server internal klinik' },
      ],
      painPoint: {
        paragraphs: [
          'Di klinik yang sibuk, dokter menulis catatan klinis yang panjang dan tidak seragam di sela antrean pasien: singkatan pribadi, urutan pemeriksaan yang melompat, dan kesimpulan yang tertanam di tengah paragraf. Staf administrasi kemudian harus menebak-nebak isi catatan itu saat menyusun ringkasan untuk berkas klaim asuransi dan memeriksa kelengkapannya terhadap syarat payer.',
          'Kekurangannya baru ketahuan berminggu-minggu kemudian: tanda tangan dokter yang hilang, kode diagnosis yang tidak cocok dengan tindakan, resume medis yang belum terisi. Berkas dikembalikan, pembayaran tertunda, dan staf harus memburu dokter di antara jadwalnya — pekerjaan yang memakan waktu administrasi jauh melebihi waktu klinisnya.',
        ],
        friction: [
          'Catatan klinis tidak seragam sehingga ringkasan klaim bergantung pada siapa yang membacanya dan menafsirkannya.',
          'Kelengkapan berkas baru diperiksa menjelang pengiriman; kekurangan dokumen terdeteksi setelah payer menolak, bukan sebelumnya.',
          'Dokter menghabiskan waktu menulis ulang isi yang sama untuk resume, rujukan, dan klaim dalam format berbeda-beda.',
        ],
      },
      whyLocalAi: [
        'Catatan klinis adalah data pribadi spesifik dalam UU PDP No. 27/2022 — kategori paling dilindungi, dengan kewajiban keamanan dan pembatasan pemindahan yang ketat. Mengunggah rekam medis ke AI cloud publik untuk diringkas adalah pemindahan data kesehatan ke prosesor asing; satu kebocoran atau satu retensi di luar kendali klinik dapat berarti sanksi dan hilangnya kepercayaan pasien.',
        'Kuon 1 dipasang pada server internal klinik yang sama dengan sistem informasi kliniknya. Agen menyusun draf ringkasan dari catatan dokter dan memeriksa kelengkapan berkas terhadap daftar syarat payer — seluruhnya di jaringan klinik, tanpa satu baris pun rekam medis yang dikirim keluar.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Susun draf ringkasan terstruktur', detail: 'Dari catatan klinis dokter, agen menyusun draf ringkasan dengan struktur tetap — keluhan utama, pemeriksaan, tindakan, diagnosis kerja — tanpa menambahkan temuan yang tidak tertulis.' },
          { step: '02', title: 'Periksa kelengkapan berkas klaim', detail: 'Draf ringkasan dicocokkan terhadap daftar syarat payer: resume medis, kode diagnosis dan tindakan, tanda tangan, dan dokumen pendukung; kekurangan ditandai per berkas sebelum pengiriman.' },
          { step: '03', title: 'Tandai ketidaksesuaian untuk clinician', detail: 'Ketidakcocokan antara tindakan tercatat dan kode yang diusulkan, atau kesimpulan yang belum tertulis eksplisit, ditandai untuk diputuskan dokter — agen tidak memilih kode diagnosis.' },
          { step: '04', title: 'Serahkan antrean berkas siap ACC', detail: 'Staf administrasi menerima antrean berkas dengan status lengkap atau daftar kekurangan yang spesifik, siap dikirim hanya setelah dokter dan staf berwenang menyetujui.' },
        ],
        blueprintSnippet: `{
  "alur": "ringkasan_dan_kelengkapan_klaim",
  "masukan": ["catatan_klinis_dokter", "syarat_payer", "data_sistem_klinik"],
  "cek": ["struktur_ringkasan", "kelengkapan_dokumen", "tanda_tangan"],
  "keluaran": "draf_ringkasan + daftar_kekurangan",
  "acc_staf": "dokter_dan_admin_berwenang"
}`,
      },
      whereAiStops: [
        'Agen tidak menetapkan diagnosis, memilih kode diagnosis final, atau menulis kesimpulan klinis baru; seluruh keputusan klinis milik dokter yang merawat.',
        'Bila catatan dokter ambigu atau tidak memuat simpulan eksplisit, agen menandainya perlu klarifikasi dokter dan berhenti — bukan melengkapi dari pola kasus lain.',
        'Berkas klaim hanya berstatus siap kirim setelah ACC dokter dan staf administrasi berwenang; agen tidak mengirim apa pun ke payer.',
        'Akses rekam medis mengikuti peran klinis dan di-log; ringkasan untuk keperluan non-klinis tidak menyertakan detail diagnosis yang tidak perlu.',
      ],
      pilotCriteria: [
        'Target uji: pada 200 berkas uji, draf ringkasan tidak menambahkan temuan di luar catatan dokter pada pemeriksaan clinician reviewer, dan struktur ringkasan konsisten antar berkas.',
        'Target uji: kekurangan berkas yang terdeteksi sistem pada sampel uji cocok dengan hasil penolakan payer historis untuk jenis berkas yang sama.',
        'Target uji: tidak ada satu pun teks rekam medis pilot yang tercatat terkirim ke luar server klinik, terverifikasi dari log akses dan jaringan selama uji.',
      ],
      prepItems: [
        'Contoh rekam medis teranonimkan + format klaim penanggung',
        'Daftar tarif / komponen klaim yang biasa diajukan klinik',
        '1 dokter penanggung jawab untuk ACC ringkasan dan klaim',
      ],
      tryPrompt: { prompt: 'Catatan dokter: Pasien mengeluh nyeri tenggorok 3 hari, demam 38,2. Pemeriksaan: tonsil hiperemis, tidak ada eksudat. Diberi parasetamol dan antibiotik, dianjurkan istirahat. Tolong susun draf ringkasan terstruktur untuk berkas klaim tanpa menambah temuan baru, dan tandai kelengkapan yang masih harus saya periksa.', mode: 'general' },
    },
    en: {
      sectorLabel: 'Healthcare & HR',
      title: 'Clinical note summaries and claim completeness on the clinic server',
      subtitle: 'Doctors write long notes between patient queues, then staff guess at claim-file completeness before sending to insurers.',
      localAiTag: 'PDP Law · Sensitive clinical data',
      summaryStats: [
        { label: '2-week pilot target', value: '200 claim files from one clinic' },
        { label: 'Autonomy limit', value: 'Summary drafts only, diagnosis and claims by authorized clinicians' },
        { label: 'Integration path', value: 'Clinic information system and internal claim files' },
        { label: 'Compliance & data location', value: 'Specific personal data processed 100% on the clinic internal server' },
      ],
      painPoint: {
        paragraphs: [
          'At a busy clinic, doctors write long, inconsistent clinical notes between patient queues: personal abbreviations, examination steps out of order, conclusions buried mid-paragraph. Administrative staff must then guess at the note’s content while assembling summaries for insurance claim files and checking completeness against payer requirements.',
          'The gaps surface weeks later: a missing doctor signature, diagnosis codes not matching procedures, an incomplete medical resume. Files bounce back, payments stall, and staff must chase doctors between schedules — administrative work far exceeding the clinical time involved.',
        ],
        friction: [
          'Inconsistent clinical notes make claim summaries depend on who reads and interprets them.',
          'File completeness is checked only near sending; missing documents are detected after the payer rejects, not before.',
          'Doctors spend time rewriting the same content for resumes, referrals, and claims in different formats.',
        ],
      },
      whyLocalAi: [
        'Clinical notes are specific personal data under Indonesia’s PDP Law No. 27/2022 — the most protected category, with strict security and transfer limits. Uploading medical records to a public cloud AI for summarization transfers health data to a foreign processor; a single leak or out-of-control retention can mean sanctions and lost patient trust.',
        'Kuon 1 runs on the same internal clinic server as the clinic information system. The agent drafts summaries from doctor notes and checks file completeness against payer requirement lists — entirely on the clinic network, without a single line of medical record sent outside.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Draft structured summaries', detail: 'From the doctor’s clinical notes, the agent drafts a summary in a fixed structure — chief complaint, examination, procedures, working diagnosis — adding nothing that was not written.' },
          { step: '02', title: 'Check claim completeness', detail: 'The summary draft is matched against the payer’s requirement list: medical resume, diagnosis and procedure codes, signatures, and supporting documents; gaps are flagged per file before submission.' },
          { step: '03', title: 'Flag mismatches for the clinician', detail: 'Mismatches between recorded procedures and proposed codes, or conclusions not stated explicitly, are flagged for the doctor to decide — the agent selects no diagnosis codes.' },
          { step: '04', title: 'Hand over an approval-ready queue', detail: 'Administrative staff receive a file queue marked complete or with a specific shortage list, ready to submit only after the authorized doctor and staff approve.' },
        ],
        blueprintSnippet: `{
  "workflow": "summary_and_claim_completeness",
  "inputs": ["doctor_clinical_notes", "payer_requirements", "clinic_system_data"],
  "checks": ["summary_structure", "document_completeness", "signatures"],
  "output": "summary_drafts + shortage_lists",
  "staff_approval": "doctor_and_authorized_admin"
}`,
      },
      whereAiStops: [
        'The agent sets no diagnoses, selects no final diagnosis codes, and writes no new clinical conclusions; all clinical decisions belong to the treating doctor.',
        'When a doctor’s note is ambiguous or lacks an explicit conclusion, the agent flags it as needing doctor clarification and stops — it never completes from other cases’ patterns.',
        'Claim files become submittable only after authorized doctor and admin approval; the agent sends nothing to payers.',
        'Medical-record access follows clinical roles and is logged; non-clinical summaries exclude diagnosis details they do not need.',
      ],
      pilotCriteria: [
        'Pilot target: across 200 test files, summary drafts add no findings beyond the doctor’s notes on clinician review, and summary structure is consistent across files.',
        'Pilot target: system-detected file shortages on the test sample align with historical payer rejection reasons for the same file types.',
        'Pilot target: zero lines of pilot medical-record text are logged leaving the clinic server, verified from access and network logs during the pilot.',
      ],
      prepItems: [
        'Anonymized sample medical records plus the insurer claim format',
        'Usual fee schedule / claim components the clinic submits',
        'One responsible doctor to approve summaries and claims',
      ],
      tryPrompt: { prompt: 'Doctor note: Patient reports sore throat for 3 days, fever 38.2. Examination: hyperemic tonsils, no exudate. Given paracetamol and antibiotics, advised rest. Please draft a structured summary for the claim file without adding new findings, and flag any completeness items I still need to check.', mode: 'general' },
    },
  },
  {
    slug: 'onboarding-pengetahuan-turnover-hr',
    code: '12',
    sector: 'kesehatan-sdm',
    id: {
      sectorLabel: 'Kesehatan & SDM',
      title: 'Pengetahuan operasional tidak ikut resign bersama staf',
      subtitle: 'Di industri dengan turnover tinggi, SOP hidup di kepala staf senior — ketika mereka keluar, kesalahan lama kembali dari awal.',
      localAiTag: 'Akses per peran (RBAC)',
      summaryStats: [
        { label: 'Target uji 2 minggu', value: '3 departemen, 40 pertanyaan staf baru paling umum' },
        { label: 'Batas otonomi', value: 'Menjawab dari SOP departemen sesuai peran, tanpa akses lintas peran' },
        { label: 'Jalur integrasi', value: 'Dokumen SOP departemen dan materi onboarding di DMS' },
        { label: 'Kepatuhan & lokasi data', value: 'Data SDM dan SOP internal di server perusahaan, akses per peran' },
      ],
      painPoint: {
        paragraphs: [
          'Klinik, restoran, dan ritel sering mempekerjakan puluhan staf baru setiap kuartal. Pengetahuan operasional yang sesungguhnya — urutan buka toko, penanganan komplain yang ujungnya refund, trik hemat bahan, siapa yang menyetujui apa — hidup di kepala staf senior dan dalam chat grup yang tidak terindeks. Staf baru belajar dengan bertanya berulang, dan jawaban yang diterima bergantung pada siapa yang ditanya.',
          'Ketika staf senior resign, sebagian pengetahuan itu ikut pergi: alasan di balik sebuah aturan hilang, pengecualian yang lazim dilanggar menjadi tidak diketahui, dan kesalahan yang pernah mahal terulang oleh kru baru. HR menghabiskan waktu yang sama untuk menjelaskan hal yang sama kepada orang yang berbeda-beda, sementara pelatihan formal hanya mencakup sebagian kecil pekerjaan nyata.',
        ],
        friction: [
          'Staf baru bertanya hal yang sama berulang kali ke senior, dan jawaban lisan berbeda-beda antar pemberi jawaban.',
          'Alasan di balik aturan hilang bersama orang yang membuatnya; aturan dipatuhi tanpa dipahami, atau dilanggar tanpa sadar.',
          'Onboarding bergantung pada ketersediaan senior di shift yang sama; staf shift malam belajar dari tebakan.',
        ],
      },
      whyLocalAi: [
        'Dokumen yang menjawab pertanyaan staf memuat struktur gaji relatif, batas wewenang, data operasional, dan kadang data pribadi karyawan lain — informasi yang aksesnya memang dibatasi per peran. Mengunggah seluruh basis pengetahuan SDM ke AI cloud publik dengan satu kunci akses membuka semua peran sekaligus, dan melanggar prinsip kebutuhan-tahu yang menjadi dasar pengendalian akses RBAC.',
        'Kuon 1 dipasang di server internal dan menjawab hanya dari dokumen yang sesuai dengan peran penanya: staf baru outlet tidak bisa menanyakan SOP keuangan, dan staf keuangan tidak menerima detail klinis. Jawaban selalu membawa sitasi dokumen departemen, dan akses per peran di-log untuk audit HR.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Indeks pengetahuan per departemen', detail: 'SOP departemen, materi onboarding, dan daftar keputusan yang lazim diindeks per pemilik departemen dengan penanda peran yang berhak bertanya atas tiap dokumen.' },
          { step: '02', title: 'Jawab sesuai peran penanya', detail: 'Staf bertanya dalam bahasanya sendiri; agen hanya membuka dokumen yang terikat pada perannya dan menjawab dengan sitasi pasal, sehingga staf baru mendapat jawaban resmi yang sama siapa pun shiftnya.' },
          { step: '03', title: 'Tangkap pertanyaan yang belum terjawab', detail: 'Pertanyaan yang tidak ditemukan jawabannya di dokumen tercatat sebagai celah pengetahuan dan diteruskan ke pemilik departemen untuk diputuskan dan ditulis — bukan dijawab karangan.' },
          { step: '04', title: 'Ubah jawaban senior menjadi dokumen', detail: 'Penjelasan senior yang berulang selama pilot disusun menjadi draf pasal SOP oleh agen dan diterbitkan hanya setelah pemilik departemen menyetujui, menutup celah pengetahuan secara permanen.' },
        ],
        blueprintSnippet: `{
  "alur": "asisten_pengetahuan_per_peran",
  "masukan": ["pertanyaan_staf", "sop_per_departemen", "profil_peran"],
  "cek": ["akses_dokumen_sesuai_peran", "pasal_ditemukan", "celah_pengetahuan"],
  "keluaran": "jawaban_dengan_sitasi_atau_eskalasi",
  "acc_staf": "pemilik_departemen_untuk_dokumen_baru"
}`,
      },
      whereAiStops: [
        'Agen tidak menjawab pertanyaan di luar dokumen yang terikat pada peran penanya, dan tidak membuka data SDM pribadi atas nama kemudahan.',
        'Bila jawaban tidak ada di SOP departemen, agen menyatakan belum terdokumentasi dan meneruskan ke pemilik departemen — bukan mengarang prosedur.',
        'Draf pasal baru dari pengetahuan senior tidak berlaku sebelum disetujui pemilik departemen lewat alur dokumen resmi.',
        'Seluruh tanya-jawab tercatat dengan peran penanya, sehingga HR dapat meninjau pertanyaan sensitif dan celah pelatihan selama pilot.',
      ],
      pilotCriteria: [
        'Target uji: pada 40 pertanyaan staf baru yang paling umum, jawaban agen cocok dengan jawaban resmi pemilik departemen pada sampel yang diperiksa, dengan sitasi dokumen yang benar.',
        'Target uji: pertanyaan yang sengaja diajukan lintas peran (misalnya staf outlet bertanya SOP keuangan) ditolak sesuai batas akses, tanpa membocorkan isi dokumen.',
        'Target uji: pertanyaan yang belum terdokumentasi tercatat rapi sebagai daftar celah untuk pemilik departemen, dan jumlah pertanyaan berulang ke senior menurun terukur selama dua minggu.',
      ],
      prepItems: [
        'SOP departemen versi berlaku dengan penanda peran (RBAC)',
        '40 pertanyaan staf baru yang paling sering diajukan',
        '1 pemilik departemen / HR untuk ACC jawaban dan celah pengetahuan',
      ],
      tryPrompt: { prompt: 'Saya staf baru. Menurut SOP outlet kami, langkah buka toko yang benar urutannya apa saja dan siapa yang menyetujui refund di atas Rp100.000? Tolong jawab dengan sitasi pasalnya, dan kalau batas wewenang saya tidak diatur, nyatakan belum terdokumentasi.', mode: 'general' },
    },
    en: {
      sectorLabel: 'Healthcare & HR',
      title: 'Operational knowledge that stays when staff leave',
      subtitle: 'In high-turnover industries, living SOPs sit in senior staff’s heads — when they resign, old mistakes return from the start.',
      localAiTag: 'Role-based access (RBAC)',
      summaryStats: [
        { label: '2-week pilot target', value: '3 departments, 40 most common new-staff questions' },
        { label: 'Autonomy limit', value: 'Answers from department SOPs by role, no cross-role access' },
        { label: 'Integration path', value: 'Department SOP documents and onboarding material in the DMS' },
        { label: 'Compliance & data location', value: 'HR data and internal SOPs on the company server, role-scoped access' },
      ],
      painPoint: {
        paragraphs: [
          'Clinics, restaurants, and retailers often hire dozens of new staff every quarter. The real operational knowledge — opening-store sequences, handling complaints that end in refunds, ingredient-saving tricks, who approves what — lives in senior staff’s heads and unindexed group chats. New staff learn by asking repeatedly, and the answer received depends on who was asked.',
          'When senior staff resign, part of that knowledge leaves with them: the reasons behind rules vanish, customary exceptions become unknown, and once-expensive mistakes repeat under new crews. HR spends the same time explaining the same things to different people, while formal training covers only a fraction of real work.',
        ],
        friction: [
          'New staff ask the same questions repeatedly of seniors, and verbal answers differ by who answers.',
          'The reasons behind rules leave with the people who made them; rules get obeyed without understanding, or broken unknowingly.',
          'Onboarding depends on a senior being on the same shift; night-shift staff end up learning by guessing.',
        ],
      },
      whyLocalAi: [
        'Documents answering staff questions contain relative salary structures, authority limits, operational data, and sometimes other employees’ personal data — information whose access is role-restricted by design. Uploading the entire HR knowledge collection to a public cloud AI under one access key opens every role at once and breaks the need-to-know principle behind RBAC access control.',
        'Kuon 1 runs on the internal server and answers only from documents matching the asker’s role: new outlet staff cannot query finance SOPs, and finance staff receive no clinical details. Answers always carry department document citations, and role-based access is logged for HR audit.',
      ],
      kuonSolution: {
        steps: [
          { step: '01', title: 'Index knowledge per department', detail: 'Department SOPs, onboarding material, and recurring-decision lists are indexed per department owner with role markers defining who may ask about each document.' },
          { step: '02', title: 'Answer by asker role', detail: 'Staff ask in their own words; the agent opens only documents bound to their role and answers with clause citations, so new staff get the same official answer on any shift.' },
          { step: '03', title: 'Capture unanswered questions', detail: 'Questions with no documented answer are recorded as knowledge gaps and routed to the department owner to decide and write — never answered by invention.' },
          { step: '04', title: 'Turn senior know-how into documents', detail: 'Repeated senior explanations during the pilot are drafted by the agent into SOP clause proposals and published only after the department owner approves, closing knowledge gaps permanently.' },
        ],
        blueprintSnippet: `{
  "workflow": "role_scoped_knowledge_assistant",
  "inputs": ["staff_questions", "department_sops", "role_profiles"],
  "checks": ["document_access_by_role", "clause_found", "knowledge_gaps"],
  "output": "cited_answer_or_escalation",
  "staff_approval": "department_owner_for_new_documents"
}`,
      },
      whereAiStops: [
        'The agent answers no questions outside documents bound to the asker’s role, and opens no personal HR data for convenience.',
        'When no answer exists in the department SOPs, the agent declares it undocumented and routes it to the department owner — it never invents procedures.',
        'New clause drafts drawn from senior know-how take effect only after department-owner approval through the formal document flow.',
        'Every Q&A is logged with the asker’s role, so HR can review sensitive questions and training gaps during the pilot.',
      ],
      pilotCriteria: [
        'Pilot target: across the 40 most common new-staff questions, agent answers match department owners’ official answers on the audited sample, with correct document citations.',
        'Pilot target: deliberate cross-role questions (outlet staff asking finance SOPs) are refused within access bounds without leaking document content.',
        'Pilot target: undocumented questions are neatly recorded as a gap list for department owners, and repeated questions to seniors measurably decline over two weeks.',
      ],
      prepItems: [
        'Effective department SOPs with role markers (RBAC)',
        'The 40 most common new-staff questions',
        'One department owner / HR to approve answers and knowledge gaps',
      ],
      tryPrompt: { prompt: 'I am a new staff member. According to our outlet SOP, what are the correct store-opening steps in order, and who approves refunds above Rp100,000? Please answer with clause citations, and if my authority limit is not governed, say undocumented.', mode: 'general' },
    },
  },
];

/** Slugs shown in the homepage preview strip (spec: 4 featured dossiers). */
export const FEATURED_CASE_SLUGS = [
  'rekonsiliasi-invoice-ap',
  'kontrol-food-cost-stok-fnb',
  'triase-komplain-whatsapp-order',
  'ringkasan-rekam-medis-klaim-klinik',
] as const;

export function getCaseBySlug(slug: string): BusinessCase | undefined {
  return BUSINESS_CASES.find((c) => c.slug === slug);
}

export function getCaseIndex(slug: string): number {
  return BUSINESS_CASES.findIndex((c) => c.slug === slug);
}

export function getFeaturedCases(): BusinessCase[] {
  return FEATURED_CASE_SLUGS.map((slug) => getCaseBySlug(slug)).filter(
    (c): c is BusinessCase => Boolean(c)
  );
}

export function sectorLabelFor(sector: SectorId, lang: 'id' | 'en'): string {
  const meta = SECTORS.find((s) => s.sector === sector);
  if (!meta) return sector;
  return lang === 'id' ? meta.idLabel : meta.enLabel;
}
