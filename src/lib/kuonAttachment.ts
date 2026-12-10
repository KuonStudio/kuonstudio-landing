export interface AttachedFile {
  name: string;
  content: string;
  truncated: boolean;
  originalChars: number;
  lineCount: number;
  sizeBytes: number;
}

export type AttachmentErrorCode =
  | 'unsupported_type'
  | 'legacy_xls'
  | 'file_too_large'
  | 'binary_file'
  | 'empty_file'
  | 'pdf_scanned'
  | 'encrypted_pdf'
  | 'corrupt_file'
  | 'zip_too_large'
  | 'read_error';

export type AttachmentParseResult =
  | { ok: true; file: AttachedFile }
  | { ok: false; errorCode: AttachmentErrorCode };

// Extension-only accept list works consistently across Chrome/Edge/Safari/Firefox on Windows, macOS & Linux.
export const ACCEPTED_ATTACHMENT_TYPES = '.xlsx,.csv,.tsv,.docx,.pdf,.txt,.md,.json';

export const PLAIN_TEXT_EXTENSIONS = new Set(['csv', 'tsv', 'txt', 'md', 'json']);
export const RICH_DOCUMENT_EXTENSIONS = new Set(['xlsx', 'docx', 'pdf']);
export const ALLOWED_ATTACHMENT_EXTENSIONS = new Set([
  ...PLAIN_TEXT_EXTENSIONS,
  ...RICH_DOCUMENT_EXTENSIONS,
]);

export const MAX_TEXT_FILE_BYTES = 1_048_576; // 1 MB for plain text/CSV
export const MAX_RICH_FILE_BYTES = 5_242_880; // 5 MB for .xlsx/.docx/.pdf
export const MAX_ATTACHMENT_CHARS = 300_000; // Full extracted text reaches Kuon 1; deterministic engines parse it, LLM fusion path bounds its own excerpt

// C0 control chars except \t (0x09) and \n (0x0A)
// eslint-disable-next-line no-control-regex
const DISALLOWED_CTRL_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g;
// eslint-disable-next-line no-control-regex
const UNSAFE_NAME_RE = /[[]<>"'\r\n\x00-\x1f\x7f]+/g;

export function sanitizeAttachmentName(rawName: string): string {
  const base = (rawName || '').replace(/\\/g, '/').split('/').pop() || '';
  const cleaned = base.replace(UNSAFE_NAME_RE, ' ').replace(/\s+/g, ' ').trim();
  return cleaned.slice(0, 80) || 'document.txt';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function getFileExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx + 1).toLowerCase() : '';
}

function looksBinary(raw: string): boolean {
  if (raw.includes('\u0000')) return true;
  const sample = raw.slice(0, 4096);
  if (!sample.length) return false;
  let bad = 0;
  for (let i = 0; i < sample.length; i += 1) {
    const code = sample.charCodeAt(i);
    if (code < 0x09 || (code > 0x0d && code < 0x20) || code === 0x7f || code === 0xfffd) {
      bad += 1;
    }
  }
  return bad / sample.length > 0.05;
}

function escapeAttachmentDelimiters(text: string): string {
  return text
    .replace(/\[\/Attachment\]/gi, '[/Attachment_text]')
    .replace(/\[Attachment:/gi, '[Attachment_text:')
    .replace(/<\/\s*dokumen_lampiran\s*>/gi, '[/dokumen_lampiran]');
}

function truncateAtLineBoundary(text: string, maxChars: number): { text: string; truncated: boolean } {
  if (text.length <= maxChars) {
    return { text, truncated: false };
  }
  let cut = text.slice(0, maxChars);
  const lastNewline = cut.lastIndexOf('\n');
  if (lastNewline > Math.floor(maxChars * 0.5)) {
    cut = cut.slice(0, lastNewline);
  }
  return { text: cut.trimEnd(), truncated: true };
}

function finalizeExtractedText(rawText: string, file: File): AttachmentParseResult {
  const normalized = escapeAttachmentDelimiters(
    rawText
      .replace(/^\uFEFF/, '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(DISALLOWED_CTRL_RE, '')
  ).trim();

  if (!normalized) {
    return { ok: false, errorCode: 'empty_file' };
  }

  const { text: rawContent, truncated } = truncateAtLineBoundary(normalized, MAX_ATTACHMENT_CHARS);
  // Explicit trailer so the backend never presents partial-file figures as whole-file facts.
  const content = truncated
    ? `${rawContent}\n[attachment_truncated: showing first part only]`
    : rawContent;
  const lineCount = content.split('\n').length;

  return {
    ok: true,
    file: {
      name: sanitizeAttachmentName(file.name),
      content,
      truncated,
      originalChars: normalized.length,
      lineCount,
      sizeBytes: file.size,
    },
  };
}

export async function parseAttachmentFile(file: File): Promise<AttachmentParseResult> {
  const ext = getFileExtension(file.name);
  if (ext === 'xls') {
    return { ok: false, errorCode: 'legacy_xls' };
  }
  if (!ALLOWED_ATTACHMENT_EXTENSIONS.has(ext)) {
    return { ok: false, errorCode: 'unsupported_type' };
  }

  const isRich = RICH_DOCUMENT_EXTENSIONS.has(ext);
  const sizeLimit = isRich ? MAX_RICH_FILE_BYTES : MAX_TEXT_FILE_BYTES;
  if (file.size > sizeLimit) {
    return { ok: false, errorCode: 'file_too_large' };
  }

  if (isRich) {
    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(await file.arrayBuffer());
    } catch {
      return { ok: false, errorCode: 'read_error' };
    }

    try {
      const { extractDocxText, extractPdfText, extractXlsxText, RichExtractError } = await import(
        './kuonRichExtractors'
      );
      try {
        let extracted = '';
        if (ext === 'xlsx') {
          extracted = await extractXlsxText(bytes, MAX_ATTACHMENT_CHARS);
        } else if (ext === 'docx') {
          extracted = await extractDocxText(bytes, MAX_ATTACHMENT_CHARS);
        } else if (ext === 'pdf') {
          extracted = await extractPdfText(bytes, MAX_ATTACHMENT_CHARS);
        }
        return finalizeExtractedText(extracted, file);
      } catch (err) {
        if (err instanceof RichExtractError) {
          return { ok: false, errorCode: err.code };
        }
        return { ok: false, errorCode: 'corrupt_file' };
      }
    } catch {
      return { ok: false, errorCode: 'read_error' };
    }
  }

  let rawText: string;
  try {
    rawText = await file.text();
  } catch {
    return { ok: false, errorCode: 'read_error' };
  }

  if (looksBinary(rawText)) {
    return { ok: false, errorCode: 'binary_file' };
  }

  return finalizeExtractedText(rawText, file);
}

export function buildAttachmentApiContent(file: AttachedFile, userPrompt: string): string {
  const prompt = userPrompt.trim();
  const block = `[Attachment: ${file.name}]\n${file.content}\n[/Attachment]`;
  return prompt ? `${block}\n\n${prompt}` : block;
}
