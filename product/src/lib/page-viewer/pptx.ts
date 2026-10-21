import type JSZip from "jszip";
import { builds, distinct, type PageLayout } from "./layout";
import { fitWithin, toJpeg, whiteCanvas } from "./snapshot";
import { RenderAborted, type DocumentLoader, type PagedDocument, type PageSize } from "./types";

/**
 * PowerPoint decks (.pptx), read in the browser with JSZip and drawn as HTML.
 *
 * It draws what lecture slides are mostly made of: text boxes and placeholders
 * (with the layout's and master's positions and text styles), pictures, filled
 * and outlined shapes, lines, tables, groups and backgrounds. Charts, SmartArt,
 * animations and embedded media are not drawn, but their text still reaches the
 * chat through `text()`. For a pixel-exact slide, export the deck as a PDF.
 */
export const pptxLoader: DocumentLoader = {
  id: "pptx",
  accepts: ({ mimeType, fileName }) =>
    mimeType === "application/vnd.openxmlformats-officedocument.presentationml.presentation" ||
    /\.pptx$/i.test(fileName),
  async load(blob) {
    const { default: JSZipImpl } = await import("jszip");
    const zip = await JSZipImpl.loadAsync(blob);
    return PptxDocument.open(zip);
  },
};

// --- the package -------------------------------------------------------------

const R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

/** The CSS width every slide is laid out at before being scaled to fit. */
const LAYOUT_WIDTH = 1280;

interface Part {
  path: string;
  doc: Document;
  rels: Map<string, { type: string; target: string }>;
}

interface Theme {
  colors: Record<string, string>;
  major: string;
  minor: string;
}

interface SlideModel {
  slide: Part;
  layout: Part | null;
  master: Part | null;
  theme: Theme;
  clrMap: Record<string, string>;
  notes: Part | null;
  /** The deck's default text style, under everything else. */
  defaults: Element | null;
}

class PptxDocument implements PagedDocument {
  readonly unit = "slide" as const;
  private readonly models = new Map<number, Promise<SlideModel>>();
  private readonly parts = new Map<string, Promise<Part | null>>();
  private readonly themes = new Map<string, Promise<Theme>>();
  private readonly media = new Map<string, Promise<string | null>>();
  private readonly urls: string[] = [];
  private readonly texts = new Map<number, Promise<string>>();

  private constructor(
    private readonly zip: JSZip,
    private readonly size: PageSize,
    private readonly slidePaths: string[],
    private readonly defaults: Element | null,
  ) {}

  static async open(zip: JSZip): Promise<PptxDocument> {
    const rootRels = await readRels(zip, "");
    const presPath =
      [...rootRels.values()].find((r) => r.type.endsWith("/officeDocument"))?.target ?? "ppt/presentation.xml";
    const presXml = await zip.file(presPath)?.async("text");
    if (!presXml) throw new Error("This isn’t a PowerPoint deck.");
    const pres = parseXml(presXml).documentElement;
    const rels = await readRels(zip, presPath);

    const sz = kid(pres, "sldSz");
    const size = { width: num(sz, "cx", 12192000), height: num(sz, "cy", 6858000) };
    const slidePaths = kids(kid(pres, "sldIdLst"), "sldId")
      .map((el) => rels.get(rAttr(el, "id") ?? "")?.target)
      .filter((p): p is string => Boolean(p));

    return new PptxDocument(zip, size, slidePaths, kid(pres, "defaultTextStyle"));
  }

  get pageCount(): number {
    return this.slidePaths.length;
  }

  pageSize(): PageSize {
    return this.size;
  }

  async render(index: number, target: HTMLElement, width: number, signal: AbortSignal): Promise<void> {
    const model = await this.model(index);
    if (signal.aborted) throw new RenderAborted();

    const ctx: Ctx = {
      scale: LAYOUT_WIDTH / this.size.width,
      theme: model.theme,
      clrMap: model.clrMap,
      model,
      part: model.slide,
      media: (part, id) => this.mediaUrl(part, id),
      jobs: [],
    };

    // Laid out at one fixed size and scaled, so text wraps the same in a
    // thumbnail as on the big page, and browsers' minimum font size never kicks in.
    const root = document.createElement("div");
    root.style.cssText = `position:relative;overflow:hidden;background:#fff;transform-origin:0 0;width:${LAYOUT_WIDTH}px;height:${(LAYOUT_WIDTH * this.size.height) / this.size.width}px;transform:scale(${width / LAYOUT_WIDTH})`;
    await paintBackground(root, ctx);

    // The master's and layout's own artwork sits under the slide's shapes.
    const showMaster = (part: Part | null) => part?.doc.documentElement.getAttribute("showMasterSp") !== "0";
    if (model.master && showMaster(model.slide) && showMaster(model.layout)) {
      drawTree(root, spTree(model.master), { ...ctx, part: model.master }, identity, true);
    }
    if (model.layout && showMaster(model.slide)) {
      drawTree(root, spTree(model.layout), { ...ctx, part: model.layout }, identity, true);
    }
    drawTree(root, spTree(model.slide), ctx, identity, false);

    await Promise.all(ctx.jobs);
    if (signal.aborted) throw new RenderAborted();
    target.replaceChildren(root);
  }

