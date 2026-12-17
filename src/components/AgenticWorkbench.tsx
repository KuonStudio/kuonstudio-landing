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
    simBadge: 'Data contoh · hasil hanya untuk demo',
    simNote: 'Angka dihitung dari data yang sedang dipakai (data contoh lengkap atau file Anda sendiri). Hasil unduhan dan tautan WhatsApp/email bisa Anda kirim sendiri dari aplikasi Anda.',
    pickTitle: '1. Pilih masalah usaha',
    inputLabel: 'Pesan masuk',
    checking: 'Memeriksa server demo…',
    online: 'Server demo menyala',
    offline: 'Server demo belum menyala',
    retry: 'Periksa lagi',
    serverOffTitle: 'Server demo belum menyala',
    serverOffBody: 'Agentic Flow butuh server demo di komputer ini. Jalankan perintah ini di terminal, lalu tekan “Periksa lagi”:',
    serverOffBodyProd: 'Server demo Agentic Flow sedang tidak tersedia. Silakan coba lagi nanti — atau hubungi Kuon Studio bila Anda ingin melihat demo ini untuk bisnis Anda.',
    run: 'Mulai cek dengan Kuon',
    running: 'Kuon sedang mengecek…',
    reset: 'Sesi baru',
    traceTitle: '2. Langkah Kuon',
    emptyTrace: 'Belum ada hasil. Pilih masalah di atas, lalu tekan “Mulai cek dengan Kuon”. Kuon akan berhenti di usulan jawaban dan menunggu keputusan Anda.',
    detailTitle: 'Rincian langkah ini',
    noStep: 'Pilih salah satu langkah untuk melihat yang dicek dan hasilnya.',
    argsLabel: 'Yang dicek',
    resultLabel: 'Hasilnya',
    noteLabel: 'Catatan langkah',
    draftTitle: '3. Periksa usulan & putuskan',
    draftHint: 'Anda boleh mengubah isi di bawah ini sebelum menyetujui. Isi yang Anda setujui inilah yang disiapkan untuk dikirim dari aplikasi Anda sendiri.',
    draftEmpty: 'Usulan jawaban akan muncul di sini setelah Kuon selesai mengecek data.',
    awaitingBadge: 'Menunggu keputusan Anda',
    slotLabel: 'Pilih slot janji',
    approve: 'Setujui & siapkan kirim',
    reject: 'Jangan dipakai',
    raceButton: 'Contoh: ambil slot ini lewat sesi lain',
    raceNoteA: 'Slot ',
    raceNoteB: ' baru saja diambil sesi lain (di demo ini). Sekarang tekan “Setujui” dan lihat Kuon memeriksa ulang jamnya sebelum mencatat janji.',
    effectsTitle: 'Hasil demo yang terjadi',
    escalatedTitle: 'Di-eskalasikan ke tim',
    escalatedBody: 'Usulan ditahan dan tidak ada apa pun yang dijalankan.',
    failedTitle: 'Janji tidak jadi dicatat',
    auditTitle: '4. Riwayat keputusan',
    auditEmpty: 'Riwayat keputusan akan terisi setelah pengecekan dimulai.',
    genericError: 'Terjadi kesalahan. Silakan coba lagi.',
    dataTitle: 'Sumber data',
    packOption: 'Data contoh lengkap',
    uploadOption: 'File Anda sendiri',
    badgePack: 'Data contoh lengkap',
    badgeUpload: 'File Anda, hanya diproses di sesi ini',
    uploadHint: 'Unggah file Excel/CSV, catatan, jadwal, atau teks (maks 2 MB per file, 5000 baris) atau tempel teks di bawah. Yang perlu dicek dihitung dari file Anda; hanya bagian pendukung yang tidak Anda unggah (misalnya jam kosong atau jadwal) yang dilengkapi dari data contoh. File Anda hanya diproses di sesi demo ini dan hilang saat server dimatikan — tidak disimpan permanen.',
    uploadFormats: 'File .xlsx belum bisa dibuka di demo ini. Simpan dulu sebagai file Excel/CSV (CSV).',
    pasteLabel: 'Atau tempel teks (catatan, chat, atau panduan)',
    pastePlaceholder: 'Tempel isi file, chat, atau panduan di sini…',
    previewButton: 'Lihat isi file saya',
    previewTitle: 'Isi data yang sedang dipakai (10 baris pertama)',
    noPreview: 'Belum ada isi yang dilihat. Pilih data contoh untuk melihat isinya, atau unggah file lalu tekan “Lihat isi file saya”.',
    uploadEmpty: 'Pilih file atau tempel data dulu, atau beralih ke Data contoh lengkap.',
    rowsLabel: 'baris',
    findingsTitle: 'Yang perlu dicek dari data Anda',
    findingsHint: 'Pilih satu baris untuk memeriksa ulang datanya dan membuat usulan baru. Pilihan ini mengganti isi kotak usulan.',
    reportHint: 'Kuon memakai seluruh data untuk menyusun satu laporan.',
    focusLabel: 'Pilih pekerjaan',
    noFindings: 'Mulai pengecekan untuk melihat yang perlu dicek dari data Anda.',
    polishButton: 'Minta Kuon ubah usulan',
    polishBusy: 'Kuon sedang mengubah usulan…',
    polishOk: 'Usulan sudah diubah Kuon. Periksa lagi sebelum menyetujui.',
    polishUnavailable: 'Kuon belum bisa mengubah usulan ini. Coba lagi atau pakai isi yang sekarang.',
    polishSame: 'Kuon mengembalikan isi yang sama. Anda bisa langsung memeriksanya.',
    polishPrivacy: 'Kuon hanya menerima isi di kotak usulan. Hapus nama atau nomor pribadi dulu sebelum melanjutkan.',
    polishConsent: 'Saya setuju mengirim usulan ini ke Kuon.',
    undoPolish: 'Kembalikan usulan sebelumnya',
    downloadTitle: 'Hasil setelah Anda setujui',
    downloadCsv: 'Unduh file Excel/CSV tindak lanjut',
    downloadReport: 'Unduh laporan ringkas (.md)',
    sendTitle: 'Kirim sendiri lewat aplikasi Anda',
    sendHint: 'Tautan ini hanya membuka WhatsApp/email dengan usulan terisi. Demo tidak mengirim apa pun secara otomatis.',
    waLabel: 'WhatsApp',
    mailLabel: 'Email',
    actors: { agen: 'Kuon', manusia: 'Anda', sistem: 'Sistem' } as Record<Actor, string>,
    phases: {
      intake: 'Menerima pesan', checking: 'Memeriksa data', drafting: 'Menyiapkan usulan',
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
      simpan_draf: 'Menyiapkan usulan',
      buat_tiket: 'Membuat tiket kurir (simulasi)',
      kirim_pesan_simulasi: 'Mengirim balasan (simulasi)',
      buat_booking_simulasi: 'Mencatat janji (simulasi)',
      catat_penerimaan_simulasi: 'Mencatat penerimaan (simulasi)',
    } as Record<string, string>,
  },
  en: {
    simBadge: 'Sample data · demo results only',
    simNote: 'Numbers are counted from the data in use (complete sample data or your own file). Downloads and WhatsApp/email links are for you to send yourself from your own app.',
    pickTitle: '1. Choose a business issue',
    inputLabel: 'Incoming message',
    checking: 'Checking the demo server…',
    online: 'Demo server is on',
    offline: 'Demo server is not on yet',
    retry: 'Check again',
    serverOffTitle: 'Demo server is not on yet',
    serverOffBody: 'Agentic Flow needs the local demo server on this computer. Run this command in a terminal, then press “Check again”:',
    serverOffBodyProd: 'The Agentic Flow demo server is unavailable right now. Please try again later — or contact Kuon Studio if you would like a walkthrough for your business.',
    run: 'Start checking with Kuon',
    running: 'Kuon is checking…',
    reset: 'New session',
    traceTitle: '2. Kuon’s steps',
    emptyTrace: 'No result yet. Pick a problem above, then press “Start checking with Kuon”. Kuon will stop at a proposed reply and wait for your decision.',
    detailTitle: 'Details of this step',
    noStep: 'Pick a step to see what was checked and what came out.',
    argsLabel: 'What was checked',
    resultLabel: 'Result',
    noteLabel: 'Step note',
    draftTitle: '3. Review the proposal & decide',
    draftHint: 'You can change the text below before approving. The text you approve is what gets prepared for you to send from your own app.',
    draftEmpty: 'The proposed reply will appear here once Kuon finishes checking the data.',
    awaitingBadge: 'Waiting for your decision',
    slotLabel: 'Choose an appointment slot',
    approve: 'Approve & prepare to send',
    reject: 'Do not use',
    raceButton: 'Example: take this slot from another session',
    raceNoteA: 'Slot ',
    raceNoteB: ' was just taken by another session (simulated). Now press “Approve” and watch the agent recheck the slot before booking.',
    effectsTitle: 'Demo results that happened',
    escalatedTitle: 'Escalated to the team',
    escalatedBody: 'The proposal is held and nothing was run.',
    failedTitle: 'Appointment was not noted',
    auditTitle: '4. Decision history',
    auditEmpty: 'Decision history will fill in once checking starts.',
    genericError: 'Something went wrong. Please try again.',
    dataTitle: 'Data source',
    packOption: 'Complete sample pack',
    uploadOption: 'Your own file',
    badgePack: 'Complete sample data',
    badgeUpload: 'Your file, processed only in this session',
    uploadHint: 'Upload an Excel/CSV file, notes, a schedule, or text (max 2 MB per file, 5000 rows) or paste text below. What needs checking is counted from your file; only supporting parts you do not upload (such as free times or schedules) are filled from the sample data. Your file is processed only in this demo session and is gone when the server stops — never stored permanently.',
    uploadFormats: '.xlsx files cannot be opened in this demo yet. Save first as an Excel/CSV file (CSV).',
    pasteLabel: 'Or paste text (notes, chat, or guide)',
    pastePlaceholder: 'Paste file, chat, or guide content here…',
    previewButton: 'View my file',
    previewTitle: 'Data in use (first 10 rows)',
    noPreview: 'Nothing to view yet. Pick sample data to see its contents, or upload a file and press “View my file”.',
    uploadEmpty: 'Pick a file or paste data first, or switch to the complete sample pack.',
    rowsLabel: 'rows',
    findingsTitle: 'What needs checking in your data',
    findingsHint: 'Pick a row to recheck its data and make a new proposal. This replaces the proposal box text.',
    reportHint: 'Kuon uses the entire dataset to prepare a single report.',
    focusLabel: 'Choose a task',
    noFindings: 'Start checking to see what needs checking in your data.',
    polishButton: 'Ask Kuon to change the proposal',
    polishBusy: 'Kuon is changing the proposal…',
    polishOk: 'Kuon changed the proposal. Review it again before approving.',
    polishUnavailable: 'Kuon could not change this proposal. Try again or keep the current text.',
    polishSame: 'Kuon returned the same text. You can review it now.',
    polishPrivacy: 'Kuon receives only the text in the proposal box. Remove personal names or numbers first.',
    polishConsent: 'I agree to send this proposal to Kuon.',
    undoPolish: 'Restore the previous proposal',
    downloadTitle: 'Results after you approve',
    downloadCsv: 'Download follow-up Excel/CSV file',
    downloadReport: 'Download summary report (.md)',
    sendTitle: 'Send it yourself in your app',
    sendHint: 'These links only open WhatsApp/email with the proposal filled in. The demo never sends anything automatically.',
    waLabel: 'WhatsApp',
    mailLabel: 'Email',
    actors: { agen: 'Kuon', manusia: 'You', sistem: 'System' } as Record<Actor, string>,
    phases: {
      intake: 'Receiving message', checking: 'Checking data', drafting: 'Preparing proposal',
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
      simpan_draf: 'Preparing the proposal',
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
      ? 'bg-[var(--warn-soft)] text-[var(--warn)]'
      : actor === 'sistem'
        ? 'bg-[var(--soft)] text-[var(--muted)]'
        : 'bg-[var(--tint)] text-[var(--ink)]';
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-sm font-bold ${cls}`}>
      <ActorIcon actor={actor} /> {label}
    </span>
  );
}

interface AgenticWorkbenchProps {
  focused?: boolean;
  initialScenarioId?: string | null;
  onScenarioChange?: (scenarioId: string) => void;
}

const AgenticWorkbench = ({ focused = false, initialScenarioId = null, onScenarioChange }: AgenticWorkbenchProps) => {
  const { lang } = useLang();
  const c = useCopy(COPY);

  const validInitialScenario =
    initialScenarioId && FALLBACK_SCENARIOS.some((s) => s.id === initialScenarioId)
      ? initialScenarioId
      : FALLBACK_SCENARIOS[0].id;
  const [scenarios, setScenarios] = useState<ScenarioMeta[]>(FALLBACK_SCENARIOS);
  const [scenarioId, setScenarioId] = useState<string>(validInitialScenario);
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
    onScenarioChange?.(id);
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
  const activeScenario = scenarios.find((s) => s.id === scenarioId) ?? scenarios[0];
  const shownPreview: PreviewFile[] | null = preview ?? (dataSource === 'pack' ? (activePack?.files ?? null) : null);
  const runIsUpload = run?.source === 'upload';

  const renderPreviewTable = (pf: PreviewFile, key: string) => (
    <div key={key} className="min-w-0">
      <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-[var(--ink)]">
        <span className="break-all font-mono text-[15px]">{pf.name}</span>
        <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-sm font-bold text-[var(--muted)]">
          {pf.totalRows} {c.rowsLabel}
        </span>
      </p>
      <div className="mt-1.5 overflow-x-auto rounded-lg border border-[var(--line)]">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[var(--soft)]">
              {pf.columns.map((col) => (
                <th key={col} className="border-b border-[var(--line)] px-2 py-1.5 font-bold whitespace-nowrap">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pf.rows.map((row, ri) => (
              <tr key={ri} className={ri % 2 ? 'bg-[var(--soft)]' : 'bg-[var(--card)]'}>
                {pf.columns.map((col) => (
                  <td key={col} className="max-w-[220px] truncate border-b border-[var(--line)] px-2 py-1.5 text-[var(--muted)]" title={row[col] ?? ''}>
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
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--warn-soft)] px-3 py-1 text-sm font-bold text-[var(--warn)]">
          <FlaskConical size={14} aria-hidden="true" /> {c.simBadge}
        </span>
        <span className="text-sm text-[var(--muted)]">{c.simNote}</span>
      </div>

      <section aria-labelledby="demo-pick-title" className="card-studio min-w-0 !p-4 sm:!p-5 md:!p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="demo-pick-title" className="font-display text-lg font-bold">{c.pickTitle}</h2>
          <div className="flex items-center gap-2 text-sm">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${serverOnline === null ? 'bg-[var(--muted)]' : serverOnline ? 'bg-[var(--success)]' : 'bg-[var(--danger)]'}`}
              aria-hidden="true"
            />
            <span className="font-semibold text-[var(--muted)]">
              {serverOnline === null ? c.checking : serverOnline ? c.online : c.offline}
            </span>
            {serverOnline === false && (
              <button type="button" onClick={() => void recheckHealth()} className="inline-flex min-h-[44px] items-center font-semibold text-[var(--burnt)] underline underline-offset-2">
                {c.retry}
              </button>
            )}
          </div>
        </div>

        {serverOnline === false && (
          <div role="status" className="mt-4 rounded-xl border border-[var(--hot)] bg-[var(--warn-soft)] p-4 text-sm text-[var(--warn)]">
            <p className="font-bold">{c.serverOffTitle}</p>
            <p className="mt-1 max-w-none">{IS_PROD ? c.serverOffBodyProd : c.serverOffBody}</p>
            {!IS_PROD && (
              <code className="mt-2 block max-w-full overflow-x-auto whitespace-nowrap rounded-lg bg-[var(--card)] px-3 py-2 font-mono text-[15px] text-[var(--ink)]">
                {SERVER_CMD}
              </code>
            )}
          </div>
        )}

        {focused ? (
          <>
            <div
              className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-0.5"
              role="group"
              aria-label={c.pickTitle}
              data-testid="scenario-picker"
            >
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
                    className={`inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors disabled:opacity-50 ${
                      active
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--card)]'
                        : 'border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--burnt)] hover:text-[var(--burnt)]'
                    }`}
                  >
                    {s.title[lang]}
                  </button>
                );
              })}
            </div>
            {activeScenario && (
              <div className="mt-3 min-w-0 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5">
                <p className="text-sm font-bold text-[var(--burnt)]">{activeScenario.team[lang]}</p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink)]">{activeScenario.input[lang]}</p>
                <p className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                  {activeScenario.source[lang]}
                </p>
              </div>
            )}
          </>
        ) : (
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
                className={`min-h-[44px] min-w-0 max-w-full rounded-[1.32rem] border p-3.5 text-left transition-colors sm:p-4 ${
                  active ? 'border-[var(--burnt)] bg-[var(--tint)] ring-1 ring-[var(--burnt)]' : 'border-[var(--line)] bg-[var(--card)] hover:border-[var(--deep)]'
                }`}
              >
                <span className="font-display text-[15px] font-bold text-[var(--ink)]">{s.title[lang]}</span>
                <span className="mt-0.5 block text-sm font-semibold text-[var(--burnt)]">{s.team[lang]}</span>
                <span className="mt-2 block text-sm font-bold uppercase tracking-wide text-[var(--muted)]">{c.inputLabel} · {s.source[lang]}</span>
                <span className="mt-1 block break-words text-sm leading-relaxed text-[var(--muted)]">{s.input[lang]}</span>
              </button>
            );
          })}
        </div>
        )}

        <div className="mt-5 min-w-0 rounded-[1.32rem] border border-[var(--line)] bg-[var(--card)] p-3.5 sm:p-4" data-testid="data-panel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-[15px] font-bold">{c.dataTitle}</h3>
            <span className={`inline-flex rounded-full px-2.5 py-1 text-sm font-bold ${dataSource === 'upload' ? 'bg-[var(--warn-soft)] text-[var(--warn)]' : 'bg-[var(--tint)] text-[var(--burnt)]'}`}>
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
                  dataSource === opt.value ? 'border-[var(--burnt)] bg-[var(--tint)] text-[var(--burnt)]' : 'border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--deep)]'
                }`}
              >
                {opt.value === 'upload' ? <Upload size={15} aria-hidden="true" /> : null}
                {opt.label}
              </button>
            ))}
          </div>

          {dataSource === 'pack' ? (
            <p className="mt-3 max-w-none text-sm leading-relaxed text-[var(--muted)]">
              {activePack ? activePack.origin[lang] : c.checking}
            </p>
          ) : (
            <div className="mt-3">
              <p className="max-w-none rounded-xl border border-[var(--hot)] bg-[var(--warn-soft)] px-3 py-2.5 text-sm leading-relaxed text-[var(--warn)]">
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
                  className="min-h-[44px] w-full max-w-full text-base text-[var(--muted)] file:mr-3 file:rounded-full file:border file:border-[var(--burnt)] file:bg-[var(--tint)] file:px-3 file:py-1.5 file:text-sm file:font-bold file:text-[var(--burnt)] sm:text-sm"
                />
                {uploadFiles.length > 0 && (
                  <span className="max-w-full break-all text-sm font-semibold text-[var(--muted)]">
                    {uploadFiles.map((f) => f.name).join(', ')}
                  </span>
                )}
                <button
                  type="button"
                  data-testid="preview-button"
                  onClick={() => void handlePreview()}
                  disabled={busy || serverOnline === false}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--card)] px-3.5 py-2 text-sm font-bold transition-colors hover:border-[var(--burnt)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {previewBusy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : null}
                  {c.previewButton}
                </button>
              </div>
              <label htmlFor="demo-data-paste" className="mt-3 block text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
                {c.pasteLabel}
              </label>
              <textarea
                id="demo-data-paste"
                data-testid="data-paste-input"
                className="field mt-1.5 min-h-[5rem] w-full min-w-0 max-w-full resize-y font-mono text-base leading-relaxed sm:text-[15px]"
                value={pastedText}
                placeholder={c.pastePlaceholder}
                disabled={busy}
                onChange={(e) => onPasteChanged(e.target.value)}
              />
              {previewError && (
                <p role="alert" className="mt-3 break-words rounded-xl border border-[var(--line)] bg-[var(--danger-soft)] px-3 py-2.5 text-sm text-[var(--danger)]">
                  {previewError}
                </p>
              )}
            </div>
          )}

          <div className="mt-4 border-t border-[var(--line)] pt-3">
            <h4 className="text-sm font-bold uppercase tracking-wide text-[var(--muted)]">{c.previewTitle}</h4>
            {shownPreview && shownPreview.length > 0 ? (
              <div className="mt-2 space-y-3" data-testid="preview-tables">
                {shownPreview.map((pf) => renderPreviewTable(pf, pf.name))}
              </div>
            ) : (
              <p className="mt-2 max-w-none text-sm text-[var(--muted)]">{c.noPreview}</p>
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
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--card)] px-4 py-2.5 text-sm font-bold text-[var(--ink)] transition-colors hover:border-[var(--burnt)]"
            >
              <RotateCcw size={16} aria-hidden="true" /> {c.reset}
            </button>
          )}
          {run && (
            <span className="min-w-0 break-all text-sm font-semibold text-[var(--muted)]">
              {c.phases[run.state]} · <span className="font-mono">{run.id}</span>
            </span>
          )}
        </div>

        {notice && (
          <p role="status" className="mt-4 break-words rounded-xl border border-[var(--hot)] bg-[var(--warn-soft)] px-4 py-3 text-sm text-[var(--warn)]">
            {notice}
          </p>
        )}
      </section>

      <div className="mt-5 grid min-w-0 gap-5 lg:grid-cols-[1.08fr_0.92fr]">
        <section aria-labelledby="demo-trace-title" className="card-studio min-w-0 !p-4 sm:!p-5 md:!p-6">
          <h2 id="demo-trace-title" className="font-display text-lg font-bold">{c.traceTitle}</h2>
          {visibleSteps.length === 0 ? (
            <p className="mt-3 max-w-none text-sm leading-relaxed text-[var(--muted)]">{c.emptyTrace}</p>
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
                      <span aria-hidden="true" className="absolute left-[15px] top-9 h-[calc(100%-28px)] w-0.5 rounded bg-[var(--soft)]" />
                    )}
                    <span
                      className={`relative z-10 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${
                        step.status === 'error'
                          ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                          : inFlight
                            ? 'bg-[var(--warn-soft)] text-[var(--warn)]'
                            : 'bg-[var(--ink)] text-[var(--card)]'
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
                        isSelected ? 'bg-[var(--tint)]' : 'hover:bg-[var(--soft)]'
                      }`}
                    >
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-bold text-[var(--ink)]">{title}</span>
                        {step.actor !== 'agen' && (
                          <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-sm font-bold text-[var(--muted)]">
                            {c.actors[step.actor]}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block break-words text-sm leading-relaxed text-[var(--muted)]">{step.summary}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}

          <details className="mt-5 border-t border-[var(--line)] pt-4">
            <summary className="flex min-h-[44px] cursor-pointer flex-wrap items-center gap-2 py-1 text-sm font-bold text-[var(--ink)]">
              {c.detailTitle}
              {selected?.tool && (
                <code className="rounded bg-[var(--ink)] px-1.5 py-0.5 font-mono text-sm font-bold text-[var(--card)]">{selected.tool}</code>
              )}
            </summary>
            {selected ? (
              <div className="mt-3 min-w-0">
                {selected.tool ? (
                  <>
                    <p className="text-sm font-bold uppercase tracking-wide text-[var(--muted)]">{c.argsLabel}</p>
                    <pre className="mt-1 max-h-32 max-w-full overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[var(--soft)] p-3 font-mono text-sm leading-relaxed text-[var(--muted)]">
                      {pretty(selected.args ?? {})}
                    </pre>
                    <p className="mt-3 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">{c.resultLabel}</p>
                    <pre className="mt-1 max-h-48 max-w-full overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[var(--soft)] p-3 font-mono text-sm leading-relaxed text-[var(--muted)]">
                      {pretty(selected.detail ?? {})}
                    </pre>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-bold uppercase tracking-wide text-[var(--muted)]">{c.noteLabel}</p>
                    <p className="mt-1 break-words text-sm text-[var(--muted)]">{selected.summary}</p>
                  </>
                )}
              </div>
            ) : (
              <p className="mt-3 text-sm text-[var(--muted)]">{c.noStep}</p>
            )}
          </details>
        </section>

        <section aria-labelledby="demo-draft-title" className="card-studio min-w-0 !p-4 sm:!p-5 md:!p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="demo-draft-title" className="font-display text-lg font-bold">{c.draftTitle}</h2>
            {awaiting && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink)] px-3 py-1 text-sm font-bold text-[var(--card)]">
                <span className="animate-pulse-dot inline-block h-2 w-2 rounded-full bg-[var(--hot)]" aria-hidden="true" />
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
              {awaiting && <p className="mt-2 max-w-none text-sm text-[var(--muted)]">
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

              {awaiting && <div className="mt-3 rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3" data-testid="polish-panel">
                <p className="max-w-none text-sm leading-relaxed text-[var(--muted)]">{c.polishPrivacy}</p>
                {runIsUpload && (
                  <label className="mt-2 flex cursor-pointer items-start gap-2 text-sm font-semibold text-[var(--muted)]">
                    <input
                      type="checkbox"
                      data-testid="polish-consent"
                      checked={polishConsent}
                      disabled={!awaiting || polishBusy}
                      onChange={(e) => setPolishConsent(e.target.checked)}
                      className="mt-0.5 accent-[var(--burnt)]"
                    />
                    <span className="break-words">{c.polishConsent}</span>
                  </label>
                )}
                <button
                  type="button"
                  data-testid="polish-button"
                  onClick={() => void onPolish()}
                  disabled={busy || !draftText.trim() || (runIsUpload && !polishConsent)}
                  className="mt-2.5 inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-[var(--burnt)] bg-[var(--card)] px-4 py-2 text-sm font-bold text-[var(--burnt)] transition-colors hover:bg-[var(--tint)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {polishBusy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
                  {polishBusy ? c.polishBusy : c.polishButton}
                </button>
                {previousDraft && (
                  <button type="button" disabled={busy} className="ml-2 mt-2 inline-flex min-h-[44px] items-center text-sm font-semibold text-[var(--burnt)] underline"
                    onClick={() => { setDraftText(previousDraft); setPreviousDraft(null); setPolishNote(null); }}>
                    {c.undoPolish}
                  </button>
                )}
                {polishNote && (
                  <p role="status" className="mt-2 max-w-none break-words text-sm text-[var(--muted)]">{polishNote}</p>
                )}
              </div>}

              {run.draft.slotOptions && run.draft.slotOptions.length > 0 && (
                <fieldset className="mt-4">
                  <legend className="text-sm font-bold uppercase tracking-wide text-[var(--muted)]">{c.slotLabel}</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {run.draft.slotOptions.map((o) => (
                      <label
                        key={o.id}
                        className={`inline-flex min-h-[44px] max-w-full cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-bold [overflow-wrap:anywhere] ${
                          (chosenSlotId ?? run.draft?.chosenSlotId) === o.id
                            ? 'border-[var(--burnt)] bg-[var(--tint)] text-[var(--burnt)]'
                            : 'border-[var(--line)] bg-[var(--card)] text-[var(--muted)]'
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
                          className="accent-[var(--burnt)]"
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
                  className="inline-flex min-h-[48px] max-w-full items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--card)] px-5 py-3 text-sm font-bold text-[var(--ink)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:cursor-not-allowed disabled:opacity-50"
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
                  className="mt-4 inline-flex min-h-[44px] items-center text-sm font-semibold text-[var(--burnt)] underline underline-offset-2"
                >
                  {c.raceButton}
                </button>
              )}
              {raceTaken && run.scenarioId === 'reservasi-salon' && chosenLabel && (
                <p className="mt-3 break-words text-sm font-semibold text-[var(--warn)]">
                  {c.raceNoteA}{chosenLabel}{c.raceNoteB}
                </p>
              )}
            </>
          ) : (
            <p className="mt-3 max-w-none text-sm leading-relaxed text-[var(--muted)]">{c.draftEmpty}</p>
          )}

          {run?.state === 'done' && run.effects.length > 0 && (
            <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--tint)] p-4" data-testid="effects-panel">
              <h3 className="text-sm font-bold text-[var(--ink)]">{c.effectsTitle}</h3>
              <ul className="mt-2 space-y-1.5">
                {run.effects.map((effect, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-[var(--ink)]">
                    <Check size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span className="break-words">{effect}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {run?.state === 'done' && (
            <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--card)] p-4" data-testid="download-panel">
              <h3 className="text-sm font-bold text-[var(--ink)]">{c.downloadTitle}</h3>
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
                  className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-[var(--burnt)] bg-[var(--card)] px-4 py-2.5 text-sm font-bold text-[var(--burnt)] transition-colors hover:bg-[var(--tint)]"
                >
                  <Download size={16} aria-hidden="true" /> {c.downloadReport}
                </a>
              </div>
            </div>
          )}

          {run?.state === 'escalated' && (
            <div className="mt-5 rounded-xl border border-[var(--hot)] bg-[var(--warn-soft)] p-4" data-testid="escalated-panel">
              <h3 className="text-sm font-bold text-[var(--warn)]">{c.escalatedTitle}</h3>
              <p className="mt-1 max-w-none text-sm text-[var(--warn)]">{c.escalatedBody}</p>
            </div>
          )}

          {run?.state === 'failed' && (
            <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--danger-soft)] p-4" data-testid="failed-panel">
              <h3 className="inline-flex items-center gap-2 text-sm font-bold text-[var(--danger)]">
                <AlertTriangle size={16} aria-hidden="true" /> {c.failedTitle}
              </h3>
              <p className="mt-1 max-w-none break-words text-sm text-[var(--danger)]">{run.error}</p>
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
                <div key={m.key} className="min-w-0 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2.5">
                  <dt className="text-sm font-bold uppercase tracking-wide text-[var(--muted)]">{m.label[lang]}</dt>
                  <dd className="mt-0.5 break-words text-sm font-bold text-[var(--ink)]">{m.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 max-w-none text-sm text-[var(--muted)]">{selectedRowIdx === undefined ? c.reportHint : c.findingsHint}</p>
            {run.findings.rows.length > 0 ? (
              <div className="mt-2 max-h-80 max-w-full overflow-auto rounded-xl border border-[var(--line)]" data-testid="findings-table-wrap">
                <table className="min-w-full border-collapse text-left text-sm">
                  <thead className="sticky top-0 bg-[var(--soft)]">
                    <tr>
                      {run.findings.columns.map((col) => (
                        <th key={col} className="border-b border-[var(--line)] px-2.5 py-2 font-bold whitespace-nowrap">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {run.findings.rows.map((row, idx) => (
                      <tr
                        key={idx}
                        onClick={selectedRowIdx !== undefined && idx !== selectedRowIdx && !busy ? () => void resetRun(idx) : undefined}
                        className={`${selectedRowIdx !== undefined && idx !== selectedRowIdx && !busy ? 'cursor-pointer hover:bg-[var(--tint)]' : ''} ${selectedRowIdx === idx ? 'bg-[var(--tint)] font-semibold' : idx % 2 ? 'bg-[var(--soft)]' : 'bg-[var(--card)]'}`}
                        aria-selected={selectedRowIdx === undefined ? undefined : selectedRowIdx === idx}
                      >
                        {run.findings!.columns.map((col) => (
                          <td key={col} className="max-w-[240px] truncate border-b border-[var(--line)] px-2.5 py-1.5 text-[var(--muted)]" title={row[col] ?? ''}>
                            {row[col] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-2 max-w-none text-sm text-[var(--muted)]">{c.noFindings}</p>
            )}

            {run.state === 'done' && run.draft && (
              <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--tint)] p-4" data-testid="send-links-panel">
                <h3 className="text-sm font-bold text-[var(--ink)]">{c.sendTitle}</h3>
                <p className="mt-1 max-w-none text-sm text-[var(--muted)]">{c.sendHint}</p>
                <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate font-semibold text-[var(--ink)]" title={subject}>{subject}</span>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(run.draft.text)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[var(--burnt)] bg-[var(--card)] px-3 py-1.5 text-sm font-bold text-[var(--burnt)]"
                  >
                    <MessageCircle size={13} aria-hidden="true" /> {c.waLabel}
                  </a>
                  <a
                    href={`mailto:?subject=${encodeURIComponent(subject ?? '')}&body=${encodeURIComponent(run.draft.text)}`}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[var(--burnt)] bg-[var(--card)] px-3 py-1.5 text-sm font-bold text-[var(--burnt)]"
                  >
                    <Mail size={13} aria-hidden="true" /> {c.mailLabel}
                  </a>
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="mt-3 max-w-none text-sm leading-relaxed text-[var(--muted)]">{c.noFindings}</p>
        )}
      </section>

      <section aria-labelledby="demo-audit-title" className="card-studio mt-5 min-w-0 !p-4 sm:!p-5 md:!p-6">
        <h2 id="demo-audit-title" className="font-display text-lg font-bold">{c.auditTitle}</h2>
        {!run || run.audit.length === 0 ? (
          <p className="mt-3 max-w-none text-sm text-[var(--muted)]">{c.auditEmpty}</p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--line)]" data-testid="audit-log">
            {run.audit.map((entry, i) => (
              <li key={i} className="min-w-0 py-2.5">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-mono text-sm text-[var(--muted)]">{fmtTime(entry.ts, lang)}</span>
                  <ActorBadge actor={entry.actor} label={c.actors[entry.actor]} />
                  <code className="min-w-0 break-all font-mono text-sm font-semibold text-[var(--muted)]">{entry.action}</code>
                </span>
                <span className="mt-1 block break-words text-sm leading-relaxed text-[var(--muted)]">{entry.summary}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default AgenticWorkbench;



