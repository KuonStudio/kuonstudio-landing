interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

interface Env {
  ASSETS: AssetsFetcher;
  KUON_API_URL?: string;
  KUON_API_KEY?: string;
  DEMO_API_URL?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequestBody {
  messages?: unknown;
  mode?: unknown;
  stream?: unknown;
}

const DEFAULT_KUON_API_URL = "https://api.kuonstudio.com";

const MAX_MESSAGES = 12;
const MAX_LATEST_CHARS = 2000;
const MAX_ATTACHMENT_MSG_CHARS = 320_000;
const MAX_HISTORY_CHARS = 1200;
const MAX_REQUEST_BYTES = 600_000; // ceiling before JSON parse (latest attachment may be a large spreadsheet)
const MAX_FULL_ATTACHMENTS_IN_HISTORY = 1;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 14;
const HEALTH_TIMEOUT_MS = 8_000;
// Header-phase timeout only: once upstream headers arrive, a streaming body
// may legitimately run for minutes. The abort timer is cleared at that point
// for streaming responses so long generations are not truncated mid-answer.
const UPSTREAM_HEADER_TIMEOUT_MS = 90_000;

const ATTACHMENT_BLOCK_RE = /\[Attachment:\s*([^\]\n]{1,160})\]\s*\n[\s\S]*?\n\[\/Attachment\]\s*/g;

const rateLimitBuckets = new Map<string, number[]>();

function jsonResponse(
  payload: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get("CF-Connecting-IP");
  if (cfIp) return cfIp.trim();
  const forwarded = request.headers.get("X-Forwarded-For");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const existing = rateLimitBuckets.get(ip) ?? [];
  const recent = existing.filter((ts) => ts > cutoff);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitBuckets.set(ip, recent);
    return true;
  }
  recent.push(now);
  rateLimitBuckets.set(ip, recent);
  if (rateLimitBuckets.size > 500) {
    for (const [key, timestamps] of rateLimitBuckets.entries()) {
      const kept = timestamps.filter((ts) => ts > cutoff);
      if (kept.length === 0) {
        rateLimitBuckets.delete(key);
      } else {
        rateLimitBuckets.set(key, kept);
      }
    }
  }
  return false;
}

function resolveApiBase(env: Env): string {
  return (env.KUON_API_URL || DEFAULT_KUON_API_URL).replace(/\/+$/, "");
}

function sanitizeMessages(raw: unknown): ChatMessage[] | null {
  if (!Array.isArray(raw)) return null;
  const cleaned: ChatMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const role = rec.role;
    const rawContent = typeof rec.content === "string" ? rec.content : "";
    // Strip NUL bytes and normalize CRLF at the edge
    // eslint-disable-next-line no-control-regex
    const content = rawContent.replace(/\u0000/g, "").replace(/\r\n/g, "\n").trim();
    if ((role === "user" || role === "assistant") && content.length > 0) {
      cleaned.push({ role, content });
    }
  }
  if (cleaned.length === 0) return null;
  const sliced = cleaned.slice(-MAX_MESSAGES);
  const last = sliced[sliced.length - 1];
  if (last.role !== "user") return null;
  const maxForLast = last.content.startsWith("[Attachment:")
    ? MAX_ATTACHMENT_MSG_CHARS
    : MAX_LATEST_CHARS;
  if (last.content.length > maxForLast) return null;

  // Keep at most the latest 2 attachment bodies intact; collapse older attachments in history
  // so multi-turn sessions stay fast and never overflow the backend context window.
  const attachmentIndices: number[] = [];
  for (let i = 0; i < sliced.length; i += 1) {
    if (sliced[i].role === "user" && sliced[i].content.startsWith("[Attachment:")) {
      attachmentIndices.push(i);
    }
  }
  const keepFullSet = new Set(attachmentIndices.slice(-MAX_FULL_ATTACHMENTS_IN_HISTORY));

  return sliced.map((msg, idx) => {
    if (idx === sliced.length - 1) return msg;
    if (msg.role === "user" && msg.content.startsWith("[Attachment:")) {
      if (keepFullSet.has(idx)) {
        return { role: msg.role, content: msg.content.slice(0, MAX_ATTACHMENT_MSG_CHARS) };
      }
      const collapsed = msg.content
        .replace(ATTACHMENT_BLOCK_RE, (_m, name: string) => `[Lampiran sebelumnya: ${name.trim()}]\n`)
        .trim();
      return { role: msg.role, content: collapsed.slice(0, MAX_HISTORY_CHARS) };
    }
    return { role: msg.role, content: msg.content.slice(0, MAX_HISTORY_CHARS) };
  });
}

async function handleHealth(env: Env): Promise<Response> {
  const baseUrl = resolveApiBase(env);
  try {
    const res = await fetch(`${baseUrl}/health`, {
      method: "GET",
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });
    if (!res.ok) {
      return jsonResponse(
        {
          status: "waking_up",
          error: {
            code: "waking_up",
            message: "Kuon 1 server is waking up from standby.",
          },
        },
        503
      );
    }
    const data = await res.json();
    return jsonResponse(data, 200);
  } catch {
    return jsonResponse(
      {
        status: "waking_up",
        error: {
          code: "waking_up",
          message: "Kuon 1 server is currently standby or unreachable.",
        },
      },
      503
    );
  }
}

