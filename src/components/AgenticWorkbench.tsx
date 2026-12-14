import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle, Bot, Check, Cog, Download, FlaskConical, Loader2, Mail, MessageCircle, Play,
  RotateCcw, Sparkles, Upload, User, X,
} from 'lucide-react';
import { useCopy, useLang } from '@/lib/i18n';
import {
  createDemoRun, DemoServerUnavailableError, downloadUrl, fetchDemoHealth, fetchPacks, fetchScenarios,
  FALLBACK_SCENARIOS, polishDraftWithKuon, postDecision, previewUpload, resetDemoRun, takeDemoSlot,
  type Actor, type DemoRun, type PackInfo, type PreviewFile, type RunState, type ScenarioMeta,
} from '@/lib/agenticDemo';

const COPY = {
  id: {
    simBadge: 'Data nyata · efek internal simulasi',
    simNote: 'Angka dihitung dari data aktif (pack contoh lengkap atau data kamu). Panggilan tool internal tetap simulasi di memori; unduhan hasil dan tautan WhatsApp/email adalah nyata untuk kamu kirim sendiri.',
    pickTitle: '1. Pilih issue bisnis',
    inputLabel: 'Pesan masuk',
    checking: 'Memeriksa server demo…',
    online: 'Server demo menyala',
    offline: 'Server demo belum menyala',
    retry: 'Periksa lagi',
    serverOffTitle: 'Server demo belum menyala',
    serverOffBody: 'Agentic Flow butuh sandbox lokal. Jalankan perintah ini di terminal, lalu tekan “Periksa lagi”:',
    serverOffBodyProd: 'Server demo Agentic Flow sedang tidak tersedia. Silakan coba lagi nanti — atau hubungi Kuon Studio bila Anda ingin melihat demo ini untuk bisnis Anda.',
    run: 'Jalankan agen',
    running: 'Agen berjalan…',
    reset: 'Sesi baru',
    traceTitle: '2. Jejak langkah agen',
    emptyTrace: 'Belum ada run. Pilih issue di atas, lalu tekan “Jalankan agen”. Agen akan berhenti di draf untuk menunggu keputusan Anda.',
    detailTitle: 'Detail teknis langkah ini',
    noStep: 'Pilih langkah pada jejak untuk melihat argumen dan hasil tool-nya.',
    argsLabel: 'Argumen tool',
    resultLabel: 'Hasil tool',
    noteLabel: 'Catatan langkah',
    draftTitle: '3. Periksa draf & putuskan',
    draftHint: 'Anda boleh mengedit teks di bawah ini sebelum menyetujui. Setelah disetujui, teks inilah yang “terkirim” sebagai simulasi.',
    draftEmpty: 'Draf akan muncul di sini setelah agen selesai memeriksa data.',
    awaitingBadge: 'Menunggu keputusan Anda',
    slotLabel: 'Pilih slot janji',
    approve: 'Setujui & jalankan simulasi',
    reject: 'Tolak & eskalasikan',
    raceButton: 'Contoh: ambil slot ini lewat sesi lain',
    raceNoteA: 'Slot ',
    raceNoteB: ' baru saja diambil sesi lain (simulasi). Sekarang tekan “Setujui” dan lihat agen memeriksa ulang slot sebelum mencatat booking.',
    effectsTitle: 'Efek simulasi yang terjadi',
    escalatedTitle: 'Di-eskalasikan ke tim',
    escalatedBody: 'Draf ditahan dan tidak ada aksi yang dieksekusi. Nol efek tulis terjadi pada run ini.',
    failedTitle: 'Booking gagal dengan sopan',
    auditTitle: '4. Log audit',
    auditEmpty: 'Log audit akan terisi setelah run dimulai.',
    genericError: 'Terjadi kesalahan. Silakan coba lagi.',
    dataTitle: 'Sumber data',
    packOption: 'Data contoh lengkap',
    uploadOption: 'Data kamu sendiri',
    badgePack: 'Data contoh lengkap',
    badgeUpload: 'Data kamu, diproses di sesi ini',
    uploadHint: 'Unggah CSV/TXT/ICS/JSON (maks 2 MB per file, 5000 baris) atau tempel teks di bawah. Temuan dihitung dari file kamu; hanya bagian pendukung yang tidak diunggah (mis. slot produksi/jadwal) yang dilengkapi dari pack contoh. File hanya diproses di memori sesi demo ini dan hilang saat server restart — tidak disimpan permanen.',
    uploadFormats: 'Format Excel (.xlsx) belum didukung demo ini; simpan sebagai CSV dulu.',
    pasteLabel: 'Atau tempel teks (CSV, chat, atau panduan)',
    pastePlaceholder: 'Tempel isi CSV / chat / panduan di sini…',
    previewButton: 'Pratinjau data saya',
    previewTitle: 'Pratinjau dataset aktif (10 baris pertama)',
    noPreview: 'Belum ada pratinjau. Pilih pack untuk melihat isinya, atau unggah data lalu tekan “Pratinjau data saya”.',
    uploadEmpty: 'Pilih file atau tempel data dulu, atau beralih ke Data contoh lengkap.',
    rowsLabel: 'baris',
    findingsTitle: 'Temuan terhitung dari data aktif',
    findingsHint: 'Pilih baris untuk memeriksa ulang data dan membuat draf baru. Pilihan ini mengganti isi editor.',
    reportHint: 'Kuon memakai seluruh data untuk menyusun satu laporan.',
    focusLabel: 'Pilih pekerjaan',
    noFindings: 'Jalankan agen untuk melihat temuan terhitung dari data aktif.',
    polishButton: 'Sempurnakan draf dengan Kuon 1',
    polishBusy: 'Kuon 1 sedang menyempurnakan…',
    polishOk: 'Draf disempurnakan Kuon 1. Periksa lagi sebelum menyetujui.',
    polishUnavailable: 'Kuon 1 belum bisa menyunting draf. Coba lagi atau lanjutkan dengan teks saat ini.',
    polishSame: 'Kuon 1 mengembalikan teks yang sama. Anda bisa langsung meninjaunya.',
    polishPrivacy: 'Kuon 1 hanya menerima teks di kotak draf. Hapus informasi pribadi sebelum melanjutkan.',
    polishConsent: 'Saya setuju mengirim draf ini ke Kuon 1.',
    undoPolish: 'Kembalikan draf sebelumnya',
    downloadTitle: 'Hasil nyata setelah persetujuan',
    downloadCsv: 'Unduh CSV tindak lanjut',
    downloadReport: 'Unduh laporan ringkas (.md)',
    sendTitle: 'Kirim sendiri lewat aplikasi Anda',
    sendHint: 'Tautan ini hanya membuka WhatsApp/email dengan draf terisi. Demo tidak mengirim apa pun secara otomatis.',
    waLabel: 'WhatsApp',
    mailLabel: 'Email',
    actors: { agen: 'Agen', manusia: 'Manusia', sistem: 'Sistem' } as Record<Actor, string>,
    phases: {
      intake: 'Menerima issue', checking: 'Memeriksa data', drafting: 'Menyusun draf',
      awaiting_approval: 'Menunggu keputusan', executing: 'Mengeksekusi simulasi',
      done: 'Selesai', escalated: 'Di-eskalasikan', failed: 'Gagal',
    } as Record<RunState, string>,
    tools: {
      cek_status_order: 'Memeriksa status pesanan',
      cek_resi: 'Melacak pengiriman',
      cari_katalog: 'Mencari menu di katalog',
      hitung_penawaran: 'Menghitung penawaran',
      cek_slot_produksi: 'Memeriksa kapasitas dapur',
      cek_kalender: 'Memeriksa jadwal',
      cari_slot_kosong: 'Mencari slot kosong',
      cari_panduan: 'Mencari jawaban di panduan',
      cocokkan_dokumen: 'Mencocokkan dokumen',
      simpan_draf: 'Menyusun draf',
      buat_tiket: 'Membuat tiket kurir (simulasi)',
      kirim_pesan_simulasi: 'Mengirim balasan (simulasi)',
      buat_booking_simulasi: 'Mencatat janji (simulasi)',
      catat_penerimaan_simulasi: 'Mencatat penerimaan (simulasi)',
    } as Record<string, string>,
  },
  en: {
    simBadge: 'Real data · internal effects simulated',
    simNote: 'Numbers are computed from the active dataset (complete sample pack or your data). Internal tool calls stay in-memory simulations; result downloads and WhatsApp/email links are real for you to send yourself.',
    pickTitle: '1. Choose a business issue',
    inputLabel: 'Incoming message',
    checking: 'Checking the demo server…',
    online: 'Demo server is on',
    offline: 'Demo server is not on yet',
    retry: 'Check again',
    serverOffTitle: 'Demo server is not on yet',
    serverOffBody: 'Agentic Flow needs the local sandbox. Run this command in a terminal, then press “Check again”:',
    serverOffBodyProd: 'The Agentic Flow demo server is unavailable right now. Please try again later — or contact Kuon Studio if you would like a walkthrough for your business.',
    run: 'Run the agent',
    running: 'Agent is running…',
    reset: 'New session',
    traceTitle: '2. Agent step trace',
    emptyTrace: 'No run yet. Pick an issue above, then press “Run the agent”. The agent will stop at a draft and wait for your decision.',
    detailTitle: 'Technical details for this step',
    noStep: 'Select a step in the trace to see its arguments and tool result.',
    argsLabel: 'Tool arguments',
    resultLabel: 'Tool result',
    noteLabel: 'Step note',
    draftTitle: '3. Review the draft & decide',
    draftHint: 'You can edit the text below before approving. Once approved, this text is what gets “sent” as a simulation.',
    draftEmpty: 'The draft will appear here once the agent finishes checking the data.',
    awaitingBadge: 'Waiting for your decision',
    slotLabel: 'Choose an appointment slot',
    approve: 'Approve & run simulation',
    reject: 'Reject & escalate',
    raceButton: 'Example: take this slot from another session',
    raceNoteA: 'Slot ',
    raceNoteB: ' was just taken by another session (simulated). Now press “Approve” and watch the agent recheck the slot before booking.',
    effectsTitle: 'Simulated effects that happened',
    escalatedTitle: 'Escalated to the team',
    escalatedBody: 'The draft is held and nothing was executed. Zero write effects happened in this run.',
    failedTitle: 'Booking failed politely',
    auditTitle: '4. Audit log',
    auditEmpty: 'The audit log will fill in once a run starts.',
    genericError: 'Something went wrong. Please try again.',
    dataTitle: 'Data source',
    packOption: 'Complete sample pack',
    uploadOption: 'Your own data',
    badgePack: 'Complete sample data',
    badgeUpload: 'Your data, processed in this session',
    uploadHint: 'Upload CSV/TXT/ICS/JSON (max 2 MB per file, 5000 rows) or paste text below. Findings are computed from your files; only supporting parts you do not upload (e.g. production slots/schedule) are filled from the sample pack. Files are processed only in this demo session memory and vanish on server restart — never stored permanently.',
    uploadFormats: 'Excel (.xlsx) is not supported by this demo yet; save as CSV first.',
    pasteLabel: 'Or paste text (CSV, chat, or guide)',
    pastePlaceholder: 'Paste CSV / chat / guide content here…',
    previewButton: 'Preview my data',
    previewTitle: 'Active dataset preview (first 10 rows)',
    noPreview: 'No preview yet. Pick a pack to see its contents, or upload data and press “Preview my data”.',
    uploadEmpty: 'Pick a file or paste data first, or switch to the complete sample pack.',
    rowsLabel: 'rows',
    findingsTitle: 'Findings computed from the active dataset',
    findingsHint: 'Select a row to recheck the data and replace the editor text with a new draft.',
    reportHint: 'Kuon uses the entire dataset to prepare a single report.',
    focusLabel: 'Choose a task',
    noFindings: 'Run the agent to see findings computed from the active dataset.',
    polishButton: 'Polish draft with Kuon 1',
    polishBusy: 'Kuon 1 is polishing…',
    polishOk: 'Draft polished by Kuon 1. Review it again before approving.',
    polishUnavailable: 'Kuon 1 could not edit this draft. Try again or keep the current text.',
    polishSame: 'Kuon 1 returned the same text. You can review it now.',
    polishPrivacy: 'Kuon 1 receives only the text in the draft box. Remove personal details before continuing.',
    polishConsent: 'I agree to send this draft to Kuon 1.',
    undoPolish: 'Restore previous draft',
    downloadTitle: 'Real results after approval',
    downloadCsv: 'Download follow-up CSV',
    downloadReport: 'Download summary report (.md)',
    sendTitle: 'Send it yourself in your app',
    sendHint: 'These links only open WhatsApp/email with the draft filled in. The demo never sends anything automatically.',
    waLabel: 'WhatsApp',
    mailLabel: 'Email',
    actors: { agen: 'Agent', manusia: 'Human', sistem: 'System' } as Record<Actor, string>,
    phases: {
      intake: 'Receiving issue', checking: 'Checking data', drafting: 'Drafting',
      awaiting_approval: 'Waiting for decision', executing: 'Executing simulation',
      done: 'Done', escalated: 'Escalated', failed: 'Failed',
    } as Record<RunState, string>,
    tools: {
      cek_status_order: 'Checking order status',
      cek_resi: 'Tracking the parcel',
      cari_katalog: 'Searching the catalog',
      hitung_penawaran: 'Calculating the quote',
      cek_slot_produksi: 'Checking kitchen capacity',
      cek_kalender: 'Checking the schedule',
      cari_slot_kosong: 'Finding free slots',
      cari_panduan: 'Searching the guide',
      cocokkan_dokumen: 'Matching documents',
      simpan_draf: 'Drafting the reply',
      buat_tiket: 'Creating courier ticket (simulated)',
      kirim_pesan_simulasi: 'Sending reply (simulated)',
      buat_booking_simulasi: 'Recording appointment (simulated)',
      catat_penerimaan_simulasi: 'Recording receipt (simulated)',
    } as Record<string, string>,
  },
};

