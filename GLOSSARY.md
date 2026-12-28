# Glossary

The words the app and the code use, so they keep meaning one thing.

## What you plan

- **Task**: something to do once (`scheduled_tasks`). It can have a start, a due date, both or neither, and belong to a project.
- **Todo**: a task in a project, in the parts of the code about projects. Not the `todos` table: see Reminder.
- **Reminder**: a title and a note, without dates. Its table is called `todos`, from before tasks had projects.
- **Routine**: something for every day, with a time if you like (`daily_routines`). Its tick is cleared each day; what happened is kept in `daily_routine_history`, which is what **History** shows.
- **Event**: something that happens on a day, or over several (`events`). A **countdown** is an event that has started counting.
- **Note**: dated text on a task (`task_notes`) or an event (`event_notes`), or a titled page in a project (`project_notes`). A task's own text is its **description** (`note` in the database).
- **Starred**: a project on Today and in the sidebar. **Hidden**: a project left out everywhere.

## Days

The rules are in `src/lib/taskDates.js`.

- **Start** (`date`), **due** (`due_date`), **last day** (`end_date`): the due date, or the start of a one-day task.
- **Overdue** (or late): the due date has passed and it isn't done. Without a due date, the last day counts.
- **Upcoming**: after the day being shown. **Coming up**: the next 7 days, on Today.
- **Undated**: neither a start nor a due date. In a project, or under **No date** in Scheduled.
- **Left / done**: of everything a day holds (its tasks, overdue ones, routines), counted in `src/lib/day.js`.
- **Launched**: the status that means done. Ticking a task and giving it this status are the same thing.

## How it looks

- **Theme**: Planner, Glass, Focus, Stone, Relief, Clay, Brim, Cozy or Classic. **Kind**: a variant of one (Cozy's Tea, Brim's Bento). A **look** is what you can pick: a theme, or a kind of one.
- **Light / dark** is separate, and called `theme` in `src/lib/theme.js` and `data-theme`.
- **Accent**: your own colour for a look; it re-tints the whole look.
- **Arrangement**: where a theme puts the parts of Today (`src/ui/<theme>/Today.jsx`).
- **Level**: how much of the day is left, as Brim's flat fill.

## In the code

- **Loader**: `useLoader(load, key)`. The **key** names what's loaded; everything with the same key shares one **live copy** (`src/lib/live.js`).
- **Change**: a save that also updates what's on screen (`src/lib/changes.js`). **Tracked**: a save that can be undone.
- **Stand-in**: a pretend Supabase for tests and pictures (`scripts/stand-in`).
