import { AnimatePresence, motion } from 'motion/react'
import { Bell, CalendarDays, Moon, Sun } from 'lucide-react'
import { format } from 'date-fns'
import { Link, useLocation } from 'react-router-dom'
import { useTheme } from '../../store/ThemeContext'
import { useToast } from '../../store/ToastContext'
import { SproutMark } from '../decor/Logo'
import { IconButton } from '../ui/Button'
import { Avatar } from '../ui/primitives'
import { NAV_ITEMS } from './nav'

export function Topbar() {
  const { pathname } = useLocation()
  const { theme, toggleTheme } = useTheme()
  const { toast } = useToast()

  const current =
    NAV_ITEMS.find(
      (item) =>
        pathname === item.to || (item.to !== '/' && pathname.startsWith(`${item.to}/`)),
    ) ?? NAV_ITEMS[0]

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-canvas/85 backdrop-blur-xl">
      <div className="flex h-[68px] items-center gap-2.5 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex min-w-0 flex-1 items-center gap-2.5 lg:pointer-events-none">
          <SproutMark className="size-9 lg:hidden" />
          <div className="min-w-0">
            <p className="hidden text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-3 md:block">
              Little Sprouts · Sunflower Class
            </p>
            <p className="truncate font-display text-[1.25rem] font-semibold leading-tight tracking-[-0.01em] text-ink">
              {current.label}
            </p>
          </div>
        </Link>

        <div className="hidden h-10 items-center gap-2 rounded-2xl border border-line bg-surface px-3.5 text-[13px] font-bold text-ink-2 shadow-sm sm:flex">
          <CalendarDays className="size-4 text-brand" />
          {format(new Date(), 'EEE, d MMM')}
        </div>

        <IconButton
          label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          variant="secondary"
          onClick={toggleTheme}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={theme}
              initial={{ opacity: 0, rotate: -70, scale: 0.6 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 70, scale: 0.6 }}
              transition={{ duration: 0.2 }}
              className="flex"
            >
              {theme === 'light' ? (
                <Moon className="size-4.5" />
              ) : (
                <Sun className="size-4.5 text-sun" />
              )}
            </motion.span>
          </AnimatePresence>
        </IconButton>

        <IconButton
          label="Notifications"
          variant="secondary"
          onClick={() =>
            toast({
              title: 'All caught up!',
              description: 'No new reminders for you right now.',
              tone: 'info',
            })
          }
        >
          <Bell className="size-4.5" />
          <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-accent ring-2 ring-surface" />
        </IconButton>

        <Link
          to="/profile"
          aria-label="Open your profile"
          className="ml-0.5 flex items-center gap-2.5 rounded-2xl border border-line bg-surface py-1.5 pl-1.5 pr-1.5 shadow-sm transition hover:border-line-strong sm:pr-3"
        >
          <Avatar name="Hannah Lim" tone="butter" size="sm" />
          <div className="hidden leading-tight md:block">
            <p className="text-[13px] font-bold text-ink">Ms. Hannah</p>
            <p className="text-[11px] font-semibold text-ink-3">Sunflower Class</p>
          </div>
        </Link>
      </div>
    </header>
  )
}