const SERVER_CMD = 'cd /home/esb/project/kuon-agent-demo && npm run dev';
const IS_PROD = import.meta.env.PROD;

function fmtTime(ts: string, lang: 'id' | 'en'): string {
  return new Date(ts).toLocaleTimeString(lang === 'id' ? 'id-ID' : 'en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

function pretty(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

function ActorIcon({ actor }: { actor: Actor }) {
  if (actor === 'manusia') return <User size={13} aria-hidden="true" />;
  if (actor === 'sistem') return <Cog size={13} aria-hidden="true" />;
  return <Bot size={13} aria-hidden="true" />;
}

function ActorBadge({ actor, label }: { actor: Actor; label: string }) {
  const cls =
    actor === 'manusia'
      ? 'bg-amber-100 text-amber-900'
      : actor === 'sistem'
        ? 'bg-slate-200 text-slate-700'
        : 'bg-teal-100 text-teal-900';
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${cls}`}>
      <ActorIcon actor={actor} /> {label}
    </span>
  );
}

const AgenticWorkbench = () => {
  const { lang } = useLang();
  const c = useCopy(COPY);

  const [scenarios, setScenarios] = useState<ScenarioMeta[]>(FALLBACK_SCENARIOS);
  const [scenarioId, setScenarioId] = useState<string>(FALLBACK_SCENARIOS[0].id);
  const [serverOnline, setServerOnline] = useState<boolean | null>(null);
  const [run, setRun] = useState<DemoRun | null>(null);
  const [running, setRunning] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [chosenSlotId, setChosenSlotId] = useState<string | undefined>(undefined);
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [raceTaken, setRaceTaken] = useState(false);
  const [packs, setPacks] = useState<PackInfo[]>([]);
  const [dataSource, setDataSource] = useState<'pack' | 'upload'>('pack');
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [pastedText, setPastedText] = useState('');
  const [preview, setPreview] = useState<PreviewFile[] | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [polishConsent, setPolishConsent] = useState(false);
  const [polishBusy, setPolishBusy] = useState(false);
  const [polishNote, setPolishNote] = useState<string | null>(null);
  const [previousDraft, setPreviousDraft] = useState<string | null>(null);
  const polishRequest = useRef<AbortController | null>(null);
  const busy = running || polishBusy || previewBusy;

  useEffect(() => {
    let alive = true;
    fetchDemoHealth().then((ok) => {
      if (alive) setServerOnline(ok);
    });
    fetchScenarios().then((list) => {
      if (alive) setScenarios(list);
    });
    fetchPacks().then((list) => {
      if (alive) setPacks(list);
    });
    return () => {
      alive = false;
      polishRequest.current?.abort();
    };
  }, []);

  const handleError = (err: unknown) => {
    if (err instanceof DemoServerUnavailableError) {
      setServerOnline(false);
      setNotice(c.serverOffTitle);
    } else {
      setNotice(err instanceof Error && err.message ? err.message : c.genericError);
    }
  };

  const clearRunUi = () => {
    setRun(null);
    setDraftText('');
    setChosenSlotId(undefined);
    setSelectedStep(null);
    setNotice(null);
    setRaceTaken(false);
    setPolishNote(null);
    setPreviousDraft(null);
    setPolishConsent(false);
  };

  const syncFromRun = (next: DemoRun) => {
    setRun(next);
    setDraftText(next.draft?.text ?? '');
    setChosenSlotId(next.draft?.chosenSlotId);
    setSelectedStep(null);
    setPolishNote(null);
    setPreviousDraft(null);
    setPolishConsent(false);
    if (next.source) setDataSource(next.source === 'upload' ? 'upload' : 'pack');
    if (next.datasetPreview) setPreview(next.datasetPreview);
  };

  const startRun = async () => {
    if (busy) return;
    if (dataSource === 'upload' && uploadFiles.length === 0 && pastedText.trim() === '') {
      setNotice(c.uploadEmpty);
      return;
    }
    setRunning(true);
    setNotice(null);
    setRaceTaken(false);
    try {
      const next = await createDemoRun(
        scenarioId,
        lang,
        dataSource === 'upload'
          ? { source: 'upload', files: uploadFiles, pastedText }
          : { source: 'pack' },
      );
      syncFromRun(next);
    } catch (err) {
      handleError(err);
    } finally {
      setRunning(false);
    }
  };

  const decide = async (decision: 'approve' | 'reject') => {
    if (!run || busy) return;
    setRunning(true);
    setNotice(null);
    try {
      const next = await postDecision(run.id, {
        decision,
        editedDraft: decision === 'approve' ? draftText : undefined,
        chosenSlotId,
      });
      syncFromRun(next);
    } catch (err) {
      handleError(err);
    } finally {
      setRunning(false);
    }
  };

  const resetRun = async (rowIndex?: number) => {
    if (busy) return;
    setRaceTaken(false);
    setNotice(null);
    if (!run) {
      void startRun();
      return;
    }
    setRunning(true);
    try {
      const next = await resetDemoRun(run.id, lang, rowIndex);
      syncFromRun(next);
      if (rowIndex !== undefined) document.getElementById('demo-draft-title')?.scrollIntoView({ block: 'center' });
    } catch (err) {
      handleError(err);
    } finally {
      setRunning(false);
    }
  };

  const pickScenario = (id: string) => {
    if (busy || id === scenarioId) return;
    clearRunUi();
    setScenarioId(id);
    setUploadFiles([]);
    setPastedText('');
    setPreview(null);
    setPreviewError(null);
    setPolishConsent(false);
  };

  const pickDataSource = (source: 'pack' | 'upload') => {
    if (busy || source === dataSource) return;
    clearRunUi();
    setDataSource(source);
    setPreview(null);
    setPreviewError(null);
    setPolishConsent(false);
  };

  const onFilesPicked = (files: FileList | null) => {
    if (busy) return;
    clearRunUi();
    setPreview(null);
    setPreviewError(null);
    setPolishConsent(false);
    setUploadFiles(files ? Array.from(files) : []);
  };

  const onPasteChanged = (value: string) => {
    setPastedText(value);
    setPreview(null);
    if (run) clearRunUi();
    setPreviewError(null);
  };

  const handlePreview = async () => {
    if (busy) return;
    if (uploadFiles.length === 0 && pastedText.trim() === '') {
      setPreviewError(c.uploadEmpty);
      return;
    }
    setPreviewBusy(true);
    setPreviewError(null);
    try {
      const data = await previewUpload(scenarioId, lang, uploadFiles, pastedText);
      setPreview(data);
    } catch (err) {
      handleError(err);
      if (!(err instanceof DemoServerUnavailableError)) {
        setPreviewError(err instanceof Error && err.message ? err.message : c.genericError);
      }
    } finally {
      setPreviewBusy(false);
    }
  };

  const onPolish = async () => {
    if (!run || !awaiting || busy || !draftText.trim() || (run.source === 'upload' && !polishConsent)) return;
    const controller = new AbortController();
    polishRequest.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 90000);
    setPolishBusy(true);
    setPolishNote(null);
    try {
      const prompt = lang === 'id'
        ? `Sunting pesan ini agar ringkas dan sopan dalam bahasa Indonesia. Pertahankan semua fakta, angka, tanggal, nama, dan status tindakan. Jangan tambahkan janji. Balas hanya isi pesan tanpa penjelasan.\n\n${draftText}`
        : `Edit this message in concise, polite English. Keep all facts, numbers, dates, names and action statuses. Do not add promises. Return only the edited message.\n\n${draftText}`;
      const polished = await polishDraftWithKuon(prompt, controller.signal);
      if (polished && polished !== draftText.trim()) {
        setPreviousDraft(draftText);
        setDraftText(polished);
        setPolishNote(c.polishOk);
      } else {
        setPolishNote(polished ? c.polishSame : c.polishUnavailable);
      }
    } catch {
      setPolishNote(c.polishUnavailable);
    } finally {
      window.clearTimeout(timer);
      polishRequest.current = null;
      setPolishBusy(false);
    }
  };

  const recheckHealth = async () => {
    const ok = await fetchDemoHealth();
    setServerOnline(ok);
    if (ok) setNotice(null);
  };

  const takeSlot = async () => {
    const slotId = chosenSlotId ?? run?.draft?.chosenSlotId;
    if (!run || !slotId || busy) return;
    setRunning(true);
    try {
      await takeDemoSlot(run.id, slotId);
      setRaceTaken(true);
      const label = run.draft?.slotOptions?.find((o) => o.id === slotId)?.label ?? slotId;
      setNotice(`${c.raceNoteA}${label}${c.raceNoteB}`);
    } catch (err) {
      handleError(err);
    } finally {
      setRunning(false);
    }
  };

  const visibleSteps = run?.trace ?? [];
  const awaiting = run?.state === 'awaiting_approval';
  const selectedRowIdx = run?.rowIndex;
  const rows = run?.findings?.rows ?? [];
  const firstColumn = run?.findings?.columns[0] ?? '';
  const subject = selectedRowIdx !== undefined ? rows[selectedRowIdx]?.[firstColumn] : scenarios.find(s => s.id === run?.scenarioId)?.title[lang];
  const lastToolIdx = visibleSteps.reduce((acc, s, i) => (s.tool ? i : acc), -1);
  const effectiveStepIdx = selectedStep !== null && selectedStep < visibleSteps.length ? selectedStep : lastToolIdx;
  const selected = effectiveStepIdx >= 0 ? visibleSteps[effectiveStepIdx] : undefined;
  const chosenLabel = run?.draft?.slotOptions?.find((o) => o.id === (chosenSlotId ?? run.draft?.chosenSlotId))?.label;
  const activePack = packs.find((p) => p.scenarioId === scenarioId);
  const shownPreview: PreviewFile[] | null = preview ?? (dataSource === 'pack' ? (activePack?.files ?? null) : null);
  const runIsUpload = run?.source === 'upload';

  const renderPreviewTable = (pf: PreviewFile, key: string) => (
    <div key={key} className="min-w-0">
      <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#0f172a]">
        <span className="break-all font-mono text-[13px]">{pf.name}</span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-[#0f172a]/70">
          {pf.totalRows} {c.rowsLabel}
        </span>
      </p>
      <div className="mt-1.5 overflow-x-auto rounded-lg border border-[#e2e8f0]">
        <table className="min-w-full border-collapse text-left text-[12px]">
          <thead>
            <tr className="bg-slate-50">
              {pf.columns.map((col) => (
                <th key={col} className="border-b border-[#e2e8f0] px-2 py-1.5 font-bold whitespace-nowrap">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pf.rows.map((row, ri) => (
              <tr key={ri} className={ri % 2 ? 'bg-slate-50/60' : 'bg-white'}>
                {pf.columns.map((col) => (
                  <td key={col} className="max-w-[220px] truncate border-b border-[#eef2f7] px-2 py-1.5 text-[#0f172a]/85" title={row[col] ?? ''}>
                    {row[col] ?? ''}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="mx-auto w-full min-w-0 max-w-full">
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
          <FlaskConical size={14} aria-hidden="true" /> {c.simBadge}
        </span>
        <span className="text-sm text-[#0f172a]/70">{c.simNote}</span>
      </div>

      <section aria-labelledby="demo-pick-title" className="card-studio min-w-0 !p-4 sm:!p-5 md:!p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="demo-pick-title" className="font-display text-lg font-bold">{c.pickTitle}</h2>
          <div className="flex items-center gap-2 text-sm">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${serverOnline === null ? 'bg-slate-300' : serverOnline ? 'bg-emerald-500' : 'bg-red-500'}`}
              aria-hidden="true"
            />
            <span className="font-semibold text-[#0f172a]/80">
              {serverOnline === null ? c.checking : serverOnline ? c.online : c.offline}
            </span>
            {serverOnline === false && (
              <button type="button" onClick={() => void recheckHealth()} className="inline-flex min-h-[40px] items-center font-semibold text-[#0f766e] underline underline-offset-2">
                {c.retry}
              </button>
            )}
          </div>
        </div>

        {serverOnline === false && (
          <div role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-bold">{c.serverOffTitle}</p>
            <p className="mt-1 max-w-none">{IS_PROD ? c.serverOffBodyProd : c.serverOffBody}</p>
            {!IS_PROD && (
              <code className="mt-2 block max-w-full overflow-x-auto whitespace-nowrap rounded-lg bg-white px-3 py-2 font-mono text-[13px] text-[#0f172a]">
                {SERVER_CMD}
              </code>
            )}
          </div>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2" role="group" aria-label={c.pickTitle} data-testid="scenario-picker">
          {scenarios.map((s) => {
            const active = s.id === scenarioId;
            return (
              <button
                key={s.id}
                type="button"
                data-testid="scenario-option"
                data-scenario-id={s.id}
                aria-pressed={active}
                onClick={() => pickScenario(s.id)}
                disabled={busy}
                className={`min-h-[44px] min-w-0 max-w-full rounded-2xl border p-3.5 text-left transition-colors sm:p-4 ${
                  active ? 'border-[#0f766e] bg-teal-50 ring-1 ring-[#0f766e]' : 'border-[#e2e8f0] bg-white hover:border-[#0f766e]/50'
                }`}
              >
                <span className="font-display text-[15px] font-bold text-[#0f172a]">{s.title[lang]}</span>
                <span className="mt-0.5 block text-xs font-semibold text-[#0f766e]">{s.team[lang]}</span>
                <span className="mt-2 block text-[11px] font-bold uppercase tracking-wide text-[#0f172a]/50">{c.inputLabel} · {s.source[lang]}</span>
                <span className="mt-1 block break-words text-sm leading-relaxed text-[#0f172a]/80">{s.input[lang]}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 min-w-0 rounded-2xl border border-[#e2e8f0] bg-white p-3.5 sm:p-4" data-testid="data-panel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-[15px] font-bold">{c.dataTitle}</h3>
            <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${dataSource === 'upload' ? 'bg-amber-100 text-amber-900' : 'bg-teal-100 text-[#0f766e]'}`}>
              {dataSource === 'upload' ? c.badgeUpload : c.badgePack}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={c.dataTitle} data-testid="data-source-picker">
            {([
              { value: 'pack' as const, label: c.packOption },
              { value: 'upload' as const, label: c.uploadOption },
            ]).map((opt) => (
              <button
                key={opt.value}
                type="button"
                data-testid="data-source-option"
                data-source={opt.value}
                aria-pressed={dataSource === opt.value}
                onClick={() => pickDataSource(opt.value)}
                disabled={busy}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-bold transition-colors ${
                  dataSource === opt.value ? 'border-[#0f766e] bg-teal-50 text-[#0f766e]' : 'border-[#cbd5e1] bg-white text-[#0f172a]/80 hover:border-[#0f766e]/50'
                }`}
              >
                {opt.value === 'upload' ? <Upload size={15} aria-hidden="true" /> : null}
                {opt.label}
              </button>
            ))}
          </div>

          {dataSource === 'pack' ? (
            <p className="mt-3 max-w-none text-sm leading-relaxed text-[#0f172a]/75">
              {activePack ? activePack.origin[lang] : c.checking}
            </p>
          ) : (
            <div className="mt-3">
              <p className="max-w-none rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm leading-relaxed text-amber-950">
                {c.uploadHint} {c.uploadFormats}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label htmlFor="demo-data-file" className="sr-only">{c.uploadOption}</label>
                <input
                  key={scenarioId}
                  id="demo-data-file"
                  data-testid="data-file-input"
                  type="file"
                  multiple
                  accept=".csv,.txt,.md,.ics,.json,text/csv,text/plain"
                  disabled={busy || serverOnline === false}
                  onChange={(e) => onFilesPicked(e.target.files)}
                  className="min-h-[44px] w-full max-w-full text-base text-[#0f172a]/80 file:mr-3 file:rounded-full file:border file:border-[#0f766e] file:bg-teal-50 file:px-3 file:py-1.5 file:text-sm file:font-bold file:text-[#0f766e] sm:text-sm"
                />
                {uploadFiles.length > 0 && (
                  <span className="max-w-full break-all text-xs font-semibold text-[#0f172a]/70">
                    {uploadFiles.map((f) => f.name).join(', ')}
                  </span>
                )}
                <button
                  type="button"
                  data-testid="preview-button"
                  onClick={() => void handlePreview()}
                  disabled={busy || serverOnline === false}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm font-bold transition-colors hover:border-[#0f766e] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {previewBusy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : null}
                  {c.previewButton}
                </button>
              </div>
              <label htmlFor="demo-data-paste" className="mt-3 block text-xs font-bold uppercase tracking-wide text-[#0f172a]/60">
                {c.pasteLabel}
              </label>
              <textarea
                id="demo-data-paste"
                data-testid="data-paste-input"
                className="field mt-1.5 min-h-[5rem] w-full min-w-0 max-w-full resize-y font-mono text-base leading-relaxed sm:text-[13px]"
                value={pastedText}
                placeholder={c.pastePlaceholder}
                disabled={busy}
                onChange={(e) => onPasteChanged(e.target.value)}
              />
              {previewError && (
                <p role="alert" className="mt-3 break-words rounded-xl border border-red-300 bg-red-50 px-3 py-2.5 text-sm text-red-900">
                  {previewError}
                </p>
              )}
            </div>
          )}

          <div className="mt-4 border-t border-[#e2e8f0] pt-3">
            <h4 className="text-xs font-bold uppercase tracking-wide text-[#0f172a]/55">{c.previewTitle}</h4>
            {shownPreview && shownPreview.length > 0 ? (
              <div className="mt-2 space-y-3" data-testid="preview-tables">
                {shownPreview.map((pf) => renderPreviewTable(pf, pf.name))}
              </div>
            ) : (
              <p className="mt-2 max-w-none text-sm text-[#0f172a]/70">{c.noPreview}</p>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-testid="run-button"
            onClick={() => void startRun()}
            disabled={busy || serverOnline === false}
            className="btn-primary inline-flex min-h-[48px] max-w-full items-center gap-2"
          >
            {busy && !run ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
            {busy && !run ? c.running : c.run}
          </button>
          {run && (
            <button
              type="button"
              data-testid="reset-button"
              onClick={() => void resetRun()}
              disabled={busy}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#cbd5e1] bg-white px-4 py-2.5 text-sm font-bold text-[#0f172a] transition-colors hover:border-[#0f766e]"
            >
              <RotateCcw size={16} aria-hidden="true" /> {c.reset}
            </button>
          )}
          {run && (
            <span className="min-w-0 break-all text-xs font-semibold text-[#0f172a]/60">
              {c.phases[run.state]} · <span className="font-mono">{run.id}</span>
            </span>
          )}
        </div>

        {notice && (
          <p role="status" className="mt-4 break-words rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            {notice}
          </p>
        )}
      </section>

      <div className="mt-5 grid min-w-0 gap-5 lg:grid-cols-[1.08fr_0.92fr]">
        <section aria-labelledby="demo-trace-title" className="card-studio min-w-0 !p-4 sm:!p-5 md:!p-6">
          <h2 id="demo-trace-title" className="font-display text-lg font-bold">{c.traceTitle}</h2>
          {visibleSteps.length === 0 ? (
            <p className="mt-3 max-w-none text-sm leading-relaxed text-[#0f172a]/70">{c.emptyTrace}</p>
          ) : (
            <ol className="relative mt-5" data-testid="trace-list">
              {visibleSteps.map((step, idx) => {
                const inFlight = step.status === 'running';
                const isSelected = idx === effectiveStepIdx;
                const isLast = idx === visibleSteps.length - 1;
                const title = step.tool ? (c.tools[step.tool] ?? c.phases[step.phase]) : c.phases[step.phase];
                return (
                  <li key={step.seq} className="relative flex gap-3 pb-5 last:pb-0">
                    {!isLast && (
                      <span aria-hidden="true" className="absolute left-[15px] top-9 h-[calc(100%-28px)] w-0.5 rounded bg-[#e2e8f0]" />
                    )}
                    <span
                      className={`relative z-10 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${
                        step.status === 'error'
                          ? 'bg-red-100 text-red-700'
                          : inFlight
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-teal-700 text-white'
                      }`}
                      aria-hidden="true"
                    >
                      {inFlight ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : step.status === 'error' ? (
                        <AlertTriangle size={15} />
                      ) : step.tool ? (
                        <Check size={15} />
                      ) : (
                        <ActorIcon actor={step.actor} />
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedStep(idx)}
                      aria-pressed={isSelected}
                      className={`min-h-[44px] min-w-0 flex-1 rounded-xl px-2 py-1.5 text-left transition-colors ${
                        isSelected ? 'bg-teal-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-bold text-[#0f172a]">{title}</span>
                        {step.actor !== 'agen' && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                            {c.actors[step.actor]}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block break-words text-sm leading-relaxed text-[#0f172a]/70">{step.summary}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}

          <details className="mt-5 border-t border-[#e2e8f0] pt-4">
            <summary className="flex min-h-[44px] cursor-pointer flex-wrap items-center gap-2 py-1 text-sm font-bold text-[#0f172a]">
              {c.detailTitle}
              {selected?.tool && (
                <code className="rounded bg-[#0f172a] px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">{selected.tool}</code>
              )}
            </summary>
            {selected ? (
              <div className="mt-3 min-w-0">
                {selected.tool ? (
                  <>
                    <p className="text-xs font-bold uppercase tracking-wide text-[#0f172a]/50">{c.argsLabel}</p>
                    <pre className="mt-1 max-h-32 max-w-full overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 font-mono text-xs leading-relaxed text-[#0f172a]/85">
                      {pretty(selected.args ?? {})}
                    </pre>
                    <p className="mt-3 text-xs font-bold uppercase tracking-wide text-[#0f172a]/50">{c.resultLabel}</p>
                    <pre className="mt-1 max-h-48 max-w-full overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 font-mono text-xs leading-relaxed text-[#0f172a]/85">
                      {pretty(selected.detail ?? {})}
                    </pre>
                  </>
                ) : (
                  <>
                    <p className="text-xs font-bold uppercase tracking-wide text-[#0f172a]/50">{c.noteLabel}</p>
                    <p className="mt-1 break-words text-sm text-[#0f172a]/85">{selected.summary}</p>
                  </>
                )}
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#0f172a]/70">{c.noStep}</p>
            )}
          </details>
        </section>

        <section aria-labelledby="demo-draft-title" className="card-studio min-w-0 !p-4 sm:!p-5 md:!p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="demo-draft-title" className="font-display text-lg font-bold">{c.draftTitle}</h2>
            {awaiting && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0f172a] px-3 py-1 text-xs font-bold text-white">
                <span className="animate-pulse-dot inline-block h-2 w-2 rounded-full bg-amber-300" aria-hidden="true" />
                {c.awaitingBadge}
              </span>
            )}
          </div>

          {run?.draft ? (
            <>
              {selectedRowIdx !== undefined && rows.length > 1 && (
                <label className="mt-3 block text-sm font-semibold">
                  {c.focusLabel}
                  <select data-testid="work-item" className="field mt-1 block w-full min-w-0 max-w-full text-base sm:text-sm" value={selectedRowIdx}
                    disabled={busy} onChange={e => void resetRun(Number(e.target.value))}>
                    {rows.map((row, idx) => (
                      <option key={idx} value={idx}>{idx + 1}. {row[firstColumn]} {row.pelanggan || row.staf || ''}</option>
                    ))}
                  </select>
                </label>
              )}
              {awaiting && <p className="mt-2 max-w-none text-sm text-[#0f172a]/70">
                {run.draft.meta?.noSlot
                  ? (lang === 'id' ? 'Jadwal kosong belum tersedia. Persetujuan hanya menyimulasikan permintaan waktu lain.' : 'No free slots. Approval only simulates asking for another time.')
                  : c.draftHint}
              </p>}
              <label htmlFor="demo-draft-text" className="sr-only">{c.draftTitle}</label>
              <textarea
                id="demo-draft-text"
                data-testid="draft-editor"
                className="field mt-3 min-h-[7.5rem] w-full min-w-0 max-w-full resize-y text-base leading-relaxed sm:text-[15px]"
                value={draftText}
                disabled={!awaiting || busy}
                onChange={(e) => { setDraftText(e.target.value); setPolishNote(null); setPreviousDraft(null); }}
              />

              {awaiting && <div className="mt-3 rounded-xl border border-[#e2e8f0] bg-slate-50 p-3" data-testid="polish-panel">
                <p className="max-w-none text-xs leading-relaxed text-[#0f172a]/70">{c.polishPrivacy}</p>
                {runIsUpload && (
                  <label className="mt-2 flex cursor-pointer items-start gap-2 text-sm font-semibold text-[#0f172a]/85">
                    <input
                      type="checkbox"
                      data-testid="polish-consent"
                      checked={polishConsent}
                      disabled={!awaiting || polishBusy}
                      onChange={(e) => setPolishConsent(e.target.checked)}
                      className="mt-0.5 accent-[#0f766e]"
                    />
                    <span className="break-words">{c.polishConsent}</span>
                  </label>
                )}
                <button
                  type="button"
                  data-testid="polish-button"
                  onClick={() => void onPolish()}
                  disabled={busy || !draftText.trim() || (runIsUpload && !polishConsent)}
                  className="mt-2.5 inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-[#0f766e] bg-white px-4 py-2 text-sm font-bold text-[#0f766e] transition-colors hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {polishBusy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
                  {polishBusy ? c.polishBusy : c.polishButton}
                </button>
                {previousDraft && (
                  <button type="button" disabled={busy} className="ml-2 mt-2 inline-flex min-h-[40px] items-center text-sm font-semibold text-teal-800 underline"
                    onClick={() => { setDraftText(previousDraft); setPreviousDraft(null); setPolishNote(null); }}>
                    {c.undoPolish}
                  </button>
                )}
                {polishNote && (
                  <p role="status" className="mt-2 max-w-none break-words text-sm text-[#0f172a]/80">{polishNote}</p>
                )}
              </div>}

              {run.draft.slotOptions && run.draft.slotOptions.length > 0 && (
                <fieldset className="mt-4">
                  <legend className="text-xs font-bold uppercase tracking-wide text-[#0f172a]/60">{c.slotLabel}</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {run.draft.slotOptions.map((o) => (
                      <label
                        key={o.id}
                        className={`inline-flex min-h-[44px] max-w-full cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-bold [overflow-wrap:anywhere] ${
                          (chosenSlotId ?? run.draft?.chosenSlotId) === o.id
                            ? 'border-[#0f766e] bg-teal-50 text-[#0f766e]'
                            : 'border-[#cbd5e1] bg-white text-[#0f172a]/80'
                        }`}
                      >
                        <input
                          type="radio"
                          name="demo-slot"
                          value={o.id}
                          checked={(chosenSlotId ?? run.draft?.chosenSlotId) === o.id}
                          disabled={!awaiting || busy || raceTaken}
                          onChange={() => {
                            if (chosenLabel) setDraftText(text => text.replace(chosenLabel, o.label));
                            setChosenSlotId(o.id);
                            setPreviousDraft(null);
                            setPolishNote(null);
                          }}
                          className="accent-[#0f766e]"
                        />
                        {o.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  data-testid="approve-button"
                  onClick={() => void decide('approve')}
                  disabled={!awaiting || busy || !draftText.trim()}
                  className="btn-primary inline-flex min-h-[48px] max-w-full items-center gap-2"
                >
                  {busy && run.state === 'executing' ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}
                  {c.approve}
                </button>
                <button
                  type="button"
                  data-testid="reject-button"
                  onClick={() => void decide('reject')}
                  disabled={!awaiting || busy}
                  className="inline-flex min-h-[48px] max-w-full items-center gap-2 rounded-full border border-[#cbd5e1] bg-white px-5 py-3 text-sm font-bold text-[#0f172a] transition-colors hover:border-red-400 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X size={16} aria-hidden="true" /> {c.reject}
                </button>
              </div>

              {run.scenarioId === 'reservasi-salon' && awaiting && !raceTaken && run.draft.slotOptions && run.draft.slotOptions.length > 0 && (
                <button
                  type="button"
                  data-testid="race-button"
                  onClick={() => void takeSlot()}
                  disabled={busy}
                  className="mt-4 inline-flex min-h-[44px] items-center text-sm font-semibold text-[#0f766e] underline underline-offset-2"
                >
                  {c.raceButton}
                </button>
              )}
              {raceTaken && run.scenarioId === 'reservasi-salon' && chosenLabel && (
                <p className="mt-3 break-words text-sm font-semibold text-amber-800">
                  {c.raceNoteA}{chosenLabel}{c.raceNoteB}
                </p>
              )}
            </>
          ) : (
            <p className="mt-3 max-w-none text-sm leading-relaxed text-[#0f172a]/70">{c.draftEmpty}</p>
          )}

          {run?.state === 'done' && run.effects.length > 0 && (
            <div className="mt-5 rounded-xl border border-teal-200 bg-teal-50 p-4" data-testid="effects-panel">
              <h3 className="text-sm font-bold text-teal-950">{c.effectsTitle}</h3>
              <ul className="mt-2 space-y-1.5">
                {run.effects.map((effect, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-teal-950">
                    <Check size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span className="break-words">{effect}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {run?.state === 'done' && (
            <div className="mt-5 rounded-xl border border-teal-200 bg-white p-4" data-testid="download-panel">
              <h3 className="text-sm font-bold text-teal-950">{c.downloadTitle}</h3>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                <a
                  href={downloadUrl(run.id, 'csv')}
                  data-testid="download-csv"
                  className="btn-primary inline-flex min-h-[44px] max-w-full items-center gap-2 !px-4 !py-2.5 text-sm"
                >
                  <Download size={16} aria-hidden="true" /> {c.downloadCsv}
                </a>
                <a
                  href={downloadUrl(run.id, 'md')}
                  data-testid="download-report"
                  className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-[#0f766e] bg-white px-4 py-2.5 text-sm font-bold text-[#0f766e] transition-colors hover:bg-teal-50"
                >
                  <Download size={16} aria-hidden="true" /> {c.downloadReport}
                </a>
              </div>
            </div>
          )}

          {run?.state === 'escalated' && (
            <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4" data-testid="escalated-panel">
              <h3 className="text-sm font-bold text-amber-950">{c.escalatedTitle}</h3>
              <p className="mt-1 max-w-none text-sm text-amber-950">{c.escalatedBody}</p>
            </div>
          )}

          {run?.state === 'failed' && (
            <div className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4" data-testid="failed-panel">
              <h3 className="inline-flex items-center gap-2 text-sm font-bold text-red-900">
                <AlertTriangle size={16} aria-hidden="true" /> {c.failedTitle}
              </h3>
              <p className="mt-1 max-w-none break-words text-sm text-red-900">{run.error}</p>
            </div>
          )}
        </section>
      </div>

      <section aria-labelledby="demo-findings-title" className="card-studio mt-5 min-w-0 !p-4 sm:!p-5 md:!p-6" data-testid="findings-panel">
        <h2 id="demo-findings-title" className="font-display text-lg font-bold">{c.findingsTitle}</h2>
        {run?.findings ? (
          <>
            <dl className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3" data-testid="findings-metrics">
              {run.findings.metrics.map((m) => (
                <div key={m.key} className="min-w-0 rounded-xl border border-[#e2e8f0] bg-white px-3 py-2.5">
                  <dt className="text-[11px] font-bold uppercase tracking-wide text-[#0f172a]/55">{m.label[lang]}</dt>
                  <dd className="mt-0.5 break-words text-sm font-bold text-[#0f172a]">{m.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 max-w-none text-sm text-[#0f172a]/70">{selectedRowIdx === undefined ? c.reportHint : c.findingsHint}</p>
            {run.findings.rows.length > 0 ? (
              <div className="mt-2 max-h-80 max-w-full overflow-auto rounded-xl border border-[#e2e8f0]" data-testid="findings-table-wrap">
                <table className="min-w-full border-collapse text-left text-[12.5px]">
                  <thead className="sticky top-0 bg-slate-50">
                    <tr>
                      {run.findings.columns.map((col) => (
                        <th key={col} className="border-b border-[#e2e8f0] px-2.5 py-2 font-bold whitespace-nowrap">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {run.findings.rows.map((row, idx) => (
                      <tr
                        key={idx}
                        onClick={selectedRowIdx !== undefined && idx !== selectedRowIdx && !busy ? () => void resetRun(idx) : undefined}
                        className={`${selectedRowIdx !== undefined && idx !== selectedRowIdx && !busy ? 'cursor-pointer hover:bg-teal-50/70' : ''} ${selectedRowIdx === idx ? 'bg-teal-50 font-semibold' : idx % 2 ? 'bg-slate-50/60' : 'bg-white'}`}
                        aria-selected={selectedRowIdx === undefined ? undefined : selectedRowIdx === idx}
                      >
                        {run.findings!.columns.map((col) => (
                          <td key={col} className="max-w-[240px] truncate border-b border-[#eef2f7] px-2.5 py-1.5 text-[#0f172a]/85" title={row[col] ?? ''}>
                            {row[col] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-2 max-w-none text-sm text-[#0f172a]/70">{c.noFindings}</p>
            )}

            {run.state === 'done' && run.draft && (
              <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-4" data-testid="send-links-panel">
                <h3 className="text-sm font-bold text-teal-950">{c.sendTitle}</h3>
                <p className="mt-1 max-w-none text-sm text-teal-950/80">{c.sendHint}</p>
                <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate font-semibold text-teal-950" title={subject}>{subject}</span>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(run.draft.text)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#0f766e] bg-white px-3 py-1.5 text-xs font-bold text-[#0f766e]"
                  >
                    <MessageCircle size={13} aria-hidden="true" /> {c.waLabel}
                  </a>
                  <a
                    href={`mailto:?subject=${encodeURIComponent(subject ?? '')}&body=${encodeURIComponent(run.draft.text)}`}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#0f766e] bg-white px-3 py-1.5 text-xs font-bold text-[#0f766e]"
                  >
                    <Mail size={13} aria-hidden="true" /> {c.mailLabel}
                  </a>
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="mt-3 max-w-none text-sm leading-relaxed text-[#0f172a]/70">{c.noFindings}</p>
        )}
      </section>

      <section aria-labelledby="demo-audit-title" className="card-studio mt-5 min-w-0 !p-4 sm:!p-5 md:!p-6">
        <h2 id="demo-audit-title" className="font-display text-lg font-bold">{c.auditTitle}</h2>
        {!run || run.audit.length === 0 ? (
          <p className="mt-3 max-w-none text-sm text-[#0f172a]/70">{c.auditEmpty}</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#e2e8f0]" data-testid="audit-log">
            {run.audit.map((entry, i) => (
              <li key={i} className="min-w-0 py-2.5">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-mono text-xs text-[#0f172a]/55">{fmtTime(entry.ts, lang)}</span>
                  <ActorBadge actor={entry.actor} label={c.actors[entry.actor]} />
                  <code className="min-w-0 break-all font-mono text-xs font-semibold text-[#0f172a]/70">{entry.action}</code>
                </span>
                <span className="mt-1 block break-words text-sm leading-relaxed text-[#0f172a]/85">{entry.summary}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default AgenticWorkbench;



