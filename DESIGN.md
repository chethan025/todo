---
name: "#todo"
description: "A day-per-page planner for makers: Today is the page you open every morning."
colors:
  cover-spruce: "#1b4d3e"
  cover-spruce-raised: "#236050"
  cover-text: "#f1f8f4"
  cover-muted: "#b5d2c5"
  night-cover: "#133b30"
  ink-green: "#1d6b53"
  ink-green-deep: "#175a46"
  ink-green-text: "#145140"
  night-ink-green: "#4db08a"
  night-ink-green-text: "#84d9b7"
  marigold-ribbon: "#f2b632"
  marigold-ink: "#b07600"
  desk: "#e7ebe8"
  sheet: "#ffffff"
  sheet-tint: "#f3f6f4"
  sheet-shade: "#e6ebe8"
  rule-line: "#e3e9e5"
  border: "#d8dfdb"
  border-strong: "#bfc9c3"
  ink: "#15201b"
  ink-2: "#36423c"
  pencil: "#56615b"
  night-desk: "#0d1110"
  night-sheet: "#151a18"
  night-ink: "#eef3f0"
  night-pencil: "#a3b0a9"
  done-green: "#1c7a54"
  overdue-red: "#c8372b"
  night-overdue-red: "#ff7b6e"
  tag-blue: "#2160b8"
  status-planning: "#6d28d9"
  status-overview: "#475569"
  status-discussion: "#3f6212"
  status-building: "#1d4ed8"
  status-testing: "#854d0e"
  status-debug: "#b91c1c"
  status-review: "#a21caf"
  status-approved: "#115e59"
  status-ongoing: "#9a3412"
  status-completed: "#166534"
  status-launched: "#be185d"
typography:
  day-numeral:
    fontFamily: "Poppins, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "88px"
    fontWeight: 700
    lineHeight: 0.78
    letterSpacing: "-0.04em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Poppins, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  greeting:
    fontFamily: "Poppins, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "26px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Poppins, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Poppins, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Poppins, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    fontFeature: "tnum"
  group-label:
    fontFamily: "Poppins, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.08em"
  gutter-time:
    fontFamily: "Poppins, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    letterSpacing: "0.01em"
    fontFeature: "tnum"
rounded:
  sticker: "4px"
  sm: "5px"
  pill: "6px"
  md: "7px"
  lg: "9px"
  xl: "12px"
spacing:
  grid: "14px"
  row-y: "8px"
  row-x: "12px"
  gap-sm: "8px"
  gap-md: "16px"
  gap-lg: "24px"
  page-x: "28px"
  header-h: "64px"
  tabbar-h: "66px"
components:
  cover-band:
    backgroundColor: "{colors.cover-spruce}"
    textColor: "{colors.cover-text}"
    height: "64px"
  cover-tab:
    textColor: "{colors.cover-muted}"
    typography: "{typography.body}"
    height: "46px"
    padding: "0 12px"
  cover-tab-active:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.ink}"
    padding: "0 24px 0 12px"
  day-sheet:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.xl}"
    padding: "18px 28px 26px"
  task-row:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: "8px 12px"
    height: "52px"
  check-box:
    rounded: "{rounded.pill}"
    size: "24px"
  check-box-checked:
    backgroundColor: "{colors.done-green}"
    textColor: "{colors.sheet}"
  status-sticker:
    typography: "{typography.label}"
    rounded: "{rounded.sticker}"
    padding: "0 7px"
  due-badge:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.sticker}"
    padding: "1px 8px"
  due-badge-today:
    textColor: "{colors.marigold-ink}"
  button-primary:
    backgroundColor: "{colors.ink-green}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.ink-green-deep}"
  button-ghost:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "44px"
  input:
    backgroundColor: "{colors.sheet-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "11px 14px"
    height: "46px"
  add-line:
    textColor: "{colors.ink}"
    height: "50px"
    padding: "0 4px 0 10px"
  modal:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.xl}"
    width: "560px"
---

# Design System: #todo

## Overview

**Creative North Star: "The Day-Per-Page Planner"**

#todo is a bound planner, and Today is the page it falls open to. A spruce cloth cover carries the header and, on phones, the tab bar; every section of the app is a tab cut into that cover, and the open tab is cut from the desk itself so it joins the page below. Pages are white sheets (charcoal "night pages" in the dark theme) lying on a grey-green desk, with faint 14px grid paper on the day page. Tasks are written on ruled hairlines, never boxed into pills or cards-inside-cards. A marigold ribbon marks what matters now: the open tab, today's page, starred projects, due-today dates and text selection.

