---
version: 1
slug: "src-pages-dashboard-jsx"
primary_target: "src/pages/Dashboard.jsx"
related_targets: ["src/styles/planner.css","src/layouts/AppShell.jsx"]
---

# Surface brief: #todo app (whole app redesign)

- Scope: every signed-in page (Dashboard/Today lead, then Daily, Scheduled, Projects, Reminders, Events, Notes, History, Search, Profile), dialogs, phone layout, landing and sign-in screens. Features, routes and navigation model unchanged.
- Mode: Operate.
- Audience/job: makers planning their day and projects; morning check of Today, capture in a keystroke through the day.
- Constraints: `#todo` name and logo, Poppins; light + dark themes; 11 status colours must stay distinct; keyboard focus rings.
- User said: must not feel plain or generic.

## Direction contract

THESIS: #todo is a day-per-page planner. Each day is a page, and Today is that page. This replaces the default dark SaaS look of rounded cards inside cards with an indigo accent.

OWN-WORLD: A spruce cloth-cover band carries the header and phone tab bar, and the active tab is a marigold ribbon tab. Pages are white sheets (in dark mode, charcoal "night" sheets) on a grey-green desk ground. Tasks sit on ruled hairlines, not filled pills. Statuses are small square-cornered stickers in their own colours. Marigold is the ribbon: starred, today, and selection. Poppins throughout, with tabular figures for times and countdowns.

STORY: Open the app and read the date on the page head, what's overdue, today's tasks, and the routines laid out along an hour gutter. Tick things off, capture with the add line, and turn to another page (Scheduled, Projects) through the cover tabs.

FIRST VIEWPORT: The spruce cover band with tabs. Below it, the Today page: a page head with an oversize day numeral "20", the weekday and month, the greeting, and a one-line tally. The quote sits at the page foot. The grid-paper body holds the add line, Overdue, Tasks, and Routines in a time gutter. Countdowns sit in a strip above the page. The primary action is the add line at the top of the page body.

FORM: Planner page (Hobonichi-style day page), user-picked card. seed:292e6e6fa6d24197. Degraded roll: no challengers.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
