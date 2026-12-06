import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUp,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Paperclip,
  RefreshCw,
  RotateCcw,
  Square,
  X,
} from "lucide-react";
import { useCopy, useLang } from "@/lib/i18n";
import { waLink } from "@/lib/contact";
import {
  checkKuonHealth,
  KuonApiError,
  streamKuonChat,
  type KuonChatMessage,
  type KuonMode,
  type KuonSource,
} from "@/lib/kuonClient";

interface AttachedFile {
  name: string;
  content: string;
  truncated: boolean;
}

interface DisplayMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  apiContent?: string;
  attachmentName?: string;
  notes?: string;
  sources?: KuonSource[];
  streaming?: boolean;
  errorCode?: string;
}

const MAX_ATTACHMENT_CHARS = 24_000;
const ACCEPTED_FILE_TYPES = ".csv,.tsv,.txt,.md,.json,text/plain,text/csv,text/tab-separated-values";

interface PresetItem {
  label: string;
  prompt: string;
}

const COPY = {
  id: {
    eyebrow: "Demo interaktif",
    title: "Tanya Kuon AI",
    body: "Tempel tabel penjualan dan minta Kuon membandingkan omzet minggu ini dengan minggu lalu. Untuk topik lain, pilih Umum.",
    ctaPrimary: "Hubungi Kuon Studio",
    ctaFullPage: "Buka halaman Kuon AI",
    ctaBackHome: "Kembali ke Kuon Studio",
    waLabel: "Tanya lewat WhatsApp",
    waText: "Halo Kuon Studio, saya ingin bertanya tentang Kuon AI untuk bisnis saya.",
    footnote:
      "Cek jawaban Kuon sebelum kamu memakai angkanya untuk mengambil keputusan.",
    playgroundTitle: "Percakapan",
    modeLabel: "Topik percakapan",
    messageLabel: "Pesan untuk Kuon",
    statusChecking: "Memeriksa status…",
    statusOnline: "Aktif",
    statusBusy: "Aktif · sedang memproses",
    statusStandby: "Belum terhubung",
    modeBusiness: "Bisnis",
    modeGeneral: "Umum",
    reset: "Hapus percakapan",
    welcomeBusiness:
      "Apa yang ingin kamu hitung? Kirim tabel, lampirkan dokumen, atau pilih contoh di atas.",
    welcomeGeneral:
      "Apa yang ingin kamu ketahui? Tulis pertanyaan atau pilih contoh di atas.",
    placeholderBusiness: "Tanya soal bisnis, tempel tabel, atau unggah dokumen…",
    placeholderGeneral: "Tanyakan apa saja atau cek info terbaru…",
    send: "Kirim",
    stop: "Hentikan",
    attachFile: "Lampirkan file (.csv, .tsv, .txt, .md, .json)",
    removeFile: "Hapus lampiran",
    fileTruncated: "hanya 24.000 karakter pertama",
    fileError: "File tidak bisa dibaca. Gunakan file teks seperti .csv, .tsv, .txt, atau .md.",
    defaultFilePrompt: "Ringkas poin utama dan angka penting dari dokumen ini.",
    notesLabel: "Catatan hitungan",
    sourcesLabel: "Sumber",
    you: "Kamu",
    kuon: "Kuon AI",
    retry: "Coba lagi",
    wakingMsg:
      "Kuon AI sedang menyiapkan layanan. Tunggu beberapa detik lalu tekan Coba lagi.",
    rateLimitMsg:
      "Terlalu banyak permintaan dalam satu menit. Tunggu sebentar lalu coba lagi.",
    notConfiguredMsg:
      "Kuon AI belum terhubung. Hubungi Kuon Studio jika kamu perlu bantuan.",
    contextLimitMsg:
      "Percakapan terlalu panjang. Coba ringkas pesan atau pilih Hapus percakapan.",
    genericErrorMsg: "Kuon AI belum bisa menjawab sekarang. Silakan coba lagi.",
    presetsBusiness: [
      {
        label: "Omzet 2 minggu",
        prompt:
          "| Periode | Omzet |\n|---|---|\n| Minggu 1 | Rp25.000.000 |\n| Minggu 2 | Rp20.000.000 |\nBerapa perubahan omzet dari Minggu 1 ke Minggu 2?",
      },
      {
        label: "Tabel produk (TSV)",
        prompt:
          "Produk\tOmzet\nKopi Susu\t15000000\nTeh Tarik\t41000000\nRoti Bakar\t10000000\nProduk mana dengan omzet tertinggi dan berapa persen porsinya?",
      },
      {
        label: "Margin kotor",
        prompt:
          "Pendapatan bulan ini Rp200.000.000 dan harga pokok penjualan Rp140.000.000. Berapa persentase margin kotor bulan ini?",
      },
      {
        label: "Titik impas (BEP)",
        prompt:
          "Biaya tetap per bulan Rp15.000.000, harga jual per unit Rp50.000, biaya variabel per unit Rp20.000. Berapa titik impas?",
      },
      {
        label: "Laba cabang",
        prompt: "Berapa laba bersih cabang Surabaya bulan Maret kemarin?",
      },
    ] as PresetItem[],
    presetsGeneral: [
      {
        label: "Presiden Indonesia sekarang",
        prompt: "Siapa presiden Indonesia sekarang?",
      },
      {
        label: "Identitas model",
        prompt: "Kamu dasarnya model apa?",
      },
      {
        label: "Suku bunga BI terbaru",
        prompt: "Berapa suku bunga acuan Bank Indonesia terbaru?",
      },
    ] as PresetItem[],
  },
  en: {
    eyebrow: "Interactive demo",
    title: "Ask Kuon AI",
    body: "Paste a sales table and ask Kuon to compare this week’s revenue with last week’s. For other topics, choose General.",
    ctaPrimary: "Contact Kuon Studio",
    ctaFullPage: "Open the Kuon AI page",
    ctaBackHome: "Back to Kuon Studio",
    waLabel: "Ask on WhatsApp",
    waText: "Hi Kuon Studio, I just tried Kuon AI on your site and would like to discuss deploying AI for my business.",
    footnote:
      "Check Kuon’s figures before using them to make a decision.",
    playgroundTitle: "Conversation",
    modeLabel: "Conversation topic",
    messageLabel: "Message for Kuon",
    statusChecking: "Checking status…",
    statusOnline: "Online",
    statusBusy: "Live · processing",
    statusStandby: "Not connected",
    modeBusiness: "Business",
    modeGeneral: "General",
    reset: "Clear conversation",
    welcomeBusiness:
      "What would you like to calculate? Paste a table, attach a document, or choose an example above.",
    welcomeGeneral:
      "What would you like to know? Ask a question or choose an example above.",
    placeholderBusiness: "Ask a business question, paste a table, or attach a file…",
    placeholderGeneral: "Ask anything or look up current facts…",
    send: "Send",
    stop: "Stop",
    attachFile: "Attach file (.csv, .tsv, .txt, .md, .json)",
    removeFile: "Remove attachment",
    fileTruncated: "first 24,000 characters only",
    fileError: "Could not read that file. Use a plain text file such as .csv, .tsv, .txt, or .md.",
    defaultFilePrompt: "Summarize the key points and numbers from this document.",
    notesLabel: "Calculation notes",
    sourcesLabel: "Sources",
    you: "You",
    kuon: "Kuon AI",
    retry: "Retry",
    wakingMsg:
      "Kuon AI is starting up. Wait a few seconds and click Retry.",
    rateLimitMsg: "Too many requests in one minute. Please pause briefly and try again.",
    notConfiguredMsg:
      "Kuon AI is not connected. Contact Kuon Studio for help.",
    contextLimitMsg:
      "This conversation is too long. Shorten your message or choose Clear conversation.",
    genericErrorMsg: "Kuon AI could not answer right now. Please try again.",
    presetsBusiness: [
      {
        label: "2-week revenue",
        prompt:
          "| Period | Revenue |\n|---|---|\n| Week 1 | Rp25,000,000 |\n| Week 2 | Rp20,000,000 |\nWhat is the percentage change in revenue from Week 1 to Week 2?",
      },
      {
        label: "Product table (TSV)",
        prompt:
          "Product\tRevenue\nIced Coffee\t15000000\nTeh Tarik\t41000000\nToast\t10000000\nWhich product has the highest revenue and what is its share?",
      },
      {
        label: "Gross margin",
        prompt:
          "Monthly revenue is Rp200,000,000 and COGS is Rp140,000,000. What is the gross margin?",
      },
      {
        label: "Break-even units",
        prompt:
          "Fixed costs are Rp15,000,000, unit selling price is Rp50,000, unit variable cost is Rp20,000. What is the break-even units?",
      },
      {
        label: "Branch profit",
        prompt: "What was the net profit for the Surabaya branch last March?",
      },
    ] as PresetItem[],
    presetsGeneral: [
      {
        label: "Current Indonesian president",
        prompt: "Who is the current president of Indonesia?",
      },
      {
        label: "Model identity",
        prompt: "What base model are you built on?",
      },
      {
        label: "Latest BI interest rate",
        prompt: "What is the latest Bank Indonesia benchmark interest rate?",
      },
    ] as PresetItem[],
  },
};

