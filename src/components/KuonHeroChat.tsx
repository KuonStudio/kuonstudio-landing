import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ExternalLink, RefreshCw, Square } from 'lucide-react';
import { useCopy } from '@/lib/i18n';
import {
  checkKuonHealth,
  KuonApiError,
  streamKuonChat,
  type KuonChatMessage,
  type KuonMode,
  type KuonSource,
} from '@/lib/kuonClient';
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
    placeholderGeneral: 'Tanya apa saja…',
    placeholderBusiness: 'Tanya hitungan bisnis atau tempel tabel…',
    send: 'Kirim',
    stop: 'Stop',
    reset: 'Reset',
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
      { label: 'Presiden Indonesia sekarang', prompt: 'Siapa presiden Indonesia sekarang?' },
      { label: 'Kamu model AI apa?', prompt: 'Kamu model AI apa?' },
      { label: 'Tren AI lokal 2026', prompt: 'Ringkas tren AI lokal 2026' },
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
    placeholderGeneral: 'Ask anything…',
    placeholderBusiness: 'Ask a business calculation or paste a table…',
    send: 'Send',
    stop: 'Stop',
    reset: 'Clear',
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
      { label: 'Current Indonesian president', prompt: 'Who is the current president of Indonesia?' },
      { label: 'What model are you?', prompt: 'What model are you?' },
      { label: 'Local AI trends 2026', prompt: 'Summarize local AI trends in 2026' },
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
  notes?: string;
  sources?: KuonSource[];
  streaming?: boolean;
  errorCode?: string;
}

type LiveStatus = 'checking' | 'online' | 'busy' | 'standby';

