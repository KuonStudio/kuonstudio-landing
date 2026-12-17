import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ArrowUp, ExternalLink, FileText, Paperclip, RefreshCw, Square, X } from 'lucide-react';
import { useCopy } from '@/lib/i18n';
import {
  checkKuonHealth,
  KuonApiError,
  streamKuonChat,
  type KuonChatMessage,
  type KuonMode,
  type KuonSource,
} from '@/lib/kuonClient';
import {
  ACCEPTED_ATTACHMENT_TYPES,
  buildAttachmentApiContent,
  formatFileSize,
  parseAttachmentFile,
  type AttachedFile,
  type AttachmentErrorCode,
} from '@/lib/kuonAttachment';
import { NotesDisclosure } from '@/components/NotesDisclosure';
import { renderFormattedContent } from '@/components/kuonRender';

const COPY = {
  id: {
    live: 'Kuon 1 · Live',
    busy: 'Kuon 1 · Sibuk',
    connecting: 'Menghubungkan…',
    waking: 'Kuon 1 · Sedang bangun…',
    general: 'Umum',
    business: 'Bisnis',
    placeholderGeneral: 'Tanya apa saja atau lampirkan file…',
    placeholderBusiness: 'Tanya hitungan bisnis, tempel tabel, atau lampirkan Excel/CSV/PDF…',
    send: 'Kirim',
    stop: 'Stop',
    reset: 'Reset',
    attachFile: 'Lampirkan file (XLSX, CSV, TSV, DOCX, PDF, TXT, MD, JSON · maks. 5 MB)',
    attachLabel: 'Lampiran',
    parsingFile: 'Membaca file…',
    removeFile: 'Hapus lampiran',
    dropHint: 'Lepaskan file untuk melampirkan ke Kuon 1',
    defaultAttachPrompt: 'Tolong ringkas dan analisis isi lampiran ini.',
    linesUnit: 'baris',
    fileTruncated: 'terlalu besar, hanya bagian awal yang dikirim ke Kuon 1',
    errUnsupported: 'Format belum didukung. Gunakan .xlsx, .csv, .tsv, .docx, .pdf, .txt, .md, atau .json.',
    errLegacyXls: 'Format Excel lama (.xls) belum didukung. Simpan ulang sebagai .xlsx atau .csv.',
    errTooLarge: 'Ukuran file melebihi batas (maks. 5 MB untuk XLSX/DOCX/PDF, 1 MB untuk file teks).',
    errBinary: 'File tampak bukan teks murni (biner/rusak) sehingga tidak aman dibaca.',
    errEmpty: 'File kosong dan tidak berisi teks atau tabel yang bisa dibaca.',
    errPdfScanned: 'PDF ini tampak hasil scan/gambar tanpa lapisan teks. Ekspor PDF teks atau salin ke CSV/TXT.',
    errEncryptedPdf: 'PDF ini terkunci password. Buka proteksi password-nya dulu sebelum diunggah.',
    errCorrupt: 'File rusak atau format internalnya tidak valid sehingga tidak bisa dibaca dengan aman.',
    errZipTooLarge: 'Isi dokumen terlalu besar saat diekstrak. Kurangi jumlah baris atau bagi per sheet.',
    errRead: 'Gagal membaca file dari perangkat Anda. Coba pilih ulang.',
    payloadTooLargeMsg: 'Lampiran terlalu besar untuk satu permintaan. Kurangi ukuran file lalu coba lagi.',
    waiting: 'Mencari bukti & memproses…',
    notesLabel: 'Catatan hitungan',
    sourcesLabel: 'Sumber',
    retry: 'Coba lagi',
    wakingMsg: 'Kuon 1 sedang menyala. Tunggu sebentar lalu coba lagi.',
    rateLimitMsg: 'Terlalu banyak permintaan dalam semenit. Tunggu sebentar ya.',
    notConfiguredMsg: 'Kuon 1 belum terhubung.',
    contextLimitMsg: 'Percakapan terlalu panjang. Klik Reset untuk mulai baru.',
    genericErrorMsg: 'Kuon 1 belum bisa menjawab sekarang. Silakan coba lagi.',
    presetsGeneral: [
      { label: 'Balas keluhan', prompt: 'Pelanggan menulis, “Paket saya terlambat dua hari.” Buat balasan singkat yang meminta nomor pesanan tanpa menjanjikan tanggal tiba.' },
      { label: 'Rangkum ulasan', prompt: 'Ulasan kedai: “Kopinya enak, tapi antre lama”, “Kasirnya ramah”, “Menunggu 25 menit untuk satu latte”. Ringkas keluhan yang berulang dan sarankan satu tindakan.' },
      { label: 'Hitung penawaran', prompt: 'Pelanggan memesan 40 nasi kotak seharga Rp45.000 per kotak. Hitung totalnya dan buat penawaran singkat. Ongkir belum termasuk.' },
    ],
    presetsBusiness: [
      {
        label: 'Margin kotor',
        prompt: 'Pendapatan bulan ini Rp200.000.000 dan HPP Rp140.000.000. Berapa margin kotornya?',
      },
      {
        label: 'Omzet 2 minggu',
        prompt: '| Periode | Omzet |\n|---|---|\n| Minggu 1 | Rp25.000.000 |\n| Minggu 2 | Rp20.000.000 |\nBerapa perubahan omzet dari Minggu 1 ke Minggu 2?',
      },
      {
        label: 'Produk terlaris',
        prompt: 'Produk\tOmzet\nKopi Susu\t15000000\nTeh Tarik\t41000000\nRoti Bakar\t10000000\nProduk mana omzet tertinggi dan berapa persen porsinya?',
      },
    ],
  },
  en: {
    live: 'Kuon 1 · Live',
    busy: 'Kuon 1 · Busy',
    connecting: 'Connecting…',
    waking: 'Kuon 1 · Waking up…',
    general: 'General',
    business: 'Business',
    placeholderGeneral: 'Ask anything or attach a file…',
    placeholderBusiness: 'Ask a business calculation, paste a table, or attach Excel/CSV/PDF…',
    send: 'Send',
    stop: 'Stop',
    reset: 'Clear',
    attachFile: 'Attach file (XLSX, CSV, TSV, DOCX, PDF, TXT, MD, JSON · max 5 MB)',
    attachLabel: 'Attach',
    parsingFile: 'Reading file…',
    removeFile: 'Remove attachment',
    dropHint: 'Drop file to attach to Kuon 1',
    defaultAttachPrompt: 'Please summarize and analyze this attachment.',
    linesUnit: 'lines',
    fileTruncated: 'too large, only the first part is sent to Kuon 1',
    errUnsupported: 'Unsupported format. Please upload .xlsx, .csv, .tsv, .docx, .pdf, .txt, .md, or .json.',
    errLegacyXls: 'Legacy .xls format is not supported. Please re-save as .xlsx or .csv.',
    errTooLarge: 'File exceeds the limit (max 5 MB for XLSX/DOCX/PDF, 1 MB for plain text).',
    errBinary: 'File looks like binary or corrupted data and cannot be read safely.',
    errEmpty: 'File is empty and contains no readable text or table rows.',
    errPdfScanned: 'This PDF appears to be a scanned image without selectable text. Export text PDF or CSV/TXT.',
    errEncryptedPdf: 'This PDF is password-protected. Unlock it first before attaching.',
    errCorrupt: 'File appears corrupted or malformed and could not be read safely.',
    errZipTooLarge: 'Decompressed document content exceeds safety limits. Split by sheet or date range.',
    errRead: 'Could not read that file. Please try selecting it again.',
    payloadTooLargeMsg: 'Attachment payload is too large. Shorten the file and try again.',
    waiting: 'Searching & thinking…',
    notesLabel: 'Calculation notes',
    sourcesLabel: 'Sources',
    retry: 'Retry',
    wakingMsg: 'Kuon 1 is waking up. Wait a few seconds, then try again.',
    rateLimitMsg: 'Too many requests this minute. Please pause briefly.',
    notConfiguredMsg: 'Kuon 1 is not connected yet.',
    contextLimitMsg: 'Conversation too long. Click Clear to start fresh.',
    genericErrorMsg: 'Kuon 1 could not answer right now. Please try again.',
    presetsGeneral: [
      { label: 'Reply to a complaint', prompt: 'A customer says, “My parcel is two days late.” Draft a short reply asking for the order number without promising a delivery date.' },
      { label: 'Summarize reviews', prompt: 'Café reviews: “Great coffee but a long queue”, “Friendly cashier”, “Waited 25 minutes for one latte”. Summarize the recurring complaint and suggest one action.' },
      { label: 'Calculate a quote', prompt: 'A customer wants 40 boxed lunches at Rp45,000 each. Calculate the total and draft a short quote. Delivery is not included.' },
    ],
    presetsBusiness: [
      {
        label: 'Gross margin',
        prompt: 'Monthly revenue is Rp200,000,000 and COGS is Rp140,000,000. What is the gross margin?',
      },
      {
        label: '2-week revenue',
        prompt: '| Period | Revenue |\n|---|---|\n| Week 1 | Rp25,000,000 |\n| Week 2 | Rp20,000,000 |\nWhat is the percentage change in revenue from Week 1 to Week 2?',
      },
      {
        label: 'Top product',
        prompt: 'Product\tRevenue\nIced Coffee\t15000000\nTeh Tarik\t41000000\nToast\t10000000\nWhich product has the highest revenue and what is its share?',
      },
    ],
  },
};

