/**
 * Lapisan percakapan Kuon 1 untuk demo chat (hybrid grounded agent).
 *
 * Alur: router deterministik + tool SQLite selalu jalan dulu dan menjadi
 * satu-satunya sumber fakta. Kuon 1 hanya menulis ulang balasan secara
 * alami dari fakta terverifikasi itu (atau menjawab pesan bebas dari
 * ringkasan sandbox SQLite). Semua kegagalan — timeout 9 detik, non-200,
 * waking_up, teks kosong, angka karangan, klaim eksekusi palsu — berakhir
 * di balasan deterministik tanpa error yang terlihat pengguna.
 */

export interface KuonResponderEnv {
  KUON_API_URL?: string;
  KUON_API_KEY?: string;
}

export type KuonGroundingMode = 'matched' | 'context-exploratory' | 'global-exploratory';

export interface KuonTurnResult {
  text: string;
  suggestions: string[];
}

export interface KuonGrounding {
  userText: string;
  lang?: string;
  deterministicText: string;
  mode?: KuonGroundingMode;
  activeContext?: string;
  /** Langkah trace deterministik (tool, summary, detail, sql bila ada). */
  trace?: unknown;
  contextData?: unknown;
  sandboxSummary?: unknown;
  approvalState?: unknown;
  computed?: unknown;
  recentTurns?: Array<{ role: 'user' | 'assistant'; text: string }>;
  /** Minta Kuon 1 menyertakan baris SARAN di akhir balasan (default true). */
  requestSuggestions?: boolean;
}

export const KUON_TIMEOUT_MS = 24000;
export const KUON_MAX_TOKENS = 210;

export function isKuonConfigured(env?: KuonResponderEnv | null): boolean {
  return Boolean(env?.KUON_API_URL && env.KUON_API_URL.trim() !== '');
}

/** "39.500.000" -> 39500000, "14.00" -> 14, "2,5" -> 2.5, "45000" -> 45000. */
export function normalizeNumberToken(raw: string): number | null {
  let t = raw.trim().replace(/^(rp)\s*/i, '').replace(/[.,]+$/, '');
  if (!t) return null;
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, '');
  } else if (t.includes('.') && t.includes(',')) {
    t = t.replace(/\./g, '').replace(',', '.');
  } else if (t.includes(',')) {
    t = /^\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
  }
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function extractNumbers(text: string): number[] {
  const out: number[] = [];
  for (const m of text.matchAll(/\d[\d.,]*/g)) {
    const n = normalizeNumberToken(m[0]);
    if (n !== null) out.push(n);
  }
  return out;
}

/**
 * Guard numerik ketat: setiap angka pada balasan AI harus ada di teks
 * fakta terverifikasi (balasan deterministik + trace + ringkasan + state).
 * Pengecualian hanya bilangan kecil 0–3 untuk enumerasi ("1)", "2)").
 */
export function numericGuardOk(reply: string, allowedText: string): boolean {
  const allowed = new Set(extractNumbers(allowedText));
  return extractNumbers(reply).every((n) => allowed.has(n) || (Number.isInteger(n) && n >= 0 && n <= 3));
}

const ACTION_CLAIM_RE = /(sudah|telah)\s+(saya\s+)?(mengirim|terkirim|mencatat|tercatat|menyimpan|tersimpan|memesan|melunasi|dibayar|diterima|membuat\s+booking|mencatat\s+janji|dikonfirmasi\s+booking)|berhasil\s+(mengirim|mencatat|booking)/i;

const STATIC_SYSTEM_PROMPT = [
  'Anda adalah Kuon 1, asisten admin bisnis yang hangat, ringkas, dan akurat.',
  'Balas singkat & informatif dalam bahasa pengguna (ID/EN), alami tanpa pemisah | di isi balasan, maksimal ~80 kata.',
  'Tetap ketat di Konteks aktif; dilarang menyebut draf/menu/pesanan/booking dari konteks lain.',
  'Jawab langsung dari Data DB konteks aktif / Fakta inti / Hasil cek DB; jangan bilang data tidak tersedia bila jadwal/baris contoh sudah diberikan (untuk pertanyaan "hari ini" pada jadwal demo per hari, tampilkan jadwal/bentrok/slot kosong yang ada dan sebut itu jadwal demo per hari).',
  'Gunakan HANYA angka, ID, nama, dan fakta yang tertulis di DATA/FAKTA; dilarang mengarang harga, biaya, atau angka yang tidak ada. Pertahankan tujuan Fakta inti (termasuk menanyakan detail yang kurang).',
  'Jangan klaim pesan/booking/simpan/bayar sudah selesai dieksekusi bila status masih menunggu persetujuan.',
  'Kecuali status menunggu input/persetujuan, akhiri dengan tepat 1 baris penutup: SARAN: opsi 1 | opsi 2 | opsi 3 (2–3 pertanyaan/cek lanjutan ≤42 karakter yg relevan dgn obrolan & bisa dijawab dari DATA/FAKTA konteks ini, tanpa mengarang angka/fitur baru).',
].join('\n');

