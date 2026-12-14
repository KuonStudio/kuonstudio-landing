/**
 * Uji end-to-end sandbox SQLite + Kuon responder untuk worker demo.
 *
 * Dijalankan dengan Node 22: `node scripts/test-worker-sandbox.mjs`
 * Worker TypeScript dibundel sekali dengan esbuild (dependensi vite) ke
 * file temp, lalu diimpor. Database-nya DatabaseSync node:sqlite asli,
 * dibungkus shim SqlStorageLike yang sama dengan ctx.storage.sql DO.
 * Kuon 1 dimock dengan server HTTP lokal /v1/chat/completions.
 */
import http from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let pass = 0;
let fail = 0;
const failures = [];
function check(name, cond, extra = '') {
  if (cond) {
    pass += 1;
    console.log(`  PASS ${name}`);
  } else {
    fail += 1;
    failures.push(name);
    console.log(`  FAIL ${name}${extra ? ` — ${extra}` : ''}`);
  }
}
function section(title) {
  console.log(`\n== ${title}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Shim Cloudflare DO SqlStorageLike di atas node:sqlite DatabaseSync. */
class NodeSqlShim {
  constructor(db = new DatabaseSync(':memory:')) {
    this.db = db;
  }
  exec(sql, ...params) {
    const stmt = this.db.prepare(sql);
    const head = sql.trim().toLowerCase();
    if (head.startsWith('select') || head.startsWith('with')) return stmt.all(...params);
    stmt.run(...params);
    return [];
  }
}

function makeStorage(sql) {
  const map = new Map();
  return {
    sql,
    async get(key) {
      const v = map.get(key);
      return v === undefined ? undefined : structuredClone(v);
    },
    async put(key, value) {
      map.set(key, structuredClone(value));
    },
  };
}

async function bundleWorker() {
  const { build } = await import('esbuild');
  const out = path.join(mkdtempSync(path.join(tmpdir(), 'kuon-worker-test-')), 'worker-bundle.mjs');
  await build({
    stdin: {
      resolveDir: repoRoot,
      loader: 'ts',
      contents: [
        "export { CaseByCaseDemo } from './worker/caseByCase/state.ts';",
        "export { createDemoState, handleDemoRequest } from './worker/caseByCase/handler.ts';",
        "export { SandboxDB, SQL } from './worker/caseByCase/db.ts';",
        "export { ChatSessions, buildSandboxSeed } from './worker/caseByCase/chat.ts';",
        "export { generateGroundedReply, generateGroundedTurn, generateGroundedTurnStream, computeSafeStreamPrefix, parseKuonReplyAndSuggestions, isKuonConfigured, numericGuardOk, buildKuonPayload } from './worker/caseByCase/kuonResponder.ts';",
      ].join('\n'),
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: out,
    logLevel: 'silent',
  });
  return import(pathToFileURL(out).href);
}

function makeClient(demo) {
  async function req(method, reqPath, body) {
    const res = await demo.fetch(new Request(`http://localhost${reqPath}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }));
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* biarkan null */ }
    return { status: res.status, json, text };
  }
  const lastAssistant = (view) => [...(view?.messages ?? [])].reverse().find((m) => m.role === 'assistant');
  return { req, lastAssistant };
}

