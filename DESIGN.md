---
name: AKSIOMA Centre
description: Maths and English in Samarkand. One world for the website, the CRM and the parents' app.
colors:
  red: "#e5102b"
  red-deep: "#c40a22"
  red-ink: "#8f0c1d"
  red-wash: "#fdeced"
  ink: "#141414"
  ink-soft: "#333333"
  paper: "#ffffff"
  chalk: "#f4f4f2"
  soft: "#ecebe8"
  rule: "#e5e4e0"
  rule-strong: "#d3d2cd"
  body: "#545454"
  muted: "#6b6b6b"
  faint: "#737370"
  stage-blush: "#fdeeee"
  stage-sky: "#eaf1fa"
  stage-mint: "#e7f3ec"
  notebook-cell: "#345c961c"
  ok: "#17734a"
  ok-wash: "#e6f4ec"
  warn: "#8a5800"
  warn-dot: "#eda000"
  warn-wash: "#fcf2db"
  bad: "#b4231c"
  bad-wash: "#fbeae8"
  info: "#2559b8"
  info-wash: "#e9f0fb"
typography:
  display:
    fontFamily: "Unbounded Variable, Golos Text Variable, system-ui, sans-serif"
    fontSize: "clamp(34px, 4.5vw, 64px)"
    fontWeight: 640
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Unbounded Variable, Golos Text Variable, system-ui, sans-serif"
    fontSize: "clamp(28px, 3vw, 44px)"
    fontWeight: 560
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Golos Text Variable, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Golos Text Variable, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Golos Text Variable, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.4
  data:
    fontFamily: "JetBrains Mono Variable, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.3
    fontFeature: "tnum"
rounded:
  field: "16px"
  card: "22px"
  panel: "28px"
  stage: "32px"
  capsule: "44px"
  pill: "9999px"
spacing:
  gutter-phone: "16px"
  gutter: "32px"
  section: "112px"
  container: "1216px"
components:
  button-primary:
    backgroundColor: "{colors.red}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    height: "48px"
    padding: "0 6px 0 24px"
  button-primary-hover:
    backgroundColor: "{colors.red-deep}"
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    height: "48px"
  button-light:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "48px"
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    height: "56px"
  stage:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.stage}"
    padding: "32px 32px 32px 64px"
  card:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.card}"
    padding: "20px"
---

# AKSIOMA design system

## Overview

The exercise book, made into a product. A school notebook's 5 mm cells sit faintly behind the working surfaces, and the
centre's own red is the notebook's margin line: it marks the margin of the diagnostic stage, primary actions and live
signals, nothing else. The world is light and airy (white and pale chalk chapters, one black chapter per page and a
black footer), with real photographs of study in rounded frames and an interface that shows its work instead of
describing it: the site's first screen is a working maths and English diagnostic, the CRM is a register and a ledger,
the app is the parents' view of the same register.

Built from Refero references with Brilliant leading (hands-on stage hero, outlined stat capsules, alternating pastel
demonstration stages, darkened photographic closing, black utility footer) and the AKSIOMA brand pinned on top (name,
red, two-triangle mark).

Absence is drawn as deliberately as presence: lessons that have not happened, tests not yet written and free seats in
a group are dashed empty cells, never left out.

## Colors

- **Red** `#e5102b` is the only accent: primary pill buttons, the notebook margin, live dots, counts that need action
  (new requests). White text on it passes 4.6:1. `red-deep` is its hover, `red-ink` its text form on `red-wash`.
- **Ink** `#141414` carries text, selected chips, secondary buttons and the dark chapter. `body` `#545454` is running
  text on white; `muted` and `faint` are secondary and tertiary text and both pass 4.5:1 on white and on chalk.
- **Paper** white and **chalk** `#f4f4f2` alternate as section grounds; `soft` fills inactive controls. Neutral, not
  cream.
- **Stages** blush, sky and mint are only backplates behind white demonstrations (a result card, a progress chart, a
  phone). Homework blocks use sky.
- **Status** ok, warn, bad, info always come with a word (оплачено, долг, опоздал), never colour alone. In the CRM and
  app maths is marked with a red dot and English with an info-blue dot.

## Typography

- **Unbounded** (variable, self-hosted) for display and section headlines: wide, heavy, slightly rounded, close to the
  AKSIOMA wordmark. Tracking −0.03 to −0.035em, sentence case, balanced wrapping. Also used for big numbers people read
  at a glance: prices, test scores, money totals in the CRM.
- **Golos Text** (variable, Cyrillic-first) for everything read: body, labels, buttons, forms, tables.
- **JetBrains Mono** only for data: times, phone numbers, amounts in lists, scores in tables, with tabular numerals.
- Maths in the diagnostic is typeset: stacked fractions, real superscripts and subscripts (`{a/b}`, `^{x}`, `_{x}`).

## Layout

- Site container 1216px with 32px gutters (16px on phones); sections breathe at 80–112px; heading space above is
  larger than below.
- The first viewport is a 2-column split: promise and actions left, a 480–500px tall white stage right; on phones the
  promise stacks above the stage.
- Method rows alternate media and text (555×387 stages, 443px text, up to 112px gap).
- CRM: 248px sidebar, content max 1280px, cards and tables on chalk; drawers on the right (bottom sheets on phones).
- App: 18px screen padding, stacked cards with 14px gaps, native tabs.

## Elevation & Depth

Mostly flat: hairline rings (`rule`) separate cards from grounds. Three shadows only: `soft` under primary actions and
demonstration cards, `lift` under the floating navigation and the hero stage, `pop` under sheets, toasts and the
command palette. No hard offset shadows, no glows.

## Shapes

Pills for every button, chip and segmented control; 16px fields; 22px cards in the CRM; 28px section cards and photo
frames; 32px for the hero stage; 44px for the outlined capsules. Attendance cells are 8–9px rounded squares; empty
ones are dashed.

## Components

- **Pill** (web `components/ui.tsx`, app `src/ui.tsx`): sentence-case label and a round arrow badge. Web hover sends the
  arrow out and a new one in; press squashes to 0.97. Tones: red (one primary per view), ink, line, light, soft.
- **Diagnostic stage** (`site/Diagnostic.tsx`): subject segment, grade chips, step bars, the problem, a 2×2 answer
  grid. A tap answers; right answers pop a check, wrong ones shake and reveal the right answer; the result shows score
  cells, level, gaps and the matching group with free seats, and books the trial with everything filled in.
- **Booking sheet**: one question per step, progress bars, right drawer on desktop, bottom sheet on phones.
- **Mark cell**: one lesson in the register (present ink with a check, late amber, absent red, excused blue, future
  dashed). The same cell in the CRM journal, student cards and the app.
- **Seats**: twelve small cells per group, taken ink, free empty.
- **Kpi** and outlined **capsule**: calm numbers in Unbounded with one line of context.

## Do's and Don'ts

- Do keep red for actions and live signals; selected chips are ink.
- Do show the product working (the diagnostic, live free seats, real app screens) instead of claims.
- Do keep frequent CRM actions instant: registers, payments and search do not animate.
- Do respect reduced motion: Lenis and GSAP timelines switch off, content stays visible.
- Don't add eyebrow labels, numbered feature grids, sparkles, gradient text or fake dashboards.
- Don't use unicode glyphs as icons; icons are SVG in one stroke weight.
- Don't uppercase running text; only the wordmark is set in capitals.
- Don't use the notebook grid as general decoration: it belongs behind working surfaces (the hero, the login, the
  mobile menu, the map placeholder).
