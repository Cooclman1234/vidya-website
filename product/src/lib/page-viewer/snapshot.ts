import type { PageSize } from "./types";

/** High enough that small labels on a diagram stay legible. */
const JPEG_QUALITY = 0.82;

/** The pixel size of a page drawn at most `maxEdge` pixels on its long side. */
export function fitWithin(size: PageSize, maxEdge: number): { width: number; height: number } {
  const scale = maxEdge / Math.max(size.width, size.height);
  return { width: Math.round(size.width * scale), height: Math.round(size.height * scale) };
}

/** A white canvas of this size, ready to draw a page on (JPEG has no transparency). */
export function whiteCanvas(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't draw on a canvas.");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  return context;
}

/** The canvas as a JPEG; null when the browser won't export it (e.g. a tainted canvas). */
export function toJpeg(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), "image/jpeg", JPEG_QUALITY);
    } catch {
      resolve(null);
    }
  });
}