  /**
   * The slide is HTML, so it is drawn through an SVG <foreignObject>, with its
   * pictures inlined (an SVG image can't load anything). Browsers that taint
   * the canvas for that (Safari) give null, and the chat gets the text only.
   */
  async image(index: number, maxEdge: number): Promise<Blob | null> {
    const { width, height } = fitWithin(this.size, maxEdge);
    const holder = document.createElement("div");
    await this.render(index, holder, width, new AbortController().signal);
    const root = holder.firstElementChild as HTMLElement | null;
    if (!root) return null;

    for (const img of Array.from(root.querySelectorAll("img"))) {
      if (img.src.startsWith("blob:")) img.src = await dataUrl(img.src);
    }
    for (const el of [root, ...Array.from(root.querySelectorAll<HTMLElement>("[style*='blob:']"))]) {
      const url = /url\("(blob:[^"]+)"\)/.exec(el.style.background)?.[1];
      if (url) el.style.background = el.style.background.replace(url, await dataUrl(url));
    }

    const xhtml = new XMLSerializer().serializeToString(root);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%">${xhtml}</foreignObject></svg>`;
    const picture = new Image();
    picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    try {
      await picture.decode();
    } catch {
      return null;
    }
    const context = whiteCanvas(width, height);
    context.drawImage(picture, 0, 0, width, height);
    return toJpeg(context.canvas);
  }

  async layouts(): Promise<PageLayout[]> {
    const slides: ReturnType<typeof slideLayout>[] = [];
    for (let i = 0; i < this.slidePaths.length; i++) slides.push(slideLayout(await this.model(i), this.size));
    return slides.map(({ title, said, ...layout }, i) => ({
      ...layout,
      continues: i > 0 && builds(slides[i - 1], { title, said }),
    }));
  }

  text(index: number): Promise<string> {
    let text = this.texts.get(index);
    if (!text) {
      text = this.model(index).then((model) => {
        const body = treeText(spTree(model.slide));
        const notes = model.notes
          ? kids(spTree(model.notes), "sp")
              .filter((sp) => placeholder(sp)?.type === "body")
              .map(shapeText)
              .join("\n")
              .trim()
          : "";
        return notes ? `${body}\n\nSpeaker notes:\n${notes}` : body;
      });
      this.texts.set(index, text);
    }
    return text;
  }

  destroy(): void {
    this.urls.forEach((url) => URL.revokeObjectURL(url));
    this.urls.length = 0;
  }

  // --- parts -------------------------------------------------------------------

  private model(index: number): Promise<SlideModel> {
    let model = this.models.get(index);
    if (!model) {
      model = this.loadModel(index);
      this.models.set(index, model);
    }
    return model;
  }

  private async loadModel(index: number): Promise<SlideModel> {
    const slide = await this.part(this.slidePaths[index]);
    if (!slide) throw new Error(`Slide ${index + 1} is missing from the file.`);
    const layout = await this.related(slide, "/slideLayout");
    const master = layout ? await this.related(layout, "/slideMaster") : null;
    const themePart = master ? relTarget(master, "/theme") : undefined;
    const theme = themePart ? await this.theme(themePart) : DEFAULT_THEME;
    const notes = await this.related(slide, "/notesSlide");

    // Which theme colour "text 1", "background 1"… stand for on this slide.
    const clrMap: Record<string, string> = { ...DEFAULT_CLR_MAP };
    const assign = (el: Element | null) => {
      if (!el) return;
      for (const attr of Array.from(el.attributes)) clrMap[attr.localName] = attr.value;
    };
    assign(master ? kid(master.doc.documentElement, "clrMap") : null);
    for (const part of [layout, slide]) {
      assign(kid(kid(part?.doc.documentElement ?? null, "clrMapOvr"), "overrideClrMapping"));
    }

    return { slide, layout, master, theme, clrMap, notes, defaults: this.defaults };
  }

  private related(part: Part, typeSuffix: string): Promise<Part | null> {
    const target = relTarget(part, typeSuffix);
    return target ? this.part(target) : Promise.resolve(null);
  }

  private part(path: string): Promise<Part | null> {
    let part = this.parts.get(path);
    if (!part) {
      part = (async () => {
        const xml = await this.zip.file(path)?.async("text");
        if (!xml) return null;
        return { path, doc: parseXml(xml), rels: await readRels(this.zip, path) };
      })();
      this.parts.set(path, part);
    }
    return part;
  }

  private theme(path: string): Promise<Theme> {
    let theme = this.themes.get(path);
    if (!theme) {
      theme = (async () => {
        const xml = await this.zip.file(path)?.async("text");
        if (!xml) return DEFAULT_THEME;
        const root = parseXml(xml).documentElement;
        const colors: Record<string, string> = { ...DEFAULT_THEME.colors };
        const scheme = all(root, "clrScheme")[0];
        for (const slot of Array.from(scheme?.children ?? [])) {
          const c = slot.firstElementChild;
          const hex = c?.getAttribute(c.localName === "sysClr" ? "lastClr" : "val");
          if (hex) colors[slot.localName] = hex;
        }
        const font = (which: string) =>
          kid(all(root, which)[0] ?? null, "latin")?.getAttribute("typeface") ?? "";
        return {
          colors,
          major: font("majorFont") || DEFAULT_THEME.major,
          minor: font("minorFont") || DEFAULT_THEME.minor,
        };
      })();
      this.themes.set(path, theme);
    }
    return theme;
  }

  private mediaUrl(part: Part, relId: string): Promise<string | null> {
    const target = part.rels.get(relId)?.target;
    if (!target) return Promise.resolve(null);
    let url = this.media.get(target);
    if (!url) {
      url = (async () => {
        const bytes = await this.zip.file(target)?.async("blob");
        if (!bytes) return null;
        const typed = new Blob([bytes], { type: imageType(target) });
        const objectUrl = URL.createObjectURL(typed);
        this.urls.push(objectUrl);
        return objectUrl;
      })();
      this.media.set(target, url);
    }
    return url;
  }
}

