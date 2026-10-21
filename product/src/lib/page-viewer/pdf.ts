import type { PDFDocumentLoadingTask, PDFPageProxy } from "pdfjs-dist";
import { pdfLayouts, type PageLayout } from "./layout";
import { pdfFeatures } from "./pdfFeatures";
import { fitWithin, toJpeg, whiteCanvas } from "./snapshot";
import { RenderAborted, type DocumentLoader, type PagedDocument, type PageSize } from "./types";

/**
 * PDFs, through pdf.js. pdf.js touches browser globals when it is imported, so
 * it is only imported once a PDF is actually opened.
 */
export const pdfLoader: DocumentLoader = {
  id: "pdf",
  accepts: ({ mimeType, fileName }) => mimeType === "application/pdf" || /\.pdf$/i.test(fileName),
  async load(blob) {
    const pdfjs = await import("pdfjs-dist");
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).toString();
    }
    const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
    const pdf = await task.promise;
    const pages = await Promise.all(
      Array.from({ length: pdf.numPages }, (_, i) => pdf.getPage(i + 1)),
    );
    return new PdfDocument(task, pages, pdfjs.OPS);
  },
};

class PdfDocument implements PagedDocument {
  readonly unit;
  private readonly sizes: PageSize[];
  private readonly texts = new Map<number, Promise<string>>();
  private looks?: Promise<PageLayout[]>;

  constructor(
    private readonly task: PDFDocumentLoadingTask,
    private readonly pages: PDFPageProxy[],
    private readonly ops: (typeof import("pdfjs-dist"))["OPS"],
  ) {
    this.sizes = pages.map((page) => {
      const { width, height } = page.getViewport({ scale: 1 });
      return { width, height };
    });
    // Landscape pages are almost always exported slides.
    const first = this.sizes[0];
    this.unit = first && first.width > first.height ? ("slide" as const) : ("page" as const);
  }

  get pageCount(): number {
    return this.pages.length;
  }

  pageSize(index: number): PageSize {
    return this.sizes[index];
  }

  async render(index: number, target: HTMLElement, width: number, signal: AbortSignal): Promise<void> {
    const page = this.pages[index];
    const ratio = window.devicePixelRatio || 1;
    const viewport = page.getViewport({ scale: (width / this.sizes[index].width) * ratio });

    // Draw off-screen, then swap in, so a re-render never flashes blank.
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";

    const task = page.render({ canvas, viewport });
    const cancel = () => task.cancel();
    signal.addEventListener("abort", cancel);
    try {
      await task.promise;
    } catch (error) {
      if (signal.aborted) throw new RenderAborted();
      throw error;
    } finally {
      signal.removeEventListener("abort", cancel);
    }
    if (signal.aborted) throw new RenderAborted();
    target.replaceChildren(canvas);
  }

  async image(index: number, maxEdge: number): Promise<Blob | null> {
    const page = this.pages[index];
    const { width } = fitWithin(this.sizes[index], maxEdge);
    const viewport = page.getViewport({ scale: width / this.sizes[index].width });
    const context = whiteCanvas(Math.floor(viewport.width), Math.floor(viewport.height));
    // Drawn for print: on screen, pdf.js waits for an animation frame between steps, which
    // crawls while the tab is in the background; off-screen pictures don't need to.
    await page.render({ canvas: context.canvas, viewport, intent: "print" }).promise;
    return toJpeg(context.canvas);
  }

  layouts(): Promise<PageLayout[]> {
    this.looks ??= Promise.all(this.pages.map((page) => pdfFeatures(page, this.ops))).then(pdfLayouts);
    return this.looks;
  }

  text(index: number): Promise<string> {
    let text = this.texts.get(index);
    if (!text) {
      text = this.pages[index].getTextContent().then((content) =>
        content.items
          .map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : "") : ""))
          .join("")
          .replace(/[ \t]+\n/g, "\n")
          .trim(),
      );
      this.texts.set(index, text);
    }
    return text;
  }

  destroy(): void {
    void this.task.destroy();
  }
}
