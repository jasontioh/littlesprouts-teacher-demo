import { motion } from 'motion/react'
import { Check, CheckCheck, Save, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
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
  const [dateKey, setDateKey] = useState(todayKey)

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
  const selectedDate = parseDateKey(dateKey)

  const classOptions = classes.map((c) => ({
    value: c.id,
    label: `${c.emoji} ${c.name === 'Little Explorers' ? 'Explorers' : c.name.replace(' Class', '')}`,
  }))

  const markAllPresent = () => {
    classStudents.forEach((s) => setAttendanceStatus(dateKey, classId, s.id, 'present'))
    toast({
      title: 'Everyone marked present!',
      description: `${classStudents.length} children in ${cls.name} are here.`,
    })
  }

  const handleSave = () => {
    toast({
      title: 'Attendance saved!',
      description: `${cls.name} · ${format(selectedDate, 'd MMM yyyy')} — ${summary.present} present, ${summary.absent} absent.`,
    })
  }

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-4">
      {/* Compact controls */}
      <motion.div variants={fadeUp}>
        <Panel className="space-y-3 p-4">
          <div className="flex items-end gap-3">
            <TextInput
              label="Date"
              type="date"
              value={dateKey}
              max={todayKey}
              onChange={(e) => e.target.value && setDateKey(e.target.value)}
              containerClassName="w-[160px]"
            />
            <div className="flex h-11 flex-1 items-center rounded-2xl bg-surface-2 px-3 text-xs font-bold text-ink-2">
              {isToday(selectedDate) ? 'Today' : format(selectedDate, 'EEE, d MMM')}
              {!isToday(selectedDate) && (
                <button
                  type="button"
                  onClick={() => setDateKey(todayKey)}
                  className="ml-auto cursor-pointer text-[11px] font-extrabold text-brand-ink underline decoration-brand/30 underline-offset-2"
                >
                  Today
                </button>
              )}
            </div>
          </div>
          <SegmentedControl
            options={classOptions}
            value={classId}
            onChange={setClassId}
            layoutId="attendance-class"
            size="sm"
          />
        </Panel>
      </motion.div>

      {/* Summary first on phone */}
      <motion.div variants={fadeUp}>
        <Panel className="p-4">
          <div className="flex items-center gap-4">
            <div className="relative size-[92px] shrink-0">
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
                <span className="font-display text-[1.35rem] font-semibold leading-none text-ink">
                  {summary.rate.toFixed(0)}%
                </span>
                <span className="text-[9px] font-extrabold uppercase tracking-wide text-ink-3">
                  present
                </span>
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-ink-3">
                {isToday(selectedDate) ? "Today's summary" : format(selectedDate, 'EEEE, d MMM')}
              </p>
              <h2 className="mt-0.5 font-display text-xl font-semibold leading-tight tracking-[-0.01em] text-ink">
                {cls.name}
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-extrabold text-brand-ink">
                  <Check className="size-3" strokeWidth={3} /> {summary.present} present
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-soft px-2.5 py-1 text-[11px] font-extrabold text-danger">
                  <X className="size-3" strokeWidth={3} /> {summary.absent} absent
                </span>
              </div>
              {summary.absent > 0 && (
                <p className="mt-2 text-[11px] font-semibold text-ink-3">
                  Away:{' '}
                  {classStudents
                    .filter((s) => record?.statuses[s.id] === 'absent')
                    .map((s) => s.fullName)
                    .join(', ')}
                </p>
              )}
            </div>
          </div>
        </Panel>
      </motion.div>

      {/* Roster */}
      <motion.div variants={fadeUp}>
        <Panel className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  'flex size-9 items-center justify-center rounded-xl text-lg',
                  CLASS_THEMES[cls.theme].soft,
                )}
                aria-hidden="true"
              >
                {cls.emoji}
              </span>
              <div>
                <h2 className="font-display text-[1.05rem] font-semibold leading-tight text-ink">
                  Who&apos;s here?
                </h2>
                <p className="text-[11px] font-semibold text-ink-3">
                  {classStudents.length} children
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {pendingCount > 0 ? (
                <Badge tone="warn">{pendingCount} left</Badge>
              ) : (
                <Badge tone="brand">
                  <Check className="size-3" strokeWidth={3} /> All marked
                </Badge>
              )}
              <Button variant="secondary" size="sm" onClick={markAllPresent}>
                <CheckCheck className="size-3.5" />
                All present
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
                  transition={{ delay: Math.min(idx * 0.025, 0.22), duration: 0.28 }}
                  className="flex items-center gap-2.5 px-4 py-2.5"
                >
                  <Avatar name={student.fullName} tone={student.avatarTone} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold text-ink">{student.fullName}</p>
                    <p className="text-[11px] font-semibold text-ink-3">
                      {student.age} yrs{student.allergies ? ' · allergy note' : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5 rounded-2xl border border-line bg-surface-2 p-1">
                    <button
                      type="button"
                      onClick={() => setAttendanceStatus(dateKey, classId, student.id, 'present')}
                      aria-pressed={!absent}
                      className={cn(
                        'inline-flex h-8 cursor-pointer items-center gap-1 rounded-[10px] px-2.5 text-[11.5px] font-bold transition-all duration-200 active:scale-95',
                        !absent
                          ? 'bg-brand text-on-brand shadow-sm'
                          : 'text-ink-2 hover:bg-surface hover:text-ink',
                      )}
                    >
                      <Check className="size-3.5" strokeWidth={2.8} />
                      Present
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttendanceStatus(dateKey, classId, student.id, 'absent')}
                      aria-pressed={absent}
                      className={cn(
                        'inline-flex h-8 cursor-pointer items-center gap-1 rounded-[10px] px-2.5 text-[11.5px] font-bold transition-all duration-200 active:scale-95',
                        absent
                          ? 'border border-danger/30 bg-danger-soft text-danger shadow-sm'
                          : 'text-ink-2 hover:bg-surface hover:text-ink',
                      )}
                    >
                      <X className="size-3.5" strokeWidth={2.8} />
                      Absent
                    </button>
                  </div>
                </motion.div>
              )
            })}
          </div>

          <div className="border-t border-line bg-surface-2/50 px-4 py-3.5">
            <Button onClick={handleSave} className="w-full">
              <Save className="size-4" />
              Save attendance
            </Button>
          </div>
        </Panel>
      </motion.div>
    </motion.div>
  )
}