const DEFAULT_THEME: Theme = {
  colors: {
    dk1: "000000",
    lt1: "FFFFFF",
    dk2: "44546A",
    lt2: "E7E6E6",
    accent1: "4472C4",
    accent2: "ED7D31",
    accent3: "A5A5A5",
    accent4: "FFC000",
    accent5: "5B9BD5",
    accent6: "70AD47",
    hlink: "0563C1",
    folHlink: "954F72",
  },
  major: "Calibri Light",
  minor: "Calibri",
};

const DEFAULT_CLR_MAP: Record<string, string> = {
  bg1: "lt1",
  tx1: "dk1",
  bg2: "lt2",
  tx2: "dk2",
};

// --- drawing -----------------------------------------------------------------

interface Ctx {
  /** CSS pixels per EMU. */
  scale: number;
  theme: Theme;
  clrMap: Record<string, string>;
  model: SlideModel;
  /** The part the shapes being drawn belong to; images resolve against it. */
  part: Part;
  media: (part: Part, relId: string) => Promise<string | null>;
  /** Pending image loads; the slide is shown once they are done. */
  jobs: Promise<unknown>[];
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
}

/** Maps a group's child coordinates to the slide's. */
type Transform = (box: Box) => Box;
const identity: Transform = (box) => box;

function drawTree(root: HTMLElement, tree: Element | null, ctx: Ctx, map: Transform, decorOnly: boolean) {
  for (const el of Array.from(tree?.children ?? [])) {
    // On a master or layout, placeholders only define where slide text goes.
    if (decorOnly && placeholder(el)) continue;
    switch (el.localName) {
      case "sp":
        drawShape(root, el, ctx, map);
        break;
      case "pic":
        drawPicture(root, el, ctx, map);
        break;
      case "cxnSp":
        drawConnector(root, el, ctx, map);
        break;
      case "graphicFrame":
        drawFrame(root, el, ctx, map);
        break;
      case "grpSp":
        drawTree(root, el, ctx, groupTransform(el, map), decorOnly);
        break;
      case "AlternateContent":
        drawTree(root, kid(el, "Fallback"), ctx, map, decorOnly);
        break;
    }
  }
}

function drawShape(root: HTMLElement, sp: Element, ctx: Ctx, map: Transform) {
  const spPr = kid(sp, "spPr");
  const box = shapeBox(sp, ctx);
  if (!box) return;
  const el = place(map(box), ctx);

  const geom = kid(spPr, "prstGeom")?.getAttribute("prst") ?? "rect";
  if (geom === "ellipse") el.style.borderRadius = "50%";
  if (geom === "roundRect") el.style.borderRadius = `${Math.min(box.w, box.h) * 0.1667 * ctx.scale}px`;

  const style = kid(sp, "style");
  const fill = fillCss(spPr, style, ctx);
  if (fill) el.style.background = fill;
  const blip = kid(spPr, "blipFill");
  if (blip) backgroundImage(el, blip, ctx);
  const line = lineCss(spPr, style, ctx);
  if (line) el.style.border = line;

  const body = kid(sp, "txBody");
  if (body) drawText(el, body, sp, ctx, fontRefColor(style, ctx));
  root.append(el);
}

function drawPicture(root: HTMLElement, pic: Element, ctx: Ctx, map: Transform) {
  const box = shapeBox(pic, ctx);
  const embed = rAttr(kid(kid(pic, "blipFill"), "blip"), "embed");
  if (!box || !embed) return;
  const img = document.createElement("img");
  img.alt = "";
  img.draggable = false;
  img.style.objectFit = "fill";
  const el = place(map(box), ctx, img);
  ctx.jobs.push(
    ctx.media(ctx.part, embed).then((url) => {
      if (!url) return;
      return new Promise<void>((resolve) => {
        img.onload = img.onerror = () => resolve();
        img.src = url;
      });
    }),
  );
  root.append(el);
}

function drawConnector(root: HTMLElement, cxn: Element, ctx: Ctx, map: Transform) {
  const spPr = kid(cxn, "spPr");
  const xfrm = kid(spPr, "xfrm");
  const box = boxOf(xfrm);
  if (!box) return;
  const color = lineColor(spPr, kid(cxn, "style"), ctx) ?? "#000";
  const width = Math.max(1, num(kid(spPr, "ln"), "w", 12700) * ctx.scale);
  const b = map(box);
  const flipH = xfrm?.getAttribute("flipH") === "1";
  const flipV = xfrm?.getAttribute("flipV") === "1";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const pad = width;
  svg.setAttribute("width", String(b.w * ctx.scale + pad * 2));
  svg.setAttribute("height", String(b.h * ctx.scale + pad * 2));
  svg.style.cssText = `position:absolute;left:${b.x * ctx.scale - pad}px;top:${b.y * ctx.scale - pad}px;overflow:visible`;
  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  const [x1, x2] = flipH ? [b.w, 0] : [0, b.w];
  const [y1, y2] = flipV ? [b.h, 0] : [0, b.h];
  line.setAttribute("x1", String(x1 * ctx.scale + pad));
  line.setAttribute("y1", String(y1 * ctx.scale + pad));
  line.setAttribute("x2", String(x2 * ctx.scale + pad));
  line.setAttribute("y2", String(y2 * ctx.scale + pad));
  line.setAttribute("stroke", color);
  line.setAttribute("stroke-width", String(width));
  svg.append(line);
  root.append(svg);
}

