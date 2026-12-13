import { createDemoState, handleDemoRequest, type DemoState } from './handler';
import { seedStock } from './store';
import type { Run } from './types';

interface Snapshot {
  store: DemoState['store'];
  runs: Run[];
  chatSessions: unknown[];
}

interface StorageLike {
  get<T>(key: string): Promise<T | undefined>;
  put(key: string, value: unknown): Promise<void>;
}

/**
 * Satu Durable Object "main" memegang seluruh state demo (sesi chat, run
 * workbench, store simulasi) supaya konsisten antar-request. Snapshot JSON
 * disimpan ke storage DO setelah request mutasi, agar sesi selamat saat
 * instance dihibernasi/dimulai ulang. Kalender per-run salon tidak
 * dipersistensikan; setelah restart run salon memakai store bersama.
 */
export class CaseByCaseDemo {
  private state: DemoState = createDemoState();
  private loaded = false;

  constructor(private ctx: { storage: StorageLike }) {}

  async fetch(request: Request): Promise<Response> {
    await this.ensureLoaded();
    const res = await handleDemoRequest(this.state, request);
    if (request.method !== 'GET') {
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