/** Live Kuon 1 chat for the hero: streaming, mode toggle, quick prompts, sources. */
const KuonHeroChat = () => {
  const c = useCopy(COPY);
  const [mode, setMode] = useState<KuonMode>('general');
  const [status, setStatus] = useState<LiveStatus>('checking');
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    checkKuonHealth(controller.signal).then((health) => {
      setStatus(health.status === 'ok' ? (health.busy ? 'busy' : 'online') : 'standby');
    });
    return () => controller.abort();
  }, []);

  // Deep link from case dossiers: /?prompt=...&mode=business#top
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
    const hash = window.location.hash || '#top';
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${hash}`);

    // Slight delay so the router's hash scroll (#top) settles first.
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
    return c.genericErrorMsg;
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
    setLastPrompt(null);
    setInput('');
  };

  const sendMessage = async (rawPrompt: string, isRetry = false) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed || isStreaming) return;

    const historyForApi: KuonChatMessage[] = messages
      .filter((m) => !m.errorCode && (m.apiContent || m.content).trim().length > 0)
      .map((m) => ({ role: m.role, content: m.apiContent || m.content }));

    const nextHistory: KuonChatMessage[] = isRetry
      ? [
          ...historyForApi.filter(
            (m, i) => !(i === historyForApi.length - 1 && m.role === 'user' && m.content === trimmed)
          ),
          { role: 'user', content: trimmed },
        ]
      : [...historyForApi, { role: 'user', content: trimmed }];

    const userMsgId = `u-${Date.now()}`;
    const assistantMsgId = `a-${Date.now() + 1}`;

    setLastPrompt(trimmed);
    setInput('');
    setIsStreaming(true);
    setMessages((prev) => {
      const cleaned = isRetry ? prev.filter((m) => !m.errorCode) : prev;
      const base =
        isRetry && cleaned[cleaned.length - 1]?.role === 'user'
          ? cleaned
          : [...cleaned, { id: userMsgId, role: 'user' as const, content: trimmed, apiContent: trimmed }];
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
      ? { dot: 'bg-[#788c5d] animate-pulse-dot', text: c.live }
      : status === 'busy'
        ? { dot: 'bg-[#6a9bcc] animate-pulse-dot', text: c.busy }
        : status === 'standby'
          ? { dot: 'bg-[#d97757]', text: c.waking }
          : { dot: 'bg-[#b0aea5]', text: c.connecting };
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  const waiting = isStreaming && Boolean(lastAssistant?.streaming) && !lastAssistant?.content.trim();

  return (
    <div className="w-full max-w-2xl mx-auto rounded-2xl border border-[#e8e6dc] bg-white shadow-[0_8px_32px_rgba(20,20,19,0.06)] text-left">
      <div className="flex items-center justify-between gap-3 px-4 pt-3.5">
        <span role="status" className="inline-flex items-center gap-2 font-display text-xs font-medium text-[#141413]/65">
          <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} aria-hidden="true" />
          {statusMeta.text}
        </span>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={reset}
            className="font-display text-xs font-medium text-[#141413]/55 transition-colors hover:text-[#141413]"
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
                <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#141413] px-4 py-2.5 text-[15px] leading-relaxed text-[#faf9f5] whitespace-pre-wrap break-words">
                  {msg.content}
                </div>
              </div>
            ) : (
              <div key={msg.id} className="max-w-[94%]">
                {msg.errorCode ? (
                  <div className="rounded-xl border border-[#d97757]/50 bg-[#d97757]/10 px-4 py-3 text-[15px] text-[#141413]">
                    {msg.content}
                    {lastPrompt && (
                      <div className="mt-2.5">
                        <button
                          type="button"
                          onClick={() => sendMessage(lastPrompt, true)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#141413] px-3 py-1.5 font-display text-xs font-semibold text-[#faf9f5] hover:bg-[#98482f]"
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          {c.retry}
                        </button>
                      </div>
                    )}
                  </div>
                ) : waiting && msg.id === lastAssistant?.id ? (
                  <p className="flex items-center gap-2 text-[15px] text-[#141413]/60" aria-live="polite">
                    <span className="h-2 w-2 rounded-full bg-[#788c5d] animate-pulse-dot" aria-hidden="true" />
                    {c.waiting}
                  </p>
                ) : (
                  <div className="text-[15px] leading-relaxed text-[#141413] break-words whitespace-pre-wrap">
                    {msg.content ? renderFormattedContent(msg.content) : null}
                    {msg.streaming && (
                      <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-[#788c5d] align-middle" aria-hidden="true" />
                    )}
                  </div>
                )}
                {msg.notes && <NotesDisclosure label={c.notesLabel} notes={msg.notes} />}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#e8e6dc] pt-2.5">
                    <span className="font-display text-[11px] font-semibold uppercase tracking-wide text-[#141413]/55">
                      {c.sourcesLabel}
                    </span>
                    {msg.sources.map((src, idx) =>
                      src.url ? (
                        <a
                          key={`${src.url}-${idx}`}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#e8e6dc] bg-[#faf9f5] px-2.5 py-1 font-display text-xs font-medium text-[#5f7148] transition-colors hover:border-[#788c5d] hover:text-[#98482f]"
                        >
                          <span className="font-mono font-semibold shrink-0">[{idx + 1}]</span>
                          <span className="truncate">{src.title}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        <span
                          key={`${src.title}-${idx}`}
                          className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#e8e6dc] bg-[#faf9f5] px-2.5 py-1 font-display text-xs font-medium text-[#141413]/70"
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
          className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-[#141413] outline-none placeholder:text-[#b0aea5]"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="inline-flex rounded-full border border-[#e8e6dc] bg-[#faf9f5] p-0.5 font-display text-xs font-medium">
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
                  setLastPrompt(null);
                }}
                className={`rounded-full px-3 py-1.5 transition-colors disabled:opacity-50 ${
                  mode === m ? 'bg-[#141413] text-[#faf9f5]' : 'text-[#141413]/70 hover:text-[#141413]'
                }`}
              >
                {m === 'general' ? c.general : c.business}
              </button>
            ))}
          </div>

          {isStreaming ? (
            <button
              type="button"
              onClick={stop}
              aria-label={c.stop}
              title={c.stop}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#d97757] text-white transition-colors hover:bg-[#141413]"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label={c.send}
              title={c.send}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#141413] text-[#faf9f5] transition-colors hover:bg-[#98482f] disabled:opacity-35"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>

      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2 border-t border-[#e8e6dc] px-4 py-3">
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={isStreaming}
              onClick={() => sendMessage(preset.prompt)}
              className="rounded-full border border-[#e8e6dc] bg-white px-3.5 py-1.5 font-display text-xs font-medium text-[#141413]/80 transition-colors hover:border-[#141413] hover:text-[#141413] disabled:opacity-50"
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
