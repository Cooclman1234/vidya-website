/**
 * The page viewer: reads PDFs and slide decks one page at a time, and gives
 * each page's text to whoever asks (the chats). Self-contained — it depends
 * on nothing else in the app.
 *
 *   const doc = await loaderFor(file)?.load(blob);
 *   <PageViewer document={doc} page={page} onPageChange={setPage} />
 *   <PageThumbnails document={doc} current={page} onSelect={setPage} />
 *   const text = await doc.text(page);
 */
export { PageViewer } from "./PageViewer";
export { PageThumbnails } from "./PageThumbnails";
export { PageSurface } from "./PageSurface";
export { documentLoaders, loaderFor } from "./loaders";
export { pdfLoader } from "./pdf";
export { pptxLoader } from "./pptx";
export {
  RenderAborted,
  unitLabel,
  type DocumentLoader,
  type FileDescriptor,
  type PagedDocument,
  type PageSize,
  type PageUnit,
} from "./types";