function renderInlineTokens(text: string, keyPrefix: string): Array<string | JSX.Element> {
  const parts: Array<string | JSX.Element> = [];
  const tokenRe = /(\*\*[^*]+\*\*|`[^`\n]+`|\*[^*\n]+\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(text.slice(lastIdx, match.index));
    }
    const tok = match[0];
    if (tok.startsWith("**") && tok.endsWith("**")) {
      parts.push(
        <strong key={`${keyPrefix}-b-${key++}`} className="font-semibold text-[#141413]">
          {tok.slice(2, -2)}
        </strong>
      );
    } else if (tok.startsWith("`") && tok.endsWith("`")) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${key++}`}
          className="rounded bg-[#faf9f5] border border-[#e8e6dc] px-1.5 py-0.5 font-mono text-[13px] text-[#141413]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    } else if (tok.startsWith("*") && tok.endsWith("*")) {
      parts.push(
        <em key={`${keyPrefix}-i-${key++}`} className="italic">
          {tok.slice(1, -1)}
        </em>
      );
    }
    lastIdx = match.index + tok.length;
  }
  if (lastIdx < text.length) {
    parts.push(text.slice(lastIdx));
  }
  return parts;
}

function renderFormattedContent(text: string): Array<string | JSX.Element> {
  const blocks: Array<string | JSX.Element> = [];
  const fenceRe = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = fenceRe.exec(text)) !== null) {
    if (match.index > lastIdx) {
      blocks.push(...renderInlineTokens(text.slice(lastIdx, match.index), `t-${idx}`));
    }
    const langTag = match[1]?.trim();
    const codeBody = match[2].replace(/\n$/, "");
    blocks.push(
      <div key={`code-${idx++}`} className="my-2 overflow-hidden rounded-xl border border-[#e8e6dc] bg-[#141413] text-[#faf9f5]">
        {langTag && (
          <div className="border-b border-[#faf9f5]/15 px-3 py-1 font-display text-[11px] uppercase tracking-wide text-[#faf9f5]/65">
            {langTag}
          </div>
        )}
        <pre className="overflow-x-auto p-3 font-mono text-[12.5px] leading-relaxed whitespace-pre">
          <code>{codeBody}</code>
        </pre>
      </div>
    );
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < text.length) {
    blocks.push(...renderInlineTokens(text.slice(lastIdx), `t-${idx}`));
  }
  return blocks;
}