/** Tables are drawn; charts, diagrams and other embedded objects are not. */
function drawFrame(root: HTMLElement, frame: Element, ctx: Ctx, map: Transform) {
  const table = all(frame, "tbl")[0];
  const box = boxOf(kid(frame, "xfrm"));
  if (!table || !box) return;
  const el = place(map(box), ctx);
  const grid = document.createElement("table");
  grid.style.cssText = "width:100%;border-collapse:collapse;table-layout:fixed";
  const cols = kids(kid(table, "tblGrid"), "gridCol").map((c) => num(c, "w", 0));
  const total = cols.reduce((a, b) => a + b, 0) || 1;
  const colgroup = document.createElement("colgroup");
  for (const w of cols) {
    const col = document.createElement("col");
    col.style.width = `${(w / total) * 100}%`;
    colgroup.append(col);
  }
  grid.append(colgroup);
  for (const row of kids(table, "tr")) {
    const tr = document.createElement("tr");
    tr.style.height = `${num(row, "h", 0) * ctx.scale}px`;
    for (const cell of kids(row, "tc")) {
      if (cell.getAttribute("hMerge") === "1" || cell.getAttribute("vMerge") === "1") continue;
      const td = document.createElement("td");
      td.colSpan = num(cell, "gridSpan", 1);
      td.rowSpan = num(cell, "rowSpan", 1);
      td.style.cssText = `border:1px solid #9a9a9a;padding:0;vertical-align:top`;
      const fill = fillCss(kid(cell, "tcPr"), null, ctx);
      if (fill) td.style.background = fill;
      const inner = document.createElement("div");
      inner.style.cssText = "position:relative;display:flex;flex-direction:column;height:100%";
      const body = kid(cell, "txBody");
      if (body) drawText(inner, body, cell, ctx, null);
      td.append(inner);
      tr.append(td);
    }
    grid.append(tr);
  }
  el.append(grid);
  root.append(el);
}

async function paintBackground(root: HTMLElement, ctx: Ctx) {
  const { slide, layout, master } = ctx.model;
  for (const part of [slide, layout, master]) {
    const bg = kid(kid(part?.doc.documentElement ?? null, "cSld"), "bg");
    if (!part || !bg) continue;
    const bgPr = kid(bg, "bgPr");
    if (bgPr) {
      const fill = fillCss(bgPr, null, ctx);
      if (fill) root.style.background = fill;
      const blip = kid(bgPr, "blipFill");
      if (blip) {
        backgroundImage(root, blip, { ...ctx, part });
        await Promise.all(ctx.jobs);
      }
      return;
    }
    const ref = kid(bg, "bgRef");
    if (ref) {
      const color = colorOf(ref, ctx);
      if (color) root.style.background = color;
      return;
    }
  }
}

function backgroundImage(el: HTMLElement, blipFill: Element, ctx: Ctx) {
  const embed = rAttr(kid(blipFill, "blip"), "embed");
  if (!embed) return;
  ctx.jobs.push(
    ctx.media(ctx.part, embed).then((url) => {
      if (url) el.style.background = `center / 100% 100% no-repeat url("${url}")`;
    }),
  );
}

function place(box: Box, ctx: Ctx, el: HTMLElement = document.createElement("div")): HTMLElement {
  const s = ctx.scale;
  el.style.position = "absolute";
  el.style.left = `${box.x * s}px`;
  el.style.top = `${box.y * s}px`;
  el.style.width = `${box.w * s}px`;
  el.style.height = `${box.h * s}px`;
  el.style.boxSizing = "border-box";
  if (box.rot) el.style.transform = `rotate(${box.rot}deg)`;
  return el;
}

// --- text --------------------------------------------------------------------

const DEFAULT_INSETS = { l: 91440, t: 45720, r: 91440, b: 45720 };