async function handleChat(request: Request, env: Env): Promise<Response> {
  if (!env.KUON_API_KEY) {
    return jsonResponse(
      {
        error: {
          code: "not_configured",
          message: "Kuon 1 API key is not configured on the server.",
        },
      },
      503
    );
  }

  const clientIp = getClientIp(request);
  if (isRateLimited(clientIp)) {
    return jsonResponse(
      {
        error: {
          code: "rate_limited",
          message: "Too many requests. Please wait a minute before trying again.",
        },
      },
      429,
      { "Retry-After": "60" }
    );
  }

  const contentLen = Number(request.headers.get("Content-Length") || "0");
  if (Number.isFinite(contentLen) && contentLen > MAX_REQUEST_BYTES) {
    return jsonResponse(
      {
        error: {
          code: "payload_too_large",
          message: "Request payload exceeds the maximum allowed size.",
        },
      },
      413
    );
  }

  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return jsonResponse(
      { error: { code: "bad_request", message: "Invalid JSON body." } },
      400
    );
  }

  const messages = sanitizeMessages(body.messages);
  if (!messages) {
    return jsonResponse(
      {
        error: {
          code: "invalid_messages",
          message: `Messages must end with a non-empty user message under ${MAX_LATEST_CHARS} characters.`,
        },
      },
      400
    );
  }

  const mode = body.mode === "general" ? "general" : "business";
  const wantsStream = body.stream !== false;
  // Full 2048-token ceiling so complex business/document analyses never truncate mid-sentence.
  const maxTokens = 2048;

  // Forward the mode explicitly: `mode` for the updated kuon_agent API,
  // `x_kuon_mode` kept for back-compat with the previous upstream shape.
  const upstreamPayload: Record<string, unknown> = {
    model: "kuon-1",
    messages,
    mode,
    x_kuon_mode: mode,
    stream: wantsStream,
    temperature: 0.4,
    max_tokens: maxTokens,
  };

  const baseUrl = resolveApiBase(env);
  const upstreamController = new AbortController();
  const headerTimer = setTimeout(() => upstreamController.abort(), UPSTREAM_HEADER_TIMEOUT_MS);
  let upstream: Response;
  try {
    upstream = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.KUON_API_KEY}`,
      },
      body: JSON.stringify(upstreamPayload),
      signal: upstreamController.signal,
    });
  } catch {
    clearTimeout(headerTimer);
    return jsonResponse(
      {
        error: {
          code: "waking_up",
          message: "Kuon 1 server is waking up. Please try again in a few seconds.",
        },
      },
      503
    );
  }
  // Headers arrived: streaming bodies run to completion without abort. The
  // timer stays armed only for non-streaming requests (until body is read).
  if (wantsStream) clearTimeout(headerTimer);

  if (upstream.status === 502 || upstream.status === 503 || upstream.status === 504) {
    clearTimeout(headerTimer);
    return jsonResponse(
      {
        error: {
          code: "waking_up",
          message: "Kuon 1 server is starting up from auto-pause. Please retry shortly.",
        },
      },
      503
    );
  }

  if (!upstream.ok) {
    const errBody = await upstream.json().catch(() => null);
    const errMsg =
      errBody &&
      typeof errBody === "object" &&
      "error" in errBody &&
      typeof (errBody as { error?: { message?: unknown } }).error?.message === "string"
        ? (errBody as { error: { message: string } }).error.message
        : "Kuon 1 could not complete the request.";
    const errCode =
      errBody &&
      typeof errBody === "object" &&
      "error" in errBody &&
      typeof (errBody as { error?: { code?: unknown } }).error?.code === "string"
        ? (errBody as { error: { code: string } }).error.code
        : "upstream_error";
    clearTimeout(headerTimer);
    return jsonResponse(
      { error: { code: errCode, message: errMsg } },
      upstream.status === 400 ? 400 : 502
    );
  }

  const contentType = upstream.headers.get("Content-Type") || "";
  if (contentType.includes("text/event-stream") && upstream.body) {
    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  }

  let data: string;
  try {
    data = await upstream.text();
  } catch {
    clearTimeout(headerTimer);
    return jsonResponse(
      {
        error: {
          code: "waking_up",
          message: "Kuon 1 server is waking up. Please try again in a few seconds.",
        },
      },
      503
    );
  }
  clearTimeout(headerTimer);
  return new Response(data, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function handleDemoProxy(request: Request, env: Env, url: URL): Promise<Response> {
  const base = (env.DEMO_API_URL ?? "").replace(/\/+$/, "");
  if (!base) {
    return jsonResponse(
      { error: { code: "demo_unavailable", message: "Case by Case demo server is not configured." } },
      503
    );
  }
  const target = `${base}${url.pathname}${url.search}`;
  const headers = new Headers();
  const contentType = request.headers.get("Content-Type");
  if (contentType) headers.set("Content-Type", contentType);
  const init: RequestInit = { method: request.method, headers, redirect: "manual" };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }
  try {
    const upstream = await fetch(target, init);
    return new Response(upstream.body, {
      status: upstream.status,
      headers: new Headers(upstream.headers),
    });
  } catch {
    return jsonResponse(
      { error: { code: "demo_unavailable", message: "Case by Case demo server is unreachable." } },
      503
    );
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/kuon/health") {
      if (request.method !== "GET") {
        return jsonResponse({ error: { code: "method_not_allowed", message: "Use GET." } }, 405);
      }
      return handleHealth(env);
    }

    if (url.pathname === "/api/kuon/chat") {
      if (request.method !== "POST") {
        return jsonResponse({ error: { code: "method_not_allowed", message: "Use POST." } }, 405);
      }
      return handleChat(request, env);
    }

    if (url.pathname.startsWith("/api/demo")) {
      return handleDemoProxy(request, env, url);
    }

    return env.ASSETS.fetch(request);
  },
};
