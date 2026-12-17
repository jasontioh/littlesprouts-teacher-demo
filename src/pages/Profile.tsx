import { motion } from 'motion/react'
import {
  Bell,
  CalendarCheck2,
  Check,
  LogOut,
  Mail,
  Moon,
  NotebookPen,
  Phone,
  RefreshCw,
  Sparkles,
  Sun,
} from 'lucide-react'
import { useState } from 'react'
import { isToday } from 'date-fns'
import { Button } from '../components/ui/Button'
import { ClassChip } from '../components/ui/ClassChip'
import {
  AnimatedNumber,
  Avatar,
  Badge,
  Panel,
} from '../components/ui/primitives'
import { fadeUp, staggerContainer, springSoft } from '../lib/motion'
import { cn } from '../lib/utils'
import { summarizeAttendance, useAppStore } from '../store/AppStore'
import { useTheme } from '../store/ThemeContext'
import { useToast } from '../store/ToastContext'

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors duration-200',
        checked ? 'bg-brand' : 'border border-line bg-surface-3',
      )}
    >
      <motion.span
        layout
        transition={springSoft}
        className={cn(
          'absolute top-1 size-5 rounded-full bg-surface shadow-sm',
          checked ? 'right-1' : 'left-1',
        )}
      />
    </button>
  )
}

export function ProfilePage() {
  const { teachers, classes, students, logs, attendance } = useAppStore()
  const { theme, toggleTheme } = useTheme()
  const { toast } = useToast()

  const teacher = teachers.find((t) => t.id === 't1')!
  const cls = classes.find((c) => c.id === 'c1')!
  const kids = students.filter((s) => s.classId === cls.id)
  const todayKey = new Date()
  const record = attendance.find(
    (r) => r.date === todayKey.toISOString().slice(0, 10) && r.classId === cls.id,
  )
  const summary = summarizeAttendance(
    record,
    kids.map((k) => k.id),
  )
  const classLogsToday = logs.filter(
    (l) =>
      isToday(new Date(l.loggedAt)) && l.studentIds.some((id) => kids.some((k) => k.id === id)),
  )

  const [prefs, setPrefs] = useState({
    dailySummary: true,
    parentReplies: true,
    healthAlerts: true,
  })

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="mx-auto max-w-3xl space-y-5">
      {/* Profile hero */}
      <motion.section
        variants={fadeUp}
        className="relative overflow-hidden rounded-[30px] border border-line bg-[linear-gradient(120deg,var(--color-sun-soft),var(--color-surface)_55%,var(--color-brand-soft))] p-5 shadow-card sm:p-7"
      >
        <div className="paper-dots pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar
            name={teacher.name}
            tone={teacher.avatarTone}
            size="2xl"
            className="shadow-soft ring-4 ring-surface"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-3">
              Teacher profile
            </p>
            <h1 className="mt-0.5 font-display text-[1.9rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
              {teacher.name}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{teacher.role}</Badge>
              <ClassChip classRoom={cls} />
              <Badge tone="brand">
                <Check className="size-3.5" strokeWidth={3} /> App connected
              </Badge>
            </div>
          </div>
        </div>
        <div className="relative mt-5 flex flex-col gap-2 border-t border-line/80 pt-4 text-sm font-semibold text-ink-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
          <span className="inline-flex items-center gap-2">
            <Mail className="size-4 text-ink-3" /> {teacher.email}
          </span>
          <span className="inline-flex items-center gap-2">
            <Phone className="size-4 text-ink-3" /> {teacher.phone}
          </span>
          <span className="inline-flex items-center gap-2">
            <Sparkles className="size-4 text-ink-3" /> {cls.room}
          </span>
        </div>
      </motion.section>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          {
            label: 'Little sprouts',
            value: kids.length,
            icon: Sparkles,
            tile: 'bg-sun/25 text-ink',
          },
          {
            label: 'Logs today',
            value: classLogsToday.length,
            icon: NotebookPen,
            tile: 'bg-sky/25 text-ink',
          },
          {
            label: 'Attendance',
            value: summary.rate,
            suffix: '%',
            icon: CalendarCheck2,
            tile: 'bg-brand-soft text-brand-ink',
          },
        ].map((stat) => (
          <motion.div
            key={stat.label}
            variants={fadeUp}
            className="rounded-3xl border border-line bg-surface p-4 shadow-card"
          >
            <span className={cn('flex size-9 items-center justify-center rounded-xl', stat.tile)}>
              <stat.icon className="size-4" strokeWidth={2.2} />
            </span>
            <p className="mt-2.5 font-display text-[1.8rem] font-semibold leading-none tracking-[-0.02em] text-ink">
              <AnimatedNumber value={stat.value} suffix={stat.suffix ?? ''} />
            </p>
            <p className="mt-1.5 text-[11.5px] font-bold text-ink-3">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Appearance */}
      <motion.div variants={fadeUp}>
        <Panel className="p-5">
          <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
            Appearance
          </h2>
          <p className="mt-0.5 text-sm text-ink-2">Pick whichever feels cosier for your classroom.</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {(['light', 'dark'] as const).map((mode) => {
              const active = theme === mode
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    if (theme !== mode) toggleTheme()
                  }}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition active:scale-[0.98]',
                    active
                      ? 'border-brand bg-brand-soft/60'
                      : 'border-line bg-surface-2/50 hover:border-line-strong',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-10 items-center justify-center rounded-xl',
                      mode === 'light' ? 'bg-sun-soft text-ink' : 'bg-sidebar text-sun',
                    )}
                  >
                    {mode === 'light' ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
                  </span>
                  <span>
                    <span className="block text-sm font-extrabold text-ink">
                      {mode === 'light' ? 'Morning cream' : 'Forest evening'}
                    </span>
                    <span className="block text-[11.5px] font-semibold text-ink-3">
                      {mode === 'light' ? 'Light theme' : 'Dark theme'}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </Panel>
      </motion.div>

      {/* Notifications */}
      <motion.div variants={fadeUp}>
        <Panel className="p-5">
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-accent-soft text-ink">
              <Bell className="size-4" />
            </span>
            <div>
              <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
                Notifications
              </h2>
              <p className="text-sm text-ink-2">Gentle nudges, only when they help.</p>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            {(
              [
                ['dailySummary', 'Daily summary', 'A wrap-up of your class at 5:00 pm'],
                ['parentReplies', 'Parent replies', 'When a family responds to a notice'],
                ['healthAlerts', 'Health alerts', 'Temperature or wellbeing check reminders'],
              ] as const
            ).map(([key, label, hint]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2/50 p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-ink">{label}</p>
                  <p className="text-xs font-semibold text-ink-3">{hint}</p>
                </div>
                <Toggle
                  checked={prefs[key]}
                  onChange={(v) => setPrefs({ ...prefs, [key]: v })}
                  label={label}
                />
              </div>
            ))}
          </div>
        </Panel>
      </motion.div>

      {/* Demo controls */}
      <motion.div variants={fadeUp}>
        <Panel className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">Demo controls</h2>
            <p className="mt-0.5 text-sm text-ink-2">
              Everything resets fresh when you reload the demo.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" onClick={() => window.location.reload()}>
              <RefreshCw className="size-4" />
              Reset demo
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                toast({
                  title: "You're staying signed in!",
                  description: 'This is a demo — no real session to end.',
                  tone: 'info',
                })
              }
            >
              <LogOut className="size-4" />
              Sign out
            </Button>
          </div>
        </Panel>
      </motion.div>
    </motion.div>
  )
}