function drawText(el: HTMLElement, body: Element, shape: Element, ctx: Ctx, refColor: string | null) {
  const s = ctx.scale;
  const ph = placeholder(shape);
  const chain = styleChains(shape, ph, ctx);
  const attr = (name: string) =>
    [kid(body, "bodyPr"), ...chain.bodyPr].find((b) => b?.hasAttribute(name))?.getAttribute(name) ?? null;

  const anchor = attr("anchor") ?? (ph && isTitle(ph.type) ? "ctr" : "t");
  const autofit = kid(kid(body, "bodyPr"), "normAutofit");
  const fontScale = num(autofit, "fontScale", 100000) / 100000;
  const spacingScale = 1 - num(autofit, "lnSpcReduction", 0) / 100000;

  el.style.display = "flex";
  el.style.flexDirection = "column";
  el.style.justifyContent = anchor === "ctr" ? "center" : anchor === "b" ? "flex-end" : "flex-start";
  el.style.padding = ["t", "r", "b", "l"]
    .map((k) => `${Number(attr(`${k}Ins`) ?? DEFAULT_INSETS[k as keyof typeof DEFAULT_INSETS]) * s}px`)
    .join(" ");
  if (attr("wrap") === "none") el.style.whiteSpace = "nowrap";

  const counters = new Map<number, number>();
  for (const p of kids(body, "p")) {
    const pPr = kid(p, "pPr");
    const level = num(pPr, "lvl", 0);
    const levels = [pPr, ...chain.levels(level)];
    const pAttr = (name: string) => levels.find((l) => l?.hasAttribute(name))?.getAttribute(name) ?? null;
    const pEl = (name: string) => firstWith(levels, (l) => Boolean(kid(l, name)), name);

    const para = document.createElement("div");
    const algn = pAttr("algn");
    para.style.textAlign =
      algn === "ctr" ? "center" : algn === "r" ? "right" : algn === "just" ? "justify" : "left";
    const marL = Number(pAttr("marL") ?? 0);
    const indent = Number(pAttr("indent") ?? 0);
    para.style.paddingLeft = `${marL * s}px`;
    para.style.textIndent = `${indent * s}px`;
    para.style.overflowWrap = "break-word";

    const lnPct = num(kid(pEl("lnSpc"), "spcPct"), "val", 100000) / 100000;
    para.style.lineHeight = String(1.2 * lnPct * spacingScale);
    const spc = (name: string) => num(kid(pEl(name), "spcPts"), "val", 0) / 100;
    para.style.marginTop = `${spc("spcBef") * 12700 * s}px`;
    para.style.marginBottom = `${spc("spcAft") * 12700 * s}px`;

    const defaults = levels.map((l) => kid(l, "defRPr"));
    const runs = Array.from(p.children).filter((c) => ["r", "br", "fld"].includes(c.localName));
    const hasText = runs.some((r) => r.localName !== "br" && (kid(r, "t")?.textContent ?? "") !== "");

    // Bullets: the first level in the chain that says anything about them wins.
    const bullet = firstWith(levels, (l) => Boolean(kid(l, "buNone") || kid(l, "buChar") || kid(l, "buAutoNum")));
    if (hasText && bullet && !kid(bullet, "buNone")) {
      const mark = document.createElement("span");
      const auto = kid(bullet, "buAutoNum");
      const n = (counters.get(level) ?? num(auto, "startAt", 1) - 1) + 1;
      counters.set(level, n);
      mark.textContent = auto ? `${n}. ` : `${kid(bullet, "buChar")?.getAttribute("char") ?? "•"} `;
      styleRun(mark, [kid(runs.find((r) => r.localName === "r") ?? null, "rPr"), ...defaults], ctx, ph, fontScale, refColor);
      const buClr = colorOf(kid(bullet, "buClr"), ctx);
      if (buClr) mark.style.color = buClr;
      para.append(mark);
    } else if (!hasText) {
      counters.delete(level);
    }

    for (const run of runs) {
      if (run.localName === "br") {
        para.append(document.createElement("br"));
        continue;
      }
      const span = document.createElement("span");
      span.textContent = kid(run, "t")?.textContent ?? "";
      styleRun(span, [kid(run, "rPr"), ...defaults], ctx, ph, fontScale, refColor);
      para.append(span);
    }

    if (!hasText) {
      // An empty paragraph still takes a line at its own size.
      const blank = document.createElement("span");
      blank.textContent = " ";
      styleRun(blank, [kid(p, "endParaRPr"), ...defaults], ctx, ph, fontScale, refColor);
      para.append(blank);
    }
    el.append(para);
  }
}

/** In a run's property chain: the run, its paragraph and its shape's list style. */
const OWN_PROPS = 3;

function styleRun(
  span: HTMLElement,
  props: (Element | null)[],
  ctx: Ctx,
  ph: Placeholder | null,
  fontScale: number,
  refColor: string | null,
) {
  const attr = (name: string) => props.find((p) => p?.hasAttribute(name))?.getAttribute(name) ?? null;
  const sz = Number(attr("sz") ?? (ph && isTitle(ph.type) ? 4400 : 1800)) / 100;
  span.style.fontSize = `${sz * 12700 * ctx.scale * fontScale}px`;
  if (attr("b") === "1") span.style.fontWeight = "700";
  if (attr("i") === "1") span.style.fontStyle = "italic";
  const u = attr("u");
  const strike = attr("strike");
  const deco = [u && u !== "none" ? "underline" : "", strike && strike !== "noStrike" ? "line-through" : ""]
    .filter(Boolean)
    .join(" ");
  if (deco) span.style.textDecoration = deco;
  const baseline = Number(attr("baseline") ?? 0);
  if (baseline) {
    span.style.verticalAlign = baseline > 0 ? "super" : "sub";
    span.style.fontSize = `${sz * 12700 * ctx.scale * fontScale * 0.7}px`;
  }

  // The run's, paragraph's and shape's own colour beat the shape style's font
  // colour, which beats what the layout and master pass down.
  const fill = (from: (Element | null)[]) => colorOf(from.map((p) => kid(p, "solidFill")).find(Boolean) ?? null, ctx);
  span.style.color =
    fill(props.slice(0, OWN_PROPS)) ??
    refColor ??
    fill(props.slice(OWN_PROPS)) ??
    hex(ctx.theme.colors[ctx.clrMap.tx1] ?? "000000");

  let face = props.map((p) => kid(p, "latin")?.getAttribute("typeface")).find(Boolean) ?? "";
  if (!face) face = ph && isTitle(ph.type) ? "+mj-lt" : "+mn-lt";
  if (face === "+mj-lt") face = ctx.theme.major;
  if (face === "+mn-lt") face = ctx.theme.minor;
  span.style.fontFamily = `"${face}", Calibri, Carlito, Arial, sans-serif`;
}

interface StyleChains {
  /** The bodyPr of the layout's and master's matching placeholders. */
  bodyPr: (Element | null)[];
  /** For a paragraph level: the lstStyle levels it inherits from, nearest first. */
  levels: (level: number) => (Element | null)[];
}

/** Where a shape's text inherits its look from: its own list styles, then the layout's, then the master's. */
function styleChains(shape: Element, ph: Placeholder | null, ctx: Ctx): StyleChains {
  const { layout, master } = ctx.model;
  const inherited: Element[] = [];
  if (ph && ctx.part === ctx.model.slide) {
    const fromLayout = layout ? findPlaceholder(spTree(layout), ph, false) : null;
    if (fromLayout) inherited.push(fromLayout);
  }
  if (ph && ctx.part !== master) {
    const fromMaster = master ? findPlaceholder(spTree(master), ph, true) : null;
    if (fromMaster) inherited.push(fromMaster);
  }
  const txStyles = kid(master?.doc.documentElement ?? null, "txStyles");
  const masterStyle = kid(
    txStyles,
    !ph ? "otherStyle" : isTitle(ph.type) ? "titleStyle" : ["dt", "ftr", "sldNum"].includes(ph.type) ? "otherStyle" : "bodyStyle",
  );
  const lists = [
    kid(kid(shape, "txBody"), "lstStyle"),
    ...inherited.map((s) => kid(kid(s, "txBody"), "lstStyle")),
    masterStyle,
    ctx.model.defaults,
  ];

  return {
    bodyPr: inherited.map((s) => kid(kid(s, "txBody"), "bodyPr")),
    levels: (level) => lists.map((l) => kid(l, `lvl${level + 1}pPr`)),
  };
}