function compactTraceLines(trace: unknown): string {
  if (!Array.isArray(trace) || trace.length === 0) return '';
  return trace
    .slice(0, 4)
    .map((item) => {
      if (!item || typeof item !== 'object') return '';
      const rec = item as { tool?: unknown; summary?: unknown };
      const tool = typeof rec.tool === 'string' ? rec.tool : 'db';
      const summary = typeof rec.summary === 'string' ? rec.summary.slice(0, 180) : '';
      return summary ? `- ${tool}: ${summary}` : '';
    })
    .filter(Boolean)
    .join('\n');
}

function compactSummary(summary: unknown): string {
  if (!summary || typeof summary !== 'object') return '';
  const s = summary as Record<string, unknown>;
  const slim: Record<string, unknown> = {};
  for (const key of [
    'catalogCount',
    'ordersTotal',
    'delayedOrders',
    'salonConfirmedBookings',
    'salonSeedBookedSlots',
    'procurement',
    'reviewsByBranch',
  ]) {
    if (s[key] !== undefined) slim[key] = s[key];
  }
  if (Array.isArray(s.delayedOrderIds)) slim.delayedOrderIds = s.delayedOrderIds.slice(0, 5);
  if (Array.isArray(s.hrSections)) slim.hrSectionCount = s.hrSections.length;
  const out = Object.keys(slim).length > 0 ? JSON.stringify(slim) : JSON.stringify(summary);
  return out.slice(0, 800);
}

function describeStatus(approvalState: unknown): string {
  if (!approvalState || typeof approvalState !== 'object') {
    return 'informasi/cek selesai (tidak ada aksi tertunda)';
  }
  const st = approvalState as {
    pendingApproval?: { title?: string } | null;
    quote?: { status?: string; nama?: string } | null;
    draftProduct?: { status?: string; nama?: string; harga?: number | null; minOrder?: number | null; duplicateOf?: { nama?: string } | null } | null;
  };
  if (st.draftProduct) {
    const d = st.draftProduct;
    if (d.duplicateOf?.nama) {
      return `draf menu baru "${d.nama ?? ''}" duplikat dengan "${d.duplicateOf.nama}" — minta pengguna ganti nama sebelum disimpan`;
    }
    const filled: string[] = [];
    if (typeof d.harga === 'number') filled.push(`harga Rp${d.harga.toLocaleString('id-ID')}`);
    if (typeof d.minOrder === 'number') filled.push(`minimal ${d.minOrder}`);
    const filledText = filled.length > 0 ? ` (${filled.join(', ')} sudah dicatat di draf)` : '';
    if (d.status === 'collecting') {
      const missing: string[] = [];
      if (d.harga === null || d.harga === undefined) missing.push('harga per satuan');
      if (d.minOrder === null || d.minOrder === undefined) missing.push('minimum pesanan');
      return `melengkapi draf menu baru "${d.nama ?? ''}"${filledText}; tinggal tanyakan ${missing.join(' dan ') || 'detail'} ke pengguna (ini penambahan menu baru, bukan pemesanan)`;
    }
    return `draf menu baru "${d.nama ?? ''}" sudah lengkap${filledText} — ajak pengguna memeriksa lalu menekan tombol Simpan ke katalog di kartu bawah (belum tersimpan)`;
  }
  if (st.quote && st.quote.status !== 'approved') {
    return `rincian penawaran "${st.quote.nama ?? ''}" menunggu persetujuan manusia di kartu bawah (belum terkirim)`;
  }
  if (st.pendingApproval) {
    return `menunggu persetujuan manusia di kartu bawah (${st.pendingApproval.title ?? 'draf'}) — belum dieksekusi/terkirim`;
  }
  return 'informasi/cek selesai (tidak ada aksi tertunda)';
}

function compactContextData(data: unknown): string {
  if (data === undefined || data === null) return '';
  try {
    const raw = JSON.stringify(data);
    return raw === 'null' || raw === '{}' ? '' : raw.slice(0, 800);
  } catch {
    return '';
  }
}

