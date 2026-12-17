import { motion } from 'motion/react'
import {
  Check,
  LogOut,
  Mail,
  Moon,
  Phone,
  RefreshCw,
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
import { fadeUp, springSoft, staggerContainer } from '../lib/motion'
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
  const todayKey = new Date().toISOString().slice(0, 10)
  const record = attendance.find((r) => r.date === todayKey && r.classId === cls.id)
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
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-4">
      {/* Compact profile hero */}
      <motion.section
        variants={fadeUp}
        className="relative overflow-hidden rounded-[28px] border border-line bg-[linear-gradient(120deg,var(--color-sun-soft),var(--color-surface)_55%,var(--color-brand-soft))] p-4 shadow-card"
      >
        <div className="paper-dots pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative flex items-center gap-3.5">
          <Avatar
            name={teacher.name}
            tone={teacher.avatarTone}
            size="xl"
            className="shadow-soft ring-4 ring-surface"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-3">
              Teacher profile
            </p>
            <h1 className="mt-0.5 font-display text-[1.55rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
              {teacher.name}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Badge tone="neutral">{teacher.role}</Badge>
              <ClassChip classRoom={cls} />
              <Badge tone="brand">
                <Check className="size-3" strokeWidth={3} /> Connected
              </Badge>
            </div>
          </div>
        </div>
        <div className="relative mt-3 flex flex-col gap-1.5 border-t border-line/80 pt-3 text-xs font-semibold text-ink-2">
          <span className="inline-flex items-center gap-2">
            <Mail className="size-3.5 shrink-0 text-ink-3" /> {teacher.email}
          </span>
          <span className="inline-flex items-center gap-2">
            <Phone className="size-3.5 shrink-0 text-ink-3" /> {teacher.phone} · {cls.room.split(' · ')[0]}
          </span>
        </div>
      </motion.section>

      {/* Compact stats strip */}
      <motion.div variants={fadeUp}>
        <Panel className="grid grid-cols-3 divide-x divide-line p-3.5">
          <div className="px-2 text-center">
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-ink-3">
              Little sprouts
            </p>
            <p className="mt-1 font-display text-[1.55rem] font-semibold leading-none text-ink">
              <AnimatedNumber value={kids.length} />
            </p>
          </div>
          <div className="px-2 text-center">
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-ink-3">
              Logs today
            </p>
            <p className="mt-1 font-display text-[1.55rem] font-semibold leading-none text-ink">
              <AnimatedNumber value={classLogsToday.length} />
            </p>
          </div>
          <div className="px-2 text-center">
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-ink-3">
              Attendance
            </p>
            <p className="mt-1 font-display text-[1.55rem] font-semibold leading-none text-ink">
              <AnimatedNumber value={summary.rate} suffix="%" />
            </p>
          </div>
        </Panel>
      </motion.div>

      {/* Preferences: appearance + notifications in one calm card */}
      <motion.div variants={fadeUp}>
        <Panel className="divide-y divide-line p-4">
          <div className="flex items-center justify-between gap-3 pb-3.5">
            <div>
              <h2 className="font-display text-[1.05rem] font-semibold leading-tight text-ink">
                Appearance
              </h2>
              <p className="text-[11px] font-semibold text-ink-3">Cosy for your classroom</p>
            </div>
            <div className="flex items-center gap-1 rounded-2xl border border-line bg-surface-2 p-1">
              {(['light', 'dark'] as const).map((mode) => {
                const active = theme === mode
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      if (!active) toggleTheme()
                    }}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold transition',
                      active
                        ? 'bg-surface text-ink shadow-sm'
                        : 'text-ink-3 hover:text-ink',
                    )}
                  >
                    {mode === 'light' ? (
                      <Sun className="size-3.5" />
                    ) : (
                      <Moon className="size-3.5" />
                    )}
                    {mode === 'light' ? 'Light' : 'Dark'}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="pt-3.5">
            <h2 className="font-display text-[1.05rem] font-semibold leading-tight text-ink">
              Notifications
            </h2>
            <p className="mb-1 text-[11px] font-semibold text-ink-3">
              Gentle nudges, only when they help
            </p>
            <div className="divide-y divide-line/70">
              {(
                [
                  ['dailySummary', 'Daily summary', 'Class wrap-up at 5:00 pm'],
                  ['parentReplies', 'Parent replies', 'When a family responds'],
                  ['healthAlerts', 'Health alerts', 'Check-up reminders'],
                ] as const
              ).map(([key, label, hint]) => (
                <div key={key} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p className="text-[13px] font-bold text-ink">{label}</p>
                    <p className="text-[11px] font-semibold text-ink-3">{hint}</p>
                  </div>
                  <Toggle
                    checked={prefs[key]}
                    onChange={(v) => setPrefs({ ...prefs, [key]: v })}
                    label={label}
                  />
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </motion.div>

      {/* Demo controls */}
      <motion.div variants={fadeUp}>
        <Panel className="space-y-3 p-4">
          <div>
            <h2 className="font-display text-[1.05rem] font-semibold leading-tight text-ink">
              Demo controls
            </h2>
            <p className="mt-0.5 text-[11px] font-semibold text-ink-3">
              Everything resets fresh when you reload the demo.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" className="flex-1" onClick={() => window.location.reload()}>
              <RefreshCw className="size-3.5" />
              Reset demo
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="flex-1"
              onClick={() =>
                toast({
                  title: "You're staying signed in!",
                  description: 'This is a demo — no real session to end.',
                  tone: 'info',
                })
              }
            >
              <LogOut className="size-3.5" />
              Sign out
            </Button>
          </div>
        </Panel>
      </motion.div>
    </motion.div>
  )
}
