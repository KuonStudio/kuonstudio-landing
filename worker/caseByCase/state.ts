import { createDemoState, handleDemoRequest, type DemoState } from './handler';
import { seedStock } from './store';
import { attachSandboxDb, SandboxDB, type SqlStorageLike } from './db';
import type { KuonResponderEnv } from './kuonResponder';
import type { Run } from './types';

interface Snapshot {
  store: DemoState['store'];
  runs: Run[];
  chatSessions: unknown[];
}

interface StorageLike {
  get<T>(key: string): Promise<T | undefined>;
  put(key: string, value: unknown): Promise<void>;
  /** SQLite Durable Object (new_sqlite_classes). Tidak ada pada mock lama. */
  sql?: SqlStorageLike;
}

interface DurableObjectCtxLike {
  storage: StorageLike;
}

/**
 * Satu Durable Object "main" memegang seluruh state demo (sesi chat, run
 * workbench, store simulasi) supaya konsisten antar-request. Snapshot JSON
 * disimpan ke storage DO setelah request mutasi, agar sesi selamat saat
 * instance dihibernasi/dimulai ulang. Tabel sandbox per sesi hidup di
 * SQLite DO yang sama (ctx.storage.sql) dan terisolasi per session_id;
 * bila storage.sql tidak tersedia, sesi berjalan dari snapshot memori
 * dengan dbEngine 'memory'.
 */
export class CaseByCaseDemo {
  private state: DemoState;
  private loaded = false;
  private db: SandboxDB | null = null;
  private env: KuonResponderEnv;

  constructor(private ctx: DurableObjectCtxLike, env?: KuonResponderEnv) {
    this.env = env ?? {};
    try {
      this.db = ctx.storage.sql ? new SandboxDB(ctx.storage.sql) : null;
    } catch {
      // SQLite tidak tersedia/rusak: fallback memori, tidak menggagalkan demo.
      this.db = null;
    }
    this.state = createDemoState(this.db, this.env);
  }

  async fetch(request: Request): Promise<Response> {
    await this.ensureLoaded();
    const res = await handleDemoRequest(this.state, request, { persist: () => this.persist() });
    if (request.method !== 'GET' && !(res.headers.get('content-type') ?? '').includes('text/event-stream')) {
      await this.persist();
    }
    return res;
  }

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const snap = await this.ctx.storage.get<Snapshot>('snapshot');
      if (snap) {
        this.state.store = snap.store;
        // Snapshot lama (sebelum stok ada) dilengkapi seed agar cek stok tetap membaca database demo.
        if (!Array.isArray(this.state.store.stock)) this.state.store.stock = seedStock();
        this.state.runs = new Map((snap.runs ?? []).map((r) => [r.id, r]));
        this.state.chatSessions.restoreSessions(snap.chatSessions ?? []);
      }
    } catch {
      // Storage kosong/rusak: mulai dari state segar.
    }
    if (this.db) {
      this.state.db = this.db;
      this.state.kuonEnv = this.env;
      attachSandboxDb(this.state.store, this.db);
      this.state.chatSessions.attachSandbox(this.db, this.env);
      this.state.chatSessions.seedAllSessions();
    }
  }

  private async persist(): Promise<void> {
    try {
      await this.ctx.storage.put('snapshot', {
        store: this.state.store,
        runs: [...this.state.runs.values()],
        chatSessions: this.state.chatSessions.snapshotSessions(),
      } satisfies Snapshot);
    } catch {
      // Kegagalan persist tidak boleh menggagalkan respons demo.
    }
  }
}