async function main() {
  const W = await bundleWorker();
  const { CaseByCaseDemo, createDemoState, handleDemoRequest, SandboxDB, ChatSessions, buildSandboxSeed, generateGroundedReply, generateGroundedTurn, generateGroundedTurnStream, computeSafeStreamPrefix, parseKuonReplyAndSuggestions, isKuonConfigured, numericGuardOk, buildKuonPayload } = W;

  section('1. Skema SQLite + isolasi per sesi (langsung di SandboxDB)');
  {
    const shim = new NodeSqlShim();
    const db = new SandboxDB(shim);
    const tables = db.queryAll("SELECT name FROM sqlite_master WHERE type = 'table'").map((r) => r.name);
    for (const t of ['sandbox_catalog', 'sandbox_stock', 'sandbox_production', 'sandbox_orders', 'sandbox_bookings', 'sandbox_procurement', 'sandbox_reviews', 'sandbox_hr_docs', 'sandbox_audit_log']) {
      check(`tabel ${t} ada`, tables.includes(t));
    }
    const reg = new ChatSessions();
    reg.attachSandbox(db);
    const sessA = reg.create('id');
    const sessB = reg.create('id');
    check('seed katalog sesi A = 15 menu pack', db.countCatalog(sessA.id) === 15, String(db.countCatalog(sessA.id)));
    check('seed katalog sesi B = 15 menu pack', db.countCatalog(sessB.id) === 15);
    db.insertCatalogItem(sessA.id, { id: 'menu-uji-a', nama: 'Menu Uji A', harga: 37000, minOrder: 10, satuan: 'kotak', kategori: 'Nasi kotak', deskripsi: 'uji', isNew: true });
    check('sesi A melihat menu barunya via SELECT', db.searchCatalog(sessA.id, 'Menu Uji A').length === 1);
    check('sesi B TIDAK melihat menu sesi A', db.searchCatalog(sessB.id, 'Menu Uji A').length === 0);
    db.insertAudit(sessA.id, { context: 'chat-katering', toolName: 'simpan_menu_katalog', sqlPreview: 'INSERT INTO sandbox_audit_log', summary: 'uji', actor: 'manusia', createdAt: new Date().toISOString() });
    check('audit log sesi A ada 1 baris', db.listAuditLog(sessA.id).length === 1);
    check('audit log sesi B kosong', db.listAuditLog(sessB.id).length === 0);
    db.resetSession(sessA.id, buildSandboxSeed(sessA));
    check('reset sesi A: menu uji hilang, katalog kembali 15', db.searchCatalog(sessA.id, 'Menu Uji A').length === 0 && db.countCatalog(sessA.id) === 15);
    check('reset sesi A tidak menyentuh sesi B', db.countCatalog(sessB.id) === 15);
    const prod = db.getProduction(sessA.id, 'Jumat');
    check('produksi Jumat dari SQL (kapasitas 120, terisi 60)', prod?.capacity === 120 && prod?.booked === 60, JSON.stringify(prod));
    const order842 = db.getOrder(sessA.id, '842');
    check('order #842 dari SQL: Sari Wulandari, delayed_days > 0', order842?.customer_name === 'Sari Wulandari' && order842.delayed_days > 0, JSON.stringify(order842));
    check('order #999999 tidak ditemukan di SQL', db.getOrder(sessA.id, '999999') === undefined);
    const pen = db.getProcurement(sessA.id);
    check('pengadaan dari SQL: PO-2026-0148, diterima 95', pen?.po_id === 'PO-2026-0148' && pen.received_qty === 95);
    const tebet = db.listReviews(sessA.id, 'Tebet');
    check('ulasan Tebet dari SQL = 24 baris', tebet.length === 24, String(tebet.length));
    const stats = db.reviewStats(sessA.id);
    check('statistik ulasan per cabang dari SQL GROUP BY', stats.some((s) => s.branch === 'Tebet' && s.count === 24));
    const hr = db.searchHrDocs('cuti');
    check('dokumen SDM dari SQL LIKE cuti', hr.length >= 1 && hr.some((h) => h.section_id.includes('cuti') || h.title.toLowerCase().includes('cuti')), JSON.stringify(hr.map((h) => h.section_id)));
    const needs = db.stockNeeds(sessA.id, 'paket-b', 40);
    check('cek stok paket-b x40 cukup (rendang sapi 58)', needs.enough === true && needs.rows.every((r) => r.enough), JSON.stringify(needs.rows));
  }

  section('2. HTTP end-to-end rule-based (dbEngine sqlite, enam kasus)');
  const shimHttp = new NodeSqlShim();
  const demoHttp = new CaseByCaseDemo({ storage: makeStorage(shimHttp) }, { KUON_API_URL: '' });
  const api = makeClient(demoHttp);
  const sqlOf = (sql, ...params) => shimHttp.db.prepare(sql).all(...params);

  {
    const health = await api.req('GET', '/api/demo/health');
    check('GET /health dbEngine sqlite', health.json?.dbEngine === 'sqlite', JSON.stringify(health.json));
    const created = await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' });
    check('buat sesi: dbEngine sqlite + engine rule-based', created.json?.dbEngine === 'sqlite' && created.json?.engine === 'rule-based', JSON.stringify({ d: created.json?.dbEngine, e: created.json?.engine }));
    check('buat sesi: katalog 15 menu', created.json?.catalog?.length === 15);
  }

  // Katering: pencarian katalog + hitung penawaran + stok
  const sKat = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
  {
    const r = await api.req('POST', `/api/demo/chat/sessions/${sKat}/messages`, { text: 'Ada menu rendang apa saja di katalog?' });
    const msg = api.lastAssistant(r.json);
    check('katering: pencarian katalog menemukan rendang', /rendang/i.test(msg?.text ?? ''), msg?.text);
    check('katering: trace cari_katalog punya sql sandbox_catalog LIKE', (msg?.trace ?? []).some((t) => t.tool === 'cari_katalog' && /sandbox_catalog/.test(t.sql ?? '') && /LIKE/.test(t.sql ?? '')), JSON.stringify(msg?.trace));
    const q = await api.req('POST', `/api/demo/chat/sessions/${sKat}/messages`, { text: 'Buat penawaran 40 kotak Paket hemat rendang mini untuk Jumat' });
    check('katering: quote total 40 x 52000 = 2080000', q.json?.quote?.total === 2080000 && q.json?.quote?.status === 'ready', JSON.stringify(q.json?.quote));
    const qmsg = api.lastAssistant(q.json);
    const tools = (qmsg?.trace ?? []).map((t) => t.tool);
    check('katering: trace hitung/produksi/stok lengkap', ['hitung_penawaran', 'cek_slot_produksi', 'cek_stok_bahan'].every((t) => tools.includes(t)), tools.join(','));
    check('katering: ketiga langkah trace punya sql', (qmsg?.trace ?? []).filter((t) => ['hitung_penawaran', 'cek_slot_produksi', 'cek_stok_bahan'].includes(t.tool)).every((t) => /sandbox_/.test(t.sql ?? '')), JSON.stringify(qmsg?.trace?.map((t) => t.sql)));
    check('katering: stok disebut cukup di balasan', /cukup/.test(qmsg?.text ?? ''));
  }

  // Menu baru sesi A vs B + reset
  const sA = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
  const sB = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
  {
    const draftRes = await api.req('POST', `/api/demo/chat/sessions/${sA}/messages`, { text: 'Buat menu Rendang Jengkol Spesial Rp37.000 minimal 10 kotak' });
    const draft = draftRes.json?.draftProduct;
    check('menu baru: draf siap dibuat', draft?.status === 'ready' && draft?.nama === 'Rendang Jengkol Spesial', JSON.stringify(draft));
    const saved = await api.req('POST', `/api/demo/chat/sessions/${sA}/draft`, { action: 'save', draftId: draft.id, version: draft.version });
    check('menu baru: simpan dari tombol berhasil', saved.json?.ok === true, JSON.stringify(saved.json?.message));
    check('menu baru: katalog sesi A sekarang 16', saved.json?.catalog?.length === 16);
    const inDb = sqlOf('SELECT nama FROM sandbox_catalog WHERE session_id = ? AND nama LIKE ?', sA, '%Rendang Jengkol%');
    check('menu baru: baris SQL sandbox_catalog sesi A ada', inDb.length === 1);
    const inDbB = sqlOf('SELECT nama FROM sandbox_catalog WHERE session_id = ? AND nama LIKE ?', sB, '%Rendang Jengkol%');
    check('menu baru: sesi B tidak punya baris SQL itu', inDbB.length === 0);
    const bSearch = await api.req('POST', `/api/demo/chat/sessions/${sB}/messages`, { text: 'Ada menu Rendang Jengkol apa saja di katalog?' });
    check('menu baru: pencarian sesi B tidak menemukan Rendang Jengkol', !/Rendang Jengkol/.test(api.lastAssistant(bSearch.json)?.text ?? ''));
    const reset = await api.req('POST', `/api/demo/chat/sessions/${sA}/reset`, {});
    check('reset sesi A: katalog kembali 15', reset.json?.catalog?.length === 15);
    const afterReset = sqlOf('SELECT nama FROM sandbox_catalog WHERE session_id = ? AND nama LIKE ?', sA, '%Rendang Jengkol%');
    check('reset sesi A: baris SQL menu baru terhapus', afterReset.length === 0);
    const bView = await api.req('GET', `/api/demo/chat/sessions/${sB}`);
    check('reset sesi A: sesi B tetap hidup dengan 15 menu', bView.json?.catalog?.length === 15);
  }

  // Keluhan order
  const sKel = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
  {
    const r = await api.req('POST', `/api/demo/chat/sessions/${sKel}/messages`, { text: 'Kak, paket #842 belum sampai. Bisa dicek?' });
    const msg = api.lastAssistant(r.json);
    check('keluhan #842: balasan menyebut Sari Wulandari + Mukena', /Sari Wulandari/.test(msg?.text ?? '') && /Mukena/.test(msg?.text ?? ''), msg?.text);
    check('keluhan #842: trace punya sql sandbox_orders', (msg?.trace ?? []).some((t) => /sandbox_orders/.test(t.sql ?? '')), JSON.stringify(msg?.trace?.map((t) => t.sql)));
    const missing = await api.req('POST', `/api/demo/chat/sessions/${sKel}/messages`, { text: 'Cek pesanan #999999' });
    const mmsg = api.lastAssistant(missing.json);
    check('keluhan #999999: dinyatakan tidak ditemukan (tanpa karangan status)', /tidak menemukan #999999|tidak menemukan #999999/i.test(mmsg?.text ?? ''), mmsg?.text);
    check('keluhan #999999: trace tetap punya sql', (mmsg?.trace ?? []).some((t) => /sandbox_orders/.test(t.sql ?? '')));
  }
  // Tiket kurir setelah approval -> audit log
  const sTik = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
  {
    const r = await api.req('POST', `/api/demo/chat/sessions/${sTik}/messages`, { text: 'Kak, paket #842 belum sampai. Bisa dicek?' });
    const approvalId = r.json?.pendingApproval?.id;
    check('tiket: kartu persetujuan kurir muncul untuk #842 terlambat', Boolean(approvalId) && r.json?.pendingApproval?.kind === 'toko-tiket');
    const appr = await api.req('POST', `/api/demo/chat/sessions/${sTik}/approval`, { approvalId, decision: 'approve' });
    check('tiket: approval berhasil', appr.json?.ok === true);
    const audit = sqlOf('SELECT tool_name FROM sandbox_audit_log WHERE session_id = ? AND tool_name = ?', sTik, 'buat_tiket');
    check('tiket: audit log SQL mencatat buat_tiket', audit.length === 1);
  }

  // Salon booking 14.00 + isolasi slot antar sesi
  const sSal = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
  {
    const r = await api.req('POST', `/api/demo/chat/sessions/${sSal}/messages`, { text: 'Kak, Sabtu 14.00 bisa creambath dengan Rani?' });
    const msg = api.lastAssistant(r.json);
    check('salon: Sabtu 14.00 Rani dinyatakan kosong', /masih kosong/.test(msg?.text ?? ''), msg?.text);
    check('salon: trace cek_kalender punya sql sandbox_bookings', (msg?.trace ?? []).some((t) => t.tool === 'cek_kalender' && /sandbox_bookings/.test(t.sql ?? '')), JSON.stringify(msg?.trace?.map((t) => t.sql)));
    check('salon: kartu booking sabtu-1400 muncul', r.json?.pendingApproval?.kind === 'salon-booking' && /14\.00/.test(r.json?.pendingApproval?.text ?? ''));
    const appr = await api.req('POST', `/api/demo/chat/sessions/${sSal}/approval`, { approvalId: r.json.pendingApproval.id, decision: 'approve' });
    check('salon: approval booking berhasil', appr.json?.ok === true);
    const booking = sqlOf('SELECT slot_id, status FROM sandbox_bookings WHERE session_id = ? AND slot_id = ?', sSal, 'sabtu-1400');
    check('salon: sandbox_bookings terkonfirmasi (status confirmed)', booking.length === 1 && booking[0].status === 'confirmed', JSON.stringify(booking));
    const other = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
    const r2 = await api.req('POST', `/api/demo/chat/sessions/${other}/messages`, { text: 'Kak, Sabtu 14.00 bisa creambath dengan Rani?' });
    check('salon: sesi lain masih melihat 14.00 kosong (isolasi)', r2.json?.pendingApproval?.kind === 'salon-booking', api.lastAssistant(r2.json)?.text);
  }

  // Pengadaan gap
  const sPen = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
  {
    const r = await api.req('POST', `/api/demo/chat/sessions/${sPen}/messages`, { text: 'Cocokkan tagihan beras dengan PO dan bukti terima' });
    const msg = api.lastAssistant(r.json);
    check('pengadaan: selisih Rp2.925.000 disebut', /2\.925\.000/.test(msg?.text ?? ''), msg?.text);
    check('pengadaan: trace punya sql sandbox_procurement', (msg?.trace ?? []).some((t) => /sandbox_procurement/.test(t.sql ?? '')));
    const appr = await api.req('POST', `/api/demo/chat/sessions/${sPen}/approval`, { approvalId: r.json.pendingApproval.id, decision: 'approve' });
    check('pengadaan: approval klarifikasi berhasil', appr.json?.ok === true);
    const audit = sqlOf('SELECT tool_name FROM sandbox_audit_log WHERE session_id = ? AND tool_name = ?', sPen, 'pengadaan_klarifikasi');
    check('pengadaan: audit log mencatat klarifikasi pemasok', audit.length === 1);
  }

  // Ulasan Tebet
  const sUla = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
  {
    const r = await api.req('POST', `/api/demo/chat/sessions/${sUla}/messages`, { text: 'Lihat ulasan Tebet' });
    const msg = api.lastAssistant(r.json);
    check('ulasan: Tebet disebut dengan 24 ulasan', /Tebet/.test(msg?.text ?? '') && /24 ulasan/.test(msg?.text ?? ''), msg?.text);
    check('ulasan: trace punya sql sandbox_reviews', (msg?.trace ?? []).some((t) => /sandbox_reviews/.test(t.sql ?? '')), JSON.stringify(msg?.trace?.map((t) => t.sql)));
    check('ulasan: kartu draf balasan Tebet muncul', r.json?.pendingApproval?.kind === 'ulasan-response');
    const appr = await api.req('POST', `/api/demo/chat/sessions/${sUla}/approval`, { approvalId: r.json.pendingApproval.id, decision: 'approve' });
    const audit = sqlOf('SELECT tool_name, summary FROM sandbox_audit_log WHERE session_id = ? AND tool_name = ?', sUla, 'ulasan_response');
    check('ulasan: approval + audit follow-up tercatat', appr.json?.ok === true && audit.length === 1, JSON.stringify(audit));
  }

  // SDM handbook
  const sSdm = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
  {
    const r = await api.req('POST', `/api/demo/chat/sessions/${sSdm}/messages`, { text: 'Kalau cuti sakit 1 hari, perlu surat dokter?' });
    const msg = api.lastAssistant(r.json);
    check('sdm: jawaban merujuk Bab 1 panduan', /Bab 1/.test(msg?.text ?? ''), msg?.text);
    check('sdm: trace punya sql sandbox_hr_docs', (msg?.trace ?? []).some((t) => /sandbox_hr_docs/.test(t.sql ?? '')), JSON.stringify(msg?.trace?.map((t) => t.sql)));
    const appr = await api.req('POST', `/api/demo/chat/sessions/${sSdm}/approval`, { approvalId: r.json.pendingApproval.id, decision: 'approve' });
    const audit = sqlOf('SELECT tool_name FROM sandbox_audit_log WHERE session_id = ? AND tool_name = ?', sSdm, 'sdm-answer');
    check('sdm: approval jawaban + audit tercatat', appr.json?.ok === true && audit.length === 1);
  }

  // Endpoint run lama (workbench) tidak berubah perilakunya
  {
    const runRes = await api.req('POST', '/api/demo/runs', { scenarioId: 'chat-katering', lang: 'id' });
    check('runs lama: POST /runs katering -> 201 awaiting_approval', runRes.status === 201 && runRes.json?.state === 'awaiting_approval', JSON.stringify({ s: runRes.status, state: runRes.json?.state }));
    const runKel = await api.req('POST', '/api/demo/runs', { scenarioId: 'keluhan-toko-online', lang: 'id', orderId: '842' });
    check('runs lama: POST /runs keluhan #842 -> 201 awaiting_approval', runKel.status === 201 && runKel.json?.state === 'awaiting_approval', JSON.stringify({ s: runKel.status, state: runKel.json?.state }));
  }

  section('2b. Fallback memori tanpa storage.sql (dbEngine memory)');
  {
    const demoMem = new CaseByCaseDemo({ storage: makeStorage(undefined) }, { KUON_API_URL: '' });
    const mem = makeClient(demoMem);
    const created = await mem.req('POST', '/api/demo/chat/sessions', { lang: 'id' });
    check('memori: dbEngine memory', created.json?.dbEngine === 'memory', created.json?.dbEngine);
    const sid = created.json.sessionId;
    const r = await mem.req('POST', `/api/demo/chat/sessions/${sid}/messages`, { text: 'Ada menu rendang apa saja di katalog?' });
    check('memori: pencarian katalog tetap bekerja', /rendang/i.test(mem.lastAssistant(r.json)?.text ?? ''));
    check('memori: trace tanpa sql', !(mem.lastAssistant(r.json)?.trace ?? []).some((t) => t.sql));
    await mem.req('POST', `/api/demo/chat/sessions/${sid}/context`, { context: 'chat-katering' });
    const stockMem = await mem.req('POST', `/api/demo/chat/sessions/${sid}/messages`, { text: 'stok bahan apa aja?' });
    const stockMemMsg = mem.lastAssistant(stockMem.json);
    check('memori: stok bahan tetap terbaca tanpa SQLite', /Rendang|Kemasan/i.test(stockMemMsg?.text ?? '') && !(stockMemMsg?.trace ?? []).some((t) => t.sql), stockMemMsg?.text);
  }

  section('3. Kuon 1 grounded responder (mock HTTP lokal)');
  let mockMode = 'ok';
  const capturedPayloads = [];
  const mockServer = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    let payload = {};
    try { payload = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { /* kosong */ }
    capturedPayloads.push(payload);
    if (mockMode === 'slow') {
      await sleep(2000);
      if (res.destroyed) return;
    }
    if (mockMode === 'error') {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { code: 'waking_up', message: 'Kuon 1 waking up' } }));
      return;
    }
    if (mockMode === 'sse_with_saran') {
      // SSE upstream sungguhan: SARAN terbelah antar token + keepalive + [DONE].
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8' });
      const sseFrame = (content) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
      res.write(sseFrame('Jadwal Rani Sabtu 11.00 kosong.'));
      res.write(': keepalive\n\n');
      res.write(sseFrame('\n'));
      res.write(sseFrame('SA'));
      res.write(sseFrame('RAN:'));
      res.write(sseFrame(' Cek Dewi | Cek Sinta'));
      res.write('data: [DONE]\n\n');
      res.end();
      return;
    }
    const promptText = (payload.messages ?? []).map((m) => m.content ?? '').join('\n');
    const userPrompt = (payload.messages ?? [])[1]?.content ?? '';
    const userLine = userPrompt.split('\n')[0] ?? '';
    let content;
    if (mockMode === 'leak_salon') {
      content = 'Maaf, jadwal hari ini tidak tersedia di data. Roti Bolognese masih menunggu jumlah minimum pesanan.';
    } else if (mockMode === 'hallucinate') {
      content = 'Pesanan #842 totalnya Rp999999999, sudah pasti beres.';
    } else if (mockMode === 'with_saran') {
      if (userLine.includes('#842')) {
        content = 'Pesanan #842 untuk Sari Wulandari masih dalam perjalanan lewat JNE.\nSARAN: Cek pesanan #843 | Lihat pesanan telat | Hubungi kurir JNE';
      } else if (userPrompt.includes('Konteks aktif: reservasi-salon')) {
        if (userLine.includes('halo di sini ada apa aja')) {
          content = 'Di demo salon ada jadwal Rani, Dewi, dan Sinta beserta bentrok Maya Kusuma.\nSARAN: Cek jadwal Rani Sabtu 10.00 | Cek slot kosong Dewi | Lihat semua jadwal salon';
        } else if (userLine.includes('Slot kosong Sinta')) {
          content = 'Sinta masih memiliki beberapa slot kosong di jadwal demo per hari.\nSARAN: Cek jadwal Sinta Sabtu | Cek jadwal Rani Sabtu 10.00';
        } else {
          content = 'Jadwal demo salon mencatat bentrok Maya Kusuma (Rani, Sabtu 10.00) dan Tania Wijaya (Dewi, Minggu 09.00).\nSARAN: Cek jadwal Rani Sabtu 10.00 | Cek jadwal Dewi Minggu 09.00 | Slot kosong Sinta apa saja?';
        }
      } else if (userPrompt.includes('Konteks aktif: chat-katering')) {
        content = 'Katalog katering memiliki 15 menu dan Anda bisa cek harga atau stok bahan tiap menu.\nSARAN: Cek stok bahan utama | Lihat kapasitas dapur Jumat | Menu katering apa aja?';
      } else {
        content = 'Ringkasan sandbox tersedia untuk katering, pesanan, dan salon.\nSARAN: Cek pesanan #842 | Menu paling murah apa?';
      }
    } else if (mockMode === 'saran_omitted') {
      content = 'Jadwal demo salon mencatat bentrok Maya Kusuma (Rani, Sabtu 10.00).';
    } else if (mockMode === 'saran_bad_chips') {
      content = 'Jadwal demo salon mencatat bentrok Maya Kusuma (Rani, Sabtu 10.00).\nSARAN: Cek pesanan #99999 | Cek tagihan #88888';
    } else if (userLine.includes('#842')) {
      content = 'Halo, pesanan #842 untuk Sari Wulandari sudah saya cek di data contoh. Status terakhirnya dalam perjalanan, janji kirim 2026-12-10 lewat JNE, dan paket ini sudah lewat janji. Usulan balasan untuk pelanggan sudah saya siapkan di kartu bawah, belum terkirim.';
    } else if (userPrompt.includes('Konteks aktif: reservasi-salon')) {
      content = 'Ini jadwal salon contohnya. Yang bentrok: Maya Kusuma dengan Rani hari Sabtu 10.00, dan Tania Wijaya dengan Dewi hari Minggu 09.00. Jam kosong per staf bisa dilihat di panel samping.';
    } else if (userPrompt.includes('Konteks aktif: chat-katering')) {
      content = 'Dari data katering sesi ini: katalog berisi 15 menu dan stok bahan serta kapasitas dapur tersedia untuk dicek.';
    } else if (userPrompt.includes('Konteks aktif: keluhan-toko-online')) {
      content = 'Dari data pesanan sesi ini: ada pesanan terlambat seperti #842 Sari Wulandari yang sudah melewati janji kirim.';
    } else if (userPrompt.includes('Konteks aktif: pengadaan-restoran')) {
      content = 'Dari pencocokan dokumen pengadaan: ada selisih tagihan Rp2.925.000 pada PO-2026-0148.';
    } else if (userPrompt.includes('Konteks aktif: tutup-buku-gl')) {
      content = 'Dari GL Mei 2026: J-5519 (Rp18.500.000) terposting 23:47 dan akun 9-9999 menggantung Rp12.000.000.';
    } else if (userPrompt.includes('Konteks aktif: food-cost-fnb')) {
      content = 'Bahan paling boros ada di Outlet Sudirman (total selisih Rp762.000, Ayam lebih 11,3% dan Beras lebih 10,0%).';
    } else if (userPrompt.includes('Konteks aktif: evaluasi-rfq')) {
      content = 'Dari 4 penawaran pemasok: PT Mitra Box Nusantara paling murah yang aman dipakai, total sampai tempat Anda Rp1.290.000.';
    } else if (userPrompt.includes('Konteks aktif: ulasan-kedai-kopi')) {
      content = 'Dari ringkasan ulasan kedai kopi: cabang Tebet memiliki 24 ulasan dan perlu ditindaklanjuti lebih dulu.';
    } else if (userPrompt.includes('Konteks aktif: tanya-sdm')) {
      content = 'Dari panduan karyawan: tersedia beberapa bab aturan seperti cuti sakit, lembur, dan reimburse.';
    } else if (userPrompt.includes('Konteks aktif: production-order')) {
      content = 'Di Produksi Dapur ada perintah WO-2026-033 yang masih terjadwal dan stok bahan utama bisa dicek di panel stok.';
    } else if (userPrompt.includes('Konteks aktif: sales-pos')) {
      content = 'Total penjualan tercatat Rp77.050.000 dan selisih kas terbesar ada di shift SHF-2026-201 Outlet Sudirman.';
    } else if (userPrompt.includes('Konteks aktif: budget-control')) {
      content = 'Pos anggaran yang melebihi batas adalah BDG-02 Pemeliharaan & Servis Dapur dengan pemakaian 112,5%.';
    } else if (userPrompt.includes('Konteks aktif: fixed-assets')) {
      content = 'Aset yang perlu servis adalah AST-002 dan AST-004, dan total penyusutan yang belum diposting Rp4.000.000.';
    } else {
      const catalogCount = promptText.match(/"catalogCount":(\d+)/)?.[1] ?? '?';
      const delayed = promptText.match(/"delayedOrders":(\d+)/)?.[1] ?? '?';
      const confirmed = promptText.match(/"salonConfirmedBookings":(\d+)/)?.[1] ?? '?';
      content = `Dari data sandbox sesi ini: katalog ada ${catalogCount} menu, ${delayed} pesanan terlambat dari janji, dan ${confirmed} booking salon yang sudah terkonfirmasi. Sebutkan topiknya — menu, pesanan, jadwal, tagihan, ulasan, atau SDM — nanti saya cek angkanya.`;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content } }] }));
  });
  await new Promise((r) => mockServer.listen(0, '127.0.0.1', r));
  const kuonBase = `http://127.0.0.1:${mockServer.address().port}`;
  try {
    check('konfigurasi: tanpa KUON_API_URL bukan kuon', isKuonConfigured({}) === false && isKuonConfigured({ KUON_API_URL: kuonBase }) === true);
    check('guard numerik: angka format ribuan cocok dengan fakta', numericGuardOk('Totalnya Rp2.600.000 untuk 40 kotak', 'total 2600000 qty 40') === true);
    check('guard numerik: angka karangan ditolak', numericGuardOk('Ada 99 menu', 'catalogCount 15') === false);

    const shimK = new NodeSqlShim();
    const demoK = new CaseByCaseDemo({ storage: makeStorage(shimK) }, { KUON_API_URL: kuonBase });
    const k = makeClient(demoK);

    // Matched case: order 842 tetap digrounding SQL, teks ditulis ulang Kuon
    const sK = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
    mockMode = 'ok';
    const matched = await k.req('POST', `/api/demo/chat/sessions/${sK}/messages`, { text: 'Kak, paket #842 belum sampai. Bisa dicek?' });
    const mMsg = k.lastAssistant(matched.json);
    check('kuon matched: engine kuon-1', matched.json?.engine === 'kuon-1', matched.json?.engine);
    check('kuon matched: aiReply true pada pesan asisten', mMsg?.aiReply === true);
    check('kuon matched: teks grounded ke fakta #842', /#842/.test(mMsg?.text ?? '') && /Sari Wulandari/.test(mMsg?.text ?? ''), mMsg?.text);
    check('kuon matched: trace SQL tetap ada', (mMsg?.trace ?? []).some((t) => /sandbox_orders/.test(t.sql ?? '')));

    // Free-form: pesan tak dikenal dijawab dari ringkasan sandbox, bukan template buntu
    const sFree = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
    const free = await k.req('POST', `/api/demo/chat/sessions/${sFree}/messages`, { text: 'Halo, selamat pagi. Apa kabar hari ini?' });
    const fMsg = k.lastAssistant(free.json);
    check('kuon free-form: engine kuon-1 + aiReply', free.json?.engine === 'kuon-1' && fMsg?.aiReply === true, JSON.stringify({ e: free.json?.engine, ai: fMsg?.aiReply }));
    check('kuon free-form: bukan template Saya belum paham', !/Saya belum paham/.test(fMsg?.text ?? ''), fMsg?.text);
    check('kuon free-form: memakai angka ringkasan sandbox (15 menu)', /15 menu/.test(fMsg?.text ?? ''), fMsg?.text);
    check('kuon free-form: trace sandbox_summary dengan sql', (fMsg?.trace ?? []).some((t) => t.tool === 'sandbox_summary' && /sandbox_/.test(t.sql ?? '')), JSON.stringify(fMsg?.trace?.map((t) => t.tool)));

    // Fallback saat Kuon 503 / waking_up
    mockMode = 'error';
    const fb = await k.req('POST', `/api/demo/chat/sessions/${sFree}/messages`, { text: 'Cek pesanan #843' });
    const fbMsg = k.lastAssistant(fb.json);
    check('kuon 503: engine kembali rule-based', fb.json?.engine === 'rule-based', fb.json?.engine);
    check('kuon 503: tanpa aiReply, balasan deterministik #843', fbMsg?.aiReply !== true && /Budi Santoso/.test(fbMsg?.text ?? ''), fbMsg?.text);

    // Timeout + angka karangan pada lapisan responder langsung
    mockMode = 'slow';
    const timedOut = await generateGroundedReply({
      env: { KUON_API_URL: kuonBase },
      timeoutMs: 300,
      grounding: { userText: 'tes #842', lang: 'id', deterministicText: 'Pesanan #842 statusnya dalam perjalanan, janji kirim 2026-12-10.', trace: [], sandboxSummary: { catalogCount: 15 } },
    });
    check('kuon timeout 300ms (mock lambat): null -> fallback pemanggil', timedOut === null);
    mockMode = 'hallucinate';
    const hallucinated = await generateGroundedReply({
      env: { KUON_API_URL: kuonBase },
      grounding: { userText: 'tes #842', lang: 'id', deterministicText: 'Pesanan #842 statusnya dalam perjalanan, janji kirim 2026-12-10.', trace: [], sandboxSummary: { catalogCount: 15 } },
    });
    check('kuon angka karangan: null oleh numeric guard', hallucinated === null);
    mockMode = 'ok';

    section('4. Isolasi konteks, buildKuonPayload modes & pertanyaan eksploratif');
    {
      // 4a. Unit test buildKuonPayload modes
      const matchedPayload = buildKuonPayload({
        mode: 'matched',
        activeContext: 'reservasi-salon',
        userText: 'jadwal hari ini apa aja?',
        lang: 'id',
        deterministicText: 'Ringkasan jadwal salon: Rani Sabtu 14.00 kosong.',
        trace: [{ tool: 'cek_kalender', summary: 'Slot dicek' }],
        sandboxSummary: { catalogCount: 15 },
      });
      const matchedUser = matchedPayload.messages[1].content;
      check('buildKuonPayload matched: wajib memuat Fakta inti', /Fakta inti:\nRingkasan jadwal salon/.test(matchedUser), matchedUser);
      check('buildKuonPayload matched: tidak membuang Ringkasan DB Sandbox global', !/Ringkasan DB Sandbox/.test(matchedUser), matchedUser);

      const ctxPayload = buildKuonPayload({
        mode: 'context-exploratory',
        activeContext: 'reservasi-salon',
        userText: 'bisa bantu apa di sini?',
        lang: 'id',
        deterministicText: 'Saya belum paham pesan itu.',
        trace: [{ tool: 'context_db', summary: 'DB salon dibaca' }],
        contextData: { totalRows: 12, unresolvedConflictRequests: [{ nama: 'Maya Kusuma' }] },
      });
      const ctxUser = ctxPayload.messages[1].content;
      check('buildKuonPayload context-exploratory: memuat Data DB konteks aktif', /Data DB konteks aktif:/.test(ctxUser) && /Maya Kusuma/.test(ctxUser), ctxUser);
      check('buildKuonPayload context-exploratory: membuang helpText generik', !/Saya belum paham/.test(ctxUser), ctxUser);

      const ctxEnPayload = buildKuonPayload({
        mode: 'context-exploratory',
        activeContext: 'reservasi-salon',
        userText: 'what schedule do we have?',
        lang: 'en',
        deterministicText: 'I could not catch that. Write it like one of these examples:\n• Salon: ...',
        contextData: { unresolvedConflictRequests: ['Maya Kusuma: Rani Sabtu 10.00'] },
      });
      check('buildKuonPayload context-exploratory EN: membuang helpText Inggris', !/could not catch that/i.test(ctxEnPayload.messages[1].content), ctxEnPayload.messages[1].content);

      const globalPayload = buildKuonPayload({
        mode: 'global-exploratory',
        activeContext: 'all',
        userText: 'halo apa kabar',
        lang: 'id',
        deterministicText: 'Saya belum paham pesan itu.',
        sandboxSummary: { catalogCount: 15 },
      });
      const globalUser = globalPayload.messages[1].content;
      check('buildKuonPayload global-exploratory: memuat Ringkasan DB Sandbox', /Ringkasan DB Sandbox/.test(globalUser) && /"catalogCount":15/.test(globalUser), globalUser);
      check('buildKuonPayload global-exploratory: membuang helpText generik', !/Saya belum paham/.test(globalUser), globalUser);

      // 4b. Exact bug repro: Katering unfinished draft ("Roti Bolognese" + "Rp40.000") -> switch to Salon -> "jadwal hari ini apa aja?"
      // Uji rule-based dulu
      const sReproRb = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await api.req('POST', `/api/demo/chat/sessions/${sReproRb}/messages`, { text: 'Buat menu Roti Bolognese' });
      await api.req('POST', `/api/demo/chat/sessions/${sReproRb}/messages`, { text: 'Rp40.000' });
      await api.req('POST', `/api/demo/chat/sessions/${sReproRb}/context`, { context: 'reservasi-salon' });
      const reproRbRes = await api.req('POST', `/api/demo/chat/sessions/${sReproRb}/messages`, { text: 'jadwal hari ini apa aja?' });
      const reproRbMsg = api.lastAssistant(reproRbRes.json);
      check('repro rule-based: trace sandbox_bookings SQL ada', (reproRbMsg?.trace ?? []).some((t) => /sandbox_bookings/.test(t.sql ?? '')), JSON.stringify(reproRbMsg?.trace));
      check('repro rule-based: menyebut konflik Maya Kusuma & slot kosong Sabtu Rani (konsisten panel)', /Maya Kusuma/.test(reproRbMsg?.text ?? '') && /Slot kosong terdekat/i.test(reproRbMsg?.text ?? '') && /Sabtu 11\.00/.test(reproRbMsg?.text ?? ''), reproRbMsg?.text);
      check('repro rule-based: Dewi tidak menawarkan Minggu 09.00 saat konflik Tania 60 menit', !/Dewi:\s*Minggu 09\.00/.test(reproRbMsg?.text ?? ''), reproRbMsg?.text);
      check('repro rule-based: nol kebocoran Roti Bolognese', !/Roti Bolognese|40\.000/i.test(reproRbMsg?.text ?? ''), reproRbMsg?.text);

      // Uji Kuon 1 mock + inspeksi prompt yang dikirim
      const sReproK = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await k.req('POST', `/api/demo/chat/sessions/${sReproK}/messages`, { text: 'Buat menu Roti Bolognese' });
      await k.req('POST', `/api/demo/chat/sessions/${sReproK}/messages`, { text: 'Rp40.000' });
      await k.req('POST', `/api/demo/chat/sessions/${sReproK}/context`, { context: 'reservasi-salon' });
      const beforeReproLen = capturedPayloads.length;
      const reproKRes = await k.req('POST', `/api/demo/chat/sessions/${sReproK}/messages`, { text: 'jadwal hari ini apa aja?' });
      const reproKMsg = k.lastAssistant(reproKRes.json);
      const reproPrompt = capturedPayloads.slice(beforeReproLen).at(-1)?.messages?.[1]?.content ?? '';
      check('repro kuon: prompt memuat Konteks aktif: reservasi-salon', /Konteks aktif: reservasi-salon/.test(reproPrompt), reproPrompt);
      check('repro kuon: prompt memuat Fakta inti dengan konflik salon', /Fakta inti:[\s\S]*Maya Kusuma/.test(reproPrompt), reproPrompt);
      check('repro kuon: prompt nol Roti Bolognese / draftProduct Katering', !/Roti Bolognese|40\.000|minimum pesanan/i.test(reproPrompt), reproPrompt);
      check('repro kuon: balasan nol Roti Bolognese & menyebut jadwal salon', !/Roti Bolognese/i.test(reproKMsg?.text ?? '') && /Maya Kusuma/.test(reproKMsg?.text ?? ''), reproKMsg?.text);
      check('repro kuon: trace sandbox_bookings SQL ada', (reproKMsg?.trace ?? []).some((t) => /sandbox_bookings/.test(t.sql ?? '')), JSON.stringify(reproKMsg?.trace));

      // 4c. Isolasi memori percakapan lintas konteks (recentTurns)
      await k.req('POST', `/api/demo/chat/sessions/${sReproK}/messages`, { text: 'Cek jadwal Rani Sabtu 14.00' });
      const latestSalonPrompt = capturedPayloads.at(-1)?.messages?.[1]?.content ?? '';
      check('isolasi recentTurns: percakapan salon sebelumnya masuk', /Percakapan terakhir \(reservasi-salon\):[\s\S]*jadwal hari ini apa aja\?/.test(latestSalonPrompt), latestSalonPrompt);
      check('isolasi recentTurns: percakapan katering TIDAK masuk di salon', !/Buat menu Roti Bolognese/.test(latestSalonPrompt), latestSalonPrompt);

      // 4d. Pertanyaan bebas tak dikenal di dalam konteks spesifik -> mode context-exploratory (bukan sandbox_summary)
      const sCtxFree = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await k.req('POST', `/api/demo/chat/sessions/${sCtxFree}/messages`, { text: 'Buat menu Roti Bolognese' });
      await k.req('POST', `/api/demo/chat/sessions/${sCtxFree}/context`, { context: 'reservasi-salon' });
      const beforeCtxFree = capturedPayloads.length;
      const ctxFreeRes = await k.req('POST', `/api/demo/chat/sessions/${sCtxFree}/messages`, { text: 'bisa bantu apa di sini?' });
      const ctxFreeMsg = k.lastAssistant(ctxFreeRes.json);
      const ctxFreePrompt = capturedPayloads.slice(beforeCtxFree).at(-1)?.messages?.[1]?.content ?? '';
      check('context-exploratory: trace context_db dengan SQL sandbox_bookings', (ctxFreeMsg?.trace ?? []).some((t) => t.tool === 'context_db' && /sandbox_bookings/.test(t.sql ?? '')), JSON.stringify(ctxFreeMsg?.trace));
      check('context-exploratory: tidak memakai sandbox_summary global', !(ctxFreeMsg?.trace ?? []).some((t) => t.tool === 'sandbox_summary'));
      check('context-exploratory: prompt memuat Data DB konteks aktif, konflik Maya Kusuma, Sabtu 11.00 & bebas Roti Bolognese', /Data DB konteks aktif:/.test(ctxFreePrompt) && /Maya Kusuma/.test(ctxFreePrompt) && /Sabtu 11\.00/.test(ctxFreePrompt) && !/Roti Bolognese/.test(ctxFreePrompt), ctxFreePrompt);
      const ctxDataLine = ctxFreePrompt.match(/Data DB konteks aktif:\n([^\n]+)/)?.[1] ?? '';
      let ctxDataParsed = null;
      try { ctxDataParsed = JSON.parse(ctxDataLine); } catch { ctxDataParsed = null; }
      check('context-exploratory: Data DB salon berupa JSON utuh tanpa terpotong & Dewi tidak bentrok Minggu 09.00', Boolean(ctxDataParsed && typeof ctxDataParsed.bookedSlots === 'number' && ctxDataParsed.nearestFreeSlots && !ctxDataParsed.nearestFreeSlots.Dewi?.includes('Minggu 09.00')), ctxDataLine);

      // Katering context-exploratory tanpa terpotong: memuat catalog, stock, dan production
      const sKatFree = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await k.req('POST', `/api/demo/chat/sessions/${sKatFree}/context`, { context: 'chat-katering' });
      const beforeKatFree = capturedPayloads.length;
      await k.req('POST', `/api/demo/chat/sessions/${sKatFree}/messages`, { text: 'bisa bantu apa di sini?' });
      const katFreePrompt = capturedPayloads.slice(beforeKatFree).at(-1)?.messages?.[1]?.content ?? '';
      check('context-exploratory katering: memuat catalog, stock, & production utuh', /"catalogCount":15/.test(katFreePrompt) && /"stock":\[/.test(katFreePrompt) && /"production":\[/.test(katFreePrompt), katFreePrompt);

      // Isolasi routing lintas konteks: tidak dibajak konteks asal / kata "selisih"
      const sRoute = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await api.req('POST', `/api/demo/chat/sessions/${sRoute}/context`, { context: 'keluhan-toko-online' });
      const rUlasan = await api.req('POST', `/api/demo/chat/sessions/${sRoute}/messages`, { text: 'Lihat ulasan keluhan cabang Tebet' });
      const mUlasan = api.lastAssistant(rUlasan.json);
      check('routing lintas konteks: ulasan Tebet di konteks toko pindah ke ulasan-kedai-kopi', rUlasan.json?.activeContext === 'ulasan-kedai-kopi' && /Tebet/.test(mUlasan?.text ?? '') && (mUlasan?.trace ?? []).some((t) => /sandbox_reviews/.test(t.sql ?? '')), JSON.stringify({ ctx: rUlasan.json?.activeContext, text: mUlasan?.text }));

      await api.req('POST', `/api/demo/chat/sessions/${sRoute}/context`, { context: 'reservasi-salon' });
      const rSelisih = await api.req('POST', `/api/demo/chat/sessions/${sRoute}/messages`, { text: 'berapa selisih jam kosong?' });
      const mSelisih = api.lastAssistant(rSelisih.json);
      check('routing lintas konteks: selisih jam kosong di salon tetap di reservasi-salon', rSelisih.json?.activeContext === 'reservasi-salon' && (mSelisih?.trace ?? []).some((t) => /sandbox_bookings/.test(t.sql ?? '')) && !/pengadaan/i.test(mSelisih?.text ?? ''), JSON.stringify({ ctx: rSelisih.json?.activeContext, text: mSelisih?.text }));

      // 4e. Pertanyaan eksploratif di 6 konteks (rule-based + kuon)
      const exploratoryCases = [
        { ctx: 'reservasi-salon', q: 'slot kosong?', sqlRe: /sandbox_bookings/, textRe: /Rani|Dewi|Sinta/ },
        { ctx: 'chat-katering', q: 'stok bahan apa aja?', sqlRe: /sandbox_stock/, textRe: /Rendang|Kemasan/i },
        { ctx: 'chat-katering', q: 'kapasitas dapur?', sqlRe: /sandbox_production/, textRe: /Jumat|Sabtu/i },
        { ctx: 'chat-katering', q: 'menu apa aja?', sqlRe: /sandbox_catalog/, textRe: /menu/i },
        { ctx: 'chat-katering', q: 'menu paling murah?', sqlRe: /sandbox_catalog/, textRe: /Bubur|22\.000/i },
        { ctx: 'keluhan-toko-online', q: 'pesanan mana yang telat?', sqlRe: /sandbox_orders/, textRe: /#842|Sari Wulandari/ },
        { ctx: 'pengadaan-restoran', q: 'ada selisih apa?', sqlRe: /sandbox_procurement/, textRe: /2\.925\.000/ },
        { ctx: 'ulasan-kedai-kopi', q: 'cabang mana paling banyak komplain?', sqlRe: /sandbox_reviews/, textRe: /Tebet/ },
        { ctx: 'tanya-sdm', q: 'aturan apa aja?', sqlRe: /sandbox_hr_docs/, textRe: /Bab 1/ },
      ];
      for (const tc of exploratoryCases) {
        const sidRb = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
        await api.req('POST', `/api/demo/chat/sessions/${sidRb}/context`, { context: tc.ctx });
        const rRb = await api.req('POST', `/api/demo/chat/sessions/${sidRb}/messages`, { text: tc.q });
        const mRb = api.lastAssistant(rRb.json);
        check(`eksploratif RB [${tc.ctx}] "${tc.q}": trace SQL`, (mRb?.trace ?? []).some((t) => tc.sqlRe.test(t.sql ?? '')), JSON.stringify(mRb?.trace));
        check(`eksploratif RB [${tc.ctx}] "${tc.q}": data relevan`, tc.textRe.test(mRb?.text ?? ''), mRb?.text);

        const sidK = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
        await k.req('POST', `/api/demo/chat/sessions/${sidK}/context`, { context: tc.ctx });
        const rK = await k.req('POST', `/api/demo/chat/sessions/${sidK}/messages`, { text: tc.q });
        const mK = k.lastAssistant(rK.json);
        check(`eksploratif Kuon [${tc.ctx}] "${tc.q}": engine kuon-1 + SQL`, rK.json?.engine === 'kuon-1' && (mK?.trace ?? []).some((t) => tc.sqlRe.test(t.sql ?? '')), JSON.stringify({ e: rK.json?.engine, trace: mK?.trace }));
      }

      // == 5. Capable, context-aware, session-aware suggestions (click-through)
      console.log('\n== 5. Capable, context-aware, session-aware suggestions (click-through)');
      const isHelpText = (t) => /Saya belum paham|I did not catch that/i.test(t ?? '');

      // 5.1 Salon "jadwal hari ini apa aja?" -> actionable chips (bukan bare Rani/Dewi/Sinta) + klik chip pertama
      const sSug1 = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await api.req('POST', `/api/demo/chat/sessions/${sSug1}/context`, { context: 'reservasi-salon' });
      const rSalOv = await api.req('POST', `/api/demo/chat/sessions/${sSug1}/messages`, { text: 'jadwal hari ini apa aja?' });
      const salOvChips = rSalOv.json?.suggestions ?? [];
      check('suggestions salon overview: bukan bare [Rani, Dewi, Sinta]', salOvChips.length >= 2 && salOvChips.every((c) => c.trim().split(/\s+/).length >= 2), JSON.stringify(salOvChips));
      const rSalOvClick = await api.req('POST', `/api/demo/chat/sessions/${sSug1}/messages`, { text: salOvChips[0] });
      const mSalOvClick = api.lastAssistant(rSalOvClick.json);
      check('suggestions salon overview: klik chip pertama menjalankan cek SQL salon (bukan helpText)', !isHelpText(mSalOvClick?.text) && (mSalOvClick?.trace ?? []).some((t) => /sandbox_bookings/.test(t.sql ?? '')), JSON.stringify({ chip: salOvChips[0], text: mSalOvClick?.text, trace: mSalOvClick?.trace }));

      // 5.2 Salon "Rani" (staff tanpa hari) -> bukan bare [Sabtu, Senin, Selasa] -> klik SEMUA chip di sesi terpisah
      const sSalStaff = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await api.req('POST', `/api/demo/chat/sessions/${sSalStaff}/context`, { context: 'reservasi-salon' });
      const rRani = await api.req('POST', `/api/demo/chat/sessions/${sSalStaff}/messages`, { text: 'Rani' });
      const raniChips = rRani.json?.suggestions ?? [];
      check('suggestions salon "Rani": bukan bare hari tunggal', raniChips.length >= 2 && raniChips.every((c) => c.trim().split(/\s+/).length >= 2), JSON.stringify(raniChips));
      for (const chip of raniChips) {
        const sClone = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
        await api.req('POST', `/api/demo/chat/sessions/${sClone}/context`, { context: 'reservasi-salon' });
        await api.req('POST', `/api/demo/chat/sessions/${sClone}/messages`, { text: 'Rani' });
        const rClick = await api.req('POST', `/api/demo/chat/sessions/${sClone}/messages`, { text: chip });
        const mClick = api.lastAssistant(rClick.json);
        check(`suggestions salon "Rani": klik "${chip}" bukan helpText`, !isHelpText(mClick?.text) && /Rani/i.test(mClick?.text ?? ''), JSON.stringify({ chip, text: mClick?.text }));
      }

      // 5.3 Session progression: Salon booking Maya -> saran bergeser ke bentrok berikutnya (Tania/Putri)
      const sSalProg = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await api.req('POST', `/api/demo/chat/sessions/${sSalProg}/context`, { context: 'reservasi-salon' });
      await api.req('POST', `/api/demo/chat/sessions/${sSalProg}/messages`, { text: 'Cek jadwal Rani Sabtu 10.00' });
      const rSalSlot = await api.req('POST', `/api/demo/chat/sessions/${sSalProg}/messages`, { text: 'Pilih Sabtu 11.00' });
      const approvalCard = rSalSlot.json?.pendingApproval;
      if (approvalCard) {
        await api.req('POST', `/api/demo/chat/sessions/${sSalProg}/approval`, { approvalId: approvalCard.id, decision: 'approve' });
      }
      const rSalAfterBook = await api.req('POST', `/api/demo/chat/sessions/${sSalProg}/messages`, { text: 'jadwal hari ini apa aja?' });
      const salAfterChips = rSalAfterBook.json?.suggestions ?? [];
      check('suggestions salon progression: setelah Maya terbooking, chip tidak lagi menawarkan Rani Sabtu 10.00', Boolean(approvalCard) && !salAfterChips.some((c) => /Rani\s+Sabtu\s+10\.00/i.test(c)) && salAfterChips.some((c) => /Dewi|Sinta/i.test(c)), JSON.stringify(salAfterChips));

      // 5.4 Session progression: Katering menu baru Roti Bolognese -> saran stok sesi A memuat Roti Bolognese, sesi B tidak
      const sKatA = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      const sKatB = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await api.req('POST', `/api/demo/chat/sessions/${sKatA}/context`, { context: 'chat-katering' });
      await api.req('POST', `/api/demo/chat/sessions/${sKatB}/context`, { context: 'chat-katering' });
      const rDraftRoti = await api.req('POST', `/api/demo/chat/sessions/${sKatA}/messages`, { text: 'Buat menu Roti Bolognese Rp25.000 minimal 10 kotak' });
      await api.req('POST', `/api/demo/chat/sessions/${sKatA}/draft`, { action: 'save', draftId: rDraftRoti.json.draftProduct.id, version: rDraftRoti.json.draftProduct.version });
      const rKatStockA = await api.req('POST', `/api/demo/chat/sessions/${sKatA}/messages`, { text: 'stok bahan apa aja?' });
      const rKatStockB = await api.req('POST', `/api/demo/chat/sessions/${sKatB}/messages`, { text: 'stok bahan apa aja?' });
      const chipsKatA = rKatStockA.json?.suggestions ?? [];
      const chipsKatB = rKatStockB.json?.suggestions ?? [];
      check('suggestions katering sesi A: menyertakan Roti Bolognese', chipsKatA.some((c) => /Roti Bolognese/i.test(c)), JSON.stringify(chipsKatA));
      check('suggestions katering sesi B: terisolasi tanpa Roti Bolognese', !chipsKatB.some((c) => /Roti Bolognese/i.test(c)), JSON.stringify(chipsKatB));

      // 5.5 Toko Online: "pesanan mana yang telat?" -> chip unchecked late order -> klik -> lanjut cek order lain
      const sToko = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await api.req('POST', `/api/demo/chat/sessions/${sToko}/context`, { context: 'keluhan-toko-online' });
      const rToko1 = await api.req('POST', `/api/demo/chat/sessions/${sToko}/messages`, { text: 'pesanan mana yang telat?' });
      const tokoChips1 = rToko1.json?.suggestions ?? [];
      const firstOrderChip = tokoChips1.find((c) => /#\d+/.test(c));
      check('suggestions toko: menawarkan cek pesanan telat', Boolean(firstOrderChip) && tokoChips1.every((c) => c.trim().split(/\s+/).length >= 2), JSON.stringify(tokoChips1));
      const checkedOrderNum = firstOrderChip?.match(/#(\d+)/)?.[1];
      const rTokoClick = await api.req('POST', `/api/demo/chat/sessions/${sToko}/messages`, { text: firstOrderChip });
      const mTokoClick = api.lastAssistant(rTokoClick.json);
      check('suggestions toko: klik chip menjalankan cek_status_order dengan SQL', !isHelpText(mTokoClick?.text) && (mTokoClick?.trace ?? []).some((t) => t.tool === 'cek_status_order' && /sandbox_orders/.test(t.sql ?? '')), JSON.stringify(mTokoClick?.trace));
      const rToko2 = await api.req('POST', `/api/demo/chat/sessions/${sToko}/messages`, { text: 'pesanan mana yang telat?' });
      const tokoChips2 = rToko2.json?.suggestions ?? [];
      check('suggestions toko progression: memprioritaskan order belum dicek', tokoChips2.some((c) => /Cek pesanan #\d+/.test(c) && !c.includes(`#${checkedOrderNum}`)), JSON.stringify({ checkedOrderNum, tokoChips2 }));

      // 5.6 Ulasan: "cabang mana paling banyak komplain?" -> chip actionable -> klik -> sandbox_reviews SQL
      const sUla = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await api.req('POST', `/api/demo/chat/sessions/${sUla}/context`, { context: 'ulasan-kedai-kopi' });
      const rUla1 = await api.req('POST', `/api/demo/chat/sessions/${sUla}/messages`, { text: 'cabang mana paling banyak komplain?' });
      const ulaChips = rUla1.json?.suggestions ?? [];
      check('suggestions ulasan: bukan bare nama cabang', ulaChips.length >= 2 && ulaChips.every((c) => c.trim().split(/\s+/).length >= 3), JSON.stringify(ulaChips));
      const rUlaClick = await api.req('POST', `/api/demo/chat/sessions/${sUla}/messages`, { text: ulaChips[0] });
      const mUlaClick = api.lastAssistant(rUlaClick.json);
      check('suggestions ulasan: klik chip menjalankan ringkas_ulasan dengan SQL sandbox_reviews', !isHelpText(mUlaClick?.text) && (mUlaClick?.trace ?? []).some((t) => t.tool === 'ringkas_ulasan' && /sandbox_reviews/.test(t.sql ?? '')), JSON.stringify(mUlaClick?.trace));

      // 5.7 SDM: "aturan apa aja?" -> chip pertanyaan konkret -> klik -> sandbox_hr_docs SQL
      const sSdm = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await api.req('POST', `/api/demo/chat/sessions/${sSdm}/context`, { context: 'tanya-sdm' });
      const rSdm1 = await api.req('POST', `/api/demo/chat/sessions/${sSdm}/messages`, { text: 'aturan apa aja?' });
      const sdmChips = rSdm1.json?.suggestions ?? [];
      check('suggestions sdm: pertanyaan panduan konkret', sdmChips.length >= 2 && sdmChips.every((c) => c.trim().split(/\s+/).length >= 3), JSON.stringify(sdmChips));
      const rSdmClick = await api.req('POST', `/api/demo/chat/sessions/${sSdm}/messages`, { text: sdmChips[0] });
      const mSdmClick = api.lastAssistant(rSdmClick.json);
      check('suggestions sdm: klik chip menjalankan cari_panduan dengan SQL sandbox_hr_docs', !isHelpText(mSdmClick?.text) && (mSdmClick?.trace ?? []).some((t) => t.tool === 'cari_panduan' && /sandbox_hr_docs/.test(t.sql ?? '')), JSON.stringify(mSdmClick?.trace));

      // 5.8 context-exploratory (unmatched free-form): ganti stale chips & tetap clickable
      const sExp = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await api.req('POST', `/api/demo/chat/sessions/${sExp}/context`, { context: 'chat-katering' });
      await api.req('POST', `/api/demo/chat/sessions/${sExp}/messages`, { text: 'menu rendang' });
      const rExpUnmatched = await api.req('POST', `/api/demo/chat/sessions/${sExp}/messages`, { text: 'halo tes bebas aja' });
      const expChips = rExpUnmatched.json?.suggestions ?? [];
      check('suggestions context-exploratory: mengganti stale chips dengan saran kontekstual katering', expChips.length >= 2 && !expChips.some((c) => /Rani|Dewi|Tebet/i.test(c)) && expChips.some((c) => /dapur|katalog|stok|rendang/i.test(c)), JSON.stringify(expChips));
      const rExpClick = await api.req('POST', `/api/demo/chat/sessions/${sExp}/messages`, { text: expChips[0] });
      check('suggestions context-exploratory: klik chip berjalan tanpa helpText', !isHelpText(api.lastAssistant(rExpClick.json)?.text), JSON.stringify({ chip: expChips[0], text: api.lastAssistant(rExpClick.json)?.text }));
    }

    section('6. Hybrid 1-call Kuon-generated contextual suggestions + guardrails');
    {
      const isHelpText = (t) => /Saya belum paham/i.test(t ?? '');
      // 6.1 Unit tests parseKuonReplyAndSuggestions
      const p1 = parseKuonReplyAndSuggestions(
        'Jadwal salon tersedia untuk Rani dan Dewi.\n\nSARAN: Cek jadwal Rani | Cek jadwal Dewi | Lihat slot kosong',
        'Rani Dewi',
      );
      check('parser: strip SARAN: dari text', p1.text === 'Jadwal salon tersedia untuk Rani dan Dewi.' && !/SARAN:/i.test(p1.text), JSON.stringify(p1));
      check('parser: ekstrak 3 saran valid', p1.suggestions.length === 3 && p1.suggestions[0] === 'Cek jadwal Rani', JSON.stringify(p1.suggestions));

      const p2 = parseKuonReplyAndSuggestions(
        'Ada pesanan #842 yang terlambat.\n**SARAN:** "Cek pesanan #842" | Cek pesanan #99999 | Sabtu | Ini saran yang sangat panjang sekali melebihi batas lima puluh enam karakter yang diizinkan',
        'pesanan #842',
      );
      check('parser: strip **SARAN:** dan quotes', p2.text === 'Ada pesanan #842 yang terlambat.' && p2.suggestions.length === 1 && p2.suggestions[0] === 'Cek pesanan #842', JSON.stringify(p2));

      const p3 = parseKuonReplyAndSuggestions(
        'Ringkasan ulasan Tebet (24 ulasan).\nSuggestions:\n- Ringkas ulasan Tebet\n- Bandingkan cabang lain',
        'Tebet 24',
      );
      check('parser: strip Suggestions: + bullet list', p3.text === 'Ringkasan ulasan Tebet (24 ulasan).' && p3.suggestions.length === 2 && p3.suggestions[0] === 'Ringkas ulasan Tebet', JSON.stringify(p3));

      const p4 = parseKuonReplyAndSuggestions(
        'Ringkasan katalog siap.\nSARAN: **Cek stok bahan** | <Lihat menu murah> | __Hitung harga rendang__',
        'katalog rendang',
      );
      check('parser: strip markdown bold/underline dan angle brackets pada chips', p4.suggestions.length === 3 && p4.suggestions[0] === 'Cek stok bahan' && p4.suggestions[1] === 'Lihat menu murah' && p4.suggestions[2] === 'Hitung harga rendang', JSON.stringify(p4.suggestions));

      // Pastikan pertanyaan "buat acara anak-anak" di katering tidak memicu create draft menu
      const sKatAsk = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await k.req('POST', `/api/demo/chat/sessions/${sKatAsk}/context`, { context: 'chat-katering' });
      const rKatAsk = await k.req('POST', `/api/demo/chat/sessions/${sKatAsk}/messages`, { text: 'ada menu yang cocok buat acara anak-anak atau meeting kantor?' });
      const mKatAsk = k.lastAssistant(rKatAsk.json);
      check('katering pertanyaan "buat acara": tidak membuat draftProduct & memakai cari_katalog SQL', rKatAsk.json?.draftProduct === null && (mKatAsk?.trace ?? []).some((t) => t.tool === 'cari_katalog' && /sandbox_catalog/.test(t.sql ?? '')), JSON.stringify({ draft: rKatAsk.json?.draftProduct, trace: mKatAsk?.trace }));

      // 6.2 Mock Kuon 1 integration: overview & exploratory turns use Kuon suggestions, click-through works
      mockMode = 'with_saran';
      const sAiSal = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await k.req('POST', `/api/demo/chat/sessions/${sAiSal}/context`, { context: 'reservasi-salon' });
      const rAiSal1 = await k.req('POST', `/api/demo/chat/sessions/${sAiSal}/messages`, { text: 'jadwal hari ini apa aja?' });
      const mAiSal1 = k.lastAssistant(rAiSal1.json);
      check('kuon suggestions salon: msg.text bebas SARAN:', mAiSal1?.aiReply === true && !/SARAN:/i.test(mAiSal1?.text ?? ''), mAiSal1?.text);
      check('kuon suggestions salon: suggestions memakai saran Kuon 1', (rAiSal1.json?.suggestions ?? []).includes('Slot kosong Sinta apa saja?'), JSON.stringify(rAiSal1.json?.suggestions));

      // Klik saran free-form Kuon 1 -> jalan lewat context-exploratory / SQL tool tanpa helpText
      const rAiSalClick = await k.req('POST', `/api/demo/chat/sessions/${sAiSal}/messages`, { text: 'Slot kosong Sinta apa saja?' });
      const mAiSalClick = k.lastAssistant(rAiSalClick.json);
      check('kuon suggestions click-through: engine kuon-1 & bukan Saya belum paham', rAiSalClick.json?.engine === 'kuon-1' && !isHelpText(mAiSalClick?.text), JSON.stringify({ engine: rAiSalClick.json?.engine, text: mAiSalClick?.text }));

      // Katering exploratory
      const sAiKat = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await k.req('POST', `/api/demo/chat/sessions/${sAiKat}/context`, { context: 'chat-katering' });
      const rAiKat = await k.req('POST', `/api/demo/chat/sessions/${sAiKat}/messages`, { text: 'menu paling murah apa?' });
      const mAiKat = k.lastAssistant(rAiKat.json);
      check('kuon suggestions katering: text bersih & saran Kuon 1 dipakai', mAiKat?.aiReply === true && !/SARAN:/i.test(mAiKat?.text ?? '') && (rAiKat.json?.suggestions ?? []).includes('Cek stok bahan utama'), JSON.stringify(rAiKat.json?.suggestions));

      // Salon unmatched exploratory
      const sAiSalUnmatched = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await k.req('POST', `/api/demo/chat/sessions/${sAiSalUnmatched}/context`, { context: 'reservasi-salon' });
      const rAiUnmatched = await k.req('POST', `/api/demo/chat/sessions/${sAiSalUnmatched}/messages`, { text: 'halo di sini ada apa aja ya?' });
      const mAiUnmatched = k.lastAssistant(rAiUnmatched.json);
      check('kuon suggestions salon unmatched: text bersih & saran Kuon 1 dipakai', mAiUnmatched?.aiReply === true && !/SARAN:/i.test(mAiUnmatched?.text ?? '') && (rAiUnmatched.json?.suggestions ?? []).includes('Lihat semua jadwal salon'), JSON.stringify(rAiUnmatched.json?.suggestions));

      // 6.3 Gating: pendingApproval, draftProduct, salonPending tidak tertimpa SARAN Kuon 1
      const sGateToko = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      const rGateToko = await k.req('POST', `/api/demo/chat/sessions/${sGateToko}/messages`, { text: 'Cek pesanan #842' });
      check('gating pendingApproval: saran tidak menimpa saat approval aktif', Boolean(rGateToko.json?.pendingApproval) && !(rGateToko.json?.suggestions ?? []).includes('Hubungi kurir JNE'), JSON.stringify({ pending: Boolean(rGateToko.json?.pendingApproval), suggestions: rGateToko.json?.suggestions }));

      const sGateKat = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await k.req('POST', `/api/demo/chat/sessions/${sGateKat}/context`, { context: 'chat-katering' });
      const rGateKat = await k.req('POST', `/api/demo/chat/sessions/${sGateKat}/messages`, { text: 'Buat menu Nasi Bakar' });
      check('gating draftProduct: chip harga/draft tetap terjaga', Boolean(rGateKat.json?.draftProduct) && !(rGateKat.json?.suggestions ?? []).includes('Menu katering apa aja?'), JSON.stringify({ draft: rGateKat.json?.draftProduct?.nama, suggestions: rGateKat.json?.suggestions }));

      const sGateSal = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await k.req('POST', `/api/demo/chat/sessions/${sGateSal}/context`, { context: 'reservasi-salon' });
      const rGateSal = await k.req('POST', `/api/demo/chat/sessions/${sGateSal}/messages`, { text: 'Cek jadwal Rani Sabtu 10.00' });
      check('gating salonPending: chip Pilih slot tetap terjaga', (rGateSal.json?.suggestions ?? []).some((c) => /^Pilih\s+/i.test(c)) && !(rGateSal.json?.suggestions ?? []).includes('Slot kosong Sinta apa saja?'), JSON.stringify(rGateSal.json?.suggestions));

      // 6.4 Fallback ke deterministic suggestions saat SARAN tidak ada atau semua chip gagal numeric guard
      mockMode = 'saran_omitted';
      const sFb1 = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await k.req('POST', `/api/demo/chat/sessions/${sFb1}/context`, { context: 'reservasi-salon' });
      const rFb1 = await k.req('POST', `/api/demo/chat/sessions/${sFb1}/messages`, { text: 'jadwal hari ini apa aja?' });
      check('fallback saran omitted: memakai deterministic salon overview chips', rFb1.json?.engine === 'kuon-1' && (rFb1.json?.suggestions ?? []).length >= 2 && (rFb1.json?.suggestions ?? []).some((c) => /Rani|Dewi|Sinta/i.test(c)), JSON.stringify(rFb1.json?.suggestions));

      mockMode = 'saran_bad_chips';
      const rFb2 = await k.req('POST', `/api/demo/chat/sessions/${sFb1}/messages`, { text: 'jadwal hari ini apa aja?' });
      check('fallback saran bad chips: memakai deterministic salon overview chips', rFb2.json?.engine === 'kuon-1' && (rFb2.json?.suggestions ?? []).length >= 2 && !(rFb2.json?.suggestions ?? []).some((c) => /99999|88888/.test(c)), JSON.stringify(rFb2.json?.suggestions));

      mockMode = 'ok';
    }

    section('7. Wave-1 SSE streaming: computeSafeStreamPrefix');
    {
      const prefixCases = [
        ['prosa normal lolos utuh', 'Halo dunia, jadwal tersedia.', 'Halo dunia, jadwal tersedia.', false],
        ['SARAN lengkap baris baru berhenti di penanda', 'Halo\nSARAN: Cek A | Cek B', 'Halo', true],
        ['SARAN lengkap inline berhenti di penanda', 'Halo SARAN: Cek A | Cek B', 'Halo', true],
        ['parsial trailing "Halo\\n" hanya menahan ekor', 'Halo\n', 'Halo', false],
        ['parsial trailing "Halo\\n-" hanya menahan ekor', 'Halo\n-', 'Halo', false],
        ['parsial trailing "Halo\\n**SAR" hanya menahan ekor', 'Halo\n**SAR', 'Halo', false],
        ['parsial trailing "Halo\\nSUGG" hanya menahan ekor', 'Halo\nSUGG', 'Halo', false],
        ['parsial trailing "Halo SARAN" hanya menahan ekor', 'Halo SARAN', 'Halo', false],
        ['prosa berisi kata "Saran" kecil lolos utuh', 'Saran saya adalah pesan lebih awal.', 'Saran saya adalah pesan lebih awal.', false],
        ['prosa berisi kata "Suggestions" lolos utuh', 'Suggestions are welcome.', 'Suggestions are welcome.', false],
      ];
      for (const [label7, raw7, expectedSafe7, expectedStopped7] of prefixCases) {
        const r7 = computeSafeStreamPrefix(raw7);
        check(`safePrefix ${label7}: stopped=${expectedStopped7} & safe persis tanpa SARAN`, r7.stopped === expectedStopped7 && r7.safe === expectedSafe7 && !r7.safe.includes('SARAN'), JSON.stringify(r7));
      }
    }

    section('7b. generateGroundedTurnStream (fetchFn mock)');
    {
      const enc7 = new TextEncoder();
      const deltaFrame7 = (content) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
      const sseFetch7 = (frames, capture) => async (url, init) => {
        if (capture) {
          capture.url = url;
          try { capture.body = JSON.parse(init.body); } catch { capture.body = null; }
        }
        return new Response(new ReadableStream({
          start(controller) {
            for (const f of frames) controller.enqueue(enc7.encode(f));
            controller.close();
          },
        }), { headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } });
      };
      const grounding7 = {
        userText: 'Cek jadwal Rani Sabtu 11.00',
        lang: 'id',
        deterministicText: 'Jadwal Rani Sabtu 11.00 kosong.',
        trace: [{ tool: 'cek_kalender', summary: 'Rani Sabtu 11.00 kosong' }],
        sandboxSummary: { catalogCount: 15 },
      };

      // SARAN terbelah antar token, disela keepalive dan [DONE]
      const capture7 = {};
      const deltas7 = [];
      const result7 = await generateGroundedTurnStream({
        env: { KUON_API_URL: 'http://kuon.test' },
        grounding: grounding7,
        fetchFn: sseFetch7([
          deltaFrame7('Jadwal Rani Sabtu 11.00 kosong.'),
          ': keepalive\n\n',
          deltaFrame7('\n'),
          deltaFrame7('SA'),
          ': keepalive\n\n',
          deltaFrame7('RAN:'),
          deltaFrame7(' Cek Dewi | Cek Sinta'),
          'data: [DONE]\n\n',
        ], capture7),
        onToken: (d) => deltas7.push(d),
      });
      check('stream SARAN terbelah: result text utuh tanpa SARAN', result7?.text === 'Jadwal Rani Sabtu 11.00 kosong.', JSON.stringify(result7));
      check('stream SARAN terbelah: suggestions Cek Dewi | Cek Sinta', JSON.stringify(result7?.suggestions ?? []) === JSON.stringify(['Cek Dewi', 'Cek Sinta']), JSON.stringify(result7?.suggestions));
      check('stream SARAN terbelah: gabungan onToken nol SARAN & sama result.text', deltas7.join('') === result7?.text && !deltas7.join('').includes('SARAN') && deltas7.every((d) => !d.includes('SARAN')), JSON.stringify(deltas7));
      check('stream SARAN terbelah: request /v1/chat/completions stream:true', typeof capture7.url === 'string' && capture7.url.endsWith('/v1/chat/completions') && capture7.body?.stream === true, JSON.stringify({ url: capture7.url, stream: capture7.body?.stream }));

      const halluc7 = await generateGroundedTurnStream({
        env: { KUON_API_URL: 'http://kuon.test' },
        grounding: grounding7,
        fetchFn: sseFetch7([deltaFrame7('Jadwal Rani Sabtu 11.00 kosong, ada 99 slot tersedia.'), 'data: [DONE]\n\n']),
      });
      check('stream angka karangan 99: null oleh numericGuardOk', halluc7 === null, JSON.stringify(halluc7));

      const upstreamErr7 = await generateGroundedTurnStream({
        env: { KUON_API_URL: 'http://kuon.test' },
        grounding: grounding7,
        fetchFn: sseFetch7([`data: ${JSON.stringify({ error: { code: 'upstream_error' } })}\n\n`, 'data: [DONE]\n\n']),
      });
      check('stream frame error upstream_error: null', upstreamErr7 === null, JSON.stringify(upstreamErr7));

      const sentinel7 = await generateGroundedTurnStream({
        env: { KUON_API_URL: 'http://kuon.test' },
        grounding: grounding7,
        fetchFn: sseFetch7([deltaFrame7('Kuon 1 could not complete the request.'), 'data: [DONE]\n\n']),
      });
      check('stream teks sentinel "Kuon 1 could not complete...": null', sentinel7 === null, JSON.stringify(sentinel7));

      const deltasJson7 = [];
      const jsonResult7 = await generateGroundedTurnStream({
        env: { KUON_API_URL: 'http://kuon.test' },
        grounding: grounding7,
        fetchFn: async () => new Response(JSON.stringify({ choices: [{ message: { content: 'Jadwal Rani Sabtu 11.00 kosong.\nSARAN: Cek Dewi | Cek Sinta' } }] }), { headers: { 'Content-Type': 'application/json' } }),
        onToken: (d) => deltasJson7.push(d),
      });
      check('stream fallback JSON: {text, suggestions} benar', jsonResult7?.text === 'Jadwal Rani Sabtu 11.00 kosong.' && JSON.stringify(jsonResult7?.suggestions ?? []) === JSON.stringify(['Cek Dewi', 'Cek Sinta']), JSON.stringify(jsonResult7));
      check('stream fallback JSON: onToken terpanggil tanpa SARAN:', deltasJson7.length >= 1 && deltasJson7.join('') === jsonResult7?.text && !deltasJson7.join('').includes('SARAN:'), JSON.stringify(deltasJson7));
    }

    section('7c. handleDemoRequest & CaseByCaseDemo SSE end-to-end');
    {
      const parseSse7 = (text) => text.split('\n\n').filter(Boolean).map((block) => {
        let event = '';
        let data = '';
        for (const line of block.split('\n')) {
          if (line.startsWith('event:')) event = line.slice(6).trim();
          else if (line.startsWith('data:')) data += line.slice(5).trim();
        }
        let parsed = null;
        try { parsed = JSON.parse(data); } catch { /* data teks biasa */ }
        return { event, data: parsed, raw: data };
      });
      const lastAssistant7 = (view) => [...(view?.messages ?? [])].reverse().find((m) => m.role === 'assistant');
      const eventsOf7 = (events, name) => events.filter((e) => e.event === name);

      // Urutan persist() SEBELUM event done, lewat handleDemoRequest langsung
      mockMode = 'sse_with_saran';
      const shimStream = new NodeSqlShim();
      const stateStream = createDemoState(new SandboxDB(shimStream), { KUON_API_URL: kuonBase });
      const createStreamRes = await handleDemoRequest(stateStream, new Request('http://localhost/api/demo/chat/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang: 'id' }),
      }));
      const createStreamJson = await createStreamRes.json();
      check('sse setup: sesi dibuat via handleDemoRequest (201 + sessionId)', createStreamRes.status === 201 && Boolean(createStreamJson.sessionId), JSON.stringify(createStreamJson.sessionId));
      const sidStream = createStreamJson.sessionId;
      await handleDemoRequest(stateStream, new Request(`http://localhost/api/demo/chat/sessions/${sidStream}/context`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context: 'reservasi-salon', lang: 'id' }),
      }));

      const order7 = [];
      let doneSeen7 = false;
      const resStream = await handleDemoRequest(stateStream, new Request(`http://localhost/api/demo/chat/sessions/${sidStream}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'jadwal hari ini apa aja?', lang: 'id', stream: true }),
      }), {
        persist: async () => {
          order7.push('persist:start');
          await sleep(30);
          order7.push('persist:end');
        },
      });
      check('sse stream:true: HTTP 200 text/event-stream; charset=utf-8', resStream.status === 200 && resStream.headers.get('content-type') === 'text/event-stream; charset=utf-8', `${resStream.status} ${resStream.headers.get('content-type')}`);
      let sseText7 = '';
      if (resStream.body) {
        const reader7 = resStream.body.getReader();
        const decoder7 = new TextDecoder();
        while (true) {
          const { done, value } = await reader7.read();
          if (done) break;
          const chunk = decoder7.decode(value, { stream: true });
          sseText7 += chunk;
          if (!doneSeen7 && chunk.includes('event: done')) {
            doneSeen7 = true;
            order7.push('client:done');
          }
        }
        sseText7 += decoder7.decode();
      }
      const events7 = parseSse7(sseText7);
      const stage7 = eventsOf7(events7, 'stage')[0]?.data;
      const tokenText7 = eventsOf7(events7, 'token').map((e) => e.data?.delta ?? '').join('');
      const done7 = eventsOf7(events7, 'done')[0]?.data;
      const doneMsg7 = lastAssistant7(done7);
      const idxStage7 = events7.findIndex((e) => e.event === 'stage');
      const idxToken7 = events7.findIndex((e) => e.event === 'token');
      const idxDone7 = events7.findIndex((e) => e.event === 'done');
      check('sse: event stage db_done traceCount>=1 engine kuon-1', stage7?.stage === 'db_done' && stage7?.traceCount >= 1 && stage7?.engine === 'kuon-1', JSON.stringify(stage7));
      check('sse: urutan event stage < token < done', idxStage7 >= 0 && idxToken7 > idxStage7 && idxDone7 > idxToken7, events7.map((e) => e.event).join(','));
      check('sse: token tanpa SARAN & gabungannya sama teks asisten done', tokenText7.length > 0 && !tokenText7.includes('SARAN') && tokenText7 === doneMsg7?.text, JSON.stringify({ tokenText7, doneText: doneMsg7?.text }));
      check('sse done: ok:true + aiReply:true + suggestions AI diterapkan', done7?.ok === true && doneMsg7?.aiReply === true && (done7?.suggestions ?? []).includes('Cek Dewi') && (done7?.suggestions ?? []).includes('Cek Sinta'), JSON.stringify({ ok: done7?.ok, ai: doneMsg7?.aiReply, suggestions: done7?.suggestions, text: doneMsg7?.text }));
      check('sse persist: persist() selesai SEBELUM event done diterima klien', order7.indexOf('persist:end') >= 0 && order7.indexOf('client:done') >= 0 && order7.indexOf('persist:end') < order7.indexOf('client:done') && order7.filter((x) => x === 'persist:end').length === 1, order7.join('>'));

      // Accept: text/event-stream saja (tanpa body.stream) juga membuka SSE
      mockMode = 'sse_with_saran';
      const sidAccept = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await k.req('POST', `/api/demo/chat/sessions/${sidAccept}/context`, { context: 'reservasi-salon' });
      const resAccept = await demoK.fetch(new Request(`http://localhost/api/demo/chat/sessions/${sidAccept}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ text: 'jadwal hari ini apa aja?', lang: 'id' }),
      }));
      const acceptEvents7 = parseSse7(await resAccept.text());
      const acceptTokenText7 = eventsOf7(acceptEvents7, 'token').map((e) => e.data?.delta ?? '').join('');
      check('sse Accept saja: 200 event-stream + stage/token/done bersih tanpa SARAN', resAccept.status === 200 && (resAccept.headers.get('content-type') ?? '').includes('text/event-stream') && acceptEvents7.some((e) => e.event === 'stage') && acceptEvents7.some((e) => e.event === 'token') && acceptEvents7.some((e) => e.event === 'done') && !acceptTokenText7.includes('SARAN'), JSON.stringify({ status: resAccept.status, ct: resAccept.headers.get('content-type'), events: acceptEvents7.map((e) => e.event) }));

      // Pesan kosong dengan stream:true -> JSON 400 sebelum SSE dibuka
      const sidInvalid = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      const resInvalid = await demoK.fetch(new Request(`http://localhost/api/demo/chat/sessions/${sidInvalid}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: '   ', lang: 'id', stream: true }),
      }));
      const invalidText7 = await resInvalid.text();
      let invalidJson7 = null;
      try { invalidJson7 = JSON.parse(invalidText7); } catch { /* bukan JSON */ }
      check('sse pesan kosong stream:true: HTTP 400 application/json ok:false sebelum SSE', resInvalid.status === 400 && (resInvalid.headers.get('content-type') ?? '').includes('application/json') && !(resInvalid.headers.get('content-type') ?? '').includes('text/event-stream') && invalidJson7?.ok === false, `${resInvalid.status} ${resInvalid.headers.get('content-type')} ${invalidText7.slice(0, 160)}`);

      // Non-streaming JSON tetap backward compatible 100%
      mockMode = 'with_saran';
      const sidJson = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await k.req('POST', `/api/demo/chat/sessions/${sidJson}/context`, { context: 'reservasi-salon' });
      const resJson = await demoK.fetch(new Request(`http://localhost/api/demo/chat/sessions/${sidJson}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'jadwal hari ini apa aja?', lang: 'id' }),
      }));
      const jsonText7 = await resJson.text();
      let jsonParsed7 = null;
      try { jsonParsed7 = JSON.parse(jsonText7); } catch { /* bukan JSON */ }
      check('non-stream: tetap application/json backward compatible (bukan SSE)', resJson.status === 200 && (resJson.headers.get('content-type') ?? '').includes('application/json') && jsonParsed7?.ok === true && !jsonText7.includes('event: done'), `${resJson.status} ${resJson.headers.get('content-type')} ${jsonText7.slice(0, 160)}`);
      mockMode = 'ok';

      // Rule-based mode (tanpa KUON_API_URL) dengan stream:true
      const sidRbStream = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      const resRbStream = await demoHttp.fetch(new Request(`http://localhost/api/demo/chat/sessions/${sidRbStream}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Ada menu rendang apa saja di katalog?', lang: 'id', stream: true }),
      }));
      const rbEvents7 = parseSse7(await resRbStream.text());
      const rbStage7 = rbEvents7.find((e) => e.event === 'stage')?.data;
      const rbDone7 = rbEvents7.find((e) => e.event === 'done')?.data;
      const rbMsg7 = lastAssistant7(rbDone7);
      check('sse rule-based: stage engine rule-based + done bersih tanpa aiReply', resRbStream.status === 200 && (resRbStream.headers.get('content-type') ?? '').includes('text/event-stream') && rbStage7?.stage === 'db_done' && rbStage7?.engine === 'rule-based' && rbDone7?.ok === true && /rendang/i.test(rbMsg7?.text ?? '') && rbMsg7?.aiReply !== true, JSON.stringify({ stage: rbStage7, text: rbMsg7?.text }));

      // CaseByCaseDemo.fetch + mock KV: snapshot terapersist setelah SSE selesai
      mockMode = 'sse_with_saran';
      const storageStream = makeStorage(new NodeSqlShim());
      const demoPersist = new CaseByCaseDemo({ storage: storageStream }, { KUON_API_URL: kuonBase });
      const p7 = makeClient(demoPersist);
      const sidPersist = (await p7.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await p7.req('POST', `/api/demo/chat/sessions/${sidPersist}/context`, { context: 'reservasi-salon' });
      const resPersist = await demoPersist.fetch(new Request(`http://localhost/api/demo/chat/sessions/${sidPersist}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'jadwal hari ini apa aja?', lang: 'id', stream: true }),
      }));
      const persistEvents7 = parseSse7(await resPersist.text());
      const persistDoneMsg7 = lastAssistant7(persistEvents7.find((e) => e.event === 'done')?.data);
      const snap7 = await storageStream.get('snapshot');
      const snapSession7 = (snap7?.chatSessions ?? []).find((s) => s.id === sidPersist);
      const snapMsg7 = [...(snapSession7?.messages ?? [])].reverse().find((m) => m.role === 'assistant');
      check('demo persist: snapshot ctx.storage memuat asisten final aiReply:true dari SSE', Boolean(snapSession7) && snapMsg7?.aiReply === true && snapMsg7?.text === persistDoneMsg7?.text && snapMsg7?.text === 'Jadwal Rani Sabtu 11.00 kosong.', JSON.stringify({ hasSession: Boolean(snapSession7), ai: snapMsg7?.aiReply, text: snapMsg7?.text }));
      mockMode = 'ok';
    }

    section('7d. Routing deterministik 5 prompt panel sisi (ID & EN)');
    {
      const helpRe7 = /Saya belum paham|I did not catch that|I could not catch that/i;
      const sidePanelCases7 = [
        {
          key: 'salon free slot', ctx: 'reservasi-salon', tool: 'cek_kalender', sqlRe: /sandbox_bookings/, pending: 'salon-booking',
          id: { text: 'Cek jadwal Rani Sabtu 11.00', re: /Sabtu|11\.00/ },
          en: { text: 'Check schedule Rani Saturday 11.00', re: /Saturday|11\.00/ },
        },
        {
          key: 'pengadaan quick action', ctx: 'pengadaan-restoran', tool: 'cocokkan_dokumen', sqlRe: /sandbox_procurement/, pending: 'pengadaan-klarifikasi',
          id: { text: 'Cek tagihan pemasok: bandingkan pesanan, bukti terima barang, dan tagihan', re: /PO-2026-0148|2\.925\.000/ },
          en: { text: 'Check the supplier bill: compare the order, delivery proof, and bill', re: /PO-2026-0148|2\.925\.000/ },
        },
        {
          key: 'ulasan branch sentence', ctx: 'ulasan-kedai-kopi', tool: 'ringkas_ulasan', sqlRe: /sandbox_reviews/, pending: 'ulasan-response',
          id: { text: 'Ringkas ulasan cabang Tebet', re: /Tebet/ },
          en: { text: 'Summarize reviews for Tebet branch', re: /Tebet/ },
        },
        {
          key: 'sdm chapter query', ctx: 'tanya-sdm', tool: 'cari_panduan', sqlRe: /sandbox_hr_docs/, pending: 'sdm-answer',
          id: { text: 'Jelaskan aturan di Bab 1 — Cuti tahunan', re: /Bab 1/ },
          en: { text: 'Explain the rules in Bab 1 — Cuti tahunan', re: /Bab 1/ },
        },
        {
          key: 'katering production capacity day', ctx: 'chat-katering', tool: 'cek_kapasitas_produksi', sqlRe: /sandbox_production/, pending: null,
          id: { text: 'Cek kapasitas dapur hari Jumat', re: /Jumat/ },
          en: { text: 'Check kitchen capacity for Friday', re: /Friday/ },
        },
      ];
      for (const tc7 of sidePanelCases7) {
        for (const lang7 of ['id', 'en']) {
          const spec7 = tc7[lang7];
          const sid7 = (await api.req('POST', '/api/demo/chat/sessions', { lang: lang7 })).json.sessionId;
          await api.req('POST', `/api/demo/chat/sessions/${sid7}/context`, { context: tc7.ctx, lang: lang7 });
          const r7 = await api.req('POST', `/api/demo/chat/sessions/${sid7}/messages`, { text: spec7.text, lang: lang7 });
          const m7 = api.lastAssistant(r7.json);
          const traceOk7 = (m7?.trace ?? []).some((t) => t.tool === tc7.tool && tc7.sqlRe.test(t.sql ?? ''));
          const pendingOk7 = tc7.pending ? r7.json?.pendingApproval?.kind === tc7.pending : !r7.json?.pendingApproval;
          check(`panel ${tc7.key} [${lang7}] "${spec7.text}": konteks+trace SQL+pending benar`, r7.json?.activeContext === tc7.ctx && traceOk7 && pendingOk7, JSON.stringify({ ctx: r7.json?.activeContext, trace: m7?.trace, pending: r7.json?.pendingApproval?.kind }));
          check(`panel ${tc7.key} [${lang7}]: balasan relevan bukan helpText`, spec7.re.test(m7?.text ?? '') && !helpRe7.test(m7?.text ?? ''), m7?.text);
        }
      }
    }

    section('8. Dual-Mode Back-Office live SQLite cases (GL, Food Cost, RFQ) + Audit Log');
    {
      // 8a. Schema & seed isolation di SandboxDB
      const shim8 = new NodeSqlShim();
      const db8 = new SandboxDB(shim8);
      const chats8 = new ChatSessions();
      chats8.attachSandbox(db8);
      const sess8A = chats8.create('id');
      const sess8B = chats8.create('en');
      check('schema GL/FoodCost/RFQ seeded (6 GL, 6 FC, 4 RFQ)',
        db8.listGlJournals(sess8A.id).length === 6
        && db8.listFoodCost(sess8A.id).length === 6
        && db8.listRfqQuotes(sess8A.id).length === 4,
        JSON.stringify({ gl: db8.listGlJournals(sess8A.id).length, fc: db8.listFoodCost(sess8A.id).length, rfq: db8.listRfqQuotes(sess8A.id).length }));

      db8.markGlReviewed(sess8A.id, 'J-5519');
      db8.markRfqSelected(sess8A.id, 'RFQ-03');
      check('isolasi Back-Office: review GL & pilih RFQ sesi A tidak bocor ke sesi B',
        db8.getGlJournal(sess8A.id, 'J-5519')?.reviewed === true
        && db8.getGlJournal(sess8B.id, 'J-5519')?.reviewed === false
        && db8.getRfqQuote(sess8A.id, 'RFQ-03')?.selected === true
        && db8.getRfqQuote(sess8B.id, 'RFQ-03')?.selected === false);

      chats8.reset(sess8A.id);
      check('reset Back-Office: review GL & pilih RFQ sesi A kembali false',
        db8.getGlJournal(sess8A.id, 'J-5519')?.reviewed === false
        && db8.getRfqQuote(sess8A.id, 'RFQ-03')?.selected === false);

      // 8b. End-to-end HTTP + approval + auditLog + artifact untuk 3 kasus Back-Office (ID & EN)
      const backOfficeE2E = [
        {
          ctx: 'tutup-buku-gl',
          tool: 'audit_jurnal_gl',
          sqlRe: /sandbox_gl_journals/,
          pendingKind: 'gl-checklist',
          artKind: 'gl',
          id: { text: 'Cek catatan J-5519', expectRe: /J-5519.*18\.500\.000/s },
          en: { text: 'Check record J-5519', expectRe: /J-5519.*18\.500\.000/s },
        },
        {
          ctx: 'food-cost-fnb',
          tool: 'audit_food_cost',
          sqlRe: /sandbox_food_cost/,
          pendingKind: 'food-cost-action',
          artKind: 'food-cost',
          id: { text: 'Cek bahan boros di Outlet Sudirman', expectRe: /Outlet Sudirman.*627\.000/s },
          en: { text: 'Check wasted ingredients at Outlet Sudirman', expectRe: /Outlet Sudirman.*627\.000/s },
        },
        {
          ctx: 'evaluasi-rfq',
          tool: 'evaluasi_rfq',
          sqlRe: /sandbox_rfq_quotes/,
          pendingKind: 'rfq-award',
          artKind: 'rfq',
          id: { text: 'Bandingkan harga 4 penawaran pemasok & siapkan pilihan', expectRe: /PT Mitra Box Nusantara.*1\.290\.000/s },
          en: { text: 'Compare prices of 4 supplier offers & prepare a choice', expectRe: /PT Mitra Box Nusantara.*1\.290\.000/s },
        },
      ];

      for (const tc8 of backOfficeE2E) {
        for (const lang8 of ['id', 'en']) {
          const spec8 = tc8[lang8];
          const sid8 = (await api.req('POST', '/api/demo/chat/sessions', { lang: lang8 })).json.sessionId;
          await api.req('POST', `/api/demo/chat/sessions/${sid8}/context`, { context: tc8.ctx, lang: lang8 });
          const msgRes = await api.req('POST', `/api/demo/chat/sessions/${sid8}/messages`, { text: spec8.text, lang: lang8 });
          const assistant8 = api.lastAssistant(msgRes.json);
          const traceOk8 = (assistant8?.trace ?? []).some((t) => t.tool === tc8.tool && tc8.sqlRe.test(t.sql ?? ''));
          check(`${tc8.ctx} [${lang8}]: trace SQL & pending ${tc8.pendingKind} muncul`,
            msgRes.json?.activeContext === tc8.ctx
            && traceOk8
            && msgRes.json?.pendingApproval?.kind === tc8.pendingKind
            && spec8.expectRe.test(assistant8?.text ?? ''),
            JSON.stringify({ ctx: msgRes.json?.activeContext, pending: msgRes.json?.pendingApproval?.kind, trace: assistant8?.trace?.map((t) => t.tool) }));

          const appRes = await api.req('POST', `/api/demo/chat/sessions/${sid8}/approval`, {
            approvalId: msgRes.json.pendingApproval.id,
            decision: 'approve',
          });
          check(`${tc8.ctx} [${lang8}]: approval menulis auditLog & artifact ${tc8.artKind}`,
            appRes.status === 200
            && (appRes.json?.auditLog ?? []).length >= 1
            && appRes.json.auditLog[0]?.context === tc8.ctx
            && (appRes.json?.artifacts ?? []).includes(tc8.artKind),
            JSON.stringify({ status: appRes.status, auditLen: appRes.json?.auditLog?.length, artifacts: appRes.json?.artifacts }));

          const artRes = await demoHttp.fetch(new Request(`http://localhost/api/demo/chat/sessions/${sid8}/artifact?kind=${tc8.artKind}`));
          const artBody = await artRes.text();
          check(`${tc8.ctx} [${lang8}]: download /artifact?kind=${tc8.artKind} HTTP 200 berisi teks`,
            artRes.status === 200 && artBody.trim().length > 20,
            `${artRes.status} len=${artBody.length}`);
        }
      }

      // 8c. Panels terpopulasi & Kuon 1 context-exploratory grounding pada 3 kasus baru
      mockMode = 'ok';
      let lastPanels8 = null;
      for (const ctx8 of ['tutup-buku-gl', 'food-cost-fnb', 'evaluasi-rfq']) {
        const sidKuon8 = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
        await k.req('POST', `/api/demo/chat/sessions/${sidKuon8}/context`, { context: ctx8 });
        const kuonRes = await demoK.fetch(new Request(`http://localhost/api/demo/chat/sessions/${sidKuon8}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
          body: JSON.stringify({ text: 'halo selamat sore, bisa jelaskan poin penting di sini?', lang: 'id', stream: true }),
        }));
        const kuonSse = await kuonRes.text();
        const doneBlock = kuonSse.split('\n\n').find((b) => b.startsWith('event: done')) ?? '';
        const doneLine = doneBlock.split('\n').find((l) => l.startsWith('data:')) ?? '';
        const doneJson = JSON.parse(doneLine.slice(5).trim());
        lastPanels8 = doneJson?.panels ?? null;
        const lastMsg = [...(doneJson.messages ?? [])].reverse().find((m) => m.role === 'assistant');
        check(`kuon SSE Back-Office ${ctx8}: aiReply=true + trace context_db SQLite`,
          kuonRes.status === 200
          && lastMsg?.aiReply === true
          && (lastMsg?.trace ?? []).some((t) => t.tool === 'context_db' && /SELECT /.test(t.sql ?? '')),
          JSON.stringify({ ai: lastMsg?.aiReply, trace: lastMsg?.trace?.map((t) => t.tool) }));
      }
      check('panels gl, foodCost, rfq terpopulasi lengkap di ChatSessionView',
        lastPanels8?.gl?.rows?.length === 6
        && lastPanels8?.foodCost?.rows?.length === 6
        && lastPanels8?.rfq?.rows?.length === 4
        && lastPanels8?.rfq?.recommendedQuoteId === 'RFQ-03',
        JSON.stringify({ gl: lastPanels8?.gl?.rows?.length, fc: lastPanels8?.foodCost?.rows?.length, rfq: lastPanels8?.rfq?.rows?.length }));
    }

    section('9. Copy bahasa sehari-hari, pola keputusan & regresi kebocoran Salon');
    {
      // 9a. Nama kasus & fakta memakai bahasa hasil, tanpa istilah teknis lama
      const sCopy = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json;
      const byId9 = Object.fromEntries((sCopy.cases ?? []).map((c) => [c.id, c]));
      check('copy kasus: nama baru yang mudah dimengerti',
        byId9['pengadaan-restoran']?.title?.id === 'Cek tagihan pemasok'
        && byId9['tutup-buku-gl']?.title?.id === 'Rapikan pembukuan akhir bulan'
        && byId9['food-cost-fnb']?.title?.id === 'Cek bahan baku yang boros'
        && byId9['evaluasi-rfq']?.title?.id === 'Bandingkan harga penawaran',
        JSON.stringify(Object.fromEntries(Object.entries(byId9).map(([k, v]) => [k, v.title?.id]))));
      const allCopyText9 = (sCopy.cases ?? []).map((c) => `${c.title.id} ${c.fact.id} ${c.title.en} ${c.fact.en}`).join(' | ');
      check('copy kasus: bebas istilah teknis lama di judul & fakta',
        !/3-Way|Tutup Buku GL|\bRFQ\b|Audit Log|SQLite|sandbox|Food Cost/i.test(allCopyText9), allCopyText9.slice(0, 300));

      await api.req('POST', `/api/demo/chat/sessions/${sCopy.sessionId}/context`, { context: 'pengadaan-restoran' });
      const ctxView9 = await api.req('GET', `/api/demo/chat/sessions/${sCopy.sessionId}`);
      check('copy konteks: sambutan tagihan pemasok bahasa awam',
        /sebelum Anda bayar/.test(ctxView9.json?.contextMeta?.greeting?.id ?? ''), ctxView9.json?.contextMeta?.greeting?.id);

      // 9b. Pola balasan deterministik: temuan -> arti -> Yang perlu Anda putuskan
      const decisionCases9 = [
        { ctx: 'tutup-buku-gl', text: 'Cek pembukuan akhir bulan & siapkan daftar yang perlu dicek', re: /J-5519.*18\.500\.000/s },
        { ctx: 'food-cost-fnb', text: 'Cek bahan baku yang boros di semua outlet', re: /Outlet Sudirman.*627\.000/s },
        { ctx: 'evaluasi-rfq', text: 'Bandingkan harga 4 penawaran pemasok & siapkan pilihan', re: /PT Mitra Box Nusantara.*1\.290\.000/s },
        { ctx: 'pengadaan-restoran', text: 'Cek tagihan pemasok: bandingkan pesanan, bukti terima barang, dan tagihan', re: /2\.925\.000/ },
      ];
      for (const dc9 of decisionCases9) {
        const sid9 = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
        await api.req('POST', `/api/demo/chat/sessions/${sid9}/context`, { context: dc9.ctx });
        const r9 = await api.req('POST', `/api/demo/chat/sessions/${sid9}/messages`, { text: dc9.text });
        const m9 = api.lastAssistant(r9.json);
        check(`pola keputusan [${dc9.ctx}]: temuan + Yang perlu Anda putuskan`,
          /Yang perlu Anda putuskan:/.test(m9?.text ?? '') && dc9.re.test(m9?.text ?? ''),
          m9?.text?.slice(0, 200));
      }

      // 9c. Regresi bug Salon: draf katering tak selesai -> Salon -> "jadwal hari ini apa aja?"
      const sidSalon9 = (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await api.req('POST', `/api/demo/chat/sessions/${sidSalon9}/context`, { context: 'reservasi-salon' });
      const rSalon9 = await api.req('POST', `/api/demo/chat/sessions/${sidSalon9}/messages`, { text: 'jadwal hari ini apa aja?' });
      const mSalon9 = api.lastAssistant(rSalon9.json);
      check('regresi salon: jadwal dijawab dari data salon (bentrok + jam kosong Rani/Dewi/Sinta)',
        /Maya Kusuma/.test(mSalon9?.text ?? '') && /Slot kosong terdekat/.test(mSalon9?.text ?? '')
        && /Rani/.test(mSalon9?.text ?? '') && /Dewi/.test(mSalon9?.text ?? '') && /Sinta/.test(mSalon9?.text ?? '')
        && /Yang perlu Anda putuskan:/.test(mSalon9?.text ?? ''),
        mSalon9?.text);
      check('regresi salon: tanpa klaim tidak tersedia & tanpa bocoran katering',
        !/tidak tersedia/i.test(mSalon9?.text ?? '') && !/Roti Bolognese|40\.000/.test(mSalon9?.text ?? ''),
        mSalon9?.text);
      check('regresi salon: tidak memakai kata "bentrok" (pakai "sudah terisi")',
        !/bentrok/i.test(mSalon9?.text ?? '') && /sudah terisi/i.test(mSalon9?.text ?? ''),
        mSalon9?.text);

      // 9d. Balasan AI yang bocor (mock) ditolak -> jatuh ke balasan deterministik salon
      const sidLeak9 = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      await k.req('POST', `/api/demo/chat/sessions/${sidLeak9}/messages`, { text: 'Buat menu Roti Bolognese' });
      await k.req('POST', `/api/demo/chat/sessions/${sidLeak9}/messages`, { text: 'Rp40.000' });
      await k.req('POST', `/api/demo/chat/sessions/${sidLeak9}/context`, { context: 'reservasi-salon' });
      mockMode = 'leak_salon';
      const rLeak9 = await k.req('POST', `/api/demo/chat/sessions/${sidLeak9}/messages`, { text: 'jadwal hari ini apa aja?' });
      mockMode = 'ok';
      const mLeak9 = k.lastAssistant(rLeak9.json);
      check('regresi salon AI bocor: ditolak, engine rule-based & teks deterministik',
        rLeak9.json?.engine === 'rule-based' && mLeak9?.aiReply !== true
        && /Maya Kusuma/.test(mLeak9?.text ?? '') && /Slot kosong terdekat/.test(mLeak9?.text ?? '')
        && /Yang perlu Anda putuskan:/.test(mLeak9?.text ?? ''),
        JSON.stringify({ engine: rLeak9.json?.engine, text: mLeak9?.text }));
      check('regresi salon AI bocor: nol Roti Bolognese & nol tidak tersedia di teks akhir',
        !/Roti Bolognese/i.test(mLeak9?.text ?? '') && !/tidak tersedia/i.test(mLeak9?.text ?? ''),
        mLeak9?.text);
    }

    section('10. ERP PR & GR/GD: tulis langsung ke tabel ERP sesi setelah persetujuan');
    {
      const newSession10 = async () => (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      const approve10 = (sid10, view10, decision10 = 'approve') => api.req('POST', `/api/demo/chat/sessions/${sid10}/approval`, { approvalId: view10?.pendingApproval?.id, decision: decision10 });
      const berasStock10 = (view10) => view10?.panels?.pr?.inventory?.find((r) => r.sku === 'SKU-BRS-25')?.stockQty;

      // 10a. Seed awal: 3 PR, 5 stok (3 menipis), 2 PO terbuka + 1 GR + 1 GD
      const sid10 = await newSession10();
      await api.req('POST', `/api/demo/chat/sessions/${sid10}/context`, { context: 'purchase-request' });
      const view10 = (await api.req('GET', `/api/demo/chat/sessions/${sid10}`)).json;
      check('erp seed: panels.pr 3 PR tercatat, 5 stok, 3 menipis, batas Rp15 jt',
        view10?.panels?.pr?.requests?.length === 3
        && view10?.panels?.pr?.inventory?.length === 5
        && view10?.panels?.pr?.lowStockCount === 3
        && view10?.panels?.pr?.budgetLimitIdr === 15000000,
        JSON.stringify({ pr: view10?.panels?.pr?.requests?.length, inv: view10?.panels?.pr?.inventory?.length, low: view10?.panels?.pr?.lowStockCount }));
      check('erp seed: panels.gr 2 PO terbuka, 1 GR, 1 GD, tanpa selisih',
        view10?.panels?.gr?.openPoCount === 2
        && view10?.panels?.gr?.grCount === 1
        && view10?.panels?.gr?.gdCount === 1
        && view10?.panels?.gr?.discrepancyCount === 0
        && view10?.panels?.gr?.rows?.length === 4,
        JSON.stringify(view10?.panels?.gr));
      check('erp seed: baris SQL PR/gudang sesi ini ada 3',
        sqlOf('SELECT pr_id FROM sandbox_purchase_requests WHERE session_id = ?', sid10).length === 3
        && sqlOf('SELECT sku FROM sandbox_erp_inventory WHERE session_id = ?', sid10).length === 5);

      // 10b. PR tunggal dalam batas -> kartu persetujuan -> baris baru PR-2026-044 + audit + artefak
      const rPr10 = await api.req('POST', `/api/demo/chat/sessions/${sid10}/messages`, { text: 'Buatkan PR Beras Pandan Wangi 20 sak untuk Outlet Sudirman' });
      check('pr tunggal: kartu erp-pr berisi Rp7.700.000 & Manajer Operasional',
        rPr10.json?.pendingApproval?.kind === 'erp-pr'
        && /7\.700\.000/.test(rPr10.json?.pendingApproval?.text ?? '')
        && /Manajer Operasional/.test(rPr10.json?.pendingApproval?.text ?? '')
        && rPr10.json?.pendingApproval?.approveLabel === 'Setujui & catat PR di ERP',
        JSON.stringify(rPr10.json?.pendingApproval));
      const msgPr10 = api.lastAssistant(rPr10.json);
      check('pr tunggal: trace cek_pr_erp dengan SQL sandbox_purchase_requests',
        (msgPr10?.trace ?? []).some((t) => t.tool === 'cek_pr_erp' && /sandbox_purchase_requests/.test(t.sql ?? '')),
        JSON.stringify(msgPr10?.trace?.map((t) => t.tool)));
      const apprPr10 = await approve10(sid10, rPr10.json);
      const row44 = apprPr10.json?.panels?.pr?.requests?.find((r) => r.prId === 'PR-2026-044');
      check('pr tunggal: approve mencatat PR-2026-044 isNew di panels.pr',
        apprPr10.json?.ok === true
        && apprPr10.json?.panels?.pr?.requests?.length === 4
        && row44?.isNew === true
        && row44?.status === 'Tercatat di ERP (Menunggu PO)'
        && row44?.estTotal === 7700000,
        JSON.stringify(row44));
      check('pr tunggal: audit log buat_pr_erp tercatat',
        (apprPr10.json?.auditLog ?? []).some((a) => a.tool === 'buat_pr_erp' && a.context === 'purchase-request'),
        JSON.stringify(apprPr10.json?.auditLog));
      const artMd10 = await api.req('GET', `/api/demo/chat/sessions/${sid10}/artifact?kind=pr`);
      check('pr tunggal: artefak pr .md terunduh memuat PR-2026-044',
        artMd10.status === 200 && /PR-2026-044/.test(artMd10.text ?? ''), `status=${artMd10.status}`);
      const artCsv10 = await api.req('GET', `/api/demo/chat/sessions/${sid10}/artifact?kind=pr&format=csv`);
      check('pr tunggal: artefak pr .csv terunduh memuat header + PR-2026-044',
        artCsv10.status === 200 && /^pr_id,/.test(artCsv10.text ?? '') && /PR-2026-044/.test(artCsv10.text ?? ''), `status=${artCsv10.status}`);

      // 10c. PR bernilai tinggi -> penjaga Direktur & Keuangan; ditolak tidak menulis
      const rHigh10 = await api.req('POST', `/api/demo/chat/sessions/${sid10}/messages`, { text: 'Buat PR Beras Pandan Wangi 50 sak' });
      check('pr tinggi: kartu menyebut Direktur & Keuangan untuk Rp19.250.000',
        rHigh10.json?.pendingApproval?.kind === 'erp-pr'
        && /19\.250\.000/.test(rHigh10.json?.pendingApproval?.text ?? '')
        && /Direktur & Keuangan/.test(rHigh10.json?.pendingApproval?.text ?? ''),
        JSON.stringify(rHigh10.json?.pendingApproval?.text));
      const rejHigh10 = await approve10(sid10, rHigh10.json, 'reject');
      check('pr tinggi: ditolak tidak menambah baris PR',
        rejHigh10.json?.panels?.pr?.requests?.length === 4);

      // 10d. PR gabungan stok menipis deterministik (sesi baru)
      const sidBulk10 = await newSession10();
      await api.req('POST', `/api/demo/chat/sessions/${sidBulk10}/context`, { context: 'purchase-request' });
      const rBulk10 = await api.req('POST', `/api/demo/chat/sessions/${sidBulk10}/messages`, { text: 'Buatkan PR untuk semua bahan yang stoknya menipis' });
      check('pr gabungan: draf 3 bahan total Rp8.274.000',
        rBulk10.json?.pendingApproval?.kind === 'erp-pr'
        && /8\.274\.000/.test(rBulk10.json?.pendingApproval?.text ?? '')
        && /Beras Pandan Wangi/.test(rBulk10.json?.pendingApproval?.text ?? '')
        && /Minyak Goreng/.test(rBulk10.json?.pendingApproval?.text ?? '')
        && /Ayam Fillet/.test(rBulk10.json?.pendingApproval?.text ?? ''),
        JSON.stringify(rBulk10.json?.pendingApproval?.text));
      const apprBulk10 = await approve10(sidBulk10, rBulk10.json);
      check('pr gabungan: approve mencatat 3 PR baru (total 6)',
        apprBulk10.json?.panels?.pr?.requests?.length === 6
        && apprBulk10.json?.panels?.pr?.requests?.filter((r) => r.isNew).length === 3,
        JSON.stringify(apprBulk10.json?.panels?.pr?.requests?.map((r) => r.prId)));

      // 10e. Cek stok menipis & daftar PR tanpa membuat kartu
      const sidInsp10 = await newSession10();
      await api.req('POST', `/api/demo/chat/sessions/${sidInsp10}/context`, { context: 'purchase-request' });
      const rLow10 = await api.req('POST', `/api/demo/chat/sessions/${sidInsp10}/messages`, { text: 'Stok apa saja yang menipis?' });
      const mLow10 = api.lastAssistant(rLow10.json);
      check('pr cek: stok menipis disebut tanpa kartu persetujuan',
        !rLow10.json?.pendingApproval && /Beras Pandan Wangi/.test(mLow10?.text ?? '') && /Minyak Goreng/.test(mLow10?.text ?? ''),
        mLow10?.text);
      const rList10 = await api.req('POST', `/api/demo/chat/sessions/${sidInsp10}/messages`, { text: 'Cek daftar PR sekarang' });
      check('pr cek: daftar PR memuat PR-2026-041',
        /PR-2026-041/.test(api.lastAssistant(rList10.json)?.text ?? ''));

      // 10f. GR sebagian: selisih -8 terlihat, stok beras 8 -> 100, PO diperbarui
      const sidGr10 = await newSession10();
      await api.req('POST', `/api/demo/chat/sessions/${sidGr10}/context`, { context: 'goods-receipt' });
      const rGr10 = await api.req('POST', `/api/demo/chat/sessions/${sidGr10}/messages`, { text: 'Barang PO-2026-118 datang 92 sak dari 100 sak, catat terima barang' });
      check('gr sebagian: kartu erp-gr menandai selisih kurang 8 sak',
        rGr10.json?.pendingApproval?.kind === 'erp-gr'
        && /kurang 8 sak/i.test(rGr10.json?.pendingApproval?.text ?? '')
        && /92 sak/.test(rGr10.json?.pendingApproval?.text ?? ''),
        JSON.stringify(rGr10.json?.pendingApproval?.text));
      const apprGr10 = await approve10(sidGr10, rGr10.json);
      const grRow10 = apprGr10.json?.panels?.gr?.rows?.find((r) => r.docId === 'GR-2026-082');
      const po118After10 = apprGr10.json?.panels?.gr?.rows?.find((r) => r.docId === 'PO-2026-118');
      check('gr sebagian: GR-2026-082 isNew dan PO-2026-118 jadi 92/100 sebagian',
        apprGr10.json?.ok === true
        && grRow10?.isNew === true && grRow10?.docType === 'GR'
        && po118After10?.receivedQty === 92 && /Diterima sebagian \(92\/100\)/.test(po118After10?.status ?? ''),
        JSON.stringify({ gr: grRow10, po: po118After10 }));
      check('gr sebagian: stok SKU-BRS-25 di panels.pr naik 8 -> 100',
        berasStock10(apprGr10.json) === 100, `stock=${berasStock10(apprGr10.json)}`);
      check('gr sebagian: audit catat_gr_erp + artefak gr md/csv memuat GR-2026-082',
        (apprGr10.json?.auditLog ?? []).some((a) => a.tool === 'catat_gr_erp'));
      const artGrMd10 = await api.req('GET', `/api/demo/chat/sessions/${sidGr10}/artifact?kind=gr`);
      const artGrCsv10 = await api.req('GET', `/api/demo/chat/sessions/${sidGr10}/artifact?kind=gr&format=csv`);
      check('gr sebagian: artefak gr .md & .csv terunduh',
        artGrMd10.status === 200 && /GR-2026-082/.test(artGrMd10.text ?? '')
        && artGrCsv10.status === 200 && /^doc_id,/.test(artGrCsv10.text ?? '') && /GR-2026-082/.test(artGrCsv10.text ?? ''),
        `md=${artGrMd10.status} csv=${artGrCsv10.status}`);

      // 10g. GD kirim ke outlet: GD-2026-053 dan stok turun 10
      const rGd10 = await api.req('POST', `/api/demo/chat/sessions/${sidGr10}/messages`, { text: 'Catat kirim 10 sak beras ke Outlet Bintaro' });
      check('gd: kartu erp-gd siap untuk kirim 10 sak ke Outlet Bintaro',
        rGd10.json?.pendingApproval?.kind === 'erp-gd'
        && /10 sak/.test(rGd10.json?.pendingApproval?.text ?? '')
        && /Bintaro/.test(rGd10.json?.pendingApproval?.text ?? ''),
        JSON.stringify(rGd10.json?.pendingApproval));
      const apprGd10 = await approve10(sidGr10, rGd10.json);
      const gdRow10 = apprGd10.json?.panels?.gr?.rows?.find((r) => r.docId === 'GD-2026-053');
      check('gd: GD-2026-053 isNew dan stok beras turun ke 90',
        gdRow10?.isNew === true && gdRow10?.status === 'Terkirim ke outlet'
        && berasStock10(apprGd10.json) === 90,
        JSON.stringify({ gd: gdRow10, stock: berasStock10(apprGd10.json) }));

      // 10h. GD melebihi stok ditahan aman tanpa mengubah stok/GR
      const rGdBlock10 = await api.req('POST', `/api/demo/chat/sessions/${sidGr10}/messages`, { text: 'Catat kirim 999 sak beras ke Outlet Bintaro' });
      const mGdBlock10 = api.lastAssistant(rGdBlock10.json);
      check('gd berlebihan: ditahan, tanpa kartu, stok tetap 90',
        !rGdBlock10.json?.pendingApproval
        && /ditahan/i.test(mGdBlock10?.text ?? '')
        && berasStock10(rGdBlock10.json) === 90
        && rGdBlock10.json?.panels?.gr?.gdCount === 2,
        mGdBlock10?.text);

      // 10i. GR penuh PO-2026-120: stok minyak 6 -> 31
      const rFull10 = await api.req('POST', `/api/demo/chat/sessions/${sidGr10}/messages`, { text: 'Catat terima penuh PO-2026-120' });
      check('gr penuh: kartu erp-gr untuk PO-2026-120',
        rFull10.json?.pendingApproval?.kind === 'erp-gr' && /25 jerigen/.test(rFull10.json?.pendingApproval?.text ?? ''),
        JSON.stringify(rFull10.json?.pendingApproval?.text));
      const apprFull10 = await approve10(sidGr10, rFull10.json);
      const minyakStock10 = apprFull10.json?.panels?.pr?.inventory?.find((r) => r.sku === 'SKU-MYK-18')?.stockQty;
      check('gr penuh: stok Minyak Goreng naik 6 -> 31 dan PO-2026-120 diterima penuh',
        minyakStock10 === 31
        && apprFull10.json?.panels?.gr?.rows?.find((r) => r.docId === 'PO-2026-120')?.status === 'Diterima penuh',
        `stock=${minyakStock10}`);

      // 10j. Isolasi sesi: sesi baru tidak melihat PR/GR sesi lain
      const sidIso10 = await newSession10();
      const viewIso10 = (await api.req('GET', `/api/demo/chat/sessions/${sidIso10}`)).json;
      check('isolasi erp: sesi baru tetap 3 PR, stok beras 8, tanpa GR-2026-082',
        viewIso10?.panels?.pr?.requests?.length === 3
        && berasStock10(viewIso10) === 8
        && !(viewIso10?.panels?.gr?.rows ?? []).some((r) => r.docId === 'GR-2026-082')
        && !(viewIso10?.panels?.gr?.rows ?? []).some((r) => r.docId === 'GD-2026-053'),
        JSON.stringify({ pr: viewIso10?.panels?.pr?.requests?.length, stock: berasStock10(viewIso10) }));
      check('isolasi erp: SQL sesi lain tidak punya baris GR-2026-082',
        sqlOf("SELECT doc_id FROM sandbox_goods_receipts WHERE session_id = ? AND doc_id = 'GR-2026-082'", sidIso10).length === 0
        && sqlOf("SELECT doc_id FROM sandbox_goods_receipts WHERE session_id = ? AND doc_id = 'GR-2026-082'", sidGr10).length === 1);
    }

    section('11. ERP Suite lanjutan: WO, POS, Anggaran, Aset Tetap (tulis setelah persetujuan)');
    {
      const newSession11 = async () => (await api.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
      const approve11 = (sid11, view11, decision11 = 'approve') => api.req('POST', `/api/demo/chat/sessions/${sid11}/approval`, { approvalId: view11?.pendingApproval?.id, decision: decision11 });
      const stockOf11 = (view11, sku11) => view11?.panels?.pr?.inventory?.find((r) => r.sku === sku11)?.stockQty;

      // 11a. Seed awal keempat modul + tabel SQL ada
      const sid11 = await newSession11();
      const view11 = (await api.req('GET', `/api/demo/chat/sessions/${sid11}`)).json;
      check('erp suite seed: panels.production 3 WO (031 selesai, 032 menunggu bahan, 033 terjadwal)',
        view11?.panels?.production?.rows?.length === 3
        && view11.panels.production.rows.map((r) => r.woId).join(',') === 'WO-2026-031,WO-2026-032,WO-2026-033'
        && view11.panels.production.rows[0]?.status === 'Selesai diproduksi'
        && view11.panels.production.rows[1]?.status === 'Menunggu bahan'
        && view11.panels.production.rows[2]?.status === 'Terjadwal'
        && view11.panels.production.rows[2]?.requiredLabel === '2 sak',
        JSON.stringify(view11?.panels?.production));
      check('erp suite seed: panels.sales 4 shift, total POS Rp77.050.000, 2 selisih',
        view11?.panels?.sales?.rows?.length === 4
        && view11.panels.sales.totalPosIdr === 77050000
        && view11.panels.sales.selisihCount === 2
        && view11.panels.sales.rows[0]?.varianceIdr === -480000
        && view11.panels.sales.rows[0]?.voidCount === 9,
        JSON.stringify(view11?.panels?.sales));
      check('erp suite seed: panels.budget 4 pos (BDG-01 hampir_habis 93%, BDG-02 melebihi 112,5%)',
        view11?.panels?.budget?.rows?.length === 4
        && view11.panels.budget.rows[0]?.status === 'hampir_habis' && view11.panels.budget.rows[0]?.utilizationPct === 93
        && view11.panels.budget.rows[1]?.status === 'melebihi' && view11.panels.budget.rows[1]?.utilizationPct === 112.5
        && view11.panels.budget.rows[2]?.status === 'aman' && view11.panels.budget.rows[3]?.status === 'aman',
        JSON.stringify(view11?.panels?.budget?.rows?.map((r) => `${r.budgetId}:${r.status}:${r.utilizationPct}`)));
      check('erp suite seed: panels.assets 4 aset, 2 perlu servis, penyusutan belum posting Rp4.000.000',
        view11?.panels?.assets?.rows?.length === 4
        && view11.panels.assets.serviceCount === 2
        && view11.panels.assets.unpostedCount === 4
        && view11.panels.assets.totalMonthlyDeprIdr === 4000000
        && view11.panels.assets.rows[0]?.bookValueIdr === 37500000,
        JSON.stringify(view11?.panels?.assets));
      const suiteTables11 = sqlOf("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('sandbox_production_orders','sandbox_sales_daily','sandbox_budgets','sandbox_fixed_assets')").map((r) => r.name);
      check('erp suite seed: 4 tabel SQL baru ada',
        ['sandbox_production_orders', 'sandbox_sales_daily', 'sandbox_budgets', 'sandbox_fixed_assets'].every((t) => suiteTables11.includes(t)),
        suiteTables11.join(','));
      check('erp suite seed: SQL sesi ini 3 WO, 4 shift, 4 anggaran, 4 aset',
        sqlOf('SELECT wo_id FROM sandbox_production_orders WHERE session_id = ?', sid11).length === 3
        && sqlOf('SELECT shift_id FROM sandbox_sales_daily WHERE session_id = ?', sid11).length === 4
        && sqlOf('SELECT budget_id FROM sandbox_budgets WHERE session_id = ?', sid11).length === 4
        && sqlOf('SELECT asset_id FROM sandbox_fixed_assets WHERE session_id = ?', sid11).length === 4);

      // 11b. WO baru 150 porsi Nasi Liwet: kartu -> approve -> WO-2026-034 + stok beras 8 -> 5
      await api.req('POST', `/api/demo/chat/sessions/${sid11}/context`, { context: 'production-order' });
      const rWo11 = await api.req('POST', `/api/demo/chat/sessions/${sid11}/messages`, { text: 'Buat perintah produksi 150 porsi Nasi Liwet untuk Dapur Pusat' });
      const mWo11 = api.lastAssistant(rWo11.json);
      check('wo baru: kartu erp-wo menyebut butuh 3 sak, stok 8 -> 5, HPP Rp1.725.000',
        rWo11.json?.pendingApproval?.kind === 'erp-wo'
        && /3 sak/.test(rWo11.json?.pendingApproval?.text ?? '')
        && /8 sak/.test(mWo11?.text ?? '') && /5 sak/.test(mWo11?.text ?? '')
        && /1\.155\.000|1\.725\.000/.test(rWo11.json?.pendingApproval?.text ?? ''),
        JSON.stringify({ pending: rWo11.json?.pendingApproval?.text, text: mWo11?.text }));
      check('wo baru: trace cek_perintah_produksi dengan SQL sandbox_production_orders',
        (mWo11?.trace ?? []).some((t) => t.tool === 'cek_perintah_produksi' && /sandbox_production_orders/.test(t.sql ?? '')),
        JSON.stringify(mWo11?.trace?.map((t) => t.tool)));
      const apprWo11 = await approve11(sid11, rWo11.json);
      const wo34 = apprWo11.json?.panels?.production?.rows?.find((r) => r.woId === 'WO-2026-034');
      check('wo baru: approve mencatat WO-2026-034 isNew status Tercatat & bahan dipotong',
        apprWo11.json?.ok === true && wo34?.isNew === true && wo34?.status === 'Tercatat & bahan dipotong'
        && wo34?.productName === 'Nasi Liwet Siap Saji' && wo34?.targetQty === 150,
        JSON.stringify(wo34));
      check('wo baru: stok SKU-BRS-25 di panels.pr turun 8 -> 5',
        stockOf11(apprWo11.json, 'SKU-BRS-25') === 5, `stock=${stockOf11(apprWo11.json, 'SKU-BRS-25')}`);
      check('wo baru: audit buat_wo_produksi + SQL WO-034 & stok 5',
        (apprWo11.json?.auditLog ?? []).some((a) => a.tool === 'buat_wo_produksi' && a.context === 'production-order')
        && sqlOf("SELECT wo_id FROM sandbox_production_orders WHERE session_id = ? AND wo_id = 'WO-2026-034'", sid11).length === 1
        && sqlOf("SELECT stock_qty FROM sandbox_erp_inventory WHERE session_id = ? AND sku = 'SKU-BRS-25'", sid11)[0]?.stock_qty === 5);
      const artWoMd11 = await api.req('GET', `/api/demo/chat/sessions/${sid11}/artifact?kind=wo`);
      const artWoCsv11 = await api.req('GET', `/api/demo/chat/sessions/${sid11}/artifact?kind=wo&format=csv`);
      check('wo baru: artefak wo .md & .csv terunduh memuat WO-2026-034',
        artWoMd11.status === 200 && /WO-2026-034/.test(artWoMd11.text ?? '')
        && artWoCsv11.status === 200 && /^wo_id,/.test(artWoCsv11.text ?? '') && /WO-2026-034/.test(artWoCsv11.text ?? ''),
        `md=${artWoMd11.status} csv=${artWoCsv11.status}`);

      // 11c. WO ayam melebihi stok ditahan: tanpa kartu, stok tetap, saran PR
      const sidWoBlock11 = await newSession11();
      await api.req('POST', `/api/demo/chat/sessions/${sidWoBlock11}/context`, { context: 'production-order' });
      const rWoBlock11 = await api.req('POST', `/api/demo/chat/sessions/${sidWoBlock11}/messages`, { text: 'Buat perintah produksi 40 kg Ayam Ungkep untuk Dapur Pusat' });
      const mWoBlock11 = api.lastAssistant(rWoBlock11.json);
      check('wo kurang bahan: ditahan tanpa kartu persetujuan',
        !rWoBlock11.json?.pendingApproval && /ditahan/i.test(mWoBlock11?.text ?? ''), mWoBlock11?.text);
      check('wo kurang bahan: menyebut tersedia 14 kg, butuh 40 kg, kurang 26 kg',
        /tersedia 14 kg/.test(mWoBlock11?.text ?? '') && /butuh 40 kg/.test(mWoBlock11?.text ?? '') && /kurang 26 kg/.test(mWoBlock11?.text ?? ''),
        mWoBlock11?.text);
      check('wo kurang bahan: menyarankan PR di Permintaan Beli (PR) dan tidak ada WO baru',
        /Permintaan Beli \(PR\)/.test(mWoBlock11?.text ?? '')
        && rWoBlock11.json?.panels?.production?.rows?.length === 3
        && stockOf11(rWoBlock11.json, 'SKU-AYM-01') === 14,
        mWoBlock11?.text);

      // 11d. Catat selesai WO-2026-033: update status + potong 2 sak (8 -> 6)
      const sidWoDone11 = await newSession11();
      await api.req('POST', `/api/demo/chat/sessions/${sidWoDone11}/context`, { context: 'production-order' });
      const rWoDone11 = await api.req('POST', `/api/demo/chat/sessions/${sidWoDone11}/messages`, { text: 'Catat hasil produksi WO-2026-033 selesai' });
      check('wo selesai: kartu erp-wo untuk WO-2026-033 potong 2 sak',
        rWoDone11.json?.pendingApproval?.kind === 'erp-wo'
        && /WO-2026-033/.test(rWoDone11.json?.pendingApproval?.text ?? '')
        && /2 sak/.test(rWoDone11.json?.pendingApproval?.text ?? ''),
        JSON.stringify(rWoDone11.json?.pendingApproval?.text));
      const apprWoDone11 = await approve11(sidWoDone11, rWoDone11.json);
      const wo33After11 = apprWoDone11.json?.panels?.production?.rows?.find((r) => r.woId === 'WO-2026-033');
      check('wo selesai: WO-2026-033 jadi Selesai diproduksi dan stok beras 8 -> 6',
        wo33After11?.status === 'Selesai diproduksi' && wo33After11?.isNew === true
        && stockOf11(apprWoDone11.json, 'SKU-BRS-25') === 6,
        JSON.stringify({ wo33: wo33After11, stock: stockOf11(apprWoDone11.json, 'SKU-BRS-25') }));

      // 11e. POS: audit semua cabang tahan Sudirman, lalu tutup shift Kemang yang cocok
      const sidSales11 = await newSession11();
      await api.req('POST', `/api/demo/chat/sessions/${sidSales11}/context`, { context: 'sales-pos' });
      const rSales11 = await api.req('POST', `/api/demo/chat/sessions/${sidSales11}/messages`, { text: 'Cek selisih penjualan & kasir semua cabang' });
      const mSales11 = api.lastAssistant(rSales11.json);
      check('pos audit: kartu erp-sales, teks memuat total Rp77.050.000, selisih -Rp480.000 & 9 void',
        rSales11.json?.pendingApproval?.kind === 'erp-sales'
        && /77\.050\.000/.test(mSales11?.text ?? '')
        && /-Rp480\.000/.test(mSales11?.text ?? '')
        && /9 void/.test(mSales11?.text ?? '')
        && /-Rp150\.000/.test(mSales11?.text ?? ''),
        JSON.stringify({ pending: rSales11.json?.pendingApproval?.kind, text: mSales11?.text }));
      check('pos audit: trace cek_shift_pos dengan SQL sandbox_sales_daily',
        (mSales11?.trace ?? []).some((t) => t.tool === 'cek_shift_pos' && /sandbox_sales_daily/.test(t.sql ?? '')),
        JSON.stringify(mSales11?.trace?.map((t) => t.tool)));
      const apprSales11 = await approve11(sidSales11, rSales11.json);
      const shf201 = apprSales11.json?.panels?.sales?.rows?.find((r) => r.shiftId === 'SHF-2026-201');
      check('pos tahan: SHF-2026-201 jadi ditahan_cek_kasir reconciled=true',
        apprSales11.json?.ok === true && shf201?.status === 'ditahan_cek_kasir' && shf201?.reconciled === true,
        JSON.stringify(shf201));
      check('pos tahan: audit rekonsiliasi_pos + SQL shift 201 reconciled',
        (apprSales11.json?.auditLog ?? []).some((a) => a.tool === 'rekonsiliasi_pos' && a.context === 'sales-pos')
        && sqlOf("SELECT status, reconciled FROM sandbox_sales_daily WHERE session_id = ? AND shift_id = 'SHF-2026-201'", sidSales11)[0]?.reconciled === 1);
      const artSalesMd11 = await api.req('GET', `/api/demo/chat/sessions/${sidSales11}/artifact?kind=sales`);
      const artSalesCsv11 = await api.req('GET', `/api/demo/chat/sessions/${sidSales11}/artifact?kind=sales&format=csv`);
      check('pos tahan: artefak sales .md & .csv terunduh memuat SHF-2026-201',
        artSalesMd11.status === 200 && /SHF-2026-201/.test(artSalesMd11.text ?? '')
        && artSalesCsv11.status === 200 && /^shift_id,/.test(artSalesCsv11.text ?? '') && /SHF-2026-201/.test(artSalesCsv11.text ?? ''),
        `md=${artSalesMd11.status} csv=${artSalesCsv11.status}`);
      const rClose11 = await api.req('POST', `/api/demo/chat/sessions/${sidSales11}/messages`, { text: 'Tutup shift Outlet Kemang SHF-2026-202' });
      check('pos tutup: kartu erp-sales untuk SHF-2026-202 yang cocok',
        rClose11.json?.pendingApproval?.kind === 'erp-sales' && /SHF-2026-202/.test(rClose11.json?.pendingApproval?.text ?? ''),
        JSON.stringify(rClose11.json?.pendingApproval?.text));
      const apprClose11 = await approve11(sidSales11, rClose11.json);
      const shf202 = apprClose11.json?.panels?.sales?.rows?.find((r) => r.shiftId === 'SHF-2026-202');
      check('pos tutup: SHF-2026-202 jadi tutup_shift reconciled=true',
        shf202?.status === 'tutup_shift' && shf202?.reconciled === true, JSON.stringify(shf202));

      // 11f. Anggaran: peringatan, geser Rp5 jt berhasil, geser berlebih ditolak, relokasi alternatif
      const sidBudget11 = await newSession11();
      await api.req('POST', `/api/demo/chat/sessions/${sidBudget11}/context`, { context: 'budget-control' });
      const rBudgetAlerts11 = await api.req('POST', `/api/demo/chat/sessions/${sidBudget11}/messages`, { text: 'Pos anggaran mana yang hampir habis atau melebihi batas?' });
      const mBudgetAlerts11 = api.lastAssistant(rBudgetAlerts11.json);
      check('anggaran peringatan: tanpa kartu, menyebut BDG-01 93% & BDG-02 112,5%',
        !rBudgetAlerts11.json?.pendingApproval
        && /BDG-01/.test(mBudgetAlerts11?.text ?? '') && /93,0%|93%/.test(mBudgetAlerts11?.text ?? '')
        && /BDG-02/.test(mBudgetAlerts11?.text ?? '') && /112,5%/.test(mBudgetAlerts11?.text ?? ''),
        mBudgetAlerts11?.text);
      const rBudget11 = await api.req('POST', `/api/demo/chat/sessions/${sidBudget11}/messages`, { text: 'Geser anggaran Rp5.000.000 dari Promosi & Iklan ke Pemeliharaan & Servis Dapur' });
      check('anggaran geser: kartu erp-budget menyebut Rp25.000.000 -> Rp20.000.000 dan Rp12.000.000 -> Rp17.000.000',
        rBudget11.json?.pendingApproval?.kind === 'erp-budget'
        && /25\.000\.000/.test(rBudget11.json?.pendingApproval?.text ?? '')
        && /20\.000\.000/.test(rBudget11.json?.pendingApproval?.text ?? '')
        && /12\.000\.000/.test(rBudget11.json?.pendingApproval?.text ?? '')
        && /17\.000\.000/.test(rBudget11.json?.pendingApproval?.text ?? '')
        && /79,4%/.test(rBudget11.json?.pendingApproval?.text ?? ''),
        JSON.stringify(rBudget11.json?.pendingApproval?.text));
      const apprBudget11 = await approve11(sidBudget11, rBudget11.json);
      const bdg02After11 = apprBudget11.json?.panels?.budget?.rows?.find((r) => r.budgetId === 'BDG-02');
      const bdg03After11 = apprBudget11.json?.panels?.budget?.rows?.find((r) => r.budgetId === 'BDG-03');
      check('anggaran geser: BDG-03 jadi Rp20.000.000 dan BDG-02 Rp17.000.000 status aman 79,4%',
        bdg03After11?.allocatedIdr === 20000000
        && bdg02After11?.allocatedIdr === 17000000 && bdg02After11?.status === 'aman' && bdg02After11?.utilizationPct === 79.4,
        JSON.stringify({ bdg02: bdg02After11, bdg03: bdg03After11 }));
      check('anggaran geser: audit relokasi_anggaran + SQL alokasi BDG-02/BDG-03',
        (apprBudget11.json?.auditLog ?? []).some((a) => a.tool === 'relokasi_anggaran' && a.context === 'budget-control')
        && sqlOf("SELECT allocated_idr FROM sandbox_budgets WHERE session_id = ? AND budget_id = 'BDG-02'", sidBudget11)[0]?.allocated_idr === 17000000
        && sqlOf("SELECT allocated_idr FROM sandbox_budgets WHERE session_id = ? AND budget_id = 'BDG-03'", sidBudget11)[0]?.allocated_idr === 20000000);
      const artBudgetMd11 = await api.req('GET', `/api/demo/chat/sessions/${sidBudget11}/artifact?kind=budget`);
      const artBudgetCsv11 = await api.req('GET', `/api/demo/chat/sessions/${sidBudget11}/artifact?kind=budget&format=csv`);
      check('anggaran geser: artefak budget .md & .csv terunduh memuat BDG-02',
        artBudgetMd11.status === 200 && /BDG-02/.test(artBudgetMd11.text ?? '')
        && artBudgetCsv11.status === 200 && /^budget_id,/.test(artBudgetCsv11.text ?? '') && /BDG-02/.test(artBudgetCsv11.text ?? ''),
        `md=${artBudgetMd11.status} csv=${artBudgetCsv11.status}`);

      const sidBudgetBlock11 = await newSession11();
      await api.req('POST', `/api/demo/chat/sessions/${sidBudgetBlock11}/context`, { context: 'budget-control' });
      const rBudgetBlock11 = await api.req('POST', `/api/demo/chat/sessions/${sidBudgetBlock11}/messages`, { text: 'Geser anggaran Rp20.000.000 dari Promosi & Iklan ke Pemeliharaan & Servis Dapur' });
      const mBudgetBlock11 = api.lastAssistant(rBudgetBlock11.json);
      check('anggaran geser berlebih: ditolak tanpa kartu, sisa disebut Rp14.000.000',
        !rBudgetBlock11.json?.pendingApproval
        && /ditolak/i.test(mBudgetBlock11?.text ?? '') && /14\.000\.000/.test(mBudgetBlock11?.text ?? ''),
        mBudgetBlock11?.text);
      check('anggaran geser berlebih: alokasi tidak berubah (BDG-03 tetap Rp25.000.000)',
        rBudgetBlock11.json?.panels?.budget?.rows?.find((r) => r.budgetId === 'BDG-03')?.allocatedIdr === 25000000);

      const sidBudgetAlt11 = await newSession11();
      await api.req('POST', `/api/demo/chat/sessions/${sidBudgetAlt11}/context`, { context: 'budget-control' });
      const rBudgetAlt11 = await api.req('POST', `/api/demo/chat/sessions/${sidBudgetAlt11}/messages`, { text: 'Relokasi Rp6.000.000 dari Pemasaran ke Bahan Baku Utama' });
      check('anggaran relokasi alternatif: kartu erp-budget BDG-01 naik Rp80.000.000 -> Rp86.000.000',
        rBudgetAlt11.json?.pendingApproval?.kind === 'erp-budget'
        && /80\.000\.000/.test(rBudgetAlt11.json?.pendingApproval?.text ?? '')
        && /86\.000\.000/.test(rBudgetAlt11.json?.pendingApproval?.text ?? ''),
        JSON.stringify(rBudgetAlt11.json?.pendingApproval?.text));

      // 11g. Aset: servis, posting penyusutan Mei 2026, lalu idempotensi
      const sidAsset11 = await newSession11();
      await api.req('POST', `/api/demo/chat/sessions/${sidAsset11}/context`, { context: 'fixed-assets' });
      const rService11 = await api.req('POST', `/api/demo/chat/sessions/${sidAsset11}/messages`, { text: 'Aset mana yang perlu servis?' });
      const mService11 = api.lastAssistant(rService11.json);
      check('aset servis: menyebut AST-002 dan AST-004 tanpa kartu posting',
        /AST-002/.test(mService11?.text ?? '') && /AST-004/.test(mService11?.text ?? '') && !rService11.json?.pendingApproval,
        mService11?.text);
      const rDepr11 = await api.req('POST', `/api/demo/chat/sessions/${sidAsset11}/messages`, { text: 'Hitung & siapkan jurnal penyusutan aset bulan Mei 2026' });
      check('aset penyusutan: kartu erp-asset-depr total Rp4.000.000 debit/kredit',
        rDepr11.json?.pendingApproval?.kind === 'erp-asset-depr'
        && /4\.000\.000/.test(rDepr11.json?.pendingApproval?.text ?? '')
        && /Debit: Beban Penyusutan Aset/.test(rDepr11.json?.pendingApproval?.text ?? '')
        && /Kredit: Akumulasi Penyusutan/.test(rDepr11.json?.pendingApproval?.text ?? ''),
        JSON.stringify(rDepr11.json?.pendingApproval?.text));
      const apprDepr11 = await approve11(sidAsset11, rDepr11.json);
      const assetBook11 = Object.fromEntries((apprDepr11.json?.panels?.assets?.rows ?? []).map((r) => [r.assetId, r.bookValueIdr]));
      check('aset penyusutan: semua deprPosted=true dan nilai buku turun persis (AST-001 Rp36.000.000)',
        apprDepr11.json?.ok === true
        && (apprDepr11.json?.panels?.assets?.rows ?? []).every((r) => r.deprPosted === true)
        && assetBook11['AST-001'] === 36000000 && assetBook11['AST-002'] === 17000000
        && assetBook11['AST-003'] === 31000000 && assetBook11['AST-004'] === 5500000,
        JSON.stringify(assetBook11));
      check('aset penyusutan: audit jurnal_penyusutan_aset + SQL AST-001 posted nilai buku 36jt',
        (apprDepr11.json?.auditLog ?? []).some((a) => a.tool === 'jurnal_penyusutan_aset' && a.context === 'fixed-assets')
        && sqlOf("SELECT depr_posted, book_value_idr FROM sandbox_fixed_assets WHERE session_id = ? AND asset_id = 'AST-001'", sidAsset11)[0]?.book_value_idr === 36000000);
      const artAssetMd11 = await api.req('GET', `/api/demo/chat/sessions/${sidAsset11}/artifact?kind=asset`);
      const artAssetCsv11 = await api.req('GET', `/api/demo/chat/sessions/${sidAsset11}/artifact?kind=asset&format=csv`);
      check('aset penyusutan: artefak asset .md & .csv terunduh memuat AST-001',
        artAssetMd11.status === 200 && /AST-001/.test(artAssetMd11.text ?? '')
        && artAssetCsv11.status === 200 && /^asset_id,/.test(artAssetCsv11.text ?? '') && /AST-001/.test(artAssetCsv11.text ?? ''),
        `md=${artAssetMd11.status} csv=${artAssetCsv11.status}`);
      const rDeprAgain11 = await api.req('POST', `/api/demo/chat/sessions/${sidAsset11}/messages`, { text: 'Hitung & siapkan jurnal penyusutan aset bulan Mei 2026' });
      const mDeprAgain11 = api.lastAssistant(rDeprAgain11.json);
      check('aset penyusutan ganda: ditolak idempoten tanpa kartu, sudah diposting Mei 2026',
        !rDeprAgain11.json?.pendingApproval
        && /sudah diposting/i.test(mDeprAgain11?.text ?? '') && /Mei 2026/.test(mDeprAgain11?.text ?? ''),
        mDeprAgain11?.text);
      check('aset penyusutan ganda: nilai buku AST-001 tetap Rp36.000.000',
        rDeprAgain11.json?.panels?.assets?.rows?.find((r) => r.assetId === 'AST-001')?.bookValueIdr === 36000000);

      // 11h. Kuon 1 exploratory grounded pada 4 konteks baru
      mockMode = 'ok';
      const kuonSuite11 = [
        { ctx: 'production-order', sqlRe: /sandbox_production_orders/, textRe: /WO-2026-033/ },
        { ctx: 'sales-pos', sqlRe: /sandbox_sales_daily/, textRe: /77\.050\.000/ },
        { ctx: 'budget-control', sqlRe: /sandbox_budgets/, textRe: /112,5%/ },
        { ctx: 'fixed-assets', sqlRe: /sandbox_fixed_assets/, textRe: /Rp4\.000\.000/ },
      ];
      for (const tc11 of kuonSuite11) {
        const sidK11 = (await k.req('POST', '/api/demo/chat/sessions', { lang: 'id' })).json.sessionId;
        await k.req('POST', `/api/demo/chat/sessions/${sidK11}/context`, { context: tc11.ctx });
        const rK11 = await k.req('POST', `/api/demo/chat/sessions/${sidK11}/messages`, { text: 'halo, poin penting apa di sini?' });
        const mK11 = k.lastAssistant(rK11.json);
        check(`kuon suite ${tc11.ctx}: aiReply + trace context_db SQL modul`, 
          rK11.json?.engine === 'kuon-1' && mK11?.aiReply === true
          && (mK11?.trace ?? []).some((t) => t.tool === 'context_db' && tc11.sqlRe.test(t.sql ?? ''))
          && tc11.textRe.test(mK11?.text ?? ''),
          JSON.stringify({ engine: rK11.json?.engine, ai: mK11?.aiReply, text: mK11?.text, trace: mK11?.trace?.map((t) => t.tool) }));
      }

      // 11i. Isolasi sesi keempat tabel + reset mengembalikan seed
      const sidIso11 = await newSession11();
      const viewIso11 = (await api.req('GET', `/api/demo/chat/sessions/${sidIso11}`)).json;
      check('isolasi suite: sesi baru 3 WO, stok beras 8, SHF-201 selisih belum reconciled',
        viewIso11?.panels?.production?.rows?.length === 3
        && stockOf11(viewIso11, 'SKU-BRS-25') === 8
        && viewIso11?.panels?.sales?.rows?.find((r) => r.shiftId === 'SHF-2026-201')?.status === 'selisih'
        && viewIso11?.panels?.sales?.rows?.find((r) => r.shiftId === 'SHF-2026-201')?.reconciled === false,
        JSON.stringify({ wo: viewIso11?.panels?.production?.rows?.length, stock: stockOf11(viewIso11, 'SKU-BRS-25') }));
      check('isolasi suite: sesi baru BDG-03 Rp25.000.000 dan AST-001 Rp37.500.000 belum posting',
        viewIso11?.panels?.budget?.rows?.find((r) => r.budgetId === 'BDG-03')?.allocatedIdr === 25000000
        && viewIso11?.panels?.assets?.rows?.find((r) => r.assetId === 'AST-001')?.bookValueIdr === 37500000
        && viewIso11?.panels?.assets?.rows?.find((r) => r.assetId === 'AST-001')?.deprPosted === false);
      check('isolasi suite: SQL sesi lain tidak punya WO-2026-034',
        sqlOf("SELECT wo_id FROM sandbox_production_orders WHERE session_id = ? AND wo_id = 'WO-2026-034'", sidIso11).length === 0
        && sqlOf("SELECT wo_id FROM sandbox_production_orders WHERE session_id = ? AND wo_id = 'WO-2026-034'", sid11).length === 1);
      const resetAsset11 = await api.req('POST', `/api/demo/chat/sessions/${sidAsset11}/reset`, {});
      check('reset suite: aset sesi yang direset kembali belum posting Rp37.500.000',
        resetAsset11.json?.panels?.assets?.rows?.find((r) => r.assetId === 'AST-001')?.bookValueIdr === 37500000
        && resetAsset11.json?.panels?.assets?.rows?.find((r) => r.assetId === 'AST-001')?.deprPosted === false
        && resetAsset11.json?.panels?.production?.rows?.length === 3);
    }
  } finally {
    mockServer.closeAllConnections?.();
    await new Promise((r) => mockServer.close(r));
  }

  console.log(`\n== Ringkasan: ${pass} PASS, ${fail} FAIL`);
  if (failures.length) console.log(`Gagal: ${failures.join(' | ')}`);
  process.exit(fail > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Test gagal total:', err);
  process.exit(1);
});
