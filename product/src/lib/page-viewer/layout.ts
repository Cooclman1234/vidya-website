/**
 * Whether a page's text alone carries it, or the page has to be seen.
 *
 * The rule is strict: a page is "text" only when it is plain lines of text
 * running down the page from the left, in one colour, with nothing drawn on
 * it but its design: the template every page shares (logo, footer, page
 * number, background), the artwork that comes back on slides spread through
 * the deck (e.g. every section's title slide), and small icons. A picture, a diagram, a table, a shape, a highlight, words in
 * another colour, text side by side or text placed off to the right all mean
 * where things sit on the page carries meaning, so the page needs a picture.
 */
export interface PageLayout {
  /** True when the page has to be seen, not only read. */
  picture: boolean;
  /** Why, in a few words each; empty for a plain text page. */
  reasons: string[];
  /**
   * True when the page builds on the one before it: the same title, adding
   * to what that page showed or showing the same diagram again. Decks
   * exported to PDF turn each animation step into a page of its own.
   */
  continues: boolean;
}

export const PLAIN_TEXT: PageLayout = { picture: false, reasons: [], continues: false };

/** A box on the page, in points, y up from the bottom: [x0, y0, x1, y1]. */
export type PageBox = [number, number, number, number];

/** What a PDF page shows, as measured from its content (see pdf.ts). */
export interface PdfPageFeatures {
  width: number;
  height: number;
  /** Runs of text from the text layer: where each starts, how wide and tall. */
  text: { s: string; x: number; y: number; w: number; h: number }[];
  /** Runs of text as painted, with their colour. */
  painted: { s: string; color: string; x: number; y: number; size: number; chars: number }[];
  /** Pictures and visible shapes, in their colour. */
  marks: { kind: "picture" | "shape"; box: PageBox; color: string }[];
}

const LIST_MARKER = /^\s*([•\-–—▪◦*●○■□➢✓]|\(?\d{1,2}[.)]|\(?[a-zA-Z][.)])\s*$/;

/** The rule for PDFs: what repeats through the document is its design, and doesn't count. */
export function pdfLayouts(pages: readonly PdfPageFeatures[]): PageLayout[] {
  const n = pages.length;
  // A picture is the same picture wherever it is placed the same; a shape also by its colour.
  const markKey = (m: PdfPageFeatures["marks"][number]) =>
    `${m.kind}:${m.kind === "shape" ? m.color : ""}:${m.box.map((v) => Math.round(v / 4))}`;
  // Template text is the same words in the same place (a footer line); a title in the
  // usual place, with words of its own, is not.
  const textKey = (t: { s: string; x: number; y: number }) => `${t.s.trim()}@${Math.round(t.x / 6)},${Math.round(t.y / 6)}`;
  const paintKey = (p: PdfPageFeatures["painted"][number]) => `${p.color}:${textKey(p)}`;
  const markPages = pagesWith(pages.map((p) => p.marks.map(markKey)));
  const textPages = pagesWith(pages.map((p) => p.text.map(textKey)));
  const paintPages = pagesWith(pages.map((p) => p.painted.map(paintKey)));
  // The template (footer, logo, page number): on most pages, or on a quarter of them spread
  // through the document. What one run of pages shares is a build: there it is content.
  const spread = (on: readonly number[]) => on.some((page, i) => i > 0 && page > on[i - 1] + 1);
  const often = (seen: Map<string, number[]>, key: string) => {
    const on = seen.get(key) ?? [];
    return on.length >= n * 0.6 || (on.length >= Math.max(3, n * 0.25) && spread(on));
  };
  // On three or more pages spread through the document: design, such as the
  // artwork on every section's title slide.
  const design = (key: string) => {
    const on = markPages.get(key) ?? [];
    return on.length >= 3 && spread(on);
  };

  const read = pages.map((page) => {
    const { width: W, height: H } = page;
    const reasons = new Set<string>();
    // Footers: small text and small marks along the bottom edge.
    const footer = H * 0.09;
    const inFooter = (y: number, size: number) => y < footer && size <= 12;

    // The background is the full-page fill; shapes in its colour can't be seen.
    const background = page.marks.find((m) => m.kind === "shape" && area(m.box) >= W * H * 0.9)?.color ?? "#ffffff";
    const own = new Set<string>();
    for (const m of page.marks) {
      const a = area(m.box);
      const key = markKey(m);
      if (often(markPages, key) || design(key) || a >= W * H * 0.9 || a <= 4) continue;
      if (m.kind === "shape" && m.color === background) continue;
      if (m.box[3] <= footer * 1.4 && a < W * H * 0.003) continue;
      if (m.box[2] - m.box[0] < W * 0.017 && m.box[3] - m.box[1] < W * 0.017) continue; // a dot, e.g. a drawn bullet
      if (m.kind === "picture" && a < W * H * 0.012) continue; // an icon or emoji beside the text
      own.add(key);
      reasons.add(m.kind === "picture" ? "a picture" : "a drawing, box or highlight");
    }

    // Text: lines must run down from the left, one after another.
    const text = page.text.filter((t) => t.h > 2 && !often(textPages, textKey(t)) && !inFooter(t.y, t.h));
    if (text.length === 0) reasons.add("no copyable text");
    for (const line of lines(text)) {
      for (let i = 1; i < line.length; i++) {
        if (LIST_MARKER.test(line[i - 1].s)) continue; // a bullet's indent, not a second column
        const gap = line[i].x - (line[i - 1].x + line[i - 1].w);
        const h = Math.max(line[i].h, line[i - 1].h);
        if (gap > Math.max(1.2 * h, 10)) reasons.add("text side by side");
      }
      if (line[0].x > W * 0.4) reasons.add("text placed off to the right");
    }

    // Colour: the body's words in more than one colour (the title's colour aside).
    const body = page.painted.filter(
      (p) => !often(paintPages, paintKey(p)) && !inFooter(p.y, p.size) && !LIST_MARKER.test(p.s),
    );
    const largest = Math.max(0, ...body.map((p) => p.size));
    const isTitle = (p: PdfPageFeatures["painted"][number]) => p.y > H * 0.75 && p.size >= largest * 0.8;
    const colors = new Map<string, number>();
    for (const p of body) if (!isTitle(p)) colors.set(p.color, (colors.get(p.color) ?? 0) + p.chars);
    const ranked = [...colors].sort((a, b) => b[1] - a[1]);
    if (ranked.slice(1).some(([color, chars]) => chars >= 2 && distinct(color, ranked[0][0]))) {
      reasons.add("coloured words");
    }

    // For telling builds apart: the title (the largest text near the top; titles sit in the
    // same place on every slide, so the template filter above would drop them) and the rest.
    const visible = page.text.filter((t) => t.h > 2 && !inFooter(t.y, t.h));
    const tallest = Math.max(0, ...visible.map((t) => t.h));
    const top = (t: { y: number; h: number }) => t.y > H * 0.7 && t.h >= tallest * 0.85;
    const title = visible.filter(top).map((t) => t.s.trim()).join(" ");
    const said = text.filter((t) => !top(t)).map((t) => t.s.trim()).filter(Boolean);
    return { reasons, own, title, said };
  });

  return read.map((page, i) => {
    const before = read[i - 1];
    return {
      picture: page.reasons.size > 0,
      reasons: [...page.reasons],
      continues: Boolean(before) && builds(before, page),
    };
  });
}

