import {
  BookOpenCheck,
  CalendarCheck2,
  CircleUserRound,
  GraduationCap,
  Megaphone,
  NotebookPen,
  Sun,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  shortLabel?: string
  icon: LucideIcon
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Today', icon: Sun, end: true },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck2 },
  { to: '/logs', label: 'Daily Logs', shortLabel: 'Logs', icon: NotebookPen },
  { to: '/class', label: 'My Class', shortLabel: 'Class', icon: GraduationCap },
  { to: '/lessons', label: 'Lesson Plans', icon: BookOpenCheck },
  { to: '/notices', label: 'Notices', icon: Megaphone },
  { to: '/profile', label: 'Profile', icon: CircleUserRound },
]

/** Tab order for the mobile bottom bar (5 primary destinations). */
export const BOTTOM_NAV_PATHS = ['/', '/attendance', '/logs', '/class', '/notices']

export const BOTTOM_NAV = BOTTOM_NAV_PATHS.map(
  (path) => NAV_ITEMS.find((n) => n.to === path)!,
)
