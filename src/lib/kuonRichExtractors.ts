/**
 * Lazy-loaded, 100% client-side extractors for .xlsx, .docx, and .pdf files.
 * Kept in a separate module so Vite code-splits fflate & pdfjs-dist out of the
 * initial landing-page bundle (0 KB cost until a visitor attaches a rich file).
 */

const MAX_XML_ENTRY_BYTES = 15_000_000; // 15 MB per XML entry (ZIP-bomb guard)
const MAX_TOTAL_XML_BYTES = 25_000_000; // 25 MB total decompressed XML
const MAX_XLSX_SHEETS = 4;
const MAX_XLSX_ROWS_PER_SHEET = 6000;
const MAX_XLSX_COLS = 40;
const MAX_PDF_PAGES = 25;

export class RichExtractError extends Error {
  code: 'corrupt_file' | 'zip_too_large' | 'pdf_scanned' | 'encrypted_pdf';

  constructor(code: 'corrupt_file' | 'zip_too_large' | 'pdf_scanned' | 'encrypted_pdf', message: string) {
    super(message);
    this.code = code;
  }
}

function hasZipMagic(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

function hasPdfMagic(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  // Allow slight leading whitespace before %PDF-
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 64));
  return head.includes('%PDF-');
}

function parseXml(xmlText: string): Document {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new RichExtractError('corrupt_file', 'Malformed XML inside document');
  }
  return doc;
}

function byLocalName(root: Document | Element, localName: string): Element[] {
  const all = root.getElementsByTagName('*');
  const out: Element[] = [];
  for (let i = 0; i < all.length; i += 1) {
    if (all[i].localName === localName) out.push(all[i]);
  }
  return out;
}

function directChildrenByLocalName(parent: Element, localName: string): Element[] {
  const out: Element[] = [];
  for (let i = 0; i < parent.children.length; i += 1) {
    const child = parent.children[i];
    if (child.localName === localName) out.push(child);
  }
  return out;
}

function getAttr(el: Element, localName: string): string | null {
  const direct = el.getAttribute(localName);
  if (direct !== null) return direct;
  for (let i = 0; i < el.attributes.length; i += 1) {
    const attr = el.attributes[i];
    if (attr.localName === localName) return attr.value;
  }
  return null;
}

function colLettersToIndex(ref: string): number {
  let idx = 0;
  for (let i = 0; i < ref.length; i += 1) {
    const ch = ref.charCodeAt(i);
    if (ch >= 65 && ch <= 90) {
      idx = idx * 26 + (ch - 64);
    } else if (ch >= 97 && ch <= 122) {
      idx = idx * 26 + (ch - 96);
    } else {
      break;
    }
  }
  return idx > 0 ? idx - 1 : -1;
}

