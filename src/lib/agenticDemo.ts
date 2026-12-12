import type { Lang } from '@/lib/i18n';

/**
 * Klien HTTP bridge sandbox demo (/api/demo/*).
 * Server sandbox adalah sumber trace; frontend hanya merender.
 * Bila server tidak menyala (dev tanpa sandbox, atau produksi), semua
 * panggilan melempar DemoServerUnavailableError agar UI menampilkan
 * pesan yang jelas, bukan error mentah.
 */

export type RunState =
  | 'intake'
  | 'checking'
  | 'drafting'
  | 'awaiting_approval'
  | 'executing'
  | 'done'
  | 'escalated'
  | 'failed';

export type Actor = 'agen' | 'manusia' | 'sistem';

export interface TraceStep {
  seq: number;
  ts: string;
  phase: RunState;
  actor: Actor;
  tool?: string;
  args?: unknown;
  summary: string;
  detail?: unknown;
  status: 'running' | 'done' | 'error';
}

export interface AuditEntry {
  ts: string;
  actor: Actor;
  action: string;
  summary: string;
}

export interface SlotOption {
  id: string;
  label: string;
}

export interface Draft {
  kind: string;
  text: string;
  slotOptions?: SlotOption[];
  chosenSlotId?: string;
  meta?: Record<string, unknown>;
}

export interface Metric {
  key: string;
  label: Record<Lang, string>;
  value: string;
}

export interface Findings {
  metrics: Metric[];
  rows: Array<Record<string, string>>;
  columns: string[];
}

export interface PreviewFile {
  name: string;
  columns: string[];
  rows: Array<Record<string, string>>;
  totalRows: number;
}

export interface PackInfo {
  scenarioId: string;
  origin: Record<Lang, string>;
  files: PreviewFile[];
  totalRows: number;
}

export interface DemoRun {
  id: string;
  rowIndex?: number;
  scenarioId: string;
  lang: Lang;
  state: RunState;
  createdAt: string;
  trace: TraceStep[];
  audit: AuditEntry[];
  draft: Draft | null;
  effects: string[];
  observations: Record<string, unknown>;
  decision?: 'approve' | 'reject';
  error?: string;
  source?: 'pack' | 'upload' | 'store';
  findings?: Findings;
  datasetPreview?: PreviewFile[];
}

export interface ScenarioMeta {
  id: string;
  title: Record<Lang, string>;
  team: Record<Lang, string>;
  source: Record<Lang, string>;
  input: Record<Lang, string>;
}

/** Metadata lokal sebagai cadangan bila server sandbox tidak terjangkau. */
export const FALLBACK_SCENARIOS: ScenarioMeta[] = [
  {
    id: 'keluhan-toko-online',
    title: { id: 'Keluhan toko online', en: 'Online store complaint' },
    team: { id: 'Layanan pelanggan · Toko online', en: 'Customer support · Online store' },
    source: { id: 'Email dari pelanggan', en: 'Customer email' },
    input: {
      id: '“Pesanan #842 seharusnya tiba kemarin. Paket saya di mana?”',
      en: '“Order #842 was due yesterday. Where is my package?”',
    },
  },
  {
    id: 'chat-katering',
    title: { id: 'Chat penjualan katering', en: 'Catering sales chat' },
    team: { id: 'Penjualan · Katering', en: 'Sales · Catering' },
    source: { id: 'WhatsApp dari calon pelanggan', en: 'WhatsApp from a prospective customer' },
    input: {
      id: '“Berapa harga 40 nasi kotak untuk Jumat?”',
      en: '“How much for 40 boxed lunches this Friday?”',
    },
  },
  {
    id: 'reservasi-salon',
    title: { id: 'Reservasi salon', en: 'Salon booking' },
    team: { id: 'Reservasi · Salon', en: 'Bookings · Hair salon' },
    source: { id: 'Formulir reservasi', en: 'Booking form' },
    input: {
      id: '“Saya mau potong rambut dengan Rani hari Sabtu pukul 10.00.”',
      en: '“I would like a haircut with Rani this Saturday at 10 am.”',
    },
  },
  {
    id: 'pengadaan-restoran',
    title: { id: 'Pengadaan restoran', en: 'Restaurant procurement' },
    team: { id: 'Pengadaan · Restoran', en: 'Procurement · Restaurant' },
    source: { id: 'po.json + surat jalan + invoice', en: 'po.json + delivery note + invoice' },
    input: {
      id: 'Pemasok menagih Rp39.500.000 untuk 100 sak beras premium ukuran 25 kg.',
      en: 'The supplier billed Rp39,500,000 for 100 sacks of premium rice, 25 kg each.',
    },
  },
  {
    id: 'ulasan-kedai-kopi',
    title: { id: 'Ulasan kedai kopi', en: 'Coffee shop reviews' },
    team: { id: 'Pemasaran · Kedai kopi', en: 'Marketing · Coffee shops' },
    source: { id: 'ulasan.csv (60 baris)', en: 'reviews.csv (60 rows)' },
    input: {
      id: 'Tim ingin tahu apa yang paling sering pelanggan keluhkan selama sepekan terakhir.',
      en: 'The team wants to know what customers complained about most last week.',
    },
  },
  {
    id: 'tanya-sdm',
    title: { id: 'Tanya SDM', en: 'HR questions' },
    team: { id: 'SDM · Karyawan baru', en: 'HR · New hires' },
    source: { id: 'panduan.md + pertanyaan.txt', en: 'guide.md + questions.txt' },
    input: {
      id: '“Kalau mau cuti bulan depan, saya harus mengisi formulir apa?”',
      en: '“Which form do I need to take time off next month?”',
    },
  },
];

