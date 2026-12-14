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
        "export { generateGroundedReply, isKuonConfigured, numericGuardOk } from './worker/caseByCase/kuonResponder.ts';",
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
  const { CaseByCaseDemo, SandboxDB, ChatSessions, buildSandboxSeed, generateGroundedReply, isKuonConfigured, numericGuardOk } = W;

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
  }

  section('3. Kuon 1 grounded responder (mock HTTP lokal)');
  let mockMode = 'ok';
  const mockServer = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    let payload = {};
    try { payload = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { /* kosong */ }
    if (mockMode === 'slow') {
      await sleep(2000);
      if (res.destroyed) return;
    }
    if (mockMode === 'error') {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { code: 'waking_up', message: 'Kuon 1 waking up' } }));
      return;
    }
    const promptText = (payload.messages ?? []).map((m) => m.content ?? '').join('\n');
    const userLine = ((payload.messages ?? [])[1]?.content ?? '').split('\n')[0] ?? '';
    let content;
    if (mockMode === 'hallucinate') {
      content = 'Pesanan #842 totalnya Rp999999999, sudah pasti beres.';
    } else if (userLine.includes('#842')) {
      content = 'Halo, pesanan #842 untuk Sari Wulandari sudah saya cek di data contoh. Status terakhirnya dalam perjalanan, janji kirim 2026-12-10 lewat JNE, dan paket ini sudah lewat janji. Draf balasan untuk pelanggan sudah saya siapkan di kartu bawah, belum terkirim.';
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
