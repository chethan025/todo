# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People who plan their own work and life in one place: a solo maker or developer juggling projects with dev-style stages (Planning → Building → Testing → Launched), daily routines, dated tasks, undated reminders, countdowns to dates that matter, and loose notes. Today it is invite-only and used by its owner and a few invited people; it is meant to grow to many users, so it must read as a product, not a personal script. Each person sees only their own data.

## Product Purpose

One personal planner that replaces a stack of apps: Today, routines, a calendar of dated tasks, project folders with List / Board / Notes views, reminders, event countdowns, notes and a weekly history. Success is opening it every morning, seeing what matters today at a glance, and capturing anything in a keystroke.

## Positioning

A todo list that knows the shape of a maker's week: dev-stage statuses on every project task (with Completed vs Launched), live to-the-second countdowns, routines that reset daily with a "for tomorrow" note, and undo for every saved change. Neighbouring apps split these across a todo app, a calendar, a habit tracker and a notes app.

## Operating Context

Used daily on desktop (keyboard-first: N, J/K, X, /, Ctrl/⌘+K, undo/redo) and on phones (bottom tab bar, round + button). Opened in the morning to plan, revisited through the day to tick things off. Light and dark themes both in daily use, following the device by default.

## Capabilities and Constraints

- Pages: Dashboard (Today), Daily, Scheduled, Projects (List / Board / Notes), Reminders, Events, Notes, History, Search, Profile; signed-out Landing page with Request an invitation, sign-in and password flows.
- Eleven task statuses, each with its own colour, checked for contrast in both themes.
- Rich text (TipTap) and Markdown in descriptions and notes; long text folds with Show all.
- React 19 + Vite, no UI or routing library, one CSS file of design tokens per theme (`src/styles/planner.css`, `src/styles/classic.css`), Supabase backend with row-level security.
- Every feature and behaviour stays as is in a redesign; the look changes, not what the app does.

## Brand Commitments

- Name and mark: `#todo` and the existing logo (`src/ui/Logo.jsx`, `public/todo.png`) stay.
- Typeface: Poppins stays.

## Evidence on Hand

No testimonials, user counts or press. Do not invent them on the landing page.

## Product Principles

1. Today first: what needs doing now is always one glance away.
2. Capture in a keystroke, edit in place; never a detour through a settings-heavy form.
3. Everything is reversible: undo beats confirmation dialogs.
4. One system everywhere: the same row, form and dialog on every page.
5. Calm by default, colour only where it carries meaning (status, overdue, starred).

## Accessibility & Inclusion

Visible focus rings, full keyboard operation, text and status colours meeting WCAG AA contrast in both themes, respects device light/dark setting.