interface LiveMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  apiContent?: string;
  attachmentName?: string;
  notes?: string;
  sources?: KuonSource[];
  streaming?: boolean;
  errorCode?: string;
}

interface LastPayload {
  display: string;
  api: string;
  attachmentName?: string;
}

type LiveStatus = 'checking' | 'online' | 'busy' | 'standby';

/** Live Kuon 1 chat for the hero: streaming, mode toggle, safe file attachments, quick prompts, sources. */
const KuonHeroChat = () => {
  const c = useCopy(COPY);
  const [mode, setMode] = useState<KuonMode>('general');
  const [status, setStatus] = useState<LiveStatus>('checking');
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const [input, setInput] = useState('');
  const [attachedFile, setAttachedFile] = useState<AttachedFile | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [lastPayload, setLastPayload] = useState<LastPayload | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    checkKuonHealth(controller.signal).then((health) => {
      setStatus(health.status === 'ok' ? (health.busy ? 'busy' : 'online') : 'standby');
    });
    return () => controller.abort();
  }, []);

  // Deep link from case dossiers: /?prompt=...&mode=business#produk
  // Prefill and focus only — never auto-send, so a shared link cannot
  // unexpectedly burn VPS CPU. The visitor reviews, edits, then presses Enter.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const prompt = params.get('prompt');
    const requestedMode = params.get('mode');
    if (!prompt && requestedMode !== 'business' && requestedMode !== 'general') return;
    if (requestedMode === 'business' || requestedMode === 'general') setMode(requestedMode);
    if (prompt) setInput(prompt.slice(0, 2000));

    const clean = new URLSearchParams(window.location.search);
    clean.delete('prompt');
    clean.delete('mode');
    const qs = clean.toString();
    const hash = window.location.hash || '#produk';
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${hash}`);

    // Slight delay so the router's hash scroll (#produk) settles first.
    const timer = window.setTimeout(() => {
      textareaRef.current?.focus({ preventScroll: true });
      textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 450);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, isStreaming]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const mapError = (code: string): string => {
    if (code === 'waking_up') return c.wakingMsg;
    if (code === 'rate_limited') return c.rateLimitMsg;
    if (code === 'not_configured') return c.notConfiguredMsg;
    if (code === 'context_length_exceeded') return c.contextLimitMsg;
    if (code === 'payload_too_large') return c.payloadTooLargeMsg;
    return c.genericErrorMsg;
  };

  const mapAttachmentError = (code: AttachmentErrorCode): string => {
    if (code === 'unsupported_type') return c.errUnsupported;
    if (code === 'legacy_xls') return c.errLegacyXls;
    if (code === 'file_too_large') return c.errTooLarge;
    if (code === 'binary_file') return c.errBinary;
    if (code === 'empty_file') return c.errEmpty;
    if (code === 'pdf_scanned') return c.errPdfScanned;
    if (code === 'encrypted_pdf') return c.errEncryptedPdf;
    if (code === 'corrupt_file') return c.errCorrupt;
    if (code === 'zip_too_large') return c.errZipTooLarge;
    return c.errRead;
  };

  const processFile = async (file: File | null | undefined) => {
    if (!file || isStreaming || isParsingFile) return;
    setFileError(null);
    setIsParsingFile(true);
    try {
      const parsed = await parseAttachmentFile(file);
      if ('errorCode' in parsed) {
        setFileError(mapAttachmentError(parsed.errorCode));
        return;
      }
      setAttachedFile(parsed.file);
      textareaRef.current?.focus();
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    await processFile(file);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (isStreaming) return;
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isStreaming) return;
    const file = e.dataTransfer.files?.[0];
    await processFile(file);
  };

  const stop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setMessages((prev) => prev.map((m) => (m.streaming ? { ...m, streaming: false } : m)));
  };

  const reset = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setMessages([]);
    setLastPayload(null);
    setAttachedFile(null);
    setFileError(null);
    setInput('');
  };

  const sendMessage = async (
    rawPrompt: string,
    options: { isRetry?: boolean; retryPayload?: LastPayload; fileOverride?: AttachedFile | null } = {}
  ) => {
    const { isRetry = false, retryPayload, fileOverride } = options;
    if (isStreaming) return;

    const activeFile = fileOverride !== undefined ? fileOverride : isRetry ? null : attachedFile;
    let displayText: string;
    let apiText: string;
    let attachmentName: string | undefined;

    if (isRetry && retryPayload) {
      displayText = retryPayload.display;
      apiText = retryPayload.api;
      attachmentName = retryPayload.attachmentName;
    } else {
      const trimmed = rawPrompt.trim();
      if (!trimmed && !activeFile) return;
      displayText = trimmed || c.defaultAttachPrompt;
      apiText = activeFile ? buildAttachmentApiContent(activeFile, displayText) : displayText;
      attachmentName = activeFile?.name;
    }

    const historyForApi: KuonChatMessage[] = messages
      .filter((m) => !m.errorCode && (m.apiContent || m.content).trim().length > 0)
      .map((m) => ({ role: m.role, content: m.apiContent || m.content }));

    const nextHistory: KuonChatMessage[] = isRetry
      ? [
          ...historyForApi.filter(
            (m, i) => !(i === historyForApi.length - 1 && m.role === 'user' && m.content === apiText)
          ),
          { role: 'user', content: apiText },
        ]
      : [...historyForApi, { role: 'user', content: apiText }];

    const userMsgId = `u-${Date.now()}`;
    const assistantMsgId = `a-${Date.now() + 1}`;

    setLastPayload({ display: displayText, api: apiText, attachmentName });
    if (!isRetry) {
      setInput('');
      setAttachedFile(null);
      setFileError(null);
    }
    setIsStreaming(true);
    setMessages((prev) => {
      const cleaned = isRetry ? prev.filter((m) => !m.errorCode) : prev;
      const base =
        isRetry && cleaned[cleaned.length - 1]?.role === 'user'
          ? cleaned
          : [
              ...cleaned,
              {
                id: userMsgId,
                role: 'user' as const,
                content: displayText,
                apiContent: apiText,
                attachmentName,
              },
            ];
      return [...base, { id: assistantMsgId, role: 'assistant' as const, content: '', streaming: true }];
    });

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const result = await streamKuonChat({
        messages: nextHistory,
        mode,
        signal: controller.signal,
        onToken: (delta) => {
          setMessages((prev) => prev.map((m) => (m.id === assistantMsgId ? { ...m, content: m.content + delta } : m)));
        },
        onMeta: ({ notes, sources }) => {
          setMessages((prev) => prev.map((m) => (m.id === assistantMsgId ? { ...m, notes, sources } : m)));
        },
      });
      setStatus('online');
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content: result.content || m.content,
                notes: result.notes || m.notes,
                sources: result.sources.length ? result.sources : m.sources,
                streaming: false,
              }
            : m
        )
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages((prev) => prev.map((m) => (m.id === assistantMsgId ? { ...m, streaming: false } : m)));
      } else {
        const code = err instanceof KuonApiError ? err.code : 'waking_up';
        if (code === 'waking_up') setStatus('standby');
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, content: mapError(code), errorCode: code, streaming: false } : m
          )
        );
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setIsStreaming(false);
    }
  };

  const presets = mode === 'business' ? c.presetsBusiness : c.presetsGeneral;
  const placeholder = mode === 'business' ? c.placeholderBusiness : c.placeholderGeneral;
  const statusMeta =
    status === 'online'
      ? { dot: 'bg-[var(--success)] animate-pulse-dot', text: c.live }
      : status === 'busy'
        ? { dot: 'bg-[var(--hot)] animate-pulse-dot', text: c.busy }
        : status === 'standby'
          ? { dot: 'bg-[var(--hot)]', text: c.waking }
          : { dot: 'bg-[var(--soft)]', text: c.connecting };
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  const waiting = isStreaming && Boolean(lastAssistant?.streaming) && !lastAssistant?.content.trim();

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative w-full max-w-2xl mx-auto rounded-[1.32rem] border bg-[var(--card)] shadow-[0_8px_32px_rgba(33, 22, 9,0.06)] text-left transition-colors ${
        isDragging ? 'border-[var(--burnt)] ring-2 ring-[var(--burnt)]' : 'border-[var(--line)]'
      }`}
    >
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-[1.32rem] border-2 border-dashed border-[var(--burnt)] bg-white/92">
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2 font-display text-xs font-semibold text-[var(--card)] shadow-sm">
            <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
            {c.dropHint}
          </div>
        </div>
      )}
      <div className="flex items-center justify-between gap-3 px-4 pt-3.5">
        <span role="status" className="inline-flex items-center gap-2 font-display text-xs font-medium text-[var(--muted)]">
          <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} aria-hidden="true" />
          {statusMeta.text}
        </span>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={reset}
            className="font-display text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            {c.reset}
          </button>
        )}
      </div>

      {messages.length > 0 && (
        <div
          ref={listRef}
          role="log"
          aria-label="Kuon 1"
          aria-live="polite"
          tabIndex={0}
          className="mt-3 max-h-[360px] overflow-y-auto px-4 pb-4 space-y-4"
        >
          {messages.map((msg) =>
            msg.role === 'user' ? (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-[1.32rem] rounded-br-sm bg-[var(--ink)] px-4 py-2.5 text-[15px] leading-relaxed text-[var(--card)] whitespace-pre-wrap break-words">
                  {msg.attachmentName && (
                    <div className="mb-1.5 inline-flex max-w-full items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-xs text-[var(--card)]">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                      <span className="truncate">{msg.attachmentName}</span>
                    </div>
                  )}
                  <div>{msg.content}</div>
                </div>
              </div>
            ) : (
              <div key={msg.id} className="max-w-[94%]">
                {msg.errorCode ? (
                  <div className="rounded-xl border border-[var(--deep)] bg-[var(--tint)] px-4 py-3 text-[15px] text-[var(--ink)]">
                    {msg.content}
                    {lastPayload && (
                      <div className="mt-2.5">
                        <button
                          type="button"
                          onClick={() => sendMessage(lastPayload.display, { isRetry: true, retryPayload: lastPayload })}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink)] px-3 py-1.5 font-display text-xs font-semibold text-[var(--card)] hover:bg-[var(--ink-hover)]"
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          {c.retry}
                        </button>
                      </div>
                    )}
                  </div>
                ) : waiting && msg.id === lastAssistant?.id ? (
                  <p className="flex items-center gap-2 text-[15px] text-[var(--muted)]" aria-live="polite">
                    <span className="h-2 w-2 rounded-full bg-[var(--success)] animate-pulse-dot" aria-hidden="true" />
                    {c.waiting}
                  </p>
                ) : (
                  <div className="text-[15px] leading-relaxed text-[var(--ink)] break-words whitespace-pre-wrap">
                    {msg.content ? renderFormattedContent(msg.content) : null}
                    {msg.streaming && (
                      <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-[var(--success)] align-middle" aria-hidden="true" />
                    )}
                  </div>
                )}
                {msg.notes && <NotesDisclosure label={c.notesLabel} notes={msg.notes} />}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[var(--line)] pt-2.5">
                    <span className="font-display text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                      {c.sourcesLabel}
                    </span>
                    {msg.sources.map((src, idx) =>
                      src.url ? (
                        <a
                          key={`${src.url}-${idx}`}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1 font-display text-xs font-medium text-[var(--success)] transition-colors hover:border-[var(--success)] hover:text-[var(--burnt)]"
                        >
                          <span className="font-mono font-semibold shrink-0">[{idx + 1}]</span>
                          <span className="truncate">{src.title}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        <span
                          key={`${src.title}-${idx}`}
                          className="inline-flex max-w-full items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1 font-display text-xs font-medium text-[var(--muted)]"
                        >
                          <span className="font-mono font-semibold shrink-0">[{idx + 1}]</span>
                          <span className="truncate">{src.title}</span>
                        </span>
                      )
                    )}
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="px-4 pb-4 pt-2"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_ATTACHMENT_TYPES}
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />

        {attachedFile && (
          <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-[var(--deep)] bg-[var(--tint)] px-3 py-2 text-xs text-[var(--ink)]">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="h-4 w-4 shrink-0 text-[var(--burnt)]" aria-hidden="true" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate font-mono font-semibold text-[var(--ink)]">{attachedFile.name}</span>
                  <span className="shrink-0 font-mono text-[11px] text-[var(--muted)]">
                    {formatFileSize(attachedFile.sizeBytes)} · {attachedFile.lineCount} {c.linesUnit}
                  </span>
                </div>
                {attachedFile.truncated && (
                  <p className="mt-0.5 text-[11px] text-[var(--burnt)]">{c.fileTruncated}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAttachedFile(null);
                setFileError(null);
              }}
              aria-label={c.removeFile}
              title={c.removeFile}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--soft)] hover:text-[var(--ink)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {fileError && (
          <div
            role="alert"
            className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-[var(--warn)] bg-[var(--warn-soft)] px-3 py-2 text-xs text-[var(--ink)]"
          >
            <span>{fileError}</span>
            <button
              type="button"
              onClick={() => setFileError(null)}
              aria-label={c.removeFile}
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--soft)]"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        )}

        <textarea
          ref={textareaRef}
          rows={2}
          maxLength={2000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendMessage(input);
            }
          }}
          placeholder={placeholder}
          aria-label="Kuon 1"
          className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="modes inline-flex font-display text-xs">
              {(['general', 'business'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  disabled={isStreaming}
                  onClick={() => {
                    if (mode === m) return;
                    abortRef.current?.abort();
                    abortRef.current = null;
                    setIsStreaming(false);
                    setMode(m);
                    setMessages([]);
                    setLastPayload(null);
                    setAttachedFile(null);
                    setFileError(null);
                  }}
                  className="px-3 py-1.5 disabled:opacity-50"
                >
                  {m === 'general' ? c.general : c.business}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={isStreaming || isParsingFile}
              onClick={() => fileInputRef.current?.click()}
              title={c.attachFile}
              aria-label={c.attachFile}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 font-display text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--burnt)] hover:text-[var(--burnt)] disabled:opacity-40"
            >
              <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{isParsingFile ? c.parsingFile : c.attachLabel}</span>
            </button>
          </div>

          {isStreaming ? (
            <button
              type="button"
              onClick={stop}
              aria-label={c.stop}
              title={c.stop}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--hot)] text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--card)]"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() && !attachedFile}
              aria-label={c.send}
              title={c.send}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--card)] transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-35"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>

      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2 border-t border-[var(--line)] px-4 py-3">
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={isStreaming}
              onClick={() => sendMessage(preset.prompt, { fileOverride: null })}
              className="rounded-full border border-[var(--line)] bg-[var(--card)] px-3.5 py-1.5 font-display text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)] disabled:opacity-50"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default KuonHeroChat;
