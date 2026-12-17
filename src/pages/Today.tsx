import { motion } from 'motion/react'
import {
  ArrowRight,
  BookOpenCheck,
  CalendarCheck2,
  CalendarDays,
  ChevronRight,
  HeartPulse,
  Megaphone,
  NotebookPen,
  Sparkles,
} from 'lucide-react'
import { isToday } from 'date-fns'
import { useNavigate } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import {
  CloudDoodle,
  SparkleDoodle,
  SunDoodle,
} from '../components/decor/Doodles'
import { SproutBuddy } from '../components/decor/Logo'
import { ClassChip } from '../components/ui/ClassChip'
import {
  AnimatedNumber,
  Avatar,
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
  formatLessonTime,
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

function MiniStat({
  label,
  value,
  suffix = '',
  decimals = 0,
  icon: Icon,
  tile,
  helper,
}: {
  label: string
  value: number
  suffix?: string
  decimals?: number
  icon: LucideIcon
  tile: string
  helper: string
}) {
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      className="rounded-3xl border border-line bg-surface p-4 shadow-card sm:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="pt-0.5 text-[12.5px] font-bold text-ink-2">{label}</p>
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-2xl', tile)}>
          <Icon className="size-[18px]" strokeWidth={2.2} />
        </span>
      </div>
      <p className="mt-1.5 font-display text-[2.1rem] font-semibold leading-none tracking-[-0.02em] text-ink">
        <AnimatedNumber value={value} decimals={decimals} suffix={suffix} />
      </p>
      <p className="mt-2 text-[11.5px] font-semibold text-ink-3">{helper}</p>
    </motion.div>
  )
}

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
  const todayPlans = plansForClass.filter((p) => p.date === todayKey)
  const nextPlan = todayPlans[0] ?? plansForClass.find((p) => p.date > todayKey)

  const allergyKids = kids.filter((k) => k.allergies)
  const studentName = (id: string) => students.find((s) => s.id === id)?.fullName ?? 'Child'
  const recentLogs = logsToday.slice(0, 4)

  const classOptions = classes.map((c) => ({
    value: c.id,
    label: `${c.emoji} ${c.name.replace(' Class', '')}`,
  }))

  const quickActions: Array<{
    label: string
    hint: string
    icon: LucideIcon
    tile: string
    to: string
  }> = [
    {
      label: 'Take attendance',
      hint: `${kids.length} children`,
      icon: CalendarCheck2,
      tile: 'bg-brand-soft text-brand-ink',
      to: '/attendance',
    },
    {
      label: 'New daily log',
      hint: 'Meals, naps & more',
      icon: NotebookPen,
      tile: 'bg-sun/25 text-ink',
      to: '/logs?new=1',
    },
    {
      label: 'Send a notice',
      hint: 'To families',
      icon: Megaphone,
      tile: 'bg-accent-soft text-ink',
      to: '/notices?new=1',
    },
    {
      label: 'Lesson plans',
      hint: 'This week',
      icon: BookOpenCheck,
      tile: 'bg-sky/25 text-ink',
      to: '/lessons',
    },
  ]

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="show"
      className="space-y-5"
    >
      {/* Greeting hero */}
      <motion.section
        variants={fadeUp}
        className="relative overflow-hidden rounded-[30px] border border-line bg-[linear-gradient(115deg,var(--color-sun-soft)_0%,var(--color-surface)_48%,var(--color-brand-soft)_100%)] p-5 shadow-card sm:p-8"
      >
        <div className="paper-dots pointer-events-none absolute inset-0 opacity-40" />
        <SunDoodle className="pointer-events-none absolute right-[32%] top-5 hidden size-14 text-sun/80 animate-spin-slow lg:block" />
        <CloudDoodle className="pointer-events-none absolute left-[50%] top-7 hidden w-16 text-surface/90 animate-float lg:block" />
        <SparkleDoodle className="pointer-events-none absolute bottom-5 left-[46%] hidden size-4 rotate-12 text-accent/70 animate-breathe lg:block" />

        <div className="relative flex items-center justify-between gap-4">
          <div className="min-w-0 max-w-lg">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/85 px-3 py-1.5 text-xs font-bold text-ink-2 shadow-sm backdrop-blur">
              <CalendarDays className="size-3.5 text-brand" />
              {formatLongDate(now)}
            </span>
            <h1 className="mt-3 font-display text-[1.9rem] font-semibold leading-[1.05] tracking-[-0.025em] text-ink sm:text-[2.4rem]">
              {greetingFor(now)}, Ms. {firstName(teacher.name)}!{' '}
              <span aria-hidden="true">{greetingFor(now).includes('morning') ? '☀️' : '🌱'}</span>
            </h1>
            <p className="mt-2.5 max-w-md text-sm leading-relaxed text-ink-2">
              {cls.name} has {kids.length} little sprouts today —{' '}
              <strong className="font-bold text-ink">
                {summary.present} present
              </strong>{' '}
              and {logsToday.length} {pluralize(logsToday.length, 'log')} already recorded.
            </p>
          </div>
          <div className="relative hidden shrink-0 items-center justify-center sm:flex">
            <SproutBuddy className="w-28 animate-float lg:w-36" />
            <div className="absolute -left-6 top-0 -rotate-6 rounded-2xl border border-line bg-surface px-2.5 py-1 text-[11px] font-extrabold text-ink shadow-soft">
              {kids.length} little sprouts
            </div>
          </div>
        </div>
      </motion.section>

      {/* Class picker */}
      <motion.div variants={fadeUp} className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          options={classOptions}
          value={classId}
          onChange={setClassId}
          layoutId="teacher-class-picker"
          size="sm"
        />
        <span className="hidden items-center gap-2 text-xs font-bold text-ink-3 md:flex">
          <span className="size-1.5 rounded-full bg-brand" />
          {cls.room}
        </span>
      </motion.div>

      {/* Mini stats */}
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <MiniStat
          label="Attendance today"
          value={summary.rate}
          decimals={1}
          suffix="%"
          icon={CalendarCheck2}
          tile="bg-brand-soft text-brand-ink"
          helper={`${summary.present} present · ${summary.absent} absent`}
        />
        <MiniStat
          label="Logs today"
          value={logsToday.length}
          icon={NotebookPen}
          tile="bg-sky/25 text-ink"
          helper="Shared with families"
        />
        <MiniStat
          label="Health checks"
          value={healthChecks.length}
          icon={HeartPulse}
          tile="bg-berry/20 text-ink"
          helper={
            healthChecks.length > 0
              ? 'Temperature & wellbeing'
              : 'All good so far today'
          }
        />
        <MiniStat
          label="Lessons ahead"
          value={plansForClass.filter((p) => p.date >= todayKey).length}
          icon={BookOpenCheck}
          tile="bg-accent-soft text-ink"
          helper={
            nextPlan
              ? `Next: ${nextPlan.subject.split(':')[0]}`
              : 'Nothing planned yet'
          }
        />
      </div>

      {/* Quick actions */}
      <motion.div variants={fadeUp}>
        <Panel className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">
              Quick actions
            </h2>
            <span className="text-xs font-bold text-ink-3">One tap, done</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {quickActions.map((action) => (
              <motion.button
                key={action.label}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                onClick={() => navigate(action.to)}
                className="group flex cursor-pointer flex-col items-start gap-2.5 rounded-2xl border border-line bg-surface-2/50 p-3.5 text-left transition-colors hover:bg-surface-2"
              >
                <span
                  className={cn(
                    'flex size-11 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105',
                    action.tile,
                  )}
                >
                  <action.icon className="size-5" strokeWidth={2.2} />
                </span>
                <span>
                  <span className="block text-[13.5px] font-extrabold leading-tight text-ink">
                    {action.label}
                  </span>
                  <span className="mt-0.5 block text-[11.5px] font-semibold text-ink-3">
                    {action.hint}
                  </span>
                </span>
              </motion.button>
            ))}
          </div>
        </Panel>
      </motion.div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left column */}
        <div className="space-y-5 lg:col-span-7">
          {nextPlan && (
            <motion.div variants={fadeUp}>
              <Panel className="p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">
                    {todayPlans.length > 0 ? "Today's lesson plan" : 'Next lesson plan'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate('/lessons')}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-1.5 py-1 text-xs font-extrabold text-brand-ink transition hover:bg-brand-soft"
                  >
                    All plans
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap items-start gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-ink">
                    <BookOpenCheck className="size-5" strokeWidth={2.2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-[1.15rem] font-semibold leading-tight text-ink">
                        {nextPlan.subject}
                      </h3>
                      <Badge tone="neutral">
                        {relativeDayLabel(parseDateKey(nextPlan.date))} ·{' '}
                        {formatLessonTime(nextPlan.time)}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
                      {nextPlan.activityOfLesson ?? 'A lovely activity is planned for the class.'}
                    </p>
                    {nextPlan.materials && (
                      <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-ink-3">
                        <span className="font-extrabold text-ink-2">Materials:</span>{' '}
                        {nextPlan.materials}
                      </p>
                    )}
                  </div>
                </div>
              </Panel>
            </motion.div>
          )}

          <motion.div variants={fadeUp}>
            <Panel className="p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">
                    Today&apos;s timeline
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-ink-3">
                    Latest moments from {cls.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/logs')}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-1.5 py-1 text-xs font-extrabold text-brand-ink transition hover:bg-brand-soft"
                >
                  View all
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
              <div className="divide-y divide-line/70">
                {recentLogs.map((log) => {
                  const meta = ACTIVITY_META[log.activity]
                  const Icon = meta.icon
                  const names = log.studentIds
                    .filter((id) => kidIds.has(id))
                    .map(studentName)
                  return (
                    <div key={log.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-0">
                      <span
                        className={cn(
                          'flex size-10 shrink-0 items-center justify-center rounded-2xl',
                          meta.bubble,
                        )}
                      >
                        <Icon className="size-[18px]" strokeWidth={2.2} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-ink">
                          {logTitle(log)}
                          <span className="font-semibold text-ink-2"> · {describeLog(log)}</span>
                        </p>
                        <p className="mt-0.5 truncate text-xs text-ink-3">
                          {names.length <= 2 ? names.join(', ') : `${names.slice(0, 2).join(', ')} +${names.length - 2}`}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-extrabold text-ink-2">
                        {formatTime(new Date(log.loggedAt))}
                      </span>
                    </div>
                  )
                })}
              </div>
            </Panel>
          </motion.div>
        </div>

        {/* Right column */}
        <div className="space-y-5 lg:col-span-5">
          <motion.div variants={fadeUp}>
            <Panel className="p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">
                    Our class
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-ink-3">
                    Tap a child to see their profile
                  </p>
                </div>
                <ClassChip classRoom={cls} />
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {kids.slice(0, 6).map((kid) => {
                  const st = todayRecord?.statuses[kid.id]
                  return (
                    <button
                      key={kid.id}
                      type="button"
                      onClick={() => navigate(`/class?student=${kid.id}`)}
                      className="flex cursor-pointer items-center gap-2.5 rounded-2xl p-2 text-left transition hover:bg-surface-2"
                    >
                      <Avatar name={kid.fullName} tone={kid.avatarTone} size="sm" />
                      <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">
                        {kid.fullName}
                      </span>
                      <span
                        className={cn(
                          'size-2 shrink-0 rounded-full',
                          st === 'absent' ? 'bg-accent' : 'bg-brand',
                        )}
                        title={st === 'absent' ? 'Absent' : 'Present'}
                      />
                    </button>
                  )
                })}
              </div>
              <button
                type="button"
                onClick={() => navigate('/class')}
                className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-surface-2 py-2.5 text-xs font-extrabold text-ink-2 transition hover:bg-surface-3 hover:text-ink"
              >
                View full roster
                <ArrowRight className="size-3.5" />
              </button>
            </Panel>
          </motion.div>

          <motion.div variants={fadeUp}>
            <Panel className="p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">
                  Care reminders
                </h2>
                <span className="flex size-9 items-center justify-center rounded-xl bg-berry/20 text-ink">
                  <Sparkles className="size-4" />
                </span>
              </div>
              {healthChecks.length === 0 && allergyKids.length === 0 ? (
                <p className="text-sm text-ink-2">Everyone is healthy and comfy today! 🌿</p>
              ) : (
                <div className="space-y-2.5">
                  {healthChecks.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-2.5 rounded-2xl bg-surface-2/60 p-3"
                    >
                      <span className={cn('mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-xl', ACTIVITY_META[log.activity].bubble)}>
                        {log.activity === 'temperature' ? (
                          <span className="text-[10px] font-extrabold">°C</span>
                        ) : (
                          <HeartPulse className="size-3.5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-ink">
                          {log.studentIds.map(studentName).join(', ')}
                        </p>
                        <p className="text-xs font-semibold text-ink-3">
                          {describeLog(log)}
                          {log.medicine ? ` · ${log.medicine}` : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                  {allergyKids.length > 0 && (
                    <div className="rounded-2xl bg-sun-soft/70 p-3">
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-ink-3">
                        Allergy reminders
                      </p>
                      <ul className="mt-1.5 space-y-1">
                        {allergyKids.map((k) => (
                          <li key={k.id} className="text-xs font-semibold text-ink-2">
                            <span className="font-bold text-ink">{k.fullName}</span> — {k.allergies}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </Panel>
          </motion.div>
        </div>
      </div>
    </motion.div>
  )
}
