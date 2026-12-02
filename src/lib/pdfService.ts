import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface StructuredBlock {
  type: 'eyebrow' | 'heading' | 'paragraph' | 'callout';
  title?: string;
  text: string;
}

export interface PageContentInfo {
  text: string;
  wordCount: number;
  isScannedOrImageOnly: boolean;
  blocks: StructuredBlock[];
}

export async function loadPdfFromBuffer(buffer: ArrayBuffer): Promise<PDFDocumentProxy> {
  const copy = buffer.slice(0);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  return loadingTask.promise;
}

export async function fetchSamplePdfBuffer(): Promise<ArrayBuffer> {
  const res = await fetch('/sample.pdf');
  if (!res.ok) {
    throw new Error('Failed to load built-in sample PDF');
  }
  return res.arrayBuffer();
}

interface TextLine {
  y: number;
  fontSize: number;
  text: string;
}

function buildStructuredBlocks(lines: TextLine[]): StructuredBlock[] {
  if (lines.length === 0) return [];

  const blocks: StructuredBlock[] = [];
  let buffer: string[] = [];
  let lastY: number | null = null;
  let lastFontSize = 12;
  let inCallout = false;
  let calloutTitle = '';

  const flush = () => {
    const joined = buffer.join(' ').replace(/\s+/g, ' ').trim();
    buffer = [];
    if (!joined) return;

    if (inCallout) {
      blocks.push({
        type: 'callout',
        title: calloutTitle || 'Reflection Note',
        text: joined,
      });
      inCallout = false;
      calloutTitle = '';
      return;
    }

    if (
      blocks.length === 0 &&
      (joined.includes('ReadGate Sample') || (joined.includes('|') && joined.length < 90))
    ) {
      blocks.push({ type: 'eyebrow', text: joined });
    } else if (lastFontSize >= 15 && joined.length < 120) {
      blocks.push({ type: 'heading', text: joined });
    } else {
      blocks.push({ type: 'paragraph', text: joined });
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const clean = line.text.replace(/\s+/g, ' ').trim();
    if (!clean) continue;

    // Detect Checkpoint Reflection Note header
    if (/^checkpoint reflection note/i.test(clean)) {
      flush();
      inCallout = true;
      calloutTitle = clean.replace(/:$/, '');
      lastY = line.y;
      lastFontSize = line.fontSize;
      continue;
    }

    const gapY = lastY !== null ? Math.abs(lastY - line.y) : 0;
    const fontChanged = Math.abs(line.fontSize - lastFontSize) >= 2.5;

    if (buffer.length > 0 && (gapY > Math.max(22, lastFontSize * 1.9) || fontChanged)) {
      flush();
    }

    buffer.push(clean);
    lastY = line.y;
    lastFontSize = line.fontSize;
  }

  flush();
  return blocks;
}

export async function extractPageInfo(
  pdf: PDFDocumentProxy,
  pageNumber: number
): Promise<PageContentInfo> {
  const clamped = Math.max(1, Math.min(pageNumber, pdf.numPages));
  const page = await pdf.getPage(clamped);
  const textContent = await page.getTextContent();

  // Group items by Y coordinate into visual lines
  const linesMap = new Map<number, { fontSize: number; parts: { x: number; str: string }[] }>();

  for (const item of textContent.items) {
    if (!('str' in item) || !item.str) continue;
    const transform = 'transform' in item && Array.isArray(item.transform) ? item.transform : [12, 0, 0, 12, 0, 0];
    const x = transform[4] ?? 0;
    const y = Math.round((transform[5] ?? 0) / 2) * 2;
    const fontSize = Math.abs(transform[0] || transform[3] || 12);

    const existing = linesMap.get(y) ?? { fontSize, parts: [] };
    existing.fontSize = Math.max(existing.fontSize, fontSize);
    existing.parts.push({ x, str: item.str });
    linesMap.set(y, existing);
  }

  const lines: TextLine[] = Array.from(linesMap.entries())
    .sort((a, b) => b[0] - a[0]) // top-to-bottom in PDF coordinates
    .map(([y, group]) => ({
      y,
      fontSize: group.fontSize,
      text: group.parts
        .sort((a, b) => a.x - b.x)
        .map((p) => p.str)
        .join(' '),
    }));

  const text = textContent.items
    .map((item) => ('str' in item ? item.str : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  const words = text ? text.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const isScannedOrImageOnly = wordCount < 15;
  const blocks = isScannedOrImageOnly ? [] : buildStructuredBlocks(lines);

  return { text, wordCount, isScannedOrImageOnly, blocks };
}

export async function extractPageRangeText(
  pdf: PDFDocumentProxy,
  startPage: number,
  endPage: number
): Promise<string> {
  const chunks: string[] = [];
  const from = Math.max(1, startPage);
  const to = Math.min(pdf.numPages, endPage);

  for (let p = from; p <= to; p++) {
    const info = await extractPageInfo(pdf, p);
    if (info.text) {
      chunks.push(`[Page ${p}]\n${info.text}`);
    }
  }
  return chunks.join('\n\n');
}

export async function renderPdfPageToCanvas(
  pdf: PDFDocumentProxy,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  containerWidth: number
): Promise<void> {
  const clamped = Math.max(1, Math.min(pageNumber, pdf.numPages));
  const page = await pdf.getPage(clamped);

  const unscaledViewport = page.getViewport({ scale: 1 });
  const targetWidth = Math.max(300, Math.min(containerWidth, 820));
  const scale = targetWidth / unscaledViewport.width;
  const dpr = window.devicePixelRatio || 1;
  const viewport = page.getViewport({ scale });

  canvas.width = Math.floor(viewport.width * dpr);
  canvas.height = Math.floor(viewport.height * dpr);
  canvas.style.width = `${Math.floor(viewport.width)}px`;
  canvas.style.height = `${Math.floor(viewport.height)}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  await page.render({
    canvasContext: ctx,
    viewport,
    canvas,
  }).promise;
}
