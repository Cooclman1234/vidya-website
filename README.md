# Vidya — knowledge aquisition website

Landing site for Vidya, a knowledge acquisition platform: hand it a lecture, a
chapter or a bare subject name, and it teaches the thing from the ground up.

Built with Next.js (App Router) and React, with four interactive 3D
visualisations in react-three-fiber.

## Running it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run typecheck  # tsc --noEmit
```

## The product (`product/`)

This repository holds two separate Next.js apps:

| Folder | What | Where it runs |
| --- | --- | --- |
| `/` | This landing site | `vidya.<domain>` (Cloudflare, `npm run deploy`) |
| [`product/`](product/README.md) | The app people log in to: dashboard, folders, sessions, workstation, tutor | `app.vidya.<domain>`, its own deployment |
| [`auth/`](auth/README.md) | `@vidya/auth`: sign-up, log-in and sessions on Supabase Auth, used by `product/` | Compiled into the product |

They share nothing at build time: each has its own `package.json`, lockfile,
`node_modules` and `tsconfig.json` (this one excludes `product/` and `auth/`).
The product builds from the repository root so it can compile `auth/`. The landing
site's **Log in** link goes to `NEXT_PUBLIC_APP_URL` (see `.env.example`); in
development it points at the product's dev server.

```bash
npm run product:install   # once
npm run product:dev       # http://localhost:3100
npm run product:build
```

## The design system

Everything comes from the brand sheets (`Vidya Logo`, `Vidya Landing`,
`Vidya Colour Directions`). The tokens live in one place —
[`src/app/globals.css`](src/app/globals.css) — and the rules are:

| | |
|---|---|
| Paper | `#f3f2f2` |
| Ink | `#201e1d` |
| Accent | Ultramarine `#1f3ce0` (colour direction **A**) |
| Depth ramp | `#141c4d → #1f3ce0 → #5b73ef → #a3b2f7 → #c9d2fb` (direction **C**, used *only* inside lesson material and diagrams — never as decoration) |
| Type | Hanken Grotesk, 400–900, loaded through `next/font` |
| Rules | 2px `rgba(32,30,29,0.4)`; hairline 1px at 0.25 |
| Corners | None. Nothing is rounded, nothing has a shadow. |

### Dividers

The brand sheet's page had rules sitting at uneven distances — some inside a
section's padding, some outside it, with section padding varying between 70px,
84px and 112px. Here that is fixed structurally rather than by hand:

- `<Section>` always applies the **same** `--space-section` padding top and
  bottom, so any two sections meeting at a rule give it equal air on each side.
  The one exception is `.section--lead`, the first section on a page: it opens
  tight under the nav, because there is no divider above it to be uneven with
  and a full section of air there splits the hero into two pieces.
- `<Rule>` carries **no margin of its own**. It is a sibling between sections.
- No rule bleeds to the edges of the screen. Every one sits in the same column
  as the type (`.rule-bed`, capped at `--page-max` with the standard gutter),
  which is about **73%** of a 1440px viewport — so every rule down the page
  starts and ends on the same two vertical lines as the text above it.
- Where a full-bleed colour band meets the next block, the band's own edge is
  the divider — no rule is drawn on top of it.
- The one exception is the sticky nav's bottom border, which is a bar edge
  rather than a content divider and stays full width.

## The logo

The wordmark is **Vidya.** in Hanken Grotesk 700, `-0.035em`, ultramarine, set
beside the "Strata" mark. It is legible down to 11px; do not set it smaller.

- [`src/components/Logo.tsx`](src/components/Logo.tsx) — the live component
- [`public/brand/`](public/brand) — wordmark and mark, positive and reversed
- [`src/app/icon.svg`](src/app/icon.svg) — favicon, using the "Strata" mark
  (three bars narrowing upward) from the logo-ideas sheet

## The 3D visualisations

All four are orthographic — axonometric drawings, not perspective renders, so
they sit in the page under the same drawing convention as everything else: flat
planes, honest edges, no vanishing point. Each is loaded client-side on demand
(`next/dynamic`, `ssr: false`), respects `prefers-reduced-motion`, and falls
back to the flat brand-sheet diagram while it loads.

| Scene | Where | What it shows |
|---|---|---|
| [`FoundationScene`](src/components/three/FoundationScene.tsx) | home hero | A grey ground line with nine explanations building upward off it, palest block first. Every block starts inside the block underneath it and slides up exactly one step — it comes out of the thing it rests on rather than up out of the floor. All of them move the same way, for the same length of time, and only one per column moves at once; varying it per block reads as a pile falling over rather than a stack. The hero's own horizon: no frame, and the section ends on it. |
| [`StrataScene`](src/components/three/StrataScene.tsx) | `/ground-up` | The stack, concept at the top down to your ground. Interactive: open one level at a time. |
| [`GraphScene`](src/components/three/GraphScene.tsx) | home | The prerequisite graph, walked in teaching order — the wave climbs from the ground up. |
| [`LatticeScene`](src/components/three/LatticeScene.tsx) | `/how-it-works` | One set of twenty-four blocks in four arrangements: a pile, an inventory, a sorted stack, one shaft opened through it. |
| [`ConvergeScene`](src/components/three/ConvergeScene.tsx) | `/for-anyone` | Three shapes of material entering one gate and leaving as the same ordered course. |

`Frame`/`Stage` in [`Frame.tsx`](src/components/three/Frame.tsx) provide the
ruled chrome and the canvas. Two things there are worth knowing:

- The canvas is sized from a `ResizeObserver` we own rather than left to measure
  itself — inside a grid track the library's own first measurement can land
  before layout and strand the canvas at its 300×150 default.
- `FitWidth` fits a named span of world units to the canvas, taking the tighter
  of the width and height constraints, so a composition is never clipped in a
  short frame and never looks lost in a wide one.

## Pages

| Route | |
|---|---|
| `/` | Hero, the cost of catching up and the chat loop it puts you in, the core idea, who it is for |
| `/how-it-works` | The four stages, then each one written out |
| `/ground-up` | The depth model, interactive, and the five levels in words |
| `/for-anyone` | Three kinds of material, one treatment |
| `/questions` | FAQ |

The page closes on one unbroken field of ultramarine: the sign-up band runs
straight into the footer and down to the impressum line, divided only by
hairlines in the paper colour. Four hand-drawn arrows sit in that field — two
flanking the email input, anchored to the input itself, and two secondary ones
in the top corners. All four are wobbled by an SVG turbulence filter so the
stroke reads as a marker rather than a Bézier.

There is no waitlist page. `<CtaBand>` closes every route with `id="start"`, and
every "Join the waitlist" control on the site is an `#start` anchor that scrolls
the visitor down to it — so the sign-up is always one click away and never a
navigation away.

All copy lives in [`src/lib/content.ts`](src/lib/content.ts). Pages are
structure; that file is words.

## Not wired up yet

The waitlist form is client-only — it validates and switches to the confirmed
state but posts nowhere. The endpoint goes in
[`src/components/WaitlistForm.tsx`](src/components/WaitlistForm.tsx).

# to start the project

To start everything again later:

Open Docker Desktop.
In product/, run npx supabase start.
cahnge the .env.local supabase set and uncomment it while commenting the other
Run npm run dev.
Go to http://localhost:3100.

IMPORTANT: YOU NEED TO SET THE EMAIL AS g.n@gm...com as global so deployments work for landing page AND vercel, especially vercel
