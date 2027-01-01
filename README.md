# Todo App

A comprehensive task management application built with React, Vite, and Supabase. This app helps you organize your daily routines, schedule tasks, manage reminders, and track your productivity.

## Features

- **Dashboard**: a greeting with your name (and a quote of the day once you've added quotes on your profile page), then small totals, running countdowns as a compact strip (to the second), and **Today**: overdue tasks in red at the top, today's tasks and routines, with a quick-add bar. Starred projects, what's coming up and reminders follow
- **Daily**: recurring routines with start/end times, notes and a "for tomorrow" note; ticks reset each day
- **Scheduled**: tasks with a start and/or due date (one **Start → Due** span) and, if you like, times: from and to on one day, the same hours on each day over several; lists show only the day, then "Due in 45 min" in the last hour; a task shows on every day from its start to its due date. Pick a single day or a start and due date in one calendar (tap the start, then the due day). Browse day by day: today lists overdue tasks first, and each day's completed tasks (including anything ticked off that day) are in a Completed group below. Tasks without a date have a list of their own at the end. See what's upcoming
- **Calendar**: a week with the hours down the side and the dates across the top, or a month with week numbers. Events, routines and tasks sit at their time, a task or event as long as its from and to; at the same time, the longer holds the shorter inside it, and a task or event over several days is one block across them. Those without a time, and events over several days without both times, are in the **All day** row. In a month, anything over several days is one bar across them (a thin line on phones). Click a free hour to add an event there, or **Create** (`N`) for a task or an event on the picked day. Filters show or hide events, routines, tasks and each project, and are remembered with the view in this browser. Phones show one day at a time under the week's dates. Every theme draws the calendar its own way
- **Projects**: folders of todos with a colour, an icon and a description. The project list is a sidebar you can fold away (it starts folded when there's only one project), and the page scrolls as one. Each project has three views: **List** (filter by All / Uncompleted / Completed and by tag; drag to reorder), **Board** (a Kanban column per status: drag cards between columns, or use a card's move menu) and **Notes**. Star a project to pin it to the top of the list and to the dashboard. Dated project todos show in Today and Scheduled
- **Reminders**: undated to-dos, with completed ones tucked away
- **Events**: count down to the days that matter. Each event has a name, description, date (and optional from and to times, the same hours on each day over several) and a "Countdown starts" choice: now, tomorrow, a week before or a custom date. It can **repeat** daily, weekly, monthly or yearly from its first date, at the same time: when one is over the countdown to the next starts, and the calendar shows them all. Clicking an event opens it in a dialog (live countdown, description, edit, delete and notes). The Events page lists ongoing countdowns (live days/hours/minutes/seconds with a progress bar), upcoming events whose countdown hasn't started yet, and event history. Events have dated notes, like project todos. Running countdowns also show on the dashboard
- **Event types**: give an event a type and its card takes the type's colour, icon, card style and animation (balloons, confetti, hearts, petals, fireworks, snow, planes, music notes, stars, lightning around the card, a snowy Christmas, a New Year party, coins and cash, a ride on a sandworm, a haunted night, a white throne before Battleworld, or a glow). Seventeen are built in for everyone (Birthday, Party, Anniversary, Wedding, Festival, Winter, Trip, Concert, Deadline, Meeting, Doomsday, Christmas, New Year, Salary, Dune, Halloween, Secret Wars); under **Event types** on the Events page you can make your own or copy a built-in one, and choose how lively the animation is and when it plays. Animations can be switched off there per device, and stay still if your device asks for less motion
- **Notes**: every note in one place, with or without a project (notes in a project also show in that project's Notes view; those of hidden projects are left out here). Each note has a title, rich-text details, tags and an optional project. The list shows when each note was last updated, its project and tags; opening one shows when it was created and last updated in small print. Filter by tag (or tap a note's tag) and by project; pin notes to the top, drag to reorder, edit in place, delete with undo. Search finds notes by text or `#tag`
- **History**: a weekly summary of everything you completed (a bar per day and the list), and how each day's routines went, with completion stats
- **Search**: one box for projects, project todos, scheduled tasks, reminders, routines, events and notes (including event notes) (press `/` or Ctrl/⌘+K). Hidden projects and their todos and notes are left out. A result opens the item where it lives
- **Rich text editor**: long descriptions and notes are cut to about seven lines with **Show all** / **Show less** everywhere they show (tasks, reminders, notes, projects, events, History). descriptions and notes are edited as formatted text with a toolbar (undo/redo, bold, italic, strikethrough, code, link, heading, bulleted/numbered lists, checklists, quotes, code blocks). The </> button switches to raw Markdown. A task description with a checklist shows a progress bar: blue up to 20% done, yellow up to 80%, green after that
- **Undo / redo**: every saved change (ticks, edits, adds, deletes, hiding/starring, reordering, pins) can be undone with the header buttons or Ctrl/⌘+Z, and redone with Ctrl/⌘+Shift+Z or Ctrl+Y. Deleting shows a toast with an Undo button; undoing a delete brings back its notes and todos too. In a text field these keys undo typing instead. The history lasts until the page is reloaded
- **Hidden projects**: long-press **New project** to show the Hidden group; closing it while a hidden project is open switches to a visible one. A hidden project's todos are left out of the dashboard, its counts, Scheduled, Upcoming, search and tags (they still show inside the project)
- **Markdown**: titles, descriptions and notes support Markdown (bold, italics, links, lists, task lists, code, tables). Raw HTML is never rendered: tags you type show as plain text. `- [ ]` checkboxes can be ticked straight from the view. Shortcuts in any text field: Ctrl/⌘+B bold, +I italic, +E code, +K link, +Shift+X strikethrough, +Enter save; Enter continues a list
- **Adding and editing**: every list has a quick-add bar at the top ("Add a task… ↵"; **Details** opens the full form). Phones also get a round **+** button. One shared form is used everywhere, hiding only what doesn't apply. Rows show just the title, status and due date; dated todos are sorted by their start date; click the title to open the task in a dialog, where the title and description are edited in place; the status opens its menu; project, dates and tags are short lines, and the pencil beside them turns them into fields. Delete is in the bottom-left corner, in red, and can be undone from the toast. Notes are dated today unless you choose **Set date**
- **Statuses**: Planning, Overview, Discussion, Building, Testing, Debug, Review, Approved, Ongoing, Completed and Launched. **Completed and Launched**: use Completed for tasks that aren't dev features and Launched for dev features. Only Launched ticks the task automatically; Completed leaves the tick box as it is (tick it yourself). Moving a ticked Completed or Launched task to another status unticks it. Ticking the box on a task with another status sets it to Launched; a Completed task stays Completed. Completing a task plays a short check-and-fade and shows a toast with **Undo**. The status pill opens a menu of coloured statuses (arrow keys work too)
- **Instant pages**: data you've already loaded shows straight away when you come back to a page, while a fresh copy loads in the background
- **Keyboard**: `N` new task, `J` / `K` next / previous task, `X` tick it, `Enter` open it, `/` search, `?` all shortcuts; visible focus rings throughout
- **Themes**: nine looks, picked under Settings and saved to your profile, so every device you sign in on uses the same one (each browser also keeps a copy, so the right look shows before the profile loads). **Planner** (the default) is paper pages in a green cover: a sidebar with every page, your starred projects and the header tools; Today as a dated day page with the coming days, countdowns and reminders in a column beside it; ruled lists and board columns. **Stone** is calm and minimal: pale stone and white sheets, olive ink, amber for today, selection and progress, small Hanken Grotesk type; Today is one centred column (greeting, the day's progress, Today's tasks and routines, then what's later). **Glass** is liquid glass over a picture of hills (dusk at night, morning by day), built on [Liquid Glass UI](https://liquidglass.onemorethink.dev): the toolbar, search, choices, sliders, messages and Today's widgets (task figures with a bar per day, the line of the day, countdowns) are glass that bends what's behind it, and so are the phone tab bar and add button; lists sit on plain quiet panels beside a floating sidebar; below the widgets, Today is a board of cards (tasks, routines, coming up, reminders, events, starred projects). **Picture and glass** in Settings opens a dialog with all its settings: the background picture (Hills, Waves, Peaks, Arches, Orbs, or a Plain sky) and a blur that melts its shapes into the sky; its colours, which follow the accent, or are one of seven multicolour mixes or three of your own (sky, middle, glow), saved to your profile; and opacity, blur and brightness, once for the window glass (sidebar, widgets, dialogs) and once for cards and sections, each group with a Reset; "reduce transparency" always gets near-solid glass, without WebGL 2 the glass is plain frosted CSS, and it uses the device's system font. **Focus** is calm graphite with one cobalt accent and no cards: the pages sit in a dock floating at the bottom of the screen, a slim top bar names the page; Today puts the next task in the spotlight, with a line of the day (your timed routines and a live "now" dot) and today's lists, and what's ahead in a column beside it; tasks and events open in a panel from the right, projects run across the top as tabs, statuses are a dot and a word, set in Figtree. **Relief** is one soft moulded surface with no outlines or cards of another colour: raised things can be pressed, sunken ones are fields or switched on. A console on the right holds a clock, a keypad of the pages and your starred projects; Today opens with a dial of the day's progress, then tasks and events beside push-pads for routines and reminders, and a key for each of the next seven days; set in Rubik. **Clay** is modelling clay: every page has its own colour, tasks are puffy lumps you press flat, and the pages sit on a shelf of blocks across the top; Today opens with a tray holding a ball for each thing to do (squashed once it's done), then a slab per part of the day; set in Fredoka and Nunito. **Brim** treats the page as a glass: what's left stands behind it as a flat level of colour that drains as you tick things off, leaving a clear page. Every page has one: today's things, the routines, the picked day, the open project, the reminders, the week or month in the calendar, the wait for the next event, what was missed this week in History, and today's again on Notes, Search and Settings. On Today tasks are plain lines of big type (bigger for more time planned), set in Gabarito. It has two layouts: Lines, where the whole page below the header drains, and Bento, where the first card of each page (and each date in the calendar) does and Today is a grid of tiles in one of three styles (Normal, Mosaic, Banner). **Cozy** is cold outside and warm inside, with a small scene on Today (press it to stop its movement). It comes in four kinds, each with its own navigation, colours and scene: Scarf (a wool band across the top), Cabin (a walnut sidebar), Tea (a wooden tray at the bottom) and Lantern (a cord across the top, the open page a lit lantern). **Classic** is the original look: indigo, rounded cards and the navigation across the top. Each theme also has a **colour** you can change under Settings → Appearance: its own colour, five suggestions that suit it, or any colour from the custom picker. The pick re-tints the whole theme (Planner's cover and desk, backgrounds, borders, links, buttons and the browser bar), keeping each colour's lightness so contrast stays as designed; colours with a meaning (status, overdue, stars, tags, done) stay as they are
- **Responsive**: on phones, swipe left or right to go to the next or previous page (Today, Scheduled, Projects, Reminders, Daily, Calendar, Events, Notes, History); sidebar (Planner, Stone, Glass), a console on the right (Relief), a shelf across the top (Clay), a dock (Focus) or header navigation (Classic, Brim) on desktop, and Cozy a header, sidebar or dock depending on its kind; the sidebar or console folds to icons on tablets; on phones a bottom tab bar (Today, Scheduled, Projects, Reminders, More) that slides away while you scroll down (in Glass it folds into one icon)
- **Light and dark theme**: follows your device's setting by default; the sun/moon button (in the sidebar or header, and on phones) or the profile page picks one, which is remembered. Light or dark works with either theme; status colours are checked for contrast in both themes

