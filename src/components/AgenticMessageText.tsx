import type { ReactNode } from "react";

export interface AgenticMessageTextProps {
  text: string;
  streaming?: boolean;
  className?: string;
}

type Block =
  | { kind: "code"; lang: string; code: string }
  | { kind: "heading"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: string[] }
  | { kind: "paragraph"; lines: string[] };

const HEADING_RE = /^\s*(#{1,3})\s+(.+)$/;
const UL_RE = /^\s*[-*•]\s+(.*)$/;
const OL_RE = /^\s*\d{1,9}[.)]\s+(.*)$/;
const FENCE_RE = /^\s*```(.*)$/;
// Bold/code require a closing delimiter, so unclosed markers mid-stream stay
// plain text. The italic alternatives reject a "*" surrounded by spaces
// (e.g. "5 * 2") so multiplication is never swallowed as emphasis.
const INLINE_RE =
  /(\*\*(?!\s)[^*]+?(?<!\s)\*\*|`[^`\n]+`|(?<![\w*])\*(?!\s)[^*\n]+?(?<!\s)\*(?!\*))/g;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let lastIdx = 0;
  let key = 0;
  let match: RegExpExecArray | null;
  INLINE_RE.lastIndex = 0;
  while ((match = INLINE_RE.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(text.slice(lastIdx, match.index));
    }
    const tok = match[0];
    if (tok.startsWith("**")) {
      parts.push(
        <strong key={`${keyPrefix}-b-${key++}`} className="font-semibold text-[var(--ink)]">
          {tok.slice(2, -2)}
        </strong>
      );
    } else if (tok.startsWith("`")) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${key++}`}
          className="rounded border border-[var(--line)] bg-[var(--paper)] px-1 py-0.5 font-mono text-[15px] text-[var(--ink)]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    } else {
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

function parseTextLines(lines: string[], blocks: Block[]): void {
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i += 1;
      continue;
    }
    const heading = HEADING_RE.exec(line);
    if (heading) {
      blocks.push({ kind: "heading", text: heading[2] });
      i += 1;
      continue;
    }
    if (UL_RE.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const item = UL_RE.exec(lines[i]);
        if (!item) break;
        items.push(item[1]);
        i += 1;
      }
      blocks.push({ kind: "ul", items });
      continue;
    }
    if (OL_RE.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const item = OL_RE.exec(lines[i]);
        if (!item) break;
        items.push(item[1]);
        i += 1;
      }
      blocks.push({ kind: "ol", items });
      continue;
    }
    const paraLines: string[] = [];
    while (i < lines.length) {
      const current = lines[i];
      if (
        current.trim() === "" ||
        HEADING_RE.test(current) ||
        UL_RE.test(current) ||
        OL_RE.test(current)
      ) {
        break;
      }
      paraLines.push(current);
      i += 1;
    }
    blocks.push({ kind: "paragraph", lines: paraLines });
  }
}

function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  const lines = text.split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    const fence = FENCE_RE.exec(lines[i]);
    if (fence) {
      const rest = fence[1];
      const inlineClose = rest.indexOf("```");
      if (inlineClose >= 0) {
        const lang = rest.slice(0, inlineClose).trim().split(/\s+/)[0] ?? "";
        blocks.push({ kind: "code", lang, code: rest.slice(0, inlineClose) });
        i += 1;
        continue;
      }
      const lang = rest.trim().split(/\s+/)[0] ?? "";
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !FENCE_RE.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      // An unclosed fence (mid-stream) simply runs to the end of the text.
      if (i < lines.length) {
        i += 1; // consume the closing fence
      }
      blocks.push({ kind: "code", lang, code: codeLines.join("\n") });
      continue;
    }
    const textLines: string[] = [];
    while (i < lines.length && !FENCE_RE.test(lines[i])) {
      textLines.push(lines[i]);
      i += 1;
    }
    parseTextLines(textLines, blocks);
  }
  return blocks;
}

function renderBlock(block: Block, index: number, showCursor: boolean): ReactNode {
  const keyPrefix = `block-${index}`;
  const cursor = showCursor ? (
    <span
      className="ml-0.5 inline-block h-[1em] w-[2px] align-[-0.15em] animate-pulse bg-[var(--ink)]"
      aria-hidden="true"
    />
  ) : null;

  switch (block.kind) {
    case "code":
      return (
        <div
          key={keyPrefix}
          className="my-2 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--ink)] text-[var(--card)]"
        >
          {block.lang && (
            <div className="border-b border-white/15 px-3 py-1 font-display text-sm uppercase tracking-wide text-white/90">
              {block.lang}
            </div>
          )}
          <pre className="overflow-x-auto p-3 font-mono text-sm leading-relaxed whitespace-pre">
            <code>
              {block.code}
              {cursor}
            </code>
          </pre>
        </div>
      );
    case "heading":
      return (
        <p key={keyPrefix} className="my-1.5 font-semibold text-[var(--ink)]">
          {renderInline(block.text, `${keyPrefix}-h`)}
          {cursor}
        </p>
      );
    case "ul":
      return (
        <ul key={keyPrefix} className="my-1.5 list-disc space-y-1 pl-5">
          {block.items.map((item, itemIndex) => (
            <li key={`${keyPrefix}-li-${itemIndex}`}>
              {renderInline(item, `${keyPrefix}-li-${itemIndex}`)}
              {itemIndex === block.items.length - 1 ? cursor : null}
            </li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol key={keyPrefix} className="my-1.5 list-decimal space-y-1 pl-5">
          {block.items.map((item, itemIndex) => (
            <li key={`${keyPrefix}-li-${itemIndex}`}>
              {renderInline(item, `${keyPrefix}-li-${itemIndex}`)}
              {itemIndex === block.items.length - 1 ? cursor : null}
            </li>
          ))}
        </ol>
      );
    case "paragraph":
      return (
        <p key={keyPrefix} className="my-1.5">
          {block.lines.flatMap((line, lineIndex) => {
            const rendered = renderInline(line, `${keyPrefix}-p-${lineIndex}`);
            return lineIndex < block.lines.length - 1
              ? [...rendered, <br key={`${keyPrefix}-br-${lineIndex}`} />]
              : rendered;
          })}
          {cursor}
        </p>
      );
  }
}

export function AgenticMessageText({ text, streaming = false, className }: AgenticMessageTextProps) {
  const blocks = parseBlocks(text);
  const wrapperClassName = [
    "break-words text-[15px] leading-relaxed text-[var(--ink)] [@media(max-height:700px)]:text-[15px] [@media(max-height:700px)]:leading-snug [&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={wrapperClassName}>
      {blocks.map((block, index) =>
        renderBlock(block, index, streaming && index === blocks.length - 1)
      )}
      {streaming && blocks.length === 0 ? (
        <span
          className="ml-0.5 inline-block h-[1em] w-[2px] align-[-0.15em] animate-pulse bg-[var(--ink)]"
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