function excelSerialToIsoDate(serial: number): string | null {
  if (!Number.isFinite(serial) || serial < 1 || serial > 2958465) return null;
  // Excel epoch: 1899-12-30 (accounts for Excel's 1900 leap-year bug)
  const utcMs = Date.UTC(1899, 11, 30) + Math.round(serial) * 86_400_000;
  const d = new Date(utcMs);
  if (Number.isNaN(d.getTime())) return null;
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function parseDateStyleIndices(stylesXml: string | undefined): Set<number> {
  const dateStyles = new Set<number>();
  if (!stylesXml) return dateStyles;
  try {
    const doc = parseXml(stylesXml);
    const customDateFmtIds = new Set<number>();
    for (const nf of byLocalName(doc, 'numFmt')) {
      const id = Number(getAttr(nf, 'numFmtId'));
      const code = (getAttr(nf, 'formatCode') || '').replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '').toLowerCase();
      if (Number.isFinite(id) && /[ymd]/.test(code) && !/[#0?]/.test(code)) {
        customDateFmtIds.add(id);
      }
    }
    const cellXfs = byLocalName(doc, 'cellXfs')[0];
    if (!cellXfs) return dateStyles;
    const xfs = directChildrenByLocalName(cellXfs, 'xf');
    xfs.forEach((xf, styleIdx) => {
      const fmtId = Number(getAttr(xf, 'numFmtId'));
      const isBuiltinDate = (fmtId >= 14 && fmtId <= 22) || (fmtId >= 45 && fmtId <= 47);
      if (isBuiltinDate || customDateFmtIds.has(fmtId)) {
        dateStyles.add(styleIdx);
      }
    });
  } catch {
    // Non-fatal: fallback to raw numeric values if styles.xml is unusual
  }
  return dateStyles;
}

function escapeCsvCell(value: string): string {
  const cleaned = value.replace(/\r\n/g, ' ').replace(/[\r\n]+/g, ' ').trim();
  if (/[",]/.test(cleaned)) {
    return `"${cleaned.replace(/"/g, '""')}"`;
  }
  return cleaned;
}

function safeUnzipEntries(
  bytes: Uint8Array,
  allowEntry: (normalizedName: string) => boolean
): Promise<Record<string, string>> {
  return import('fflate').then(({ unzipSync }) => {
    let totalBytes = 0;
    let bombDetected = false;
    let unzipped: Record<string, Uint8Array>;
    try {
      unzipped = unzipSync(bytes, {
        filter(file) {
          const norm = file.name.replace(/\\/g, '/').replace(/^\/+/, '');
          if (!allowEntry(norm)) return false;
          if (file.originalSize > MAX_XML_ENTRY_BYTES || totalBytes + file.originalSize > MAX_TOTAL_XML_BYTES) {
            bombDetected = true;
            return false;
          }
          totalBytes += file.originalSize;
          return true;
        },
      });
    } catch {
      throw new RichExtractError('corrupt_file', 'Invalid ZIP archive');
    }
    if (bombDetected) {
      throw new RichExtractError('zip_too_large', 'Decompressed XML exceeds safety cap');
    }
    const decoder = new TextDecoder('utf-8', { fatal: false });
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(unzipped)) {
      const norm = k.replace(/\\/g, '/').replace(/^\/+/, '');
      if (v.byteLength > MAX_XML_ENTRY_BYTES) {
        throw new RichExtractError('zip_too_large', 'Decompressed XML exceeds safety cap');
      }
      out[norm] = decoder.decode(v);
    }
    return out;
  });
}

export async function extractXlsxText(bytes: Uint8Array, maxChars: number): Promise<string> {
  if (!hasZipMagic(bytes)) {
    throw new RichExtractError('corrupt_file', 'Not a valid .xlsx (ZIP) archive');
  }

  const entries = await safeUnzipEntries(bytes, (name) => {
    const low = name.toLowerCase();
    return (
      low === 'xl/workbook.xml' ||
      low === 'xl/_rels/workbook.xml.rels' ||
      low === 'xl/sharedstrings.xml' ||
      low === 'xl/styles.xml' ||
      /^xl\/worksheets\/sheet\d+\.xml$/.test(low)
    );
  });

  // Case-insensitive lookup map
  const byLow = new Map<string, string>();
  for (const [k, v] of Object.entries(entries)) {
    byLow.set(k.toLowerCase(), v);
  }

  // Shared strings table
  const sharedStrings: string[] = [];
  const ssXml = byLow.get('xl/sharedstrings.xml');
  if (ssXml) {
    const ssDoc = parseXml(ssXml);
    for (const si of byLocalName(ssDoc, 'si')) {
      const textParts = byLocalName(si, 't').map((t) => t.textContent || '');
      sharedStrings.push(textParts.join(''));
    }
  }

  const dateStyles = parseDateStyleIndices(byLow.get('xl/styles.xml'));

  // Resolve sheet order & display names
  const sheets: Array<{ name: string; xml: string }> = [];
  const wbXml = byLow.get('xl/workbook.xml');
  const relsXml = byLow.get('xl/_rels/workbook.xml.rels');

  if (wbXml && relsXml) {
    const relMap = new Map<string, string>();
    const relsDoc = parseXml(relsXml);
    for (const rel of byLocalName(relsDoc, 'Relationship')) {
      const id = getAttr(rel, 'Id');
      const target = getAttr(rel, 'Target');
      if (id && target) {
        const cleaned = target.replace(/\\/g, '/').replace(/^\/+/, '');
        const full = cleaned.startsWith('xl/') ? cleaned : `xl/${cleaned.replace(/^\.\//, '')}`;
        relMap.set(id, full.toLowerCase());
      }
    }
    const wbDoc = parseXml(wbXml);
    for (const sh of byLocalName(wbDoc, 'sheet')) {
      const name = getAttr(sh, 'name') || `Sheet${sheets.length + 1}`;
      const rId = getAttr(sh, 'id');
      const target = rId ? relMap.get(rId) : undefined;
      const xml = target ? byLow.get(target) : undefined;
      if (xml) sheets.push({ name, xml });
    }
  }

  if (sheets.length === 0) {
    const fallbackKeys = [...byLow.keys()]
      .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k))
      .sort((a, b) => {
        const na = Number(a.match(/sheet(\d+)/)?.[1] || 0);
        const nb = Number(b.match(/sheet(\d+)/)?.[1] || 0);
        return na - nb;
      });
    fallbackKeys.forEach((k, idx) => {
      const xml = byLow.get(k);
      if (xml) sheets.push({ name: `Sheet ${idx + 1}`, xml });
    });
  }

  if (sheets.length === 0) {
    throw new RichExtractError('corrupt_file', 'No readable worksheets found in .xlsx');
  }

  const parsedSheets: Array<{ name: string; csv: string }> = [];
  let charBudget = maxChars + 1500;

  for (const sheet of sheets.slice(0, MAX_XLSX_SHEETS)) {
    if (charBudget <= 0) break;
    const doc = parseXml(sheet.xml);
    const rowEls = byLocalName(doc, 'row');
    const csvRows: string[] = [];

    for (let r = 0; r < rowEls.length && csvRows.length < MAX_XLSX_ROWS_PER_SHEET; r += 1) {
      const cells = directChildrenByLocalName(rowEls[r], 'c');
      const rowValues: string[] = [];
      let fallbackCol = 0;

      for (let c = 0; c < cells.length; c += 1) {
        const cell = cells[c];
        const ref = getAttr(cell, 'r') || '';
        const colIdx = ref ? colLettersToIndex(ref) : fallbackCol;
        const targetCol = colIdx >= 0 ? colIdx : fallbackCol;
        fallbackCol = targetCol + 1;
        if (targetCol >= MAX_XLSX_COLS) continue;

        const cellType = getAttr(cell, 't') || '';
        const styleAttr = getAttr(cell, 's');
        let value = '';

        if (cellType === 's') {
          const vEl = directChildrenByLocalName(cell, 'v')[0];
          const idx = Number(vEl?.textContent?.trim());
          value = Number.isInteger(idx) && idx >= 0 && idx < sharedStrings.length ? sharedStrings[idx] : '';
        } else if (cellType === 'inlineStr') {
          value = byLocalName(cell, 't')
            .map((t) => t.textContent || '')
            .join('');
        } else if (cellType === 'b') {
          const vEl = directChildrenByLocalName(cell, 'v')[0];
          value = vEl?.textContent?.trim() === '1' ? 'TRUE' : 'FALSE';
        } else {
          const vEl = directChildrenByLocalName(cell, 'v')[0];
          const rawVal = vEl?.textContent?.trim() || '';
          if (rawVal && !cellType && styleAttr !== null && dateStyles.has(Number(styleAttr))) {
            const iso = excelSerialToIsoDate(Number(rawVal));
            value = iso || rawVal;
          } else {
            value = rawVal;
          }
        }

        while (rowValues.length < targetCol) rowValues.push('');
        rowValues[targetCol] = value;
      }

      // Trim trailing empty cells and skip completely blank rows
      while (rowValues.length > 0 && !rowValues[rowValues.length - 1].trim()) {
        rowValues.pop();
      }
      if (rowValues.length === 0 || rowValues.every((v) => !v.trim())) continue;

      const line = rowValues.map(escapeCsvCell).join(',');
      csvRows.push(line);
      charBudget -= line.length + 1;
      if (charBudget <= 0) break;
    }

    if (csvRows.length > 0) {
      parsedSheets.push({ name: sheet.name, csv: csvRows.join('\n') });
    }
  }

  if (parsedSheets.length === 0) return '';
  if (parsedSheets.length === 1) {
    // Pure CSV lets Kuon 1's deterministic table engine calculate exact sums/margins/shares!
    return parsedSheets[0].csv;
  }
  return parsedSheets.map((s) => `### Sheet: ${s.name}\n${s.csv}`).join('\n\n');
}

