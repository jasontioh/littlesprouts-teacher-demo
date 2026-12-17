# Little Sprouts — Teacher Studio Demo

A warm, modern classroom companion for kindergarten teachers — part of the generic
"Little Sprouts Kindergarten" demo suite.

**Live demo:** https://jasontioh.github.io/littlesprouts-teacher-demo/

Presented as a **mobile app experience**: on desktop it shows inside a phone frame with a
branded showcase panel; on phones it runs full-screen. Navigation is a bottom tab bar, forms
open as bottom sheets, and toasts/drawers stay inside the phone. Full of smooth motion and
built around the daily rhythms of a teacher.

![Today preview](docs/screenshots/today.png)

## What's inside

- **Today** — greeting hero with mascot, class switcher (4 demo classes), live mini-stats
  (attendance, logs today, health checks, lessons ahead), one-tap quick actions, today's
  lesson plan, today's log timeline, class roster preview & care reminders (health checks,
  allergy notes).
- **Attendance** — class picker, **past or today's dates**, present/absent toggles,
  "All present", animated summary ring, absent-today chips, save flow with toast.
- **Daily Logs** — compact scrollable activity chips, Today/7 days/All ranges, grouped
  timeline, **tap any log for detail / edit / delete**, **photo attachments** (upload up to
  3 in the form or view seeded photos), and a touch-friendly **New log** bottom sheet with
  an activity icon picker and dynamic fields.
- **My Class** — slim class header, one-line allergy note, clean roster list, and a child
  detail sheet (attendance, address, pick-up plates, guardians, recent moments).
- **Lesson Plans** — upcoming/past/all views, detail sheet with **edit & delete**, and a
  create/edit sheet with optional activity idea and materials.
- **Notices** — class & per-child notices scoped to the teacher's class, draft → send
  notification flow, compose bottom sheet.
- **Calmer layout** — Today leads with greeting, one-row quick actions, a compact 3-stat
  strip, next lesson and timeline; secondary details (care notes, class roster) only show
  when useful or live on their own tab.
- **Profile** — teacher card, stats, light/dark appearance picker, notification toggles,
  demo reset.
- **Language:** shared classroom state across pages (switch class once — attendance, logs,
  class, lessons and notices follow), light × dark themes, `prefers-reduced-motion` support.

## Tech Stack

Vite 8 · React 19 · TypeScript 7 · Tailwind CSS v4 · Motion · React Router 7 · Lucide ·
Fraunces & Manrope variable fonts. No backend — all demo data is generated in memory and
resets on reload.

## Getting Started

Live site: https://jasontioh.github.io/littlesprouts-teacher-demo/ (auto-deploys from `main` via GitHub Actions).

Requires Node 22+ (`nodejs 22.23.5` pinned in `.tool-versions`).

```bash
npm install
npm run dev        # http://localhost:5174
npm run build      # type-check + production build to dist/
npm run preview    # serve dist/ at http://localhost:4174
```

## Demo flows to try

1. Switch class to **Bluebird** on Today — then visit Attendance or Logs to see the class follow.
2. **New log → Learning → Select all → Save** — the entry appears at the top of Today.
3. **Attendance → Mark all present → toggle one Absent → Save attendance**.
4. **Notices → Send notification** on the Library Day draft.
5. Open a child from **My Class** to view guardians and recent moments.

## Structure

```
src/
  components/layout/   AppShell, Sidebar, Topbar, BottomNav, nav
  components/ui/       Button, Field, Overlays, primitives, ClassChip
  components/decor/    Sprout logo & mascot, doodles
  data/                types, activity metadata, seed data
  lib/                 utils, tones, motion presets, log helpers
  pages/               Today, Attendance, Logs, Class, Lessons, Notices, Profile
  store/               AppStore, ClassContext, ThemeContext, ToastContext
```

Design tokens & rationale live in [`DESIGN.md`](DESIGN.md). All names, contacts and records
are fictional.
