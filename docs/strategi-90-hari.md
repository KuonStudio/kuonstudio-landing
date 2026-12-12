# Strategi 90 hari — catatan internal (bukan halaman publik)

Status: usulan kerja untuk mengoperasikan positioning beranda baru
(Agentic AI Engineering & Integration Studio). Harga di situs adalah estimasi
usulan, bukan tarif resmi, sampai studi kasus pilot membuktikannya.

## Sasaran per tahap

| Tahap | Sasaran |
| --- | --- |
| Hari 1–30 | Demo dokumen berjalan (pencocokan invoice/PO/surat jalan + ekstraksi) dan **1 pilot berbayar** dengan satu klien. |
| Hari 31–60 | **2–3 alur siap ditawarkan** sebagai penawaran tetap (lingkup, harga, batas ACC jelas). |
| Hari 61–90 | **3 studi kasus pilot** terukur (jam dihemat, akurasi, biaya) dan penawaran **pemeliharaan/Managed Services** untuk klien pilot. |

## Segmen sasaran awal

- **Distributor** — volume invoice, PO, surat jalan tinggi; pencocokan berulang.
- **Software house** — integrasi ERP/POS dan API untuk klien mereka; butuh kapabilitas, bukan produk jadi.
- **Kantor akuntan** — rekonsiliasi, tutup buku, dan dokumen klien yang berulang.
- **F&B multi-outlet** — rekap harian, stok, food cost, dan chat pesanan lintas outlet.

## Kuon Agent Runtime (arah, bukan produk jadi)

Dari pilot-pilot awal, kumpulkan komponen yang terpakai berulang menjadi
**Kuon Agent Runtime**: ekstraksi dokumen, pencocokan & validasi aturan,
antrean persetujuan staf, log audit, dan penghubung API ke ERP/POS.

Catatan batas:

- Ini **arah komponen pakai ulang**, bukan produk/platform jadi. Jangan
  diklaim selesai atau ditawarkan sebagai platform mandiri sebelum pilot
  membuktikan komponennya.
- Tiap pilot tetap mulai dari satu pekerjaan nyata dengan ACC staf;
  komponen runtime lahir dari kebutuhan pilot, bukan dibangun di muka.
- Selisik dan Kuon 1 tetap produk yang ada; runtime tidak mengubah janji
  fitur keduanya. Kemampuan yang belum terverifikasi di pilot tidak
  ditulis sebagai fitur situs.

## Harga yang dipakai di situs (estimasi usulan)

Per solusi: Document Intelligence Rp5–20 jt · Business Agents Rp10–40 jt ·
Private AI Rp25–100 jt+ (di luar perangkat keras).
Per tahap: Proof of Concept Rp3–5 jt · Business Automation Rp8–20 jt ·
Custom Agentic AI System Rp25–75 jt+ · Managed Services Rp1,5–10 jt/bln.
Token, GPU/server, lisensi, dan integrasi tambahan selalu terpisah.

## Ukuran keberhasilan pilot (untuk studi kasus)

Jam repetitif yang benar-benar turun per minggu, tingkat flag yang benar vs
salah, waktu balik modal ekonomis dari kalkulator situs, dan keputusan
lanjut/berhenti dari klien. Tanpa angka ini, jangan naikkan harga atau klaim.
