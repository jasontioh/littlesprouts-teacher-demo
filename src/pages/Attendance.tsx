import { motion } from 'motion/react'
import { CalendarCheck2, Check, CheckCheck, Save, X } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { format, isToday } from 'date-fns'
import { Button } from '../components/ui/Button'
import { TextInput } from '../components/ui/Field'
import {
  Avatar,
  Badge,
  Panel,
  SegmentedControl,
} from '../components/ui/primitives'
import { fadeUp, staggerContainer } from '../lib/motion'
import { CLASS_THEMES } from '../lib/tones'
import { cn, parseDateKey, toDateKey } from '../lib/utils'
import { summarizeAttendance, useAppStore } from '../store/AppStore'
import { useTeacherClass } from '../store/ClassContext'
import { useToast } from '../store/ToastContext'

export function AttendancePage() {
  const { students, classes, attendance, setAttendanceStatus, ensureAttendance } = useAppStore()
  const { classId, setClassId } = useTeacherClass()
  const { toast } = useToast()
  const todayKey = toDateKey(new Date())
  const dateKey = todayKey

  useEffect(() => {
    ensureAttendance(dateKey, classId)
  }, [dateKey, classId, ensureAttendance])

  const cls = classes.find((c) => c.id === classId)!
  const classStudents = useMemo(
    () => students.filter((s) => s.classId === classId),
    [students, classId],
  )
  const record = attendance.find((r) => r.date === dateKey && r.classId === classId)
  const summary = summarizeAttendance(
    record,
    classStudents.map((s) => s.id),
  )
  const pendingCount = classStudents.filter((s) => !record?.statuses[s.id]).length

  const classOptions = classes.map((c) => ({
    value: c.id,
    label: `${c.emoji} ${c.name.replace(' Class', '')}`,
  }))

  const markAllPresent = () => {
    classStudents.forEach((s) => setAttendanceStatus(dateKey, classId, s.id, 'present'))
    toast({
      title: 'Everyone marked present!',
      description: `${classStudents.length} children in ${cls.name} are here today.`,
    })
  }

  const handleSave = () => {
    toast({
      title: 'Attendance saved!',
      description: `${cls.name} · ${format(parseDateKey(dateKey), 'd MMM yyyy')} — ${summary.present} present, ${summary.absent} absent.`,
    })
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="show"
      className="space-y-4 sm:space-y-5"
    >
      {/* Controls */}
      <motion.div variants={fadeUp}>
        <Panel className="p-4">
          <div className="flex flex-col gap-3.5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-wrap items-end gap-3">
              <TextInput
                label="Attendance date"
                type="date"
                value={dateKey}
                max={todayKey}
                readOnly
                containerClassName="w-[185px]"
              />
              <div className="mb-0.5 rounded-2xl bg-surface-2 px-3.5 py-2.5 text-xs font-semibold text-ink-2">
                <span className="font-bold text-ink">
                  {isToday(parseDateKey(dateKey)) ? 'Today' : format(parseDateKey(dateKey), 'EEEE')}
                </span>{' '}
                · {format(parseDateKey(dateKey), 'd MMMM yyyy')}
              </div>
            </div>
            <SegmentedControl
              options={classOptions}
              value={classId}
              onChange={setClassId}
              layoutId="attendance-class"
              size="sm"
            />
          </div>
        </Panel>
      </motion.div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Roster */}
        <motion.div variants={fadeUp} className="order-2 lg:order-1 lg:col-span-8">
          <Panel className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    'flex size-11 items-center justify-center rounded-2xl text-xl',
                    CLASS_THEMES[cls.theme].soft,
                  )}
                  aria-hidden="true"
                >
                  {cls.emoji}
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
                    Who&apos;s here today?
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-ink-3">
                    {cls.name} · {classStudents.length} children
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {pendingCount > 0 ? (
                  <Badge tone="warn">{pendingCount} not marked</Badge>
                ) : (
                  <Badge tone="brand">
                    <Check className="size-3.5" strokeWidth={3} /> All marked
                  </Badge>
                )}
                <Button variant="secondary" size="sm" onClick={markAllPresent}>
                  <CheckCheck className="size-4" />
                  Mark all present
                </Button>
              </div>
            </div>

            <div className="divide-y divide-line/70">
              {classStudents.map((student, idx) => {
                const status = record?.statuses[student.id]
                const absent = status === 'absent'
                return (
                  <motion.div
                    key={student.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(idx * 0.025, 0.25), duration: 0.28 }}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2/50 sm:px-5"
                  >
                    <Avatar name={student.fullName} tone={student.avatarTone} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">{student.fullName}</p>
                      <p className="text-xs font-semibold text-ink-3">
                        {student.age} yrs
                        {student.allergies ? ' · Allergy note' : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 rounded-2xl border border-line bg-surface-2 p-1">
                      <button
                        type="button"
                        onClick={() => setAttendanceStatus(dateKey, classId, student.id, 'present')}
                        aria-pressed={!absent}
                        className={cn(
                          'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-all duration-200 active:scale-95 sm:px-3.5',
                          !absent
                            ? 'bg-brand text-on-brand shadow-sm'
                            : 'text-ink-2 hover:bg-surface hover:text-ink',
                        )}
                      >
                        <Check className="size-3.5" strokeWidth={2.8} />
                        <span>Present</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAttendanceStatus(dateKey, classId, student.id, 'absent')}
                        aria-pressed={absent}
                        className={cn(
                          'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-all duration-200 active:scale-95 sm:px-3.5',
                          absent
                            ? 'border border-danger/30 bg-danger-soft text-danger shadow-sm'
                            : 'text-ink-2 hover:bg-surface hover:text-ink',
                        )}
                      >
                        <X className="size-3.5" strokeWidth={2.8} />
                        <span>Absent</span>
                      </button>
                    </div>
                  </motion.div>
                )
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface-2/50 px-4 py-4 sm:px-5">
              <p className="text-xs font-semibold text-ink-3">
                Families see attendance updates right away in the parent app.
              </p>
              <Button onClick={handleSave} className="w-full sm:w-auto">
                <Save className="size-4" />
                Save attendance
              </Button>
            </div>
          </Panel>
        </motion.div>

        {/* Summary */}
        <div className="order-1 space-y-5 lg:order-2 lg:col-span-4">
          <motion.div variants={fadeUp}>
            <Panel className="p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
                    Today&apos;s summary
                  </h2>
                  <p className="mt-0.5 text-sm text-ink-2">{cls.name}</p>
                </div>
                <span className="flex size-10 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
                  <CalendarCheck2 className="size-5" />
                </span>
              </div>
              <div className="mt-4 flex items-center gap-5">
                <div className="relative size-[116px] shrink-0">
                  <svg viewBox="0 0 120 120" className="size-full -rotate-90">
                    <circle cx="60" cy="60" r="50" fill="none" stroke="var(--color-surface-3)" strokeWidth="12" />
                    <motion.circle
                      cx="60"
                      cy="60"
                      r="50"
                      fill="none"
                      stroke="#3B9A72"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 50}
                      initial={{ strokeDashoffset: 2 * Math.PI * 50 }}
                      animate={{ strokeDashoffset: 2 * Math.PI * 50 * (1 - summary.rate / 100) }}
                      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-[1.6rem] font-semibold leading-none text-ink">
                      {summary.rate.toFixed(0)}%
                    </span>
                    <span className="mt-1 text-[10px] font-extrabold uppercase tracking-wide text-ink-3">
                      present
                    </span>
                  </div>
                </div>
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
                      <Check className="size-4" strokeWidth={2.8} />
                    </span>
                    <div>
                      <p className="text-lg font-extrabold leading-none text-ink">{summary.present}</p>
                      <p className="text-[11px] font-bold text-ink-3">Present</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-xl bg-danger-soft text-danger">
                      <X className="size-4" strokeWidth={2.8} />
                    </span>
                    <div>
                      <p className="text-lg font-extrabold leading-none text-ink">{summary.absent}</p>
                      <p className="text-[11px] font-bold text-ink-3">Absent</p>
                    </div>
                  </div>
                </div>
              </div>
              {summary.absent > 0 && (
                <div className="mt-4 rounded-2xl bg-sun-soft/70 p-3.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-ink-3">
                    Absent today
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {classStudents
                      .filter((s) => record?.statuses[s.id] === 'absent')
                      .map((s) => (
                        <span
                          key={s.id}
                          className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-xs font-bold text-ink shadow-sm"
                        >
                          <Avatar name={s.fullName} tone={s.avatarTone} size="xs" />
                          {s.fullName}
                        </span>
                      ))}
                  </div>
                </div>
              )}
            </Panel>
          </motion.div>

          <motion.div variants={fadeUp}>
            <div className="relative overflow-hidden rounded-3xl border border-line bg-[linear-gradient(130deg,var(--color-sun-soft),var(--color-surface)_65%,var(--color-brand-soft))] p-5 shadow-card">
              <SparkleTip />
              <p className="mt-2 text-sm leading-relaxed text-ink-2">
                Did you know? Marking attendance before 9:00 am helps the front office follow up on
                absences early — and parents get a sweet little &ldquo;Mia is here!&rdquo; notification.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  )
}

function SparkleTip() {
  return (
    <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand-ink">
      <span className="flex size-7 items-center justify-center rounded-xl bg-surface text-sm shadow-soft" aria-hidden="true">
        💡
      </span>
      Teacher tip
    </p>
  )
}
