# Todo App

A comprehensive task management application built with React, Vite, and Supabase. This app helps you organize your daily routines, schedule tasks, manage reminders, and track your productivity.

## Features

- **Dashboard**: a greeting with your name and a quote of the day from your own list (pencil button; kept in this browser), and today's progress at a glance (routines, scheduled tasks, open reminders, the next 7 days), with tick-off and a quick-add for reminders
- **Daily**: recurring routines with start/end times, notes and a "for tomorrow" note; ticks reset each day
- **Scheduled**: tasks for one day or a date range; a task shows on every day it covers. Browse day by day and see what's upcoming
- **Projects**: folders of todos (on wide screens the page fills the window: the project list and the notes / new-todo column stay put while the todos scroll; filter todos by All / Uncompleted / Completed and by tag) with descriptions, optional todo dates (or ranges) and due dates. Star a project to pin it to the top of the list and to the dashboard. Dated project todos show in Today and Scheduled with a project tag
- **Reminders**: undated to-dos, with completed ones tucked away
- **Events**: count down to the days that matter. Each event has a name, description, date (and optional time) and a "Countdown starts" choice: now, tomorrow or a custom date. The Events page lists ongoing countdowns (live days/hours/minutes/seconds with a progress bar), upcoming events whose countdown hasn't started yet, and event history. Events have dated notes, like project todos. Running countdowns also show on the dashboard
- **History**: how each day's routines went, with completion stats
- **Search**: one box for projects, project todos, scheduled tasks, reminders, routines, events and notes (including event notes) (press `/` or Ctrl/⌘+K). Hidden projects and their todos and notes are left out. A result opens the item where it lives
- **Rich text editor**: descriptions and notes are edited as formatted text with a toolbar (undo/redo, bold, italic, strikethrough, code, link, heading, bulleted/numbered lists, checklists, quotes, code blocks). The </> button switches to raw Markdown
- **Undo / redo**: every saved change (ticks, edits, adds, deletes, hiding/starring, reordering, pins) can be undone with the header buttons or Ctrl/⌘+Z, and redone with Ctrl/⌘+Shift+Z or Ctrl+Y. Deleting shows a toast with an Undo button; undoing a delete brings back its notes and todos too. In a text field these keys undo typing instead. The history lasts until the page is reloaded
- **Hidden projects**: a hidden project's todos are left out of the dashboard, its counts, Scheduled, Upcoming, search and tags (they still show inside the project)
- **Markdown**: titles, descriptions and notes support Markdown (bold, italics, links, lists, task lists, code, tables). Raw HTML is never rendered. `- [ ]` checkboxes can be ticked straight from the view. Shortcuts in any text field: Ctrl/⌘+B bold, +I italic, +E code, +K link, +Shift+X strikethrough, +Enter save; Enter continues a list
- **Responsive**: header navigation on desktop, bottom tab bar on phones
- **Light and dark theme**: the sun/moon button in the header; the choice is remembered

## Tech Stack

- **Frontend**: React 19 with Vite, no UI or routing libraries (hash-based routing)
- **Backend**: Supabase (PostgreSQL)
- **Styling**: one CSS file with design tokens (`src/styles/app.css`)

## Setup

Create `.env.local` with your Supabase project's URL and anon key:

```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
```

Then `npm install` and `npm run dev`. Database changes are in `supabase/migrations/`.

## Project Structure

```
src/
├── App.jsx              # Picks the page from the URL hash (#/daily, …)
├── layouts/AppShell.jsx # Header with logo + navigation, phone tab bar
├── pages/               # Dashboard, Daily, Scheduled, Projects, Reminders, Events, History
├── ui/                  # Shared pieces: TaskItem, Checkbox, Icon, Toaster, …
├── hooks/               # useLoader (data loading), useRoute (hash routing)
├── lib/
│   ├── api.js           # Every Supabase query
│   ├── date.js          # Local-time date helpers
│   ├── events.js        # Event timing: countdowns, ongoing / upcoming / past
│   ├── undo.js          # Undo / redo of saved changes
│   ├── errors.js        # Error logging and toasts
│   └── supabase.js      # Supabase client
└── styles/app.css       # Theme and layout
```

## Roadmap

### Security: lock down the database (do this first)

Every table (`daily_routines`, `daily_routine_history`, `scheduled_tasks`,
`projects`, `todos`, `task_notes`, `events`, `event_notes`) has row-level security switched off, and
the anon key is public in the built JavaScript (normal for Supabase). Anyone
with the site URL can read, change or delete all data, including truncating
tables. This is worth fixing even while the app has a single user.

### Multi-user support (per-user data)

Most of the work is in the database; the app code changes very little.

1. **Sign-in with Supabase Auth.** Enable a login method (email and password,
   magic link or Google) and add the Vercel domain to the allowed redirect URLs.
2. **Owner column.** Add `user_id uuid not null default auth.uid()
   references auth.users on delete cascade` to all 6 tables. New rows get the
   signed-in user automatically. Assign existing rows to the first account
   once it has signed up (a one-time update).
3. **Row-level security.** Enable RLS on every table with a policy allowing
   reads and writes only where `user_id = auth.uid()`. Revoke the anon
   role's write, delete and truncate grants so a logged-out visitor sees nothing.
4. **App changes.** A login screen when there is no session, sign-out in the
   header, and handling for expired sessions. Queries stay the same: the
   database fills in `user_id` and filters every read.
5. **Daily reset job.** `reset_daily_routines()` (pg_cron job `daily-reset`,
   currently paused) must copy `user_id` into history. It also hard-codes
   IST (+5:30), so users in other time zones need their own reset time.
6. **Email.** Supabase's built-in email sends only a few messages an hour.
   Connect a custom SMTP provider before opening sign-up to the public.

**Rollout order** (so the live site never shows empty): add the columns and
login → sign up and claim existing data → enable RLS together with the
deploy that adds the login screen.

**Decisions needed first:**
- Login method: email and password, magic link, or Google
- Open sign-up, or invite-only
- Personal data only, or shared projects later (sharing needs extra
  membership tables and policies, so decide before building)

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
4. Run tests and linting
5. Submit a pull request

## License

This project is licensed under the MIT License.