// --- placeholders and geometry --------------------------------------------------

interface Placeholder {
  type: string;
  idx: string | null;
}

function placeholder(shape: Element): Placeholder | null {
  const nv = Array.from(shape.children).find((c) => c.localName.startsWith("nv"));
  const ph = kid(kid(nv ?? null, "nvPr"), "ph");
  if (!ph) return null;
  return { type: ph.getAttribute("type") ?? "obj", idx: ph.getAttribute("idx") };
}

function isTitle(type: string): boolean {
  return type === "title" || type === "ctrTitle";
}

function findPlaceholder(tree: Element | null, ph: Placeholder, byKind: boolean): Element | null {
  const shapes = kids(tree, "sp");
  const kind = (t: string) => (isTitle(t) ? "title" : ["dt", "ftr", "sldNum"].includes(t) ? t : "body");
  if (!byKind && ph.idx) {
    const match = shapes.find((s) => placeholder(s)?.idx === ph.idx);
    if (match) return match;
  }
  const exact = shapes.find((s) => placeholder(s)?.type === ph.type);
  if (exact) return exact;
  return shapes.find((s) => {
    const other = placeholder(s);
    return other && kind(other.type) === kind(ph.type);
  }) ?? null;
}

/** A shape's position: its own, or its placeholder's on the layout, then the master. */
function shapeBox(shape: Element, ctx: Ctx): Box | null {
  const own = boxOf(kid(kid(shape, "spPr"), "xfrm"));
  if (own) return own;
  const ph = placeholder(shape);
  if (!ph) return null;
  const { layout, master } = ctx.model;
  if (ctx.part === ctx.model.slide && layout) {
    const fromLayout = findPlaceholder(spTree(layout), ph, false);
    const box = boxOf(kid(kid(fromLayout, "spPr"), "xfrm"));
    if (box) return box;
  }
  if (master) {
    const fromMaster = findPlaceholder(spTree(master), ph, true);
    return boxOf(kid(kid(fromMaster, "spPr"), "xfrm"));
  }
  return null;
}

function boxOf(xfrm: Element | null): Box | null {
  const off = kid(xfrm, "off");
  const ext = kid(xfrm, "ext");
  if (!off || !ext) return null;
  return {
    x: num(off, "x", 0),
    y: num(off, "y", 0),
    w: num(ext, "cx", 0),
    h: num(ext, "cy", 0),
    rot: num(xfrm, "rot", 0) / 60000,
  };
}

function groupTransform(group: Element, parent: Transform): Transform {
  const xfrm = kid(kid(group, "grpSpPr"), "xfrm");
  const box = boxOf(xfrm);
  const chOff = kid(xfrm, "chOff");
  const chExt = kid(xfrm, "chExt");
  if (!box || !chOff || !chExt) return parent;
  const cx = num(chOff, "x", 0);
  const cy = num(chOff, "y", 0);
  const sx = box.w / (num(chExt, "cx", 0) || box.w || 1);
  const sy = box.h / (num(chExt, "cy", 0) || box.h || 1);
  return (b) =>
    parent({ x: box.x + (b.x - cx) * sx, y: box.y + (b.y - cy) * sy, w: b.w * sx, h: b.h * sy, rot: b.rot });
}

function spTree(part: Part): Element | null {
  return kid(kid(part.doc.documentElement, "cSld"), "spTree");
}

// --- colour and fill -----------------------------------------------------------

const COLOR_TAGS = ["srgbClr", "schemeClr", "sysClr", "prstClr", "scrgbClr", "hslClr"];

/** The CSS colour inside a fill-like element (solidFill, bgRef, buClr…), or null. */
function colorOf(parent: Element | null, ctx: Ctx, phClr?: string | null): string | null {
  const c = Array.from(parent?.children ?? []).find((el) => COLOR_TAGS.includes(el.localName));
  if (!c) return null;
  let rgb: string | null = null;
  switch (c.localName) {
    case "srgbClr":
      rgb = c.getAttribute("val");
      break;
    case "sysClr":
      rgb = c.getAttribute("lastClr") ?? (c.getAttribute("val") === "window" ? "FFFFFF" : "000000");
      break;
    case "schemeClr": {
      const val = c.getAttribute("val") ?? "";
      if (val === "phClr") {
        if (phClr) return phClr;
        rgb = ctx.theme.colors.accent1;
      } else {
        rgb = ctx.theme.colors[ctx.clrMap[val] ?? val] ?? null;
      }
      break;
    }
    case "prstClr":
      return c.getAttribute("val");
    case "scrgbClr": {
      const pct = (a: string) => Math.round((num(c, a, 0) / 100000) * 255);
      rgb = [pct("r"), pct("g"), pct("b")].map((v) => v.toString(16).padStart(2, "0")).join("");
      break;
    }
  }
  if (!rgb) return null;
  return applyModifiers(rgb, c);
}

