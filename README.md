# Todo App

A comprehensive task management application built with React, Vite, and Supabase. This app helps you organize your daily routines, schedule tasks, manage reminders, and track your productivity.

## Features

- **Dashboard**: today's progress at a glance (routines, scheduled tasks, open reminders, the next 7 days), with tick-off and a quick-add for reminders
- **Daily**: recurring routines with start/end times, notes and a "for tomorrow" note; ticks reset each day
- **Scheduled**: tasks for one day or a date range; a task shows on every day it covers. Browse day by day and see what's upcoming
- **Projects**: folders of todos with descriptions, optional todo dates (or ranges) and due dates. Star a project to pin it to the top of the list and to the dashboard. Dated project todos show in Today and Scheduled with a project tag
- **Reminders**: undated to-dos, with completed ones tucked away
- **History**: how each day's routines went, with completion stats
- **Responsive**: header navigation on desktop, bottom tab bar on phones; dark theme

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
├── pages/               # Dashboard, Daily, Scheduled, Projects, Reminders, History
├── ui/                  # Shared pieces: TaskItem, Checkbox, Icon, Toaster, …
├── hooks/               # useLoader (data loading), useRoute (hash routing)
├── lib/
│   ├── api.js           # Every Supabase query
│   ├── date.js          # Local-time date helpers
│   ├── errors.js        # Error logging and toasts
│   └── supabase.js      # Supabase client
└── styles/app.css       # Theme and layout
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

This project is licensed under the MIT License.