function NotesDisclosure({ label, notes }: { label: string; notes: string }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mt-2.5 rounded-lg border border-[#e8e6dc] bg-[#faf9f5] text-xs">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-1.5 font-display font-medium text-[#141413]/75 hover:text-[#141413]"
      >
        <span>{label}</span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>
      {open && (
        <pre className="border-t border-[#e8e6dc] px-3 py-2 font-mono text-[11.5px] leading-relaxed text-[#141413]/80 whitespace-pre-wrap break-words">
          {notes}
        </pre>
      )}
    </div>
  );
}

interface KuonShowcaseSectionProps {
  standalone?: boolean;
}

const KuonShowcaseSection = ({ standalone = false }: KuonShowcaseSectionProps) => {
  const { lang } = useLang();
  const c = useCopy(COPY);
  const Heading = standalone ? "h1" : "h2";
  const ChatHeading = standalone ? "h2" : "h3";

  const [mode, setMode] = useState<KuonMode>("business");
  const [status, setStatus] = useState<"checking" | "online" | "busy" | "standby">("checking");
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [input, setInput] = useState("");
  const [attachedFile, setAttachedFile] = useState<AttachedFile | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    checkKuonHealth(controller.signal).then((health) => {
      if (health.status === "ok") {
        setStatus(health.busy ? "busy" : "online");
      } else {
        setStatus("standby");
      }
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, isStreaming]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFileError(null);
    try {
      const text = (await file.text()).trim();
      if (!text || text.includes("\u0000")) {
        setFileError(c.fileError);
        return;
      }
      const truncated = text.length > MAX_ATTACHMENT_CHARS;
      const content = truncated ? text.slice(0, MAX_ATTACHMENT_CHARS).trimEnd() : text;
      setAttachedFile({ name: file.name, content, truncated });
    } catch {
      setFileError(c.fileError);
    }
  };

  const handleModeChange = (nextMode: KuonMode) => {
    if (nextMode === mode) return;
    abortRef.current?.abort();
    setIsStreaming(false);
    setMode(nextMode);
    setMessages([]);
    setLastPrompt(null);
    setFileError(null);
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setMessages([]);
    setLastPrompt(null);
    setAttachedFile(null);
    setFileError(null);
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setMessages((prev) =>
      prev.map((m) => (m.streaming ? { ...m, streaming: false } : m))
    );
  };

  const mapErrorMessage = (code: string): string => {
    if (code === "waking_up") return c.wakingMsg;
    if (code === "rate_limited") return c.rateLimitMsg;
    if (code === "not_configured") return c.notConfiguredMsg;
    if (code === "context_length_exceeded") return c.contextLimitMsg;
    return c.genericErrorMsg;
  };

  const sendMessage = async (
    rawPrompt: string,
    isRetry = false,
    overrideAttachment: AttachedFile | null = null
  ) => {
    const fileToUse = isRetry ? null : (overrideAttachment ?? attachedFile);
    const trimmedInput = rawPrompt.trim();
    if (!trimmedInput && !fileToUse) return;
    if (isStreaming) return;

    const displayPrompt = trimmedInput || c.defaultFilePrompt;
    const apiPrompt = fileToUse
      ? `[Attachment: ${fileToUse.name}]\n${fileToUse.content}\n[/Attachment]\n${displayPrompt}`
      : trimmedInput;

    const historyForApi: KuonChatMessage[] = messages
      .filter((m) => !m.errorCode && (m.apiContent || m.content).trim().length > 0)
      .map((m) => ({ role: m.role, content: m.apiContent || m.content }));

    const nextHistory: KuonChatMessage[] = isRetry
      ? [
          ...historyForApi.filter(
            (m, i) => !(i === historyForApi.length - 1 && m.role === "user" && m.content === apiPrompt)
          ),
          { role: "user", content: apiPrompt },
        ]
      : [...historyForApi, { role: "user", content: apiPrompt }];

    const userMsgId = `u-${Date.now()}`;
    const assistantMsgId = `a-${Date.now() + 1}`;

    setLastPrompt(apiPrompt);
    setInput("");
    setAttachedFile(null);
    setFileError(null);
    setIsStreaming(true);

    setMessages((prev) => {
      const cleaned = isRetry ? prev.filter((m) => !m.errorCode) : prev;
      const base =
        isRetry && cleaned[cleaned.length - 1]?.role === "user"
          ? cleaned
          : [
              ...cleaned,
              {
                id: userMsgId,
                role: "user" as const,
                content: displayPrompt,
                apiContent: apiPrompt,
                attachmentName: fileToUse?.name,
              },
            ];
      return [
        ...base,
        {
          id: assistantMsgId,
          role: "assistant" as const,
          content: "",
          streaming: true,
        },
      ];
    });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await streamKuonChat({
        messages: nextHistory,
        mode,
        signal: controller.signal,
        onToken: (delta) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId ? { ...m, content: m.content + delta } : m
            )
          );
        },
        onMeta: ({ notes, sources }) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId ? { ...m, notes, sources } : m
            )
          );
        },
      });
      setStatus("online");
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
      if (err instanceof DOMException && err.name === "AbortError") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, streaming: false } : m
          )
        );
      } else {
        const code = err instanceof KuonApiError ? err.code : "waking_up";
        if (code === "waking_up") setStatus("standby");
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: mapErrorMessage(code),
                  errorCode: code,
                  streaming: false,
                }
              : m
          )
        );
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  const presets = mode === "business" ? c.presetsBusiness : c.presetsGeneral;
  const welcomeText = mode === "business" ? c.welcomeBusiness : c.welcomeGeneral;
  const placeholder = mode === "business" ? c.placeholderBusiness : c.placeholderGeneral;

  const statusMeta =
    status === "online"
      ? { dot: "bg-[#788c5d]", text: c.statusOnline }
      : status === "busy"
        ? { dot: "bg-[#6a9bcc]", text: c.statusBusy }
        : status === "standby"
          ? { dot: "bg-[#d97757]", text: c.statusStandby }
          : { dot: "bg-[#b0aea5]", text: c.statusChecking };

  return (
    <section
      id="kuon"
      className={standalone ? "pt-28 md:pt-36 pb-16 md:pb-24" : "py-16 md:py-24 bg-white border-b border-[#e8e6dc]"}
    >
      <div className="wrap">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-10 items-start">
          <div>
            <p className="eyebrow !text-[#5f7148]">{c.eyebrow}</p>
            <Heading className="mt-3 font-display font-bold text-[clamp(2rem,4vw,3rem)] text-[#141413]">
              {c.title}
            </Heading>
            <p className="mt-3 text-[17px] text-[#141413]/75">
              {c.body}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {standalone ? (
                <>
                  <Link to="/#contact" className="btn-primary !px-5 !py-3 !text-[15px]">
                    {c.ctaPrimary}
                  </Link>
                  <Link to="/" className="btn-secondary !px-5 !py-3 !text-[15px]">
                    &larr; {c.ctaBackHome}
                  </Link>
                </>
              ) : (
                <>
                  <a href="#contact" className="btn-primary !px-5 !py-3 !text-[15px]">
                    {c.ctaPrimary}
                  </a>
                  <Link to="/kuon" className="btn-secondary !px-5 !py-3 !text-[15px]">
                    {c.ctaFullPage} &rarr;
                  </Link>
                </>
              )}
            </div>

            <a
              href={waLink(c.waText)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 font-display font-semibold text-[14.5px] text-[#141413] hover:text-[#98482f] transition-colors"
            >
              <span className="inline-block w-2 h-2 rounded-full bg-[#788c5d]" aria-hidden="true" />
              {c.waLabel} &rarr;
            </a>

            <p className="mt-3 text-sm text-[#141413]/60">{c.footnote}</p>
          </div>

          <div className="card-studio min-w-0 !p-4 sm:!p-5">
              {/* Playground header */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <ChatHeading className="font-display font-semibold text-base text-[#141413]">
                    {c.playgroundTitle}
                  </ChatHeading>
                  <span role="status" className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e6dc] bg-[#faf9f5] px-2.5 py-0.5 font-display text-xs text-[#141413]/75">
                    <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} aria-hidden="true" />
                    {statusMeta.text}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    className="inline-flex rounded-full border border-[#e8e6dc] bg-[#faf9f5] p-0.5 font-display text-xs font-medium"
                    role="group"
                    aria-label={c.modeLabel}
                  >
                    <button
                      type="button"
                      aria-pressed={mode === "business"}
                      onClick={() => handleModeChange("business")}
                      className={`rounded-full px-3 py-1 transition-colors ${
                        mode === "business"
                          ? "bg-[#141413] text-[#faf9f5]"
                          : "text-[#141413]/70 hover:text-[#141413]"
                      }`}
                    >
                      {c.modeBusiness}
                    </button>
                    <button
                      type="button"
                      aria-pressed={mode === "general"}
                      onClick={() => handleModeChange("general")}
                      className={`rounded-full px-3 py-1 transition-colors ${
                        mode === "general"
                          ? "bg-[#141413] text-[#faf9f5]"
                          : "text-[#141413]/70 hover:text-[#141413]"
                      }`}
                    >
                      {c.modeGeneral}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleReset}
                    title={c.reset}
                    aria-label={c.reset}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e8e6dc] text-[#141413]/70 transition-colors hover:border-[#141413] hover:text-[#141413]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Preset chips */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {presets.map((preset) => (
                  <button
                    key={`${lang}-${mode}-${preset.label}`}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => sendMessage(preset.prompt)}
                    className="rounded-full border border-[#e8e6dc] bg-white px-3 py-1 font-display text-xs font-medium text-[#141413]/80 transition-colors hover:border-[#788c5d] hover:bg-[#788c5d]/10 hover:text-[#141413] disabled:opacity-50"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Chat transcript */}
              <div
                ref={listRef}
                role="log"
                aria-label={c.playgroundTitle}
                tabIndex={0}
                className="mt-4 max-h-[340px] min-h-[130px] overflow-y-auto rounded-xl border border-[#e8e6dc] bg-[#faf9f5] p-3.5 space-y-3"
                aria-live="polite"
              >
                {/* Welcome message */}
                <div className="flex flex-col items-start">
                  <span className="font-display text-[11px] font-semibold uppercase tracking-wide text-[#5f7148] mb-1">
                    {c.kuon}
                  </span>
                  <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-[#e8e6dc] bg-white px-3.5 py-2.5 text-[15px] leading-relaxed text-[#141413]">
                    {welcomeText}
                  </div>
                </div>

                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <span
                      className={`font-display text-[11px] font-semibold uppercase tracking-wide mb-1 ${
                        msg.role === "user" ? "text-[#141413]/55" : "text-[#5f7148]"
                      }`}
                    >
                      {msg.role === "user" ? c.you : c.kuon}
                    </span>

                    <div
                      className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap break-words ${
                        msg.role === "user"
                          ? "rounded-tr-sm bg-[#141413] text-[#faf9f5]"
                          : msg.errorCode
                            ? "rounded-tl-sm border border-[#d97757]/50 bg-[#d97757]/10 text-[#141413]"
                            : "rounded-tl-sm border border-[#e8e6dc] bg-white text-[#141413]"
                      }`}
                    >
                      {msg.attachmentName && (
                        <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-lg bg-[#faf9f5]/15 px-2.5 py-1 font-display text-xs text-[#faf9f5]">
                          <FileText className="h-3.5 w-3.5 shrink-0" />
                          <span>{msg.attachmentName}</span>
                        </div>
                      )}
                      {msg.attachmentName ? (
                        <div>{msg.content}</div>
                      ) : msg.role === "assistant" && msg.content ? (
                        renderFormattedContent(msg.content)
                      ) : (
                        msg.content || (msg.streaming ? "…" : "")
                      )}
                      {msg.streaming && (
                        <span
                          className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-[#788c5d] align-middle"
                          aria-hidden="true"
                        />
                      )}

                      {msg.notes && (
                        <NotesDisclosure label={c.notesLabel} notes={msg.notes} />
                      )}

                      {msg.sources && msg.sources.some((s) => Boolean(s.url)) && (
                        <div className="mt-2.5 border-t border-[#e8e6dc] pt-2">
                          <p className="font-display text-[11px] font-semibold uppercase tracking-wide text-[#141413]/55">
                            {c.sourcesLabel}
                          </p>
                          <ul className="mt-1 space-y-1">
                            {msg.sources
                              .filter((src) => Boolean(src.url))
                              .map((src, idx) => (
                                <li key={`${src.url}-${idx}`} className="text-xs">
                                  <a
                                    href={src.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-display text-[#5f7148] hover:text-[#98482f] underline decoration-[#788c5d]/40 underline-offset-2"
                                  >
                                    <span>
                                      [{idx + 1}] {src.title}
                                    </span>
                                    <ExternalLink className="h-3 w-3 shrink-0" />
                                  </a>
                                </li>
                              ))}
                          </ul>
                        </div>
                      )}

                      {msg.errorCode && lastPrompt && (
                        <div className="mt-2.5">
                          <button
                            type="button"
                            onClick={() => sendMessage(lastPrompt, true)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#141413] px-3 py-1 font-display text-xs font-semibold text-[#faf9f5] transition-colors hover:bg-[#d97757]"
                          >
                            <RefreshCw className="h-3 w-3" />
                            {c.retry}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Attached file preview / error */}
              {attachedFile && (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#788c5d]/40 bg-[#788c5d]/10 px-3 py-2 text-xs font-display text-[#141413]">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 shrink-0 text-[#5f7148]" />
                    <span className="truncate font-semibold">{attachedFile.name}</span>
                    {attachedFile.truncated && (
                      <span className="text-[#141413]/70">({c.fileTruncated})</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachedFile(null)}
                    aria-label={c.removeFile}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#141413]/70 hover:bg-[#141413]/10 hover:text-[#141413] shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              {fileError && (
                <p role="alert" className="mt-2 text-xs font-display text-[#b4532f]">{fileError}</p>
              )}

              {/* Composer */}
              <label htmlFor="kuon-message" className="mt-3 block text-sm font-medium">
                {c.messageLabel}
              </label>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(input);
                }}
                className="mt-1 flex items-end gap-2"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_FILE_TYPES}
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isStreaming}
                  onClick={() => fileInputRef.current?.click()}
                  title={c.attachFile}
                  aria-label={c.attachFile}
                  className="inline-flex h-[54px] w-[46px] items-center justify-center rounded-xl border border-[#e8e6dc] bg-white text-[#141413]/70 transition-colors hover:border-[#788c5d] hover:text-[#141413] disabled:opacity-40 shrink-0"
                >
                  <Paperclip className="h-4 w-4" />
                </button>
                <textarea
                  id="kuon-message"
                  rows={2}
                  maxLength={2000}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage(input);
                    }
                  }}
                  placeholder={placeholder}
                  className="field min-w-0 !min-h-[54px] !py-2.5 !text-[15px] resize-none flex-1"
                />
                {isStreaming ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    aria-label={c.stop}
                    className="inline-flex h-[54px] items-center justify-center gap-1.5 rounded-xl bg-[#d97757] px-4 font-display text-sm font-semibold text-[#faf9f5] transition-colors hover:bg-[#141413] shrink-0"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span className="hidden sm:inline">{c.stop}</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim() && !attachedFile}
                    aria-label={c.send}
                    className="inline-flex h-[54px] items-center justify-center gap-1.5 rounded-xl bg-[#141413] px-4 font-display text-sm font-semibold text-[#faf9f5] transition-colors hover:bg-[#788c5d] disabled:opacity-40 disabled:hover:bg-[#141413] shrink-0"
                  >
                    <ArrowUp className="h-4 w-4" />
                    <span className="hidden sm:inline">{c.send}</span>
                  </button>
                )}
              </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default KuonShowcaseSection;