function applyModifiers(rgbHex: string, el: Element): string {
  let [r, g, b] = [0, 2, 4].map((i) => parseInt(rgbHex.slice(i, i + 2), 16) / 255);
  let alpha = 1;
  const mods = Array.from(el.children);
  const val = (m: Element) => num(m, "val", 100000) / 100000;
  const lumMod = mods.find((m) => m.localName === "lumMod");
  const lumOff = mods.find((m) => m.localName === "lumOff");
  if (lumMod || lumOff) {
    const [h, s, l] = toHsl(r, g, b);
    const next = Math.min(1, Math.max(0, l * (lumMod ? val(lumMod) : 1) + (lumOff ? val(lumOff) : 0)));
    [r, g, b] = fromHsl(h, s, next);
  }
  for (const m of mods) {
    if (m.localName === "tint") [r, g, b] = [r, g, b].map((c) => 1 - (1 - c) * val(m));
    if (m.localName === "shade") [r, g, b] = [r, g, b].map((c) => c * val(m));
    if (m.localName === "alpha") alpha = val(m);
  }
  const to255 = (c: number) => Math.round(Math.min(1, Math.max(0, c)) * 255);
  return alpha < 1
    ? `rgba(${to255(r)}, ${to255(g)}, ${to255(b)}, ${alpha})`
    : `rgb(${to255(r)}, ${to255(g)}, ${to255(b)})`;
}

function fillCss(spPr: Element | null, style: Element | null, ctx: Ctx): string | null {
  if (kid(spPr, "noFill")) return null;
  const solid = kid(spPr, "solidFill");
  if (solid) return colorOf(solid, ctx);
  const grad = kid(spPr, "gradFill");
  if (grad) {
    const stops = kids(kid(grad, "gsLst"), "gs")
      .map((gs) => `${colorOf(gs, ctx) ?? "transparent"} ${num(gs, "pos", 0) / 1000}%`)
      .join(", ");
    const angle = num(kid(grad, "lin"), "ang", 0) / 60000 + 90;
    return stops ? `linear-gradient(${angle}deg, ${stops})` : null;
  }
  if (kid(spPr, "blipFill") || kid(spPr, "pattFill") || kid(spPr, "grpFill")) return null;
  const ref = kid(style, "fillRef");
  if (ref && num(ref, "idx", 0) > 0) return colorOf(ref, ctx);
  return null;
}

function lineColor(spPr: Element | null, style: Element | null, ctx: Ctx): string | null {
  const ln = kid(spPr, "ln");
  if (kid(ln, "noFill")) return null;
  const solid = kid(ln, "solidFill");
  if (solid) return colorOf(solid, ctx);
  const ref = kid(style, "lnRef");
  if (ref && num(ref, "idx", 0) > 0) return colorOf(ref, ctx);
  return null;
}

function lineCss(spPr: Element | null, style: Element | null, ctx: Ctx): string | null {
  const color = lineColor(spPr, style, ctx);
  if (!color) return null;
  const width = Math.max(1, num(kid(spPr, "ln"), "w", 12700) * ctx.scale);
  return `${width}px solid ${color}`;
}

function fontRefColor(style: Element | null, ctx: Ctx): string | null {
  return colorOf(kid(style, "fontRef"), ctx);
}

function hex(rgb: string): string {
  return `#${rgb}`;
}

function toHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === r ? ((g - b) / d + (g < b ? 6 : 0)) / 6 : max === g ? ((b - r) / d + 2) / 6 : ((r - g) / d + 4) / 6;
  return [h, s, l];
}

function fromHsl(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = (t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)];
}

// --- layout --------------------------------------------------------------------

/**
 * The strict rule of layout.ts, read from the slide's own shapes (the layout's
 * and master's artwork is the template, and doesn't count): a slide is plain
 * text only when it has a title and at most one body placeholder on the left,
 * with nothing drawn, no free text boxes and no coloured or highlighted words.
 */
function slideLayout(model: SlideModel, size: PageSize): Omit<PageLayout, "continues"> & { title: string; said: string[] } {
  const ctx: Ctx = {
    scale: 1,
    theme: model.theme,
    clrMap: model.clrMap,
    model,
    part: model.slide,
    media: async () => null,
    jobs: [],
  };
  const reasons = new Set<string>();
  const textColor = colorOf(parseXml('<c><schemeClr val="tx1"/></c>').documentElement, ctx) ?? "rgb(0, 0, 0)";
  const runColors: (string | null)[] = [];
  let bodies = 0;
  let anyText = false;
  let title = "";
  const said: string[] = [];

  const visit = (tree: Element | null) => {
    for (const el of Array.from(tree?.children ?? [])) {
      switch (el.localName) {
        case "pic":
          reasons.add("a picture");
          break;
        case "graphicFrame":
          reasons.add(all(el, "tbl").length ? "a table" : "a chart, diagram or embedded object");
          break;
        case "cxnSp":
          reasons.add("a drawing, box or highlight");
          break;
        case "grpSp":
          visit(el);
          break;
        case "AlternateContent":
          visit(kid(el, "Fallback"));
          break;
        case "sp": {
          const spPr = kid(el, "spPr");
          const style = kid(el, "style");
          const hasText = shapeText(el).trim().length > 0;
          const geometry = kid(spPr, "prstGeom")?.getAttribute("prst") ?? "rect";
          if (fillCss(spPr, style, ctx) || kid(spPr, "blipFill") || kid(spPr, "pattFill") || lineColor(spPr, style, ctx)) {
            reasons.add("a drawing, box or highlight");
          } else if (!hasText && geometry !== "rect") {
            reasons.add("a drawing, box or highlight");
          }
          if (!hasText) break;
          anyText = true;
          const ph = placeholder(el);
          if (!ph) {
            reasons.add("text placed freely");
          } else if (!isTitle(ph.type) && !["dt", "ftr", "sldNum", "hdr"].includes(ph.type)) {
            bodies++;
            const box = shapeBox(el, ctx);
            if (box && box.x > size.width * 0.4) reasons.add("text placed off to the right");
          }
          if (ph && isTitle(ph.type)) {
            title = shapeText(el).replace(/\s+/g, " ").trim();
            break;
          }
          said.push(...shapeText(el).split("\n").map((line) => line.trim()).filter(Boolean));
          for (const run of [...all(el, "r"), ...all(el, "fld")]) {
            if (!kid(run, "t")?.textContent?.trim()) continue;
            const rPr = kid(run, "rPr");
            if (kid(rPr, "highlight")) reasons.add("highlighted words");
            runColors.push(colorOf(kid(rPr, "solidFill"), ctx));
          }
          break;
        }
      }
    }
  };
  visit(spTree(model.slide));

  const bg = kid(kid(model.slide.doc.documentElement, "cSld"), "bg");
  if (kid(kid(bg, "bgPr"), "blipFill")) reasons.add("a picture");
  if (bodies > 1) reasons.add("text side by side");
  // Coloured words: some runs in a colour of their own, among runs that aren't.
  const own = runColors.filter((c): c is string => c !== null && distinct(c, textColor));
  if (own.length > 0 && own.length < runColors.length) reasons.add("coloured words");
  if (!anyText) reasons.add("no copyable text");
  return { picture: reasons.size > 0, reasons: [...reasons], title, said };
}