export class DemoServerUnavailableError extends Error {
  constructor() {
    super('server_unavailable');
    this.name = 'DemoServerUnavailableError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new DemoServerUnavailableError();
  }
  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    // Respons HTML (SPA fallback produksi / proxy mati) berarti sandbox tidak terjangkau.
    throw new DemoServerUnavailableError();
  }
  const payload = (await res.json().catch(() => null)) as (T & { error?: { code?: string; message?: string } }) | null;
  if (!payload) throw new DemoServerUnavailableError();
  if (payload.error?.code === 'demo_unavailable') throw new DemoServerUnavailableError();
  if (!res.ok) {
    throw new Error(payload.error?.message ?? `HTTP ${res.status}`);
  }
  return payload;
}

function jsonInit(body: unknown): RequestInit {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

export async function fetchDemoHealth(): Promise<boolean> {
  try {
    const health = await request<{ ok: boolean }>('/api/demo/health');
    return health.ok === true;
  } catch {
    return false;
  }
}

export async function fetchScenarios(): Promise<ScenarioMeta[]> {
  try {
    const data = await request<{ scenarios: ScenarioMeta[] }>('/api/demo/scenarios');
    return data.scenarios?.length ? data.scenarios : FALLBACK_SCENARIOS;
  } catch {
    return FALLBACK_SCENARIOS;
  }
}

export interface CreateRunOptions {
  source?: 'pack' | 'upload';
  files?: File[];
  pastedText?: string;
  orderId?: string;
}

function multipartInit(scenarioId: string, lang: Lang, opts: CreateRunOptions): RequestInit {
  const form = new FormData();
  form.append('scenarioId', scenarioId);
  form.append('lang', lang);
  form.append('source', opts.source ?? (opts.files?.length || opts.pastedText?.trim() ? 'upload' : 'pack'));
  if (opts.orderId) form.append('orderId', opts.orderId);
  if (opts.pastedText?.trim()) form.append('pastedText', opts.pastedText);
  for (const file of opts.files ?? []) form.append('files', file);
  return { method: 'POST', body: form };
}

export async function createDemoRun(scenarioId: string, lang: Lang, opts: CreateRunOptions = {}): Promise<DemoRun> {
  if (opts.files?.length || opts.pastedText?.trim() || opts.source === 'upload') {
    return request<DemoRun>('/api/demo/runs', multipartInit(scenarioId, lang, opts));
  }
  return request<DemoRun>('/api/demo/runs', jsonInit({ scenarioId, lang, source: opts.source ?? 'pack', orderId: opts.orderId }));
}

export async function fetchPacks(): Promise<PackInfo[]> {
  try {
    const data = await request<{ packs: PackInfo[] }>('/api/demo/packs');
    return data.packs ?? [];
  } catch {
    return [];
  }
}

export async function previewUpload(
  scenarioId: string,
  lang: Lang,
  files: File[],
  pastedText: string,
): Promise<PreviewFile[]> {
  const data = await request<{ preview: PreviewFile[] }>(
    '/api/demo/preview',
    multipartInit(scenarioId, lang, { source: 'upload', files, pastedText }),
  );
  return data.preview ?? [];
}

export function downloadUrl(runId: string, kind: 'csv' | 'md'): string {
  return `/api/demo/runs/${runId}/download?kind=${kind}`;
}

/** Only the editor text goes to Kuon, never the uploaded file or other rows. */
export async function polishDraftWithKuon(prompt: string, signal: AbortSignal): Promise<string> {
  // A partial stream must never replace a draft waiting for approval.
  const result = await request<{ choices: { message: { content: string }; finish_reason: string }[] }>('/api/kuon/chat', {
    ...jsonInit({ messages: [{ role: 'user', content: prompt }], mode: 'business', stream: false }),
    signal,
  });
  const choice = result.choices?.[0];
  if (choice?.finish_reason !== 'stop') return '';
  const text = choice.message.content.trim();
  return text.replace(/^```(?:\w+)?\s*|\s*```$/g, '').trim();
}

export async function postDecision(
  runId: string,
  payload: { decision: 'approve' | 'reject'; editedDraft?: string; chosenSlotId?: string },
): Promise<DemoRun> {
  return request<DemoRun>(`/api/demo/runs/${runId}/decision`, jsonInit(payload));
}

export async function resetDemoRun(runId: string, lang: Lang, rowIndex?: number): Promise<DemoRun> {
  return request<DemoRun>(`/api/demo/runs/${runId}/reset`, jsonInit({ lang, rowIndex }));
}

/** Simulasi slot diambil sesi lain (demo pemeriksaan ulang booking). */
export async function takeDemoSlot(runId: string, slotId: string): Promise<void> {
  await request(`/api/demo/slots/take`, jsonInit({ runId, slotId }));
}