/**
 * Whether a page builds on the one before: the same title, and either most
 * of what the page before said is still there, or most of what it drew is.
 */
export function builds(
  before: { title: string; said: readonly string[]; own?: ReadonlySet<string> },
  page: { title: string; said: readonly string[]; own?: ReadonlySet<string> },
): boolean {
  if (!before.title || before.title !== page.title) return false;
  const now = new Set(page.said);
  const kept = before.said.filter((s) => now.has(s)).length;
  if (before.said.length === 0 || kept / before.said.length >= 0.8) return true;
  // The same picture again, or most of the same drawing.
  const drawn = [...(before.own ?? [])];
  const shared = drawn.filter((key) => page.own?.has(key));
  return shared.some((key) => key.startsWith("picture:")) || (drawn.length > 0 && shared.length / drawn.length >= 0.6);
}

/** For each key, the pages it is on (0-based, in order). */
function pagesWith(keys: readonly string[][]): Map<string, number[]> {
  const on = new Map<string, number[]>();
  keys.forEach((page, i) => {
    for (const key of new Set(page)) on.set(key, [...(on.get(key) ?? []), i]);
  });
  return on;
}

/** Text runs grouped into lines (same height on the page), each left to right. */
function lines<T extends { x: number; y: number; h: number }>(runs: readonly T[]): T[][] {
  const out: { y: number; h: number; runs: T[] }[] = [];
  for (const run of [...runs].sort((a, b) => b.y - a.y || a.x - b.x)) {
    // Within half a line height: superscripts and subscripts stay on their line.
    const line = out.find((l) => Math.abs(l.y - run.y) <= Math.max(2, Math.max(run.h, l.h) * 0.5));
    if (line) line.runs.push(run);
    else out.push({ y: run.y, h: run.h, runs: [run] });
  }
  return out.map((l) => l.runs.sort((a, b) => a.x - b.x));
}

function area([x0, y0, x1, y1]: PageBox): number {
  return Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
}

/** Two colours a reader would tell apart (very dark colours all read as black). Takes #rrggbb or rgb(…). */
export function distinct(a: string, b: string): boolean {
  const rgb = (c: string) =>
    c.startsWith("#") ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) || 0) : (c.match(/\d+/g) ?? []).slice(0, 3).map(Number);
  const [p, q] = [rgb(a), rgb(b)];
  const dark = (c: number[]) => Math.max(...c) < 70;
  if (dark(p) && dark(q)) return false;
  return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 60;
}
