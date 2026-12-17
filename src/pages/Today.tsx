import { motion } from 'motion/react'
import {
  BookOpenCheck,
  CalendarCheck2,
  CalendarDays,
  ChevronRight,
  HeartPulse,
  Megaphone,
  NotebookPen,
} from 'lucide-react'
import { isToday } from 'date-fns'
import { useNavigate } from 'react-router-dom'
import { SparkleDoodle, SunDoodle } from '../components/decor/Doodles'
import {
  AnimatedNumber,
  Badge,
  Panel,
  SegmentedControl,
} from '../components/ui/primitives'
import { ACTIVITY_META } from '../data/meta'
import { describeLog, logTitle } from '../lib/logs'
import { fadeUp, staggerContainer } from '../lib/motion'
import {
  cn,
  firstName,
  formatLongDate,
  formatTime,
  greetingFor,
  pluralize,
  relativeDayLabel,
  parseDateKey,
  toDateKey,
} from '../lib/utils'
import { summarizeAttendance, useAppStore } from '../store/AppStore'
import { useTeacherClass } from '../store/ClassContext'

export function TodayPage() {
  const { classes, teachers, students, logs, attendance, lessonPlans } = useAppStore()
  const { classId, setClassId } = useTeacherClass()
  const navigate = useNavigate()
  const now = new Date()
  const todayKey = toDateKey(now)

  const cls = classes.find((c) => c.id === classId)!
  const teacher = teachers.find((t) => t.id === cls.teacherId)!
  const kids = students.filter((s) => s.classId === classId)
  const kidIds = new Set(kids.map((k) => k.id))

  const todayRecord = attendance.find((r) => r.date === todayKey && r.classId === classId)
  const summary = summarizeAttendance(todayRecord, kids.map((k) => k.id))

  const classLogs = logs.filter((l) => l.studentIds.some((id) => kidIds.has(id)))
  const logsToday = classLogs.filter((l) => isToday(new Date(l.loggedAt)))
  const healthChecks = logsToday.filter(
    (l) => l.activity === 'temperature' || l.activity === 'health',
  )

  const plansForClass = lessonPlans
    .filter((p) => p.classIds.includes(classId))
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
  const upcomingPlans = plansForClass.filter((p) => p.date >= todayKey)
  const nextPlan = upcomingPlans.find((p) => p.date === todayKey) ?? upcomingPlans[0]

  const allergyKids = kids.filter((k) => k.allergies)
  const studentName = (id: string) => students.find((s) => s.id === id)?.fullName ?? 'Child'
  const recentLogs = logsToday.slice(0, 4)

  const classOptions = classes.map((c) => ({
    value: c.id,
    label: `${c.emoji} ${c.name === 'Little Explorers' ? 'Explorers' : c.name.replace(' Class', '')}`,
  }))

  const quickActions = [
    {
      label: 'Attendance',
      icon: CalendarCheck2,
      tile: 'bg-brand-soft text-brand-ink',
      to: '/attendance',
    },
    {
      label: 'New log',
      icon: NotebookPen,
      tile: 'bg-sun/25 text-ink',
      to: '/logs?new=1',
    },
    {
      label: 'Send notice',
      icon: Megaphone,
      tile: 'bg-accent-soft text-ink',
      to: '/notices?new=1',
    },
    {
      label: 'Lesson plans',
      icon: BookOpenCheck,
      tile: 'bg-sky/25 text-ink',
      to: '/lessons',
    },
  ]

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-4">
      {/* Compact greeting hero */}
      <motion.section
        variants={fadeUp}
        className="relative overflow-hidden rounded-[28px] border border-line bg-[linear-gradient(115deg,var(--color-sun-soft)_0%,var(--color-surface)_48%,var(--color-brand-soft)_100%)] p-5 shadow-card"
      >
        <div className="paper-dots pointer-events-none absolute inset-0 opacity-40" />
        <SunDoodle className="pointer-events-none absolute right-4 top-4 size-10 text-sun/80 animate-spin-slow" />
        <SparkleDoodle className="pointer-events-none absolute bottom-4 right-7 size-3.5 rotate-12 text-accent/70 animate-breathe" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/85 px-3 py-1.5 text-[11.5px] font-bold text-ink-2 shadow-sm backdrop-blur">
            <CalendarDays className="size-3.5 text-brand" />
            {formatLongDate(now)}
          </span>
          <h1 className="mt-3 max-w-[16rem] font-display text-[1.8rem] font-semibold leading-[1.05] tracking-[-0.025em] text-ink">
            {greetingFor(now)}, Ms. {firstName(teacher.name)}!{' '}
            <span aria-hidden="true">{greetingFor(now).includes('morning') ? '☀️' : '🌱'}</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">
            {cls.name} · {summary.present} of {kids.length} here today · {logsToday.length}{' '}
            {pluralize(logsToday.length, 'log')} shared
          </p>
        </div>
      </motion.section>

      {/* Class picker */}
      <motion.div variants={fadeUp}>
        <SegmentedControl
          options={classOptions}
          value={classId}
          onChange={setClassId}
          layoutId="teacher-class-picker"
          size="sm"
        />
      </motion.div>

      {/* Quick actions — single slim row */}
      <motion.div variants={fadeUp}>
        <Panel className="grid grid-cols-4 gap-1 p-2">
          {quickActions.map((action) => (
            <motion.button
              key={action.label}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => navigate(action.to)}
              className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center transition-colors hover:bg-surface-2"
            >
              <span
                className={cn(
                  'flex size-11 items-center justify-center rounded-2xl',
                  action.tile,
                )}
              >
                <action.icon className="size-[19px]" strokeWidth={2.2} />
              </span>
              <span className="text-[11px] font-extrabold leading-tight text-ink">
                {action.label}
              </span>
            </motion.button>
          ))}
        </Panel>
      </motion.div>

      {/* Compact stats strip */}
      <motion.div variants={fadeUp}>
        <Panel className="grid grid-cols-3 divide-x divide-line p-3.5">
          <div className="px-2 text-center">
            <p className="text-[10.5px] font-extrabold uppercase tracking-wide text-ink-3">
              Attendance
            </p>
            <p className="mt-1 font-display text-[1.55rem] font-semibold leading-none text-ink">
              <AnimatedNumber value={summary.rate} decimals={0} suffix="%" />
            </p>
            <p className="mt-1 text-[10.5px] font-semibold text-ink-3">
              {summary.present}/{kids.length} here
            </p>
          </div>
          <div className="px-2 text-center">
            <p className="text-[10.5px] font-extrabold uppercase tracking-wide text-ink-3">
              Logs today
            </p>
            <p className="mt-1 font-display text-[1.55rem] font-semibold leading-none text-ink">
              <AnimatedNumber value={logsToday.length} />
            </p>
            <p className="mt-1 text-[10.5px] font-semibold text-ink-3">shared with families</p>
          </div>
          <div className="px-2 text-center">
            <p className="text-[10.5px] font-extrabold uppercase tracking-wide text-ink-3">
              Plans ahead
            </p>
            <p className="mt-1 font-display text-[1.55rem] font-semibold leading-none text-ink">
              <AnimatedNumber value={upcomingPlans.length} />
            </p>
            <p className="mt-1 text-[10.5px] font-semibold text-ink-3">on the planner</p>
          </div>
        </Panel>
      </motion.div>

      {/* Next lesson — slim row */}
      <motion.div variants={fadeUp}>
        <button
          type="button"
          onClick={() => navigate('/lessons')}
          className="flex w-full cursor-pointer items-center gap-3 rounded-3xl border border-line bg-surface p-3.5 text-left shadow-card transition active:scale-[0.99]"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-ink">
            <BookOpenCheck className="size-[18px]" strokeWidth={2.2} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-ink-3">
              {nextPlan
                ? `${relativeDayLabel(parseDateKey(nextPlan.date))} · ${nextPlan.activityOfLesson ? 'Next lesson' : 'Lesson'}`
                : 'Lesson planner'}
            </span>
            <span className="mt-0.5 block truncate text-[13.5px] font-extrabold text-ink">
              {nextPlan ? nextPlan.subject : 'Plan your first lesson'}
            </span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-ink-3" />
        </button>
      </motion.div>

      {/* Today's timeline */}
      <motion.div variants={fadeUp}>
        <Panel className="p-4">
          <div className="mb-1 flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">
              Today&apos;s timeline
            </h2>
            <button
              type="button"
              onClick={() => navigate('/logs')}
              className="inline-flex cursor-pointer items-center gap-0.5 rounded-lg px-1.5 py-1 text-xs font-extrabold text-brand-ink transition hover:bg-brand-soft"
            >
              View all
              <ChevronRight className="size-3.5" />
            </button>
          </div>
          {recentLogs.length === 0 ? (
            <p className="py-3 text-sm text-ink-2">
              No logs yet today — tap <span className="font-bold text-ink">New log</span> to share
              the first moment.
            </p>
          ) : (
            <div className="divide-y divide-line/70">
              {recentLogs.map((log) => {
                const meta = ACTIVITY_META[log.activity]
                const Icon = meta.icon
                const names = log.studentIds.filter((id) => kidIds.has(id)).map(studentName)
                return (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() => navigate('/logs')}
                    className="flex w-full cursor-pointer items-center gap-3 py-2.5 text-left first:pt-2 last:pb-0"
                  >
                    <span
                      className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-2xl',
                        meta.bubble,
                      )}
                    >
                      <Icon className="size-4" strokeWidth={2.2} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold text-ink">
                        {logTitle(log)}
                        <span className="font-semibold text-ink-2"> · {describeLog(log)}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-[11.5px] font-semibold text-ink-3">
                        {names.length <= 2
                          ? names.join(', ')
                          : `${names.slice(0, 2).join(', ')} +${names.length - 2}`}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11.5px] font-extrabold text-ink-2">
                      {formatTime(new Date(log.loggedAt))}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </Panel>
      </motion.div>

      {/* Care note — only appears when there is something worth flagging */}
      {(healthChecks.length > 0 || allergyKids.length > 0) && (
        <motion.div variants={fadeUp}>
          <Panel className="space-y-2 p-4">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-xl bg-berry/20 text-ink">
                <HeartPulse className="size-4" />
              </span>
              <h2 className="font-display text-[1.05rem] font-semibold text-ink">Care note</h2>
              <Badge tone="berry" className="ml-auto">
                {healthChecks.length + allergyKids.length} to know
              </Badge>
            </div>
            {healthChecks.map((log) => (
              <p key={log.id} className="text-xs leading-relaxed text-ink-2">
                <span className="font-bold text-ink">
                  {log.studentIds.map(studentName).join(', ')}
                </span>{' '}
                — {describeLog(log)}
                {log.medicine ? ` · ${log.medicine}` : ''}
              </p>
            ))}
            {allergyKids.length > 0 && (
              <p className="text-xs leading-relaxed text-ink-2">
                <span className="font-bold text-ink">Allergy reminders</span> —{' '}
                {allergyKids.map((k) => `${k.fullName} (${k.allergies?.toLowerCase()})`).join(' · ')}
              </p>
            )}
          </Panel>
        </motion.div>
      )}
    </motion.div>
  )
}
