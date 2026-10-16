import { pdfLoader } from "./pdf";
import { pptxLoader } from "./pptx";
import type { DocumentLoader, FileDescriptor } from "./types";

/** Every format the viewer reads. Add a format by adding its loader here. */
export const documentLoaders: readonly DocumentLoader[] = [pdfLoader, pptxLoader];

/** The loader for a file, or null when it isn't a paged document. */
export function loaderFor(
  file: FileDescriptor,
  loaders: readonly DocumentLoader[] = documentLoaders,
): DocumentLoader | null {
  return loaders.find((loader) => loader.accepts(file)) ?? null;
}
