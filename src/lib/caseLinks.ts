/**
 * Pemetaan slug use case (/kasus/:slug) ke skenario live di Showcase Agentic Flow.
 * Satu use case bisa memakai skenario workspace yang sama bila alurnya serumpun.
 */
export const LIVE_SANDBOX_BY_SLUG: Record<string, string> = {
  'rekonsiliasi-invoice-ap': 'pengadaan-restoran',
  'tutup-buku-anomali-jurnal': 'tutup-buku-gl',
  'kontrol-food-cost-stok-fnb': 'food-cost-fnb',
  'perbandingan-penawaran-vendor-rfq': 'evaluasi-rfq',
  'analisis-ulasan-retensi-ritel': 'ulasan-kedai-kopi',
  'asisten-sop-audit-internal': 'tanya-sdm',
  'onboarding-pengetahuan-turnover-hr': 'tanya-sdm',
  'triase-komplain-whatsapp-order': 'keluhan-toko-online',
};

export function sandboxCaseForSlug(slug: string): string | undefined {
  return LIVE_SANDBOX_BY_SLUG[slug];
}

export function agenticFlowCasePath(sandboxId: string): string {
  return `/agentic-flow?case=${encodeURIComponent(sandboxId)}`;
}