function extractParagraphText(pEl: Element): string {
  const parts: string[] = [];
  const walk = (node: Element) => {
    for (let i = 0; i < node.children.length; i += 1) {
      const child = node.children[i];
      const name = child.localName;
      if (name === 't') {
        parts.push(child.textContent || '');
      } else if (name === 'tab') {
        parts.push('\t');
      } else if (name === 'br' || name === 'cr') {
        parts.push('\n');
      } else if (name !== 'instrText' && name !== 'delText') {
        walk(child);
      }
    }
  };
  walk(pEl);
  return parts.join('').replace(/[ \t]+/g, ' ').trim();
}

function extractDocxTable(tblEl: Element): string {
  const trEls = directChildrenByLocalName(tblEl, 'tr');
  const rows: string[][] = [];
  for (const tr of trEls) {
    const tcEls = directChildrenByLocalName(tr, 'tc');
    const cells = tcEls.map((tc) =>
      byLocalName(tc, 'p')
        .map(extractParagraphText)
        .filter(Boolean)
        .join(' ')
        .replace(/\|/g, '/')
        .trim()
    );
    if (cells.some(Boolean)) rows.push(cells);
  }
  if (rows.length === 0) return '';
  const colCount = Math.min(20, Math.max(...rows.map((r) => r.length)));
  const norm = rows.map((r) => {
    const padded = r.slice(0, colCount);
    while (padded.length < colCount) padded.push('');
    return `| ${padded.join(' | ')} |`;
  });
  const sep = `| ${Array(colCount).fill('---').join(' | ')} |`;
  return [norm[0], sep, ...norm.slice(1)].join('\n');
}

