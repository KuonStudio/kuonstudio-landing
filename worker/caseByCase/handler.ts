import { applyDecision, callToolStandalone, createRun, SCENARIO_META, toolNames } from './agent';
import { createStore, type Store } from './store';
import { ApprovalRequiredError, InvalidStateError, SlotTakenError, type Run } from './types';
import {
  assertFileLimits,
  DatasetError,
  looksCsv,
  previewFiles,
  SCENARIO_IDS,
  type ScenarioDataset,
  type UploadFileInput,
} from './datasets';
import { buildCsvArtifact, buildReportArtifact, artifactFileName } from './artifacts';
import { buildDatasetWithPackFallback, listPackFiles, listPacks, tryLoadPackDataset } from './packs';
import {
  approveQuote,
  bindSessionSandbox,
  buildChatArtifact,
  buildQuoteDownload,
  cancelDraft,
  cancelQuote,
  ChatSessions,
  decidePendingApproval,
  executeChatAction,
  processChatTurn,
  reviseDraft,
  reviseQuote,
  saveDraftFromButton,
  setChatContext,
  validateChatMessageText,
  type DraftFieldsInput,
} from './chat';
import { attachSandboxDb, type SandboxDB } from './db';
import type { KuonResponderEnv } from './kuonResponder';

/**
 * HTTP bridge /api/demo/* versi Worker (fetch). Logika bisnisnya sama persis
 * dengan server Node lokal; hanya transport yang diganti. State dipegang
 * pemanggil (Durable Object) lewat DemoState.
 */
export interface DemoState {
  store: Store;
  runs: Map<string, Run>;
  /** Kalender per-run salon, dikunci run.id supaya bisa dipersistensikan. */
  calendars: Map<string, Store>;
  chatSessions: ChatSessions;
  /** Sandbox SQLite DO bila tersedia; null = fallback memori (dbEngine 'memory'). */
  db: SandboxDB | null;
  kuonEnv?: KuonResponderEnv;
}

export function createDemoState(db: SandboxDB | null = null, kuonEnv?: KuonResponderEnv): DemoState {
  const store = createStore();
  const chatSessions = new ChatSessions();
  if (db) {
    attachSandboxDb(store, db);
    chatSessions.attachSandbox(db, kuonEnv);
  } else if (kuonEnv) {
    chatSessions.attachSandbox(null, kuonEnv);
  }
  return { store, runs: new Map(), calendars: new Map(), chatSessions, db, kuonEnv };
}

const MAX_JSON_BYTES = 4_000_000;
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
};