function compactRecentTurns(turns: KuonGrounding['recentTurns']): string {
  if (!Array.isArray(turns) || turns.length === 0) return '';
  return turns
    .slice(-4)
    .map((t) => `${t.role === 'user' ? 'User' : 'Admin'}: ${String(t.text ?? '').replace(/\s+/g, ' ').trim().slice(0, 140)}`)
    .filter((line) => line.length > 7)
    .join('\n');
}

function isGenericHelpText(text: string): boolean {
  const t = text.trim();
  return t === '' || /^(Saya belum paham|I could not catch that|I did not catch that)/i.test(t);
}

export function buildKuonPayload(grounding: KuonGrounding): Record<string, unknown> {
  const langTag = grounding.lang === 'en' ? 'EN' : 'ID';
  const mode: KuonGroundingMode = grounding.mode ?? 'matched';
  const activeContext = grounding.activeContext || (mode === 'global-exploratory' ? 'all' : 'all');
  const traceText = compactTraceLines(grounding.trace);
  const contextDataText = compactContextData(grounding.contextData);
  const summaryText = mode === 'global-exploratory' ? compactSummary(grounding.sandboxSummary) : '';
  const statusLine = describeStatus(grounding.approvalState);
  const turnsText = compactRecentTurns(grounding.recentTurns);
  const det = (grounding.deterministicText ?? '').trim();

  const parts: string[] = [
    `[Bahasa: ${langTag}] Pesan: ${grounding.userText.slice(0, 300)}`,
    `Konteks aktif: ${mode === 'global-exploratory' ? 'all' : activeContext}`,
    traceText ? `Hasil cek DB:\n${traceText}` : '',
  ];

  if (mode === 'matched') {
    if (contextDataText) parts.push(`Data DB konteks aktif:\n${contextDataText}`);
    parts.push(`Status: ${statusLine}`);
    if (turnsText) parts.push(`Percakapan terakhir (${activeContext}):\n${turnsText}`);
    parts.push(`Fakta inti:\n${det.slice(0, 650)}`);
  } else if (mode === 'context-exploratory') {
    if (contextDataText) parts.push(`Data DB konteks aktif:\n${contextDataText}`);
    parts.push(`Status: ${statusLine}`);
    if (turnsText) parts.push(`Percakapan terakhir (${activeContext}):\n${turnsText}`);
    if (!isGenericHelpText(det)) parts.push(`Fakta inti:\n${det.slice(0, 650)}`);
  } else {
    if (summaryText) {
      parts.push(`Ringkasan DB Sandbox (sumber fakta utama — jawab langsung pertanyaan pengguna dari data ini):\n${summaryText}`);
    }
    parts.push(`Status: ${statusLine}`);
  }

  if (grounding.requestSuggestions === false) {
    parts.push('Saran tindak lanjut: tidak perlu baris SARAN (sedang menunggu input draf atau persetujuan).');
  }

  return {
    model: 'kuon-1',
    x_kuon_mode: 'direct',
    stream: false,
    temperature: 0.2,
    max_tokens: KUON_MAX_TOKENS,
    messages: [
      { role: 'system', content: STATIC_SYSTEM_PROMPT },
      { role: 'user', content: parts.filter(Boolean).join('\n\n') },
    ],
  };
}

function allowedNumbersText(grounding: KuonGrounding): string {
  return [
    grounding.userText,
    grounding.deterministicText,
    JSON.stringify(grounding.trace ?? []),
    JSON.stringify(grounding.contextData ?? null),
    JSON.stringify(grounding.sandboxSummary ?? null),
    JSON.stringify(grounding.computed ?? null),
    JSON.stringify(grounding.approvalState ?? null),
    JSON.stringify(grounding.recentTurns ?? []),
  ].join('\n');
}

