import type { PDFPageProxy } from "pdfjs-dist";
import type { PageBox, PdfPageFeatures } from "./layout";

type Ops = (typeof import("pdfjs-dist"))["OPS"];
type Matrix = [number, number, number, number, number, number];

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/**
 * Measures what a PDF page shows: its text runs and where they sit (from the
 * text layer), and, from its drawing operations, the colour each run of text
 * is painted in, and the pictures and shapes it draws. Shapes that can't be
 * seen (clipping paths, fully transparent outlines) are left out.
 */
export async function pdfFeatures(page: PDFPageProxy, ops: Ops): Promise<PdfPageFeatures> {
  const [vx, vy, vx1, vy1] = page.view;
  const width = vx1 - vx;
  const height = vy1 - vy;

  const content = await page.getTextContent();
  const text = content.items.flatMap((item) =>
    "str" in item && item.str.trim()
      ? [{ s: item.str, x: item.transform[4] - vx, y: item.transform[5] - vy, w: item.width, h: item.height }]
      : [],
  );

  const painted: PdfPageFeatures["painted"] = [];
  const marks: PdfPageFeatures["marks"] = [];
  const { fnArray, argsArray } = await page.getOperatorList();

  let state = { ctm: IDENTITY, fill: "#000000", stroke: "#000000", fillAlpha: 1, strokeAlpha: 1, invisibleText: false };
  const saved: (typeof state)[] = [];
  let tm = IDENTITY;
  let lineStart = IDENTITY;
  let leading = 0;
  let fontSize = 0;
  const moveLine = (tx: number, ty: number) => {
    lineStart = multiply(lineStart, [1, 0, 0, 1, tx, ty]);
    tm = lineStart;
  };
  const place = (m: Matrix, x0: number, y0: number, x1: number, y1: number): PageBox => {
    const corners = [apply(m, x0, y0), apply(m, x1, y0), apply(m, x0, y1), apply(m, x1, y1)];
    const xs = corners.map((c) => c[0] - vx);
    const ys = corners.map((c) => c[1] - vy);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };

  fnArray.forEach((fn, i) => {
    const args = argsArray[i] as unknown[];
    switch (fn) {
      case ops.save:
        saved.push(state);
        break;
      case ops.restore:
        state = saved.pop() ?? state;
        break;
      case ops.transform:
        state = { ...state, ctm: multiply(state.ctm, args as Matrix) };
        break;
      case ops.setFillRGBColor:
        state = { ...state, fill: String(args[0]) };
        break;
      case ops.setStrokeRGBColor:
        state = { ...state, stroke: String(args[0]) };
        break;
      case ops.setGState:
        for (const [key, value] of args[0] as [string, unknown][]) {
          if (key === "ca") state = { ...state, fillAlpha: Number(value) };
          if (key === "CA") state = { ...state, strokeAlpha: Number(value) };
        }
        break;
      case ops.setTextRenderingMode:
        // Mode 3 is invisible text, e.g. the searchable layer over a scan.
        state = { ...state, invisibleText: args[0] === 3 };
        break;
      case ops.beginText:
        tm = lineStart = IDENTITY;
        break;
      case ops.setFont:
        fontSize = Number(args[1]) || 0;
        break;
      case ops.setTextMatrix:
        tm = lineStart = Array.from((Array.isArray(args[0]) || ArrayBuffer.isView(args[0]) ? args[0] : args) as ArrayLike<number>) as Matrix;
        break;
      case ops.setLeading:
        leading = Number(args[0]) || 0;
        break;
      case ops.setLeadingMoveText:
        leading = -Number(args[1]);
        moveLine(Number(args[0]), Number(args[1]));
        break;
      case ops.moveText:
        moveLine(Number(args[0]), Number(args[1]));
        break;
      case ops.nextLine:
        moveLine(0, -leading);
        break;
      case ops.nextLineShowText:
      case ops.nextLineSetSpacingShowText:
      case ops.showText:
      case ops.showSpacedText: {
        if (fn === ops.nextLineShowText || fn === ops.nextLineSetSpacingShowText) moveLine(0, -leading);
        const glyphs = args[args.length - 1];
        const shown = Array.isArray(glyphs)
          ? glyphs.map((g) => (typeof g === "object" && g ? String((g as { unicode?: string }).unicode ?? "") : "")).join("")
          : "";
        const chars = shown.replace(/\s/g, "").length;
        if (chars && !state.invisibleText && state.fillAlpha > 0.05) {
          const m = multiply(state.ctm, tm);
          painted.push({ s: shown, color: state.fill, x: m[4] - vx, y: m[5] - vy, size: fontSize * Math.hypot(m[2], m[3]), chars });
        }
        break;
      }
      case ops.paintImageXObject:
      case ops.paintInlineImageXObject:
      case ops.paintImageMaskXObject:
        marks.push({ kind: "picture", box: place(state.ctm, 0, 0, 1, 1), color: state.fill });
        break;
      case ops.constructPath: {
        // [paint operation, path data, bounds]; a path that only clips paints nothing.
        const [paint, , bounds] = args as [number, unknown, ArrayLike<number> | null];
        if (paint === ops.endPath || !bounds || bounds.length < 4 || !Number.isFinite(bounds[0])) break;
        const stroked = paint === ops.stroke || paint === ops.closeStroke;
        if ((stroked ? state.strokeAlpha : state.fillAlpha) <= 0.05) break;
        marks.push({
          kind: "shape",
          box: place(state.ctm, bounds[0], bounds[1], bounds[2], bounds[3]),
          color: stroked ? state.stroke : state.fill,
        });
        break;
      }
      case ops.shadingFill:
        marks.push({ kind: "shape", box: [0, 0, width / 2, height / 2], color: "gradient" });
        break;
    }
  });

  return { width, height, text, painted, marks };
}

function multiply(m: Matrix, n: Matrix): Matrix {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

function apply(m: Matrix, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}