## Accounts (invite-only)

- **Landing page**: signed-out visitors see what the app does, in pictures of it, and can try on any of the nine themes: the page and every picture change with the pick, light and dark. Below is a **Request an invitation** form (name, email, optional note). Requests go to the `invitation_requests` table: visitors can only add one (one open request per address) and nobody can read them through the API. Review them in Supabase → Table editor → `invitation_requests`, then invite from Authentication → Users. Sign-in is at `#/signin`.
- **Email on each request**: the database sends you one through [Resend](https://resend.com) after saving the request (`supabase/migrations/20261223_invitation_request_email.sql`). To switch it on, make a Resend API key and run this once in Supabase → SQL editor. Never put either value in the repository:

  ```sql
  select vault.create_secret('re_…', 'resend_api_key');
  select vault.create_secret('you@example.com', 'invitation_notify_email');
  ```

  Until your own domain is verified in Resend, the address must be the one you signed up to Resend with. Without these, requests are only saved. Emails stop past 20 requests in an hour; the requests are still saved.
- **Landing page pictures** (`public/landing/`) are of the real app with made-up data (`scripts/landing-shots/sample.mjs`). Retake them after changing how a theme looks: `npm i --no-save playwright sharp && npx playwright install chromium`, then `node scripts/landing-shots/shoot.mjs` (add theme or picture names to retake only those, such as `glass today`).

- **Sign-in**: email and password. Public sign-up is switched off; invite people from Supabase → Authentication → Users → **Invite user**. The invite email opens the app to pick a name and password. "Forgot your password?" sends a reset link.
- **Your data only**: every table has a `user_id` (filled in by the database) and row-level security, so each person sees and changes only their own rows. Logged-out visitors can't read or write anything.
- **Users table**: `profiles` has one row per user (email, display name, bio, quotes, theme), made automatically when an invite is accepted.
- **Settings** (`#/profile`, the initials button in the header): edit your name, bio and quotes, pick a theme from the row (Planner, Glass, Focus, Stone, Relief, Clay, Brim, Cozy or Classic), set up the one that is on below it (accent colour, Cozy's kind, Brim's layout and Bento style, Glass's picture and glass in a dialog), choose light or dark, change your password and sign out.
- **Existing data**: the first account created claims every row from before sign-in existed, so invite yourself first.
- **Email links** go to the Site URL set in Supabase Auth (`https://todo-kappa-hazel.vercel.app`). Supabase's built-in email sends only a few messages an hour; connect custom SMTP if you invite many people.

## Tech Stack

- **Frontend**: React 19 with Vite, no UI or routing libraries (hash-based routing)
- **Backend**: Supabase (PostgreSQL)
- **Styling**: one CSS file of design tokens per theme (`src/styles/planner.css`, `glass.css`, `focus.css`, `stone.css`, `relief.css`, `clay.css`, `brim.css`, `cozy.css`, `classic.css`; what six of them share is in `base.css`, what Clay and Brim share in `clay-brim.css`; Focus's Figtree, Cozy's Nunito and Brim's Gabarito fonts are self-hosted in `src/styles/fonts/`), swapped at runtime by `src/lib/look.js`. What each theme is, is one record in `src/lib/looks.js`
- **Glass components**: `src/components/liquid-glass/` is an unmodified copy of the parts used from [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) (MIT, commit `eb79ea7`). Don't edit it; copy newer files over it. It needs `@ui-sdk/core` and `@ui-sdk/react` (beta, pinned) and Tailwind CSS, which is only used for these components (`src/styles/glass-kit.css`). All of it loads only with the Glass theme (`src/ui/glass/kit.js`)

## Setup

Create `.env.local` with your Supabase project's URL and anon key:

```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
```

Then `npm install` and `npm run dev`. Database changes are in `supabase/migrations/`; run them in order on an empty project (`20261201_base_tables.sql` makes the first four tables).

## Tests

- `npm test`: the rules for dates, days, loading and looks. Takes a second, needs nothing else.
- `npm run test:app`: the app itself in a browser: add, tick, undo, move a date, failed loads and saves. It runs on a stand-in for Supabase with made-up data (`scripts/stand-in/`), so it never touches your database. It needs Playwright once: `npm i --no-save playwright && npx playwright install chromium`.
- `npm run lint`

The words used in the code and the app are in [GLOSSARY.md](GLOSSARY.md); why things are built the way they are is in [docs/decisions](docs/decisions/README.md).

## Project Structure

```
src/
├── App.jsx              # Picks the page from the URL hash (#/daily, …)
├── layouts/AppShell.jsx # Planner sidebar, Classic header, phone tab bar
├── pages/               # Dashboard, Daily, Scheduled, Calendar, Projects, Reminders, Events, History
├── ui/                  # A folder per theme with its Today.jsx and own parts, and the shared pieces: TaskItem / TaskRow (list rows), TaskEditor (task dialog),
│                        #   TaskForm (the one add form), QuickAdd, Modal, Board (Kanban), …
├── hooks/               # useLoader (data loading: one live copy per key), useNotesOrder, useSortable, useRoute (hash routing)
├── lib/
│   ├── api.js           # Every Supabase query
│   ├── live.js          # What's loaded: one live copy per key, shared by everything on screen
│   ├── changes.js       # Tick, add, edit, delete: saves, then updates every list it touches
│   ├── taskDates.js     # Which day a task is on, when it's late, its link; also as database filters
│   ├── day.js           # What a day holds and how much of it is done
│   ├── date.js          # Local-time date helpers (one date style: Today / In 3 days / Dec 24)
│   ├── status.js        # Todo statuses, and keeping them in step with the tick box
│   ├── projectStyle.js  # Project colours and icons
│   ├── events.js        # Event timing: countdowns, ongoing / upcoming / past
│   ├── looks.js         # One record per theme: names, colours, accents, navigation, layout choices
│   ├── look.js          # Which theme is on: loads its stylesheet, useLook()
│   ├── accent.js        # Your accent colour: re-tints the theme's stylesheet
│   ├── glassFx.js       # Glass's picture and sliders
│   ├── theme.js         # Light / dark
│   ├── undo.js          # Undo / redo of saved changes
│   ├── errors.js        # Error logging and toasts
│   ├── deviceCache.js   # Last loaded data kept in this browser (IndexedDB) for a quick start; erased on sign-out
│   └── supabase.js      # Supabase client
└── styles/             # planner.css, glass.css, focus.css, stone.css, relief.css, clay.css, brim.css, cozy.css and classic.css (one per theme), base.css and clay-brim.css (what several of them share), calendar.css (the calendar's geometry; its look is in each theme), event-types.css (event types and their animations, in every theme), landing.css (the landing page, in every theme), fonts/, look-picker.css
```

## Roadmap

### Accounts: next steps

- **Daily reset per time zone:** `reset_daily_routines()` (pg_cron job
  `daily-reset`, paused) keeps each routine's owner but still uses IST
  (+5:30) for everyone.
- **Shared projects** would need membership tables and policies.

### Other ideas

- **History page count:** a read-only `daily_routine_history_days` view
  (one row per day with done/total) would let the History page show
  "Page 2 of 44" and a total day count without loading every row.
- **Completed dates for old tasks:** tasks completed before `completed_at`
  was added show "Completed" without a date.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run `npm test`, `npm run test:app` and `npm run lint`
5. Submit a pull request

## License

This project is licensed under the MIT License.