The world replaced a generic dark SaaS look (rounded cards inside cards, an indigo accent). It must never read as plain or generic, and it must never drift back toward that look. Character comes from planner materials (cover, tabs, ribbon, ruled lines, grid paper, an oversize day numeral, an hour gutter), not from decoration: colour stays quiet except where it carries meaning (status, overdue, starred, today).

**Two themes.** This document describes **Planner**, the default theme (`src/styles/planner.css`, `data-look="planner"`). **Classic** (`src/styles/classic.css`) keeps the original indigo look and header layout unchanged, for people who prefer it; it is not designed further. The theme is picked on the profile page and saved on the profile (`profiles.look`), with a copy in localStorage for the first paint (`src/lib/look.js`); light or dark is a separate choice that works with either theme. Pages read `useLook()` where the two themes differ in markup. On desktop, Planner moves navigation into a cover-green sidebar (the spine): every page, starred projects and the header tools, with a notched marigold ribbon on the open page. The sidebar folds to icons between 761 and 1100px; phones keep the cover header and tab bar. Today on desktop is two columns: the day page and starred projects on the left, and an "Ahead" rail (countdowns, coming up, reminders, events) on the right.

Poppins is the only face, as a brand commitment. Figures that are read as data (the day numeral, times, countdowns, tallies, counts, due dates) set in tabular numerals so they don't jitter.

**Key Characteristics:**
- Spruce cover band with tabs; the active tab is desk-coloured and wears a marigold ribbon.
- White (or night) sheets on a grey-green desk; grid paper on the day page.
- Section heads over a heavy 2px ink rule; rows on 1px hairlines.
- Statuses as small square-cornered stickers in their own hues.
- One ribbon colour (marigold) for today, starred and selection.
- Light and dark themes are equals, following the device by default.

## Colors

A quiet paper-and-ink palette of greens and greys, with one warm ribbon and eleven status hues that appear only on stickers.

