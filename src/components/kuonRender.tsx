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
        <strong key={`${keyPrefix}-b-${key++}`} className="font-semibold text-[var(--ink)]">
          {tok.slice(2, -2)}
        </strong>
      );
    } else if (tok.startsWith("`") && tok.endsWith("`")) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${key++}`}
          className="rounded bg-[var(--paper)] border border-[var(--line)] px-1.5 py-0.5 font-mono text-[13px] text-[var(--ink)]"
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

function renderTextLines(text: string, keyPrefix: string): Array<string | JSX.Element> {
  const lines = text.split("\n");
  const out: Array<string | JSX.Element> = [];
  lines.forEach((line, i) => {
    const heading = /^(#{1,3})\s+(.+)$/.exec(line.trim());
    if (heading) {
      out.push(
        <span
          key={`${keyPrefix}-h-${i}`}
          className="mt-2 mb-1 block font-display text-[15px] font-semibold text-[var(--ink)]"
        >
          {renderInlineTokens(heading[2], `${keyPrefix}-hi-${i}`)}
        </span>
      );
      return;
    }
    out.push(...renderInlineTokens(line, `${keyPrefix}-l-${i}`));
    if (i < lines.length - 1) {
      out.push("\n");
    }
  });
  return out;
}

export function renderFormattedContent(text: string): Array<string | JSX.Element> {
  const blocks: Array<string | JSX.Element> = [];
  const fenceRe = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = fenceRe.exec(text)) !== null) {
    if (match.index > lastIdx) {
      blocks.push(...renderTextLines(text.slice(lastIdx, match.index), `t-${idx}`));
    }
    const langTag = match[1]?.trim();
    const codeBody = match[2].replace(/\n$/, "");
    blocks.push(
      <div key={`code-${idx++}`} className="my-2 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--ink)] text-[var(--card)]">
        {langTag && (
          <div className="border-b border-white/15 px-3 py-1 font-display text-[11px] uppercase tracking-wide text-white/65">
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
    blocks.push(...renderTextLines(text.slice(lastIdx), `t-${idx}`));
  }
  return blocks;
}