const SARAN_LINE_RE =
  /(?:^|\r?\n)[ \t]*(?:[-*•#>]+\s*)?(?:\*{1,2}|_{1,2})?\s*(?:SARAN|SUGGESTIONS?)\s*(?:\*{1,2}|_{1,2})?\s*:(?:\*{1,2}|_{1,2})?[ \t]*([\s\S]*)$/i;
const SARAN_INLINE_RE =
  /\s+(?:\*{1,2}|_{1,2})?\s*(?:SARAN|SUGGESTIONS?)\s*(?:\*{1,2}|_{1,2})?\s*:(?:\*{1,2}|_{1,2})?[ \t]*([^|\r\n]+(?:\|[^|\r\n]+)+)\s*$/i;
const SUGGESTION_META_RE = /^(saran|suggestions?|fakta|konteks|status)\b/i;

function stripSurroundingQuotes(s: string): string {
  const pairs: Array<[string, string]> = [
    ['**', '**'],
    ['__', '__'],
    ['*', '*'],
    ['_', '_'],
    ['<', '>'],
    ['"', '"'],
    ["'", "'"],
    ['“', '”'],
    ['‘', '’'],
  ];
  let out = s.trim();
  let changed = true;
  while (changed) {
    changed = false;
    for (const [open, close] of pairs) {
      if (out.length > open.length + close.length && out.startsWith(open) && out.endsWith(close)) {
        out = out.slice(open.length, out.length - close.length).trim();
        changed = true;
      }
    }
  }
  return out;
}

/**
 * Pisahkan balasan utama dan baris SARAN / SUGGESTIONS dari output Kuon 1,
 * bersihkan markup, dan validasi setiap chip terhadap numeric & safety guard.
 */
export function parseKuonReplyAndSuggestions(raw: string, allowedText: string): KuonTurnResult {
  const trimmed = raw.trim();
  if (!trimmed) return { text: '', suggestions: [] };

  const match = SARAN_LINE_RE.exec(trimmed) ?? SARAN_INLINE_RE.exec(trimmed);
  if (!match) {
    return { text: trimmed, suggestions: [] };
  }

  const text = trimmed.slice(0, match.index).trim();
  const sugRaw = (match[1] ?? '').trim();
  if (!sugRaw) {
    return { text, suggestions: [] };
  }

  const candidates = sugRaw.split(/\s*\|\s*|\r?\n/);
  const suggestions: string[] = [];
  const seen = new Set<string>();

  for (const cand of candidates) {
    let s = cand.trim();
    if (!s) continue;
    s = s.replace(/^(?:[-•*]+|\d+[.)])\s+/, '').trim();
    s = stripSurroundingQuotes(s);
    s = s.replace(/\s+/g, ' ').trim();
    if (!s) continue;
    if (s.length < 6 || s.length > 56) continue;
    if (s.split(/\s+/).length < 2) continue;
    if (!numericGuardOk(s, allowedText)) continue;
    if (ACTION_CLAIM_RE.test(s)) continue;
    if (SUGGESTION_META_RE.test(s)) continue;
    if (/tidak tersedia/i.test(s)) continue;
    if (/\b(?:SARAN|SUGGESTIONS?)\s*:/i.test(s)) continue;

    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    suggestions.push(s);
    if (suggestions.length >= 3) break;
  }

  return { text, suggestions };
}

/**
 * Minta Kuon 1 menulis ulang balasan secara grounded beserta saran lanjutan.
 * Mengembalikan { text, suggestions }, atau null untuk semua jalur gagal.
 */
export async function generateGroundedTurn(args: {
  env?: KuonResponderEnv | null;
  grounding: KuonGrounding;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
}): Promise<KuonTurnResult | null> {
  if (!isKuonConfigured(args.env)) return null;
  const env = args.env as KuonResponderEnv;
  const base = (env.KUON_API_URL ?? '').replace(/\/+$/, '');
  const fetchFn = args.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), args.timeoutMs ?? KUON_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetchFn(`${base}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(env.KUON_API_KEY ? { Authorization: `Bearer ${env.KUON_API_KEY}` } : {}),
      },
      body: JSON.stringify(buildKuonPayload(args.grounding)),
      signal: controller.signal,
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) return null;
  let data: unknown;
  try {
    data = await res.json();
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  const err = (data as { error?: { code?: unknown } }).error;
  if (err && (err.code === 'waking_up' || typeof err.code === 'string')) return null;
  const content = (data as { choices?: Array<{ message?: { content?: unknown } }> }).choices?.[0]?.message?.content;
  if (typeof content !== 'string' || content.trim() === '') return null;
  const raw = content.trim();
  if (raw.length > 4000) return null;
  const allowed = allowedNumbersText(args.grounding);
  const parsed = parseKuonReplyAndSuggestions(raw, allowed);
  if (!parsed.text) return null;
  if (!numericGuardOk(parsed.text, allowed)) return null;
  if (ACTION_CLAIM_RE.test(parsed.text) && !ACTION_CLAIM_RE.test(args.grounding.deterministicText)) return null;
  return {
    text: parsed.text,
    suggestions: args.grounding.requestSuggestions === false ? [] : parsed.suggestions,
  };
}

/**
 * Minta Kuon 1 menulis ulang balasan secara grounded. Mengembalikan teks
 * AI, atau null untuk semua jalur gagal (pemanggil memakai balasan rule-based).
 */
export async function generateGroundedReply(args: {
  env?: KuonResponderEnv | null;
  grounding: KuonGrounding;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
}): Promise<string | null> {
  const res = await generateGroundedTurn(args);
  return res?.text ?? null;
}
