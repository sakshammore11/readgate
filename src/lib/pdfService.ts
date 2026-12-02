import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PageContentInfo {
  text: string;
  wordCount: number;
  isScannedOrImageOnly: boolean;
}

export async function loadPdfFromBuffer(buffer: ArrayBuffer): Promise<PDFDocumentProxy> {
  // Clone buffer so PDF.js worker transfer doesn't detach our stored copy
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

export async function extractPageInfo(
  pdf: PDFDocumentProxy,
  pageNumber: number
): Promise<PageContentInfo> {
  const clamped = Math.max(1, Math.min(pageNumber, pdf.numPages));
  const page = await pdf.getPage(clamped);
  const textContent = await page.getTextContent();
  const text = textContent.items
    .map((item) => ('str' in item ? item.str : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  const words = text ? text.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  // Treat pages with < 15 words as image-only / scanned
  const isScannedOrImageOnly = wordCount < 15;

  return { text, wordCount, isScannedOrImageOnly };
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
  const targetWidth = Math.max(300, Math.min(containerWidth, 860));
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