function jsonResponse(status: number, payload: unknown): Response {
  const body = JSON.stringify(payload, (key, value) => (key === 'dataset' ? undefined : value));
  return new Response(body, {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function errorResponse(status: number, code: string, message: string): Response {
  return jsonResponse(status, { error: { code, message } });
}

function errStatus(err: unknown): { status: number; code: string; message: string } {
  if (err instanceof DatasetError) return { status: 400, code: err.code, message: err.message };
  if (err instanceof ApprovalRequiredError) return { status: 403, code: err.code, message: err.message };
  if (err instanceof SlotTakenError) return { status: 409, code: err.code, message: err.message };
  if (err instanceof InvalidStateError) return { status: 409, code: err.code, message: err.message };
  return { status: 400, code: 'bad_request', message: err instanceof Error ? err.message : String(err) };
}

async function readJsonBody(req: Request): Promise<Record<string, unknown>> {
  const text = (await req.text()).trim();
  if (new TextEncoder().encode(text).length > MAX_JSON_BYTES) {
    throw new Error('Body terlalu besar. Kecilkan ukuran file lalu coba lagi (batas 2 MB per file).');
  }
  if (!text) return {};
  const parsed: unknown = JSON.parse(text);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Body JSON harus berupa objek.');
  }
  return parsed as Record<string, unknown>;
}

function sniffPasteName(content: string): string {
  const trimmed = content.replace(/^\uFEFF/, '').trimStart();
  if (/^BEGIN:VCALENDAR/i.test(trimmed)) return 'tempelan.ics';
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'tempelan.json';
  if (looksCsv(trimmed)) return 'tempelan.csv';
  return 'tempelan.txt';
}

function filesFromBody(body: Record<string, unknown>): UploadFileInput[] {
  const files: UploadFileInput[] = [];
  const rawFiles = body.files;
  if (Array.isArray(rawFiles)) {
    for (const entry of rawFiles) {
      if (typeof entry !== 'object' || entry === null) continue;
      const e = entry as Record<string, unknown>;
      files.push({
        name: typeof e.name === 'string' && e.name ? e.name : 'file.csv',
        content: typeof e.content === 'string' ? e.content : '',
      });
    }
  }
  const pasted = typeof body.pastedText === 'string' ? body.pastedText : '';
  if (pasted.trim() !== '') files.push({ name: sniffPasteName(pasted), content: pasted });
  return files;
}

function datasetForUpload(scenarioId: string, files: UploadFileInput[]): ScenarioDataset {
  assertFileLimits(files);
  return buildDatasetWithPackFallback(scenarioId, files);
}

interface RunRequestInput {
  scenarioId: string;
  lang: 'id' | 'en';
  source: 'pack' | 'upload';
  orderId?: string;
  docsVariant?: 'matched';
  files: UploadFileInput[];
}

async function readRunRequest(req: Request): Promise<RunRequestInput> {
  const contentType = req.headers.get('content-type') ?? '';
  if (contentType.includes('multipart/form-data')) {
    const form = await req.formData();
    const fields = new Map<string, string>();
    const files: UploadFileInput[] = [];
    for (const [name, value] of form.entries()) {
      if (value instanceof File) {
        files.push({ name: value.name, content: await value.text() });
      } else {
        fields.set(name, String(value));
      }
    }
    const pasted = fields.get('pastedText') ?? '';
    if (pasted.trim() !== '') files.push({ name: sniffPasteName(pasted), content: pasted });
    return {
      scenarioId: fields.get('scenarioId') ?? '',
      lang: fields.get('lang') === 'en' ? 'en' : 'id',
      source: fields.get('source') === 'upload' ? 'upload' : 'pack',
      orderId: fields.get('orderId') || undefined,
      docsVariant: fields.get('docsVariant') === 'matched' ? 'matched' : undefined,
      files,
    };
  }
  const body = await readJsonBody(req);
  return {
    scenarioId: typeof body.scenarioId === 'string' ? body.scenarioId : '',
    lang: body.lang === 'en' ? 'en' : 'id',
    source: body.source === 'upload' || (Array.isArray(body.files) && body.files.length > 0) || typeof body.pastedText === 'string' && body.pastedText.trim() !== ''
      ? 'upload'
      : 'pack',
    orderId: typeof body.orderId === 'string' && body.orderId !== '' ? body.orderId : undefined,
    docsVariant: body.docsVariant === 'matched' ? 'matched' : undefined,
    files: filesFromBody(body),
  };
}

export async function handleDemoRequest(
  state: DemoState,
  req: Request,
  opts?: { persist?: () => Promise<void> },
): Promise<Response> {
  const { store, runs, calendars, chatSessions } = state;
  const newCalendar = (): Store => ({ ...store, slotHolders: Object.create(store.slotHolders) as Store['slotHolders'] });
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (method === 'GET' && path === '/api/demo/health') {
    return jsonResponse(200, { ok: true, service: 'kuon-agent-demo', tools: toolNames(), packs: [...SCENARIO_IDS], dbEngine: state.db ? 'sqlite' : 'memory' });
  }

  if (method === 'GET' && path === '/api/demo/scenarios') {
    return jsonResponse(200, { scenarios: SCENARIO_META });
  }

  if (method === 'GET' && path === '/api/demo/packs') {
    return jsonResponse(200, { packs: listPacks() });
  }

  if (method === 'POST' && path === '/api/demo/preview') {
    try {
      const input = await readRunRequest(req);
      if (!SCENARIO_IDS.includes(input.scenarioId as (typeof SCENARIO_IDS)[number])) {
        return errorResponse(400, 'bad_request', `Skenario "${input.scenarioId}" tidak dikenal. Pilihan: ${SCENARIO_IDS.join(', ')}.`);
      }
      if (input.files.length === 0) {
        return errorResponse(400, 'dataset_invalid', 'Belum ada file atau teks yang dipilih. Pilih file CSV/TXT/ICS/JSON atau tempel datanya dulu.');
      }
      assertFileLimits(input.files);
      datasetForUpload(input.scenarioId, input.files);
      return jsonResponse(200, { ok: true, source: 'upload', scenarioId: input.scenarioId, preview: previewFiles(input.files) });
    } catch (err) {
      const e = errStatus(err);
      return errorResponse(e.status, e.code, e.message);
    }
  }

  if (method === 'POST' && path === '/api/demo/runs') {
    try {
      const input = await readRunRequest(req);
      let dataset: ScenarioDataset | undefined;
      let effectiveFiles: UploadFileInput[] = [];
      if (input.source === 'upload') {
        if (input.files.length === 0) {
          return errorResponse(400, 'dataset_invalid', 'Sumber "upload" dipilih tapi belum ada file atau teks. Pilih file datanya atau tempel isinya dulu.');
        }
        dataset = datasetForUpload(input.scenarioId, input.files);
        effectiveFiles = input.files;
      } else {
        effectiveFiles = listPackFiles(input.scenarioId);
      }
      const activeStore = input.scenarioId === 'reservasi-salon' ? newCalendar() : store;
      const run = createRun(activeStore, input.scenarioId, {
        lang: input.lang,
        orderId: input.orderId,
        docsVariant: input.docsVariant,
        dataset,
        source: input.source,
      });
      run.datasetPreview = previewFiles(effectiveFiles.length ? effectiveFiles : listPackFiles(input.scenarioId));
      if (activeStore !== store) calendars.set(run.id, activeStore);
      runs.set(run.id, run);
      return jsonResponse(201, run);
    } catch (err) {
      const e = errStatus(err);
      return errorResponse(e.status, e.code, e.message);
    }
  }

  if (method === 'POST' && path === '/api/demo/chat/sessions') {
    try {
      if (state.db) chatSessions.attachSandbox(state.db, state.kuonEnv);
      const body = await readJsonBody(req).catch(() => ({} as Record<string, unknown>));
      const session = chatSessions.create(body.lang === 'en' ? 'en' : 'id');
      return jsonResponse(201, { ok: true, ...chatSessions.view(session) });
    } catch (err) {
      const e = errStatus(err);
      return errorResponse(e.status, e.code, e.message);
    }
  }

  const chatMatch = path.match(/^\/api\/demo\/chat\/sessions\/([^/]+)(\/(messages|draft|quote|reset|quote\/download|action|approval|context|artifact|artifact\/(pr|gr|wo|sales|budget|asset)))?$/);
  if (chatMatch) {
    const session = chatSessions.get(chatMatch[1]);
    if (!session) {
      return errorResponse(404, 'chat_session_not_found', 'Sesi demo ini tidak ditemukan atau sudah kedaluwarsa. Buat sesi baru lewat tombol mulai ulang.');
    }
    if (state.db) {
      bindSessionSandbox(session, state.db);
      attachSandboxDb(store, state.db);
      chatSessions.attachSandbox(state.db, state.kuonEnv);
    }
    const action = chatMatch[2]?.slice(1);
    const view = () => chatSessions.view(session);

    if (method === 'GET' && !action) {
      return jsonResponse(200, { ok: true, ...view() });
    }

    if (method === 'GET' && action === 'quote/download') {
      if (!session.quote || session.quote.status !== 'approved') {
        return errorResponse(403, 'approval_required', 'Berkas rincian harga baru bisa diunduh setelah pemilik menyetujuinya lewat tombol setuju pada kartu.');
      }
      const kind = url.searchParams.get('kind') === 'csv' ? 'csv' : 'md';
      const content = buildQuoteDownload(session, kind);
      return new Response(content, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': kind === 'csv' ? 'text/csv; charset=utf-8' : 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="rincian-harga-dapur-nusantara.${kind}"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    if (method === 'POST' && action === 'messages') {
      try {
        const body = await readJsonBody(req);
        const lang = body.lang === 'en' ? 'en' : body.lang === 'id' ? 'id' : undefined;
        const wantsStream = body.stream === true || (req.headers.get('accept') ?? '').includes('text/event-stream');
        if (!wantsStream) {
          await processChatTurn(chatSessions, store, session, body.text, lang, { db: state.db, kuonEnv: state.kuonEnv });
          return jsonResponse(200, { ok: true, ...view() });
        }

        try {
          validateChatMessageText(body.text);
        } catch (err) {
          return jsonResponse(400, { ok: false, message: err instanceof Error ? err.message : String(err), ...view() });
        }

        const encoder = new TextEncoder();
        const stream = new ReadableStream({
          async start(controller) {
            const send = (event: string, data: unknown): void => {
              try {
                controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
              } catch { /* klien sudah putus */ }
            };
            const close = (): void => {
              try {
                controller.close();
              } catch { /* stream sudah tertutup */ }
            };
            try {
              await processChatTurn(chatSessions, store, session, body.text, lang, {
                db: state.db,
                kuonEnv: state.kuonEnv,
                stream: true,
                onStage: (info) => send('stage', info),
                onToken: (delta) => send('token', { delta }),
              });
              await opts?.persist?.();
              send('done', { ok: true, ...view() });
              close();
            } catch (err) {
              const e = errStatus(err);
              try {
                await opts?.persist?.();
              } catch { /* persist gagal tidak boleh menahan event error */ }
              send('error', { ok: false, status: e.status, code: e.code, message: e.message, ...view() });
              close();
            }
          },
        });
        return new Response(stream, {
          status: 200,
          headers: {
            ...CORS_HEADERS,
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            'X-Accel-Buffering': 'no',
          },
        });
      } catch (err) {
        const e = errStatus(err);
        if (e.status === 400) {
          return jsonResponse(400, { ok: false, message: e.message, ...view() });
        }
        return errorResponse(e.status, e.code, e.message);
      }
    }

    if (method === 'POST' && action === 'draft') {
      if (session.activeContext !== 'chat-katering') {
        return jsonResponse(409, { ok: false, message: 'Draf menu hanya bisa diubah dari konteks Katering. Pindah ke Katering dulu.', ...view() });
      }
      try {
        const body = await readJsonBody(req);
        const draftAction = body.action;
        const draftId = typeof body.draftId === 'string' ? body.draftId : '';
        const version = typeof body.version === 'number' ? body.version : Number(body.version ?? -1);
        const fields = (typeof body.fields === 'object' && body.fields !== null ? body.fields : {}) as DraftFieldsInput;
        if (draftAction === 'cancel') {
          cancelDraft(session);
          return jsonResponse(200, { ok: true, message: 'Draf dibatalkan.', ...view() });
        } else if (draftAction === 'revise') {
          const result = reviseDraft(chatSessions, store, session, draftId, version, fields);
          return jsonResponse(200, { ok: result.ok, message: result.message, ...view() });
        } else if (draftAction === 'save') {
          const result = saveDraftFromButton(chatSessions, store, session, draftId, version, fields);
          return jsonResponse(result.status, { ok: result.ok, message: result.message, ...view() });
        } else {
          return errorResponse(400, 'bad_request', 'Field "action" wajib "save", "revise", atau "cancel".');
        }
      } catch (err) {
        const e = errStatus(err);
        return errorResponse(e.status, e.code, e.message);
      }
    }

    if (method === 'POST' && action === 'quote') {
      if (session.activeContext !== 'chat-katering') {
        return jsonResponse(409, { ok: false, message: 'Rincian harga hanya bisa diubah dari konteks Katering. Pindah ke Katering dulu.', ...view() });
      }
      try {
        const body = await readJsonBody(req);
        const quoteAction = body.action;
        const quoteId = typeof body.quoteId === 'string' ? body.quoteId : '';
        if (quoteAction === 'approve') {
          const result = approveQuote(session, store, quoteId);
          return jsonResponse(result.status, { ok: result.ok, message: result.message, ...view() });
        } else if (quoteAction === 'revise') {
          const result = reviseQuote(session, store, quoteId, body.qty, body.day, body.itemId);
          return jsonResponse(result.status, { ok: result.ok, message: result.message, ...view() });
        } else if (quoteAction === 'cancel') {
          cancelQuote(session);
          return jsonResponse(200, { ok: true, message: 'Penawaran dibatalkan.', ...view() });
        } else {
          return errorResponse(400, 'bad_request', 'Field "action" wajib "approve", "revise", atau "cancel".');
        }
      } catch (err) {
        const e = errStatus(err);
        return errorResponse(e.status, e.code, e.message);
      }
    }

    if (method === 'GET' && action !== undefined && action.startsWith('artifact')) {
      const pathKind = action.startsWith('artifact/') ? action.slice('artifact/'.length) : '';
      const kind = url.searchParams.get('kind') ?? pathKind ?? '';
      const format = url.searchParams.get('format') === 'csv' ? 'csv' : 'md';
      if (!['toko', 'toko-reply', 'salon', 'pengadaan', 'ulasan', 'sdm', 'katering', 'gl', 'food-cost', 'rfq', 'pr', 'gr', 'wo', 'sales', 'budget', 'asset'].includes(kind) || !session.artifacts.includes(kind)) {
        return errorResponse(403, 'approval_required', 'Berkas hasil baru tersedia setelah kartunya disetujui.');
      }
      return new Response(buildChatArtifact(session, kind, format), {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': format === 'csv' ? 'text/csv; charset=utf-8' : 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="kuon-${kind}.${format}"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    if (method === 'POST' && action === 'action') {
      try {
        const body = await readJsonBody(req);
        const lang = body.lang === 'en' ? 'en' : body.lang === 'id' ? 'id' : undefined;
        if (lang) session.lang = lang;
        const actionId = typeof body.actionId === 'string' ? body.actionId : '';
        const result = executeChatAction(session, store, actionId);
        return jsonResponse(result.status, { ok: result.ok, message: result.message, ...view() });
      } catch (err) {
        const e = errStatus(err);
        return errorResponse(e.status, e.code, e.message);
      }
    }

    if (method === 'POST' && action === 'approval') {
      try {
        const body = await readJsonBody(req);
        const decision = body.decision === 'reject' ? 'reject' : body.decision === 'approve' ? 'approve' : null;
        if (!decision) {
          return jsonResponse(400, { ok: false, message: 'Field "decision" wajib "approve" atau "reject".', ...view() });
        }
        const result = decidePendingApproval(session, typeof body.approvalId === 'string' ? body.approvalId : '', decision);
        return jsonResponse(result.status, { ok: result.ok, message: result.message, ...view() });
      } catch (err) {
        const e = errStatus(err);
        return errorResponse(e.status, e.code, e.message);
      }
    }

    if (method === 'POST' && action === 'context') {
      try {
        const body = await readJsonBody(req);
        const lang = body.lang === 'en' ? 'en' : body.lang === 'id' ? 'id' : undefined;
        if (lang) session.lang = lang;
        const ok = setChatContext(session, typeof body.context === 'string' ? body.context : '');
        if (!ok) {
          return jsonResponse(400, { ok: false, message: 'Konteks tidak dikenal.', ...view() });
        }
        return jsonResponse(200, { ok: true, ...view() });
      } catch (err) {
        const e = errStatus(err);
        return errorResponse(e.status, e.code, e.message);
      }
    }

    if (method === 'POST' && action === 'reset') {
      const body: Record<string, unknown> = await readJsonBody(req).catch(() => ({} as Record<string, unknown>));
      if (body.lang === 'en' || body.lang === 'id') session.lang = body.lang;
      const fresh = chatSessions.reset(session.id);
      return jsonResponse(200, { ok: true, message: 'Sesi ini direset.', ...chatSessions.view(fresh ?? session) });
    }

    return errorResponse(404, 'not_found', `Rute ${method} ${path} tidak ditemukan.`);
  }

  const runMatch = path.match(/^\/api\/demo\/runs\/([^/]+)(\/(decision|reset|tools|download))?$/);
  if (runMatch) {
    const run = runs.get(runMatch[1]);
    if (!run) {
      return errorResponse(404, 'run_not_found', `Run "${runMatch[1]}" tidak ditemukan.`);
    }
    const action = runMatch[3];
    const activeStore = calendars.get(run.id) ?? store;

    if (method === 'GET' && !action) {
      return jsonResponse(200, run);
    }

    if (method === 'GET' && action === 'download') {
      const kind = url.searchParams.get('kind') === 'csv' ? 'csv' : 'md';
      if (run.state !== 'done') {
        return errorResponse(403, 'approval_required', 'Berkas hasil baru bisa diunduh setelah draf disetujui manusia (run berstatus done). Setujui drafnya dulu di halaman demo.');
      }
      const content = kind === 'csv' ? buildCsvArtifact(run) : buildReportArtifact(run);
      return new Response(content, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': kind === 'csv' ? 'text/csv; charset=utf-8' : 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="${artifactFileName(run, kind)}"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    if (method === 'POST' && action === 'decision') {
      const body = await readJsonBody(req);
      const decision = body.decision;
      if (decision !== 'approve' && decision !== 'reject') {
        return errorResponse(400, 'bad_request', 'Field "decision" wajib "approve" atau "reject".');
      }
      try {
        const updated = applyDecision(run, activeStore, {
          decision,
          editedDraft: typeof body.editedDraft === 'string' ? body.editedDraft : undefined,
          chosenSlotId: typeof body.chosenSlotId === 'string' ? body.chosenSlotId : undefined,
        });
        return jsonResponse(200, updated);
      } catch (err) {
        const e = errStatus(err);
        return errorResponse(e.status, e.code, e.message);
      }
    }

    if (method === 'POST' && action === 'reset') {
      const body: Record<string, unknown> = await readJsonBody(req).catch(() => ({} as Record<string, unknown>));
      try {
        const picking = body.rowIndex !== undefined;
        const rowIndex = picking ? Number(body.rowIndex) : run.rowIndex;
        const row = rowIndex !== undefined ? run.findings?.rows[rowIndex] : undefined;
        if (picking && (!Number.isInteger(body.rowIndex) || !row || run.rowIndex === undefined)) {
          return errorResponse(400, 'invalid_row', 'Pilih baris yang tersedia di tabel.');
        }
        const nextStore = !picking && calendars.has(run.id) ? newCalendar() : activeStore;
        const fresh = createRun(nextStore, run.scenarioId, {
          lang: body.lang === 'en' || body.lang === 'id' ? body.lang : run.lang,
          rowIndex,
          orderId: row?.order_id ?? (run.draft?.meta?.orderId ? String(run.draft.meta.orderId) : undefined),
          docsVariant: run.draft?.meta?.docSetId === 'matched' ? 'matched' : undefined,
          dataset: run.dataset,
          source: run.source === 'upload' ? 'upload' : run.source === 'pack' ? 'pack' : undefined,
        });
        fresh.datasetPreview = run.datasetPreview;
        if (calendars.has(run.id)) calendars.set(fresh.id, nextStore);
        runs.set(fresh.id, fresh);
        return jsonResponse(201, fresh);
      } catch (err) {
        const e = errStatus(err);
        return errorResponse(e.status, e.code, e.message);
      }
    }

    if (method === 'POST' && action === 'tools') {
      const body = await readJsonBody(req);
      const toolName = typeof body.tool === 'string' ? body.tool : '';
      const args = (typeof body.args === 'object' && body.args !== null ? body.args : {}) as Record<string, unknown>;
      try {
        const result = callToolStandalone(activeStore, run, toolName, args);
        return jsonResponse(200, { ok: true, tool: toolName, result });
      } catch (err) {
        const e = errStatus(err);
        return errorResponse(e.status, e.code, e.message);
      }
    }

    return errorResponse(404, 'not_found', `Rute ${method} ${path} tidak ditemukan.`);
  }

  if (method === 'POST' && path === '/api/demo/slots/take') {
    const body = await readJsonBody(req);
    const slotId = typeof body.slotId === 'string' ? body.slotId : '';
    if (body.runId !== undefined) {
      const run = runs.get(String(body.runId));
      const calendar = run && calendars.get(run.id);
      const slot = run?.draft?.slotOptions?.find((o) => o.id === slotId);
      if (!calendar || !slot || run?.state !== 'awaiting_approval' || calendar.slotHolders[slotId]) {
        return errorResponse(409, 'invalid_slot', 'Slot tidak tersedia. Pilih jadwal lain.');
      }
      calendar.slotHolders[slotId] = 'Sesi lain (simulasi eksternal)';
      return jsonResponse(200, { ok: true, slotId, label: slot.label, status: 'booked' });
    }
    const inStore = store.calendar.find((s) => s.id === slotId);
    let label = inStore?.label ?? '';
    if (!inStore) {
      let found: { staff: string; hari: string; startMin: number } | undefined;
      for (const r of runs.values()) {
        if (r.dataset?.kind === 'salon') {
          const s = r.dataset.schedule.find((x) => x.id === slotId);
          if (s) { found = s; break; }
        }
      }
      if (!found) {
        const pack = tryLoadPackDataset('reservasi-salon');
        if (pack?.kind === 'salon') found = pack.schedule.find((x) => x.id === slotId);
      }
      if (!found) {
        return errorResponse(404, 'slot_not_found', `Slot "${slotId}" tidak ditemukan.`);
      }
      label = `${found.hari} ${String(Math.floor(found.startMin / 60)).padStart(2, '0')}.${String(found.startMin % 60).padStart(2, '0')}`;
    }
    store.slotHolders[slotId] = 'Sesi lain (simulasi eksternal)';
    return jsonResponse(200, { ok: true, slotId, label, holder: store.slotHolders[slotId], status: 'booked' });
  }

  return errorResponse(404, 'not_found', `Rute ${method} ${path} tidak ditemukan.`);
}