### Primary
- **Cover Spruce** (#1b4d3e; night #133b30): the header band and phone tab bar only. Hover on the cover lifts to Cover Spruce Raised (#236050). Text on the cover is Cover Text (#f1f8f4), inactive tabs Cover Muted (#b5d2c5).
- **Ink Green** (#1d6b53; night #4db08a): primary buttons, the phone + button, focus rings, the add line when focused, links. Hover deepens to #175a46. When used as text it shifts to Ink Green Text (#145140; night #84d9b7), which also colours the day numeral.

### Secondary
- **Marigold Ribbon** (#f2b632): the bookmark shapes (active tab, day page), countdown progress bars, selection highlight. As text on light sheets it darkens to Marigold Ink (#b07600) for contrast: due-today badges, star icons.

### Tertiary
- **Status hues** (light theme values in frontmatter; dark values in the sidecar): Planning violet, Overview slate, Discussion lime, Building blue, Testing amber, Debug red, Review magenta, Approved teal, Ongoing orange, Completed green, Launched pink. Each appears only on its own sticker or board column rule, as text at full strength over a 9% (light) or 15% (dark) wash of itself.
- **Tag Blue** (#2160b8): todo tags only.

### Neutral
- **Desk** (#e7ebe8; night #0d1110): the page ground behind sheets, and the fill of the active cover tab.
- **Sheet** (#ffffff; night #151a18): cards, the day page, modals. **Sheet Tint** (#f3f6f4) for inputs, hover and the open row; **Sheet Shade** (#e6ebe8) for counts and segmented tracks.
- **Rule Line** (#e3e9e5): the hairline under every task row. **Border** (#d8dfdb) and **Border Strong** (#bfc9c3) for sheet edges, inputs and the unticked box.
- **Ink** (#15201b; night #eef3f0) for text and the heavy section rule; **Ink 2** (#36423c) for secondary text; **Pencil** (#56615b; night #a3b0a9) for muted text, at least 6:1 on sheet and 5:1 on desk.
- **Done Green** (#1c7a54) for ticked boxes and progress; **Overdue Red** (#c8372b; night #ff7b6e) for overdue dates, the overdue group and errors.

### Named Rules
**The One Ribbon Rule.** Marigold means "now or chosen": the open tab, today, starred, selection, countdown progress. It is never a button fill, never a heading colour, never decoration.

**The Sticker Rule.** Status colour lives only on its sticker (and its board column's rule). Rows, titles and sheets stay neutral; eleven hues on stickers stay legible because nothing else competes.

**The Cover Rule.** Spruce belongs to the cover (header and phone tab bar). Pages never take a spruce fill; actions on pages use Ink Green.

## Typography

**Display, Body and Label Font:** Poppins (fallback system-ui, -apple-system, Segoe UI, sans-serif). One family carries everything; hierarchy comes from size and weight, and from tabular figures for anything counted or timed. Keyboard hints use the system monospace at 11px.

### Hierarchy
- **Day Numeral** (700, 88px, line-height 0.78, -0.04em, tabular; 68px on phones): today's date on the day page head, in Ink Green Text. Used nowhere else.
- **Headline** (600, 30px, 1.15, -0.025em): page titles (h1). The day page greeting runs at 26px (22px on phones).
- **Title** (600, 17px, -0.01em): section and panel heads (h2), sitting on the 2px ink rule.
- **Body** (400, 15px, 1.5): task titles (weight 500), forms, prose. Inputs also 15px so phones don't zoom.
- **Label** (500 to 600, 12 to 13px, tabular where numeric): stickers, due badges, counts, tally figures, metadata.
- **Group Label** (600, 11px, uppercase, 0.08em): list group titles inside a sheet (Overdue, Tasks, Routines) over a hairline. These label a list; they never sit above a headline as an eyebrow.
- **Gutter Time** (600, 13px, tabular): routine start times in the hour gutter.

### Named Rules
**The Tabular Figures Rule.** Every number a person reads as data (dates, times, countdowns, tallies, counts) sets in tabular numerals; countdown digits sit in fixed 0.62em cells so a ticking second never moves its neighbours.

## Layout

The app body is capped at 1360px with 24px side padding (16px on phones), 32px above the first sheet. Sheets stack with a 24px gap; panels within a row share height. The dashboard is a countdown strip, then the full-width day page, then rows of two plain sheets (Starred projects, Coming up, Reminders, Upcoming events).

The day page is the signature layout: a page head (numeral, weekday and month, then a vertical rule and the greeting with its tally) over a heavy 2px ink rule, then the grid-paper body (28px side padding, 22px between groups) holding the add line, Overdue, Tasks, and Routines with a 46px hour gutter, and the quote at the page foot. Grid paper is a 14px square lattice.

Rows are 52px minimum (8px by 12px padding), with title left and due date then status right; the status collapses to its icon when the row is narrower than 420px. Breakpoints observed: 900px (day head drops its side link), 860px (landing hero stacks), 760px (phones: tab bar replaces header nav, modals become bottom sheets, + button appears), 500px (editor properties stack).

## Elevation & Depth

Mostly flat: depth comes from paper on a desk. A sheet casts one soft, low shadow; everything on a sheet is flat and separated by rules, not raised.

**Shadow Vocabulary**
- **Sheet on desk** (light `0 1px 1px rgba(20,45,35,0.06), 0 10px 24px -14px rgba(20,45,35,0.28)`; night `0 1px 0 rgba(255,255,255,0.03) inset, 0 10px 28px -14px rgba(0,0,0,0.7)`): cards, the day page, countdown chips. Plain dashboard sheets below the day page drop it.
- **Popover** (light `0 24px 56px -14px rgba(15,40,30,0.3), 0 2px 6px rgba(15,40,30,0.08)`): modals, the status menu.
- **Cover** (`0 1px 0 rgba(0,0,0,0.18), 0 6px 18px -12px rgba(0,0,0,0.6)`): the sticky header band.

### Named Rules
**The Paper Rule.** One sheet, one shadow. Nothing inside a sheet gets its own card or shadow; separate it with a hairline or a 2px ink rule instead.

## Shapes

Gently cut corners, never pills. Sheets and modals round at 12px, inputs at 7px, buttons and chips at 6px (cut like stickers), stickers and due badges at 4px, the tick box at 6px. Circles are kept for the avatar, the phone + button and project colour swatches.

Planner forms recur everywhere: the ribbon bookmark (a rectangle with a V notch, `clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)`), the cover tab (rounded top corners only), the project's colour as a 64 by 9px index tab standing on its sheet, the dotted add line, and the heavy 2px ink rule under every page and section head.

## Components

### Cover band and tabs
The planner's cloth cover. A 64px spruce band holding the `#todo` label (a small white sheet with a Border Strong edge), the section tabs, undo and redo, theme, shortcuts, search and the avatar. Tabs are 46px tall with rounded top corners; inactive in Cover Muted, hover fills Cover Spruce Raised. The active tab fills with Desk and Ink, weight 600, and carries a 9 by 17px marigold ribbon at its top right. Focus rings on the cover are marigold. On phones the same band is the bottom tab bar (66px), with the same active tab and ribbon; it tucks away while scrolling down.

### Day page (signature)
A grid-paper sheet with a marigold ribbon (16 by 30px) hanging over its head at 52px from the left. Head, body and quote foot as described in Layout. The tally's figures link to their pages and turn Ink Green Text on hover.

### Task row
Written on a ruled line: a 1px Rule Line beneath, transparent fill, Sheet Tint on hover and when open. Tick box left, title (500) and meta, then due badge and status sticker right. Done rows mute the title and strike it through in Border Strong. Overdue rows carry a 4% red wash under a red-tinted group rule.

### Tick box
A 24px box with a 2px Border Strong edge and 6px corners, as on paper. Hover tints Ink Green; checked fills Done Green with a white tick; pressing scales to 0.9.

### Status sticker
12px, weight 600, 18px line, 4px corners, 1px border of its hue at 40% (30% mixed into white in light), wash at 15% (9% in light), text in the hue. "No status" is dashed and unfilled. As a picker it deepens its wash on hover and shows a hue-tinted ring on focus.

### Due badge
12px tabular, 4px corners, 1px Border Strong outline. Today switches to marigold text, line and wash; overdue to Overdue Red, weight 600.

### Add line
A dotted 2px line to write on, 50px tall, plus icon in Ink Green Text, the N key hint at right. Hover inks the line Ink Green; focus makes it solid with an Ink Green wash.

### Buttons
Primary: Ink Green fill, Sheet text, 44px tall, 18px padding, 6px corners, a hairline inner highlight. Hover deepens; press scales to 0.98; disabled at 40 to 45% opacity. Ghost: transparent with a Border Strong outline, hover to Sheet Tint. Danger: red wash, or solid red for destructive confirmations. Small size 36px. Icon buttons are 40px squares at 7px corners.

### Inputs
46px, Sheet Tint fill, Border Strong edge, 7px corners, 11 by 14px padding. Hover darkens the border; focus turns it Ink Green, fills Sheet and adds a 3px Ink Green halo. Caret is Ink Green.

### Countdown strip
Small sheets (38px, 7px corners) above the day page, name then the live countdown in Ink Green Text tabular figures, with a 2px marigold progress bar along the bottom edge.

### Dialogs
A 560px sheet (720px large) at 12px corners with the popover shadow, over a 38% green-grey veil with a 2px blur; head, scrolling body, ruled foot. On phones it rises as a bottom sheet with top corners only.

### Board
Ruled columns, no column fills: each column is separated by a hairline and headed by a 2px rule in its status hue. Cards inside are small flat sheets with a 1px border.

## Do's and Don'ts

### Do:
- **Do** keep the spruce cover (#1b4d3e light, #133b30 night) for the header and phone tab bar only.
- **Do** write lists on ruled hairlines (1px Rule Line) and open every page and section with a 2px ink rule.
- **Do** reserve marigold for today, starred, the open tab, selection and countdown progress; use Marigold Ink (#b07600) for marigold text on white.
- **Do** set dates, times, countdowns and counts in tabular figures.
- **Do** keep each status's colour on its sticker, at 4px corners, and keep all eleven distinct in both themes.
- **Do** keep `#todo`, its logo and Poppins.
- **Do** give every focusable thing a visible ring (Ink Green on pages, marigold on the cover).

### Don't:
- **Don't** nest cards inside cards or box task rows into filled pills; one sheet, one shadow.
- **Don't** bring back the indigo accent or the dark-SaaS card look this world replaced.
- **Don't** use marigold or spruce as a button fill or a decorative accent.
- **Don't** round chips or buttons into full pills; corners stop at 6px (circles only for the avatar, swatches and the phone + button).
- **Don't** put a small uppercase eyebrow above a headline; uppercase tracked labels are for list group titles inside a sheet only.
- **Don't** add hard offset shadows, glyph icons standing in for SVG icons, or a second typeface.
- **Don't** colour rows or titles by status; colour carries meaning only on stickers, overdue and starred.