export async function extractDocxText(bytes: Uint8Array, maxChars: number): Promise<string> {
  if (!hasZipMagic(bytes)) {
    throw new RichExtractError('corrupt_file', 'Not a valid .docx (ZIP) archive');
  }

  const entries = await safeUnzipEntries(bytes, (name) => name.toLowerCase() === 'word/document.xml');
  const docXml = entries['word/document.xml'] || Object.values(entries)[0];
  if (!docXml) {
    throw new RichExtractError('corrupt_file', 'Missing word/document.xml inside .docx');
  }

  const doc = parseXml(docXml);
  const body = byLocalName(doc, 'body')[0];
  if (!body) return '';

  const blocks: string[] = [];
  let charBudget = maxChars + 1500;

  for (let i = 0; i < body.children.length && charBudget > 0; i += 1) {
    const el = body.children[i];
    let block = '';
    if (el.localName === 'p') {
      block = extractParagraphText(el);
    } else if (el.localName === 'tbl') {
      block = extractDocxTable(el);
    }
    if (block) {
      blocks.push(block);
      charBudget -= block.length + 2;
    }
  }

  return blocks.join('\n\n');
}

export async function extractPdfText(bytes: Uint8Array, maxChars: number): Promise<string> {
  if (!hasPdfMagic(bytes)) {
    throw new RichExtractError('corrupt_file', 'File does not have a valid %PDF header');
  }

  const [pdfjs, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);

  if (pdfjs.GlobalWorkerOptions) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerMod.default;
  }

  const loadingTask = pdfjs.getDocument({
    data: bytes.slice(),
    useSystemFonts: false,
    disableFontFace: true,
  });

  let pdf: Awaited<typeof loadingTask.promise> | null = null;
  try {
    pdf = await loadingTask.promise;
    const totalPages = Math.min(pdf.numPages, MAX_PDF_PAGES);
    const pageBlocks: string[] = [];
    let charBudget = maxChars + 1500;

    for (let pageNum = 1; pageNum <= totalPages && charBudget > 0; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      try {
        const textContent = await page.getTextContent();
        const lines: string[] = [];
        let currentLine = '';
        let prevY: number | null = null;

        for (const item of textContent.items) {
          if (!('str' in item)) continue;
          const str = item.str;
          const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : prevY;

          if (prevY !== null && y !== null && Math.abs(y - prevY) > 3 && currentLine.trim()) {
            lines.push(currentLine.trim());
            currentLine = '';
          }
          currentLine += (currentLine && str && !currentLine.endsWith(' ') && !str.startsWith(' ') ? ' ' : '') + str;
          if (item.hasEOL && currentLine.trim()) {
            lines.push(currentLine.trim());
            currentLine = '';
            prevY = null;
          } else {
            prevY = y;
          }
        }
        if (currentLine.trim()) lines.push(currentLine.trim());

        const pageText = lines.join('\n').trim();
        if (pageText) {
          const block = totalPages > 1 ? `--- Halaman ${pageNum} ---\n${pageText}` : pageText;
          pageBlocks.push(block);
          charBudget -= block.length + 2;
        }
      } finally {
        page.cleanup();
      }
    }

    const joined = pageBlocks.join('\n\n').trim();
    if (!joined) {
      throw new RichExtractError('pdf_scanned', 'PDF contains no extractable text layer');
    }
    return joined;
  } catch (err) {
    if (err instanceof RichExtractError) throw err;
    const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
    if (name === 'PasswordException') {
      throw new RichExtractError('encrypted_pdf', 'Password-protected PDF');
    }
    throw new RichExtractError('corrupt_file', 'Failed to parse PDF');
  } finally {
    if (pdf) {
      await pdf.cleanup().catch(() => undefined);
    }
    await loadingTask.destroy().catch(() => undefined);
  }
}
