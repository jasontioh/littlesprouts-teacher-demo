# Little Sprouts — Teacher Studio Design System

Part of the Little Sprouts demo suite (see `littlesprouts-admin-demo/DESIGN.md` for the full
token rationale). Same warm "sunlit storybook notebook" language, tuned for a teacher's
fast, touch-friendly classroom tool.

## Personality

- **Voice:** encouraging, practical, sunny. "Good afternoon, Ms. Hannah!", "One tap, done."
- **Surface:** Teacher Studio — a mobile app experience. On phones it runs full-screen; on
desktop/tablet it is framed inside a phone shell (dynamic island, status bar, forest bezel)
next to a branded showcase panel. No desktop sidebar: navigation is always the bottom tab bar
with an app-bar header.
- **Mascot:** Sprout in the Today hero; hand-drawn sun/cloud/sparkle doodles.

## Tokens (identical to the admin demo)

- Canvas `#F7F2E8` warm cream · Surface `#FFFDF8` · Ink `#22302A`
- Brand leaf `#2E7D5B` · Accent coral `#EE855C` · Sun `#F2B84B` · Sky `#7FB4DD` ·
  Berry `#D9738F` · Lavender `#9B8BDB` · Mint `#57B39C`
- Sidebar `#1E3B30` (deep forest) with cream active pill; full dark theme via
  `[data-theme="dark"]` in `src/index.css`.
- Radii: controls 12–16px, cards 24px (`rounded-3xl`), hero 30px, pills full.
- Type: Fraunces Variable (soft display) + Manrope Variable (UI).

## Teacher-specific patterns

- **Class context** (`TeacherClassProvider`): class picker pills persist across pages.
- **Quick actions:** four oversized icon tiles on Today (attendance, log, notice, plans).
- **Touch targets:** attendance toggles are 36px+ high segmented buttons; log activity
  picker is an icon grid instead of a dropdown; chips for multi-child selection.
- **Mini-stat cards:** compact 2×2 grid on mobile, 4-up on desktop with animated numbers.
- **Timeline:** time column + coloured activity icon + detail + student avatar stack.
- **Notices:** class-scoped drafts, one-tap "Send notification" with toast feedback.
- **Phone shell:** `AppShell` renders the phone frame + showcase panel; `Modal` is a bottom
  sheet with a grab handle; `Drawer` is a full-screen slide-over; overlays and toasts portal
  into `#app-layer` so they never leave the phone. All page layouts are single-column
  phone-native (no viewport breakpoints inside the app).

## Motion signature

Page fade/rise via `AnimatePresence`, staggered card entrances, count-up numbers, animated
summary ring and attendance bars, spring modal/drawer/toast transitions, active nav pills
using shared `layoutId` (`teacher-sidebar-active`, `teacher-bottom-active`). Reduced-motion
respected globally.

## Simplification pass (v2)

- Today: one-row 4-icon quick actions, compact 3-column stat strip, single next-lesson
  row, timeline; class roster preview and big stat cards removed (roster lives in My
  Class, care notes appear only when relevant).
- Attendance: editable date (past dates supported), slimmer summary card, removed
  decorative tip card, compact Present/Absent pills.
- Daily Logs: single-line scrollable activity chips, one-row count + range control,
  tap-to-open detail sheet with Edit/Delete, photo thumbnails, optional photo upload.
- Class: slim gradient header + progress bar, one-line allergy reminder, lighter roster
  rows with status dot and allergy icon instead of stacked badges.
- Lessons: compact chip + button toolbar, edit/delete in plan sheet, optional fields
  in create/edit sheet.
- Notices: compact toolbar, single-column cards, simplified footers.
- Profile: compact hero, 3-column stat strip, merged appearance + notifications card.
