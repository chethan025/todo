---
version: 1
slug: "src-styles-stone-css"
primary_target: "src/styles/stone.css"
related_targets: ["src/pages/Dashboard.jsx","src/layouts/AppShell.jsx"]
---

# Surface brief: #todo, Stone theme (third look, whole app)

- Scope: every signed-in page, dialogs, phone layout, sign-in and landing, as a third selectable theme ("Stone") beside Planner and Classic. Features, routes and navigation model unchanged.
- Mode: Operate.
- Audience/job: makers planning their day and projects; a morning look at Today, quick capture through the day.
- Constraints: name "#todo" stays; typeface and logo styling may change; light + dark; 11 status colours stay distinct; keyboard focus rings.
- User said: friendly, premium, minimalist. Must not feel crowded or big. Default theme decided after seeing it.

## Direction contract

THESIS: #todo as a calm apothecary counter: few things, well labelled, each in its place. It refuses the crowded productivity dashboard (stat tiles, big numbers, cards in cards) and the cold grey-plus-one-accent SaaS default.

OWN-WORLD: Pale stone ground, crisp white sheets with one soft shadow, olive-black ink, amber glass for today, selection and progress, sage for done. Hanken Grotesk at small sizes (14px body, 22px page titles) with tabular figures. Soft 12-14px corners, round tick circles, rounded-label status tags. Primary buttons are olive ink. Dark: warm charcoal stone with brighter amber.

STORY: Open Today and read one quiet column: greeting, date and what's left, the amber glass filling as you tick things off, then today's tasks and routines, then what's later. Capture in the add field, move between pages from the stone sidebar (floating bar on phones).

FIRST VIEWPORT: Left, a stone sidebar (logo, search field, pages, starred projects, tools, profile) with the open page in an amber-glass pill. Right, a centred 720px column: greeting h1 (22px), a line with the date and what's left, the amber glass progress bar with "4 of 11 done today", countdown chips, the add field, then Overdue, Tasks and Routines as white sheets. Primary action: the add field at the top of Today.

FORM: Apothecary counter (amber & stone), grounded candidate 5 of 7. seed:09eadc1db210546c. Degraded roll: no challengers.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