// --- text extraction ---------------------------------------------------------------

function treeText(tree: Element | null): string {
  const parts: string[] = [];
  for (const el of Array.from(tree?.children ?? [])) {
    if (el.localName === "sp") parts.push(shapeText(el));
    else if (el.localName === "grpSp") parts.push(treeText(el));
    else if (el.localName === "graphicFrame") {
      const rows = all(el, "tr").map((tr) => kids(tr, "tc").map(shapeText).join(" | "));
      parts.push(rows.join("\n"));
    } else if (el.localName === "AlternateContent") parts.push(treeText(kid(el, "Fallback")));
  }
  return parts.map((p) => p.trim()).filter(Boolean).join("\n\n");
}

function shapeText(shape: Element): string {
  return kids(kid(shape, "txBody"), "p")
    .map((p) =>
      Array.from(p.children)
        .map((c) => (c.localName === "br" ? "\n" : c.localName === "r" || c.localName === "fld" ? kid(c, "t")?.textContent ?? "" : ""))
        .join(""),
    )
    .join("\n")
    .trim();
}

// --- xml helpers -------------------------------------------------------------------

function parseXml(text: string): Document {
  return new DOMParser().parseFromString(text, "application/xml");
}

function kids(el: Element | null, name: string): Element[] {
  return Array.from(el?.children ?? []).filter((c) => c.localName === name);
}

function kid(el: Element | null, name: string): Element | null {
  if (!el) return null;
  for (const c of Array.from(el.children)) if (c.localName === name) return c;
  return null;
}

function all(el: Element, name: string): Element[] {
  return Array.from(el.getElementsByTagNameNS("*", name));
}

/** The first element in `chain` that `has` accepts — or, given `child`, that element's child of that name. */
function firstWith(chain: (Element | null)[], has: (el: Element) => boolean, child?: string): Element | null {
  const found = chain.find((el): el is Element => Boolean(el) && has(el as Element)) ?? null;
  return child ? kid(found, child) : found;
}

function num(el: Element | null, attr: string, fallback: number): number {
  const raw = el?.getAttribute(attr);
  const value = raw == null ? NaN : Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

function rAttr(el: Element | null, name: string): string | null {
  return el?.getAttributeNS(R_NS, name) ?? el?.getAttribute(`r:${name}`) ?? null;
}

function relTarget(part: Part, typeSuffix: string): string | undefined {
  return [...part.rels.values()].find((r) => r.type.endsWith(typeSuffix))?.target;
}

async function readRels(zip: JSZip, partPath: string): Promise<Part["rels"]> {
  const dir = partPath.includes("/") ? partPath.slice(0, partPath.lastIndexOf("/")) : "";
  const name = partPath.slice(partPath.lastIndexOf("/") + 1);
  const relsPath = `${dir ? `${dir}/` : ""}_rels/${name}.rels`;
  const xml = await zip.file(relsPath)?.async("text");
  const rels: Part["rels"] = new Map();
  if (!xml) return rels;
  for (const rel of all(parseXml(xml).documentElement, "Relationship")) {
    if (rel.getAttribute("TargetMode") === "External") continue;
    const target = rel.getAttribute("Target") ?? "";
    rels.set(rel.getAttribute("Id") ?? "", {
      type: rel.getAttribute("Type") ?? "",
      target: resolvePath(dir, target),
    });
  }
  return rels;
}

function resolvePath(dir: string, target: string): string {
  if (target.startsWith("/")) return target.slice(1);
  const out = dir ? dir.split("/") : [];
  for (const piece of target.split("/")) {
    if (piece === "..") out.pop();
    else if (piece && piece !== ".") out.push(piece);
  }
  return out.join("/");
}

function imageType(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  return (
    {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      bmp: "image/bmp",
      svg: "image/svg+xml",
      webp: "image/webp",
      tif: "image/tiff",
      tiff: "image/tiff",
    }[ext] ?? "application/octet-stream"
  );
}

/** An object URL's bytes as a data: URL, for drawing inside an SVG image. */
async function dataUrl(objectUrl: string): Promise<string> {
  const blob = await (await fetch(objectUrl)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
