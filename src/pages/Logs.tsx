import { motion } from 'motion/react'
import { CalendarRange, Check, FilterX, Plus, SearchX } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { differenceInCalendarDays, isToday } from 'date-fns'
import { useSearchParams } from 'react-router-dom'
import { ACTIVITY_META, ACTIVITY_ORDER } from '../data/meta'
import type { ActivityType, DailyLog } from '../data/types'
import { Button } from '../components/ui/Button'
import { ClassChip } from '../components/ui/ClassChip'
import { SelectInput, TextArea, TextInput } from '../components/ui/Field'
import { Modal } from '../components/ui/Overlays'
import {
  AvatarStack,
  Badge,
  EmptyState,
  Panel,
  SegmentedControl,
} from '../components/ui/primitives'
import { describeLog, logDetailLines, logTitle } from '../lib/logs'
import { fadeUp, staggerContainer } from '../lib/motion'
import {
  cn,
  formatDayLabel,
  formatShortDate,
  formatTime,
  parseDateKey,
  pluralize,
  toDateKey,
} from '../lib/utils'
import { useAppStore } from '../store/AppStore'
import { useTeacherClass } from '../store/ClassContext'
import { useToast } from '../store/ToastContext'

type RangeFilter = 'today' | '7d' | 'all'

const QUICK_LABELS: Record<ActivityType, string> = {
  meal: 'Meal',
  nap: 'Nap',
  diaper: 'Diaper',
  bath: 'Bath',
  temperature: 'Temp °C',
  health: 'Health',
  activity: 'Learning',
}

interface LogFormState {
  activity: ActivityType
  studentIds: string[]
  teacherId: string
  mealType: string
  sleepStart: string
  sleepEnd: string
  temperature: string
  healthy: string
  symptoms: string
  medicine: string
  category: 'learning' | 'activity' | 'other'
  note: string
}

const defaultForm = (teacherId = 't1'): LogFormState => ({
  activity: 'meal',
  studentIds: [],
  teacherId,
  mealType: '',
  sleepStart: '13:00',
  sleepEnd: '14:40',
  temperature: '36.8',
  healthy: 'yes',
  symptoms: '',
  medicine: '',
  category: 'learning',
  note: '',
})

export function LogsPage() {
  const { logs, students, classes, teachers, addLog } = useAppStore()
  const { classId } = useTeacherClass()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const cls = classes.find((c) => c.id === classId)!
  const classStudents = students.filter((s) => s.classId === classId)
  const classStudentIds = useMemo(
    () => new Set(classStudents.map((s) => s.id)),
    [classStudents],
  )

  const [range, setRange] = useState<RangeFilter>('7d')
  const [activityFilter, setActivityFilter] = useState<'all' | ActivityType>('all')

  const [logOpen, setLogOpen] = useState(false)
  const [form, setForm] = useState<LogFormState>(() => defaultForm(cls.teacherId))
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setLogOpen(true)
      setForm(defaultForm(cls.teacherId))
      const next = new URLSearchParams(searchParams)
      next.delete('new')
      setSearchParams(next, { replace: true })
    }
    // Deep-link handled once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filteredLogs = useMemo(() => {
    const now = new Date()
    return logs.filter((log) => {
      if (!log.studentIds.some((id) => classStudentIds.has(id))) return false
      if (activityFilter !== 'all' && log.activity !== activityFilter) return false
      const d = new Date(log.loggedAt)
      if (range === 'today' && !isToday(d)) return false
      if (range === '7d' && differenceInCalendarDays(now, d) >= 7) return false
      return true
    })
  }, [logs, classStudentIds, activityFilter, range])

  const groups = useMemo(() => {
    const map = new Map<string, DailyLog[]>()
    filteredLogs.forEach((log) => {
      const key = toDateKey(new Date(log.loggedAt))
      const list = map.get(key)
      if (list) list.push(log)
      else map.set(key, [log])
    })
    return Array.from(map.entries())
  }, [filteredLogs])

  const teacherName = (id: string) => teachers.find((t) => t.id === id)?.name ?? 'Teacher'

  const openNewLog = () => {
    setForm(defaultForm(cls.teacherId))
    setFormError('')
    setLogOpen(true)
  }

  const toggleStudent = (id: string) => {
    setForm((f) => ({
      ...f,
      studentIds: f.studentIds.includes(id)
        ? f.studentIds.filter((s) => s !== id)
        : [...f.studentIds, id],
    }))
    if (formError) setFormError('')
  }

  const submitLog = () => {
    if (form.studentIds.length === 0) {
      setFormError('Pick at least one child for this log.')
      return
    }
    const input: Parameters<typeof addLog>[0] = {
      activity: form.activity,
      studentIds: form.studentIds,
      teacherId: form.teacherId || cls.teacherId,
      note: form.note.trim() || undefined,
    }
    if (form.activity === 'meal') input.mealType = form.mealType.trim() || 'Meal'
    if (form.activity === 'nap') {
      input.sleepStart = combineToday(form.sleepStart)
      input.sleepEnd = combineToday(form.sleepEnd)
    }
    if (form.activity === 'temperature') input.temperature = Number(form.temperature) || 36.8
    if (form.activity === 'health') {
      input.healthy = form.healthy === 'yes'
      input.symptoms = form.symptoms.trim() || undefined
      input.medicine = form.medicine.trim() || undefined
    }
    if (form.activity === 'activity') {
      input.category = form.category
      input.note = form.note.trim() || (form.category === 'activity' ? 'Outdoor play' : 'Learning activity')
    }
    addLog(input)
    toast({
      title: `${logTitle({ id: '', loggedAt: '', teacherId: '', studentIds: [], activity: form.activity, category: form.category })} logged!`,
      description: `${form.studentIds.length} ${pluralize(form.studentIds.length, 'child', 'children')} added — families can see it now.`,
    })
    setLogOpen(false)
  }

  const activeFilterCount = (activityFilter !== 'all' ? 1 : 0) + (range !== '7d' ? 1 : 0)

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="show"
      className="space-y-4 sm:space-y-5"
    >
      {/* Filters + action */}
      <motion.div variants={fadeUp}>
        <Panel className="p-4">
          <div className="flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
                  {cls.name} journal
                </h2>
                <ClassChip classRoom={cls} />
              </div>
              <Button onClick={openNewLog} className="w-full sm:w-auto">
                <Plus className="size-4.5" strokeWidth={2.6} />
                New log
              </Button>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setActivityFilter('all')}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition',
                    activityFilter === 'all'
                      ? 'border-brand bg-brand text-on-brand'
                      : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink',
                  )}
                >
                  All activities
                </button>
                {ACTIVITY_ORDER.map((a) => {
                  const meta = ACTIVITY_META[a]
                  const Icon = meta.icon
                  const active = activityFilter === a
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setActivityFilter(active ? 'all' : a)}
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition',
                        active
                          ? 'border-brand bg-brand text-on-brand'
                          : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink',
                      )}
                    >
                      <Icon className="size-3.5" strokeWidth={2.4} />
                      {QUICK_LABELS[a]}
                    </button>
                  )
                })}
              </div>
              <SegmentedControl<RangeFilter>
                layoutId="logs-range"
                value={range}
                onChange={setRange}
                size="sm"
                options={[
                  { value: 'today', label: 'Today' },
                  { value: '7d', label: '7 days' },
                  { value: 'all', label: 'All' },
                ]}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <p className="flex items-center gap-2 text-xs font-bold text-ink-2">
                <CalendarRange className="size-4 text-brand" />
                Showing {filteredLogs.length} {pluralize(filteredLogs.length, 'log')}
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10.5px] font-extrabold text-brand-ink">
                    {activeFilterCount} active {pluralize(activeFilterCount, 'filter')}
                  </span>
                )}
              </p>
              {activeFilterCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setActivityFilter('all')
                    setRange('7d')
                  }}
                >
                  <FilterX className="size-4" />
                  Reset
                </Button>
              )}
            </div>
          </div>
        </Panel>
      </motion.div>

      {groups.length === 0 ? (
        <motion.div variants={fadeUp}>
          <EmptyState
            icon={SearchX}
            title="No logs here yet"
            description="Try another activity filter or add a fresh log for your class."
            action={
              <Button onClick={openNewLog}>
                <Plus className="size-4" /> New log
              </Button>
            }
          />
        </motion.div>
      ) : (
        groups.map(([dateKey, dayLogs]) => {
          const date = parseDateKey(dateKey)
          return (
            <motion.div key={dateKey} variants={fadeUp}>
              <div className="mb-2.5 flex items-center justify-between gap-3 px-1">
                <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">
                  {formatDayLabel(date)}
                  <span className="ml-2 text-xs font-bold text-ink-3">
                    {dayLogs.length} {pluralize(dayLogs.length, 'log')}
                  </span>
                </h2>
                <span className="text-xs font-bold text-ink-3">{formatShortDate(date)}</span>
              </div>
              <Panel className="divide-y divide-line/70 overflow-hidden">
                {dayLogs.map((log, idx) => {
                  const meta = ACTIVITY_META[log.activity]
                  const Icon = meta.icon
                  const kids = log.studentIds
                    .filter((id) => classStudentIds.has(id))
                    .map((id) => students.find((s) => s.id === id))
                    .filter(Boolean)
                    .map((s) => ({ name: s!.fullName, tone: s!.avatarTone }))
                  const details = logDetailLines(log)
                  return (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.03, 0.22), duration: 0.28 }}
                      className="flex flex-col gap-2.5 px-4 py-3.5 transition-colors hover:bg-surface-2/50 sm:flex-row sm:items-start sm:gap-4 sm:px-5"
                    >
                      <div className="flex items-center justify-between gap-2 sm:w-16 sm:flex-col sm:items-start">
                        <span className="text-sm font-extrabold text-ink">
                          {formatTime(new Date(log.loggedAt))}
                        </span>
                        <span
                          className={cn(
                            'flex size-10 shrink-0 items-center justify-center rounded-2xl',
                            meta.bubble,
                          )}
                        >
                          <Icon className="size-[18px]" strokeWidth={2.2} />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="text-sm font-bold text-ink">{logTitle(log)}</p>
                          <span className="text-ink-3">·</span>
                          <p className="text-sm font-semibold text-ink-2">{describeLog(log)}</p>
                        </div>
                        {details.length > 1 && (
                          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
                            {details.slice(1).map((d) => (
                              <span key={d.label}>
                                <span className="font-bold text-ink-3">{d.label}:</span> {d.value}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <AvatarStack people={kids} max={4} size="xs" />
                            <span className="truncate text-xs font-bold text-ink-2">
                              {kids.length <= 3
                                ? kids.map((k) => k.name).join(', ')
                                : `${kids
                                    .slice(0, 2)
                                    .map((k) => k.name)
                                    .join(', ')} +${kids.length - 2}`}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-ink-3">
                            {teacherName(log.teacherId)}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </Panel>
            </motion.div>
          )
        })
      )}

      {/* New log modal */}
      <Modal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        eyebrow={<Badge tone="sky">{cls.name}</Badge>}
        title="Log a classroom moment"
        description="Pick what happened, choose the children, add a little detail — families see it instantly."
        width="max-w-2xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setLogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submitLog}>
              <Check className="size-4" strokeWidth={2.6} />
              Save log
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="mb-1.5 text-[13px] font-bold text-ink">What happened?</p>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {ACTIVITY_ORDER.map((a) => {
                const meta = ACTIVITY_META[a]
                const Icon = meta.icon
                const active = form.activity === a
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setForm({ ...form, activity: a })}
                    aria-pressed={active}
                    className={cn(
                      'flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 px-1 py-3 text-[11px] font-extrabold transition-all duration-200 active:scale-95',
                      active
                        ? 'border-brand bg-brand-soft text-brand-ink shadow-sm'
                        : 'border-line bg-surface-2/50 text-ink-2 hover:border-line-strong hover:text-ink',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-9 items-center justify-center rounded-xl',
                        meta.bubble,
                      )}
                    >
                      <Icon className="size-4" strokeWidth={2.3} />
                    </span>
                    {QUICK_LABELS[a]}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="text-[13px] font-bold text-ink">
                Select children <span className="font-semibold text-danger">*</span>
              </p>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-ink-3">
                  {form.studentIds.length} selected
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      studentIds:
                        f.studentIds.length === classStudents.length
                          ? []
                          : classStudents.map((s) => s.id),
                    }))
                  }
                  className="cursor-pointer text-xs font-extrabold text-brand-ink underline decoration-brand/30 underline-offset-2 hover:decoration-brand"
                >
                  {form.studentIds.length === classStudents.length ? 'Clear all' : 'Select all'}
                </button>
              </div>
            </div>
            <div
              className={cn(
                'flex flex-wrap gap-1.5 rounded-2xl border p-2.5',
                formError ? 'border-danger/60 bg-danger-soft/30' : 'border-line bg-surface-2/50',
              )}
            >
              {classStudents.map((s) => {
                const active = form.studentIds.includes(s.id)
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleStudent(s.id)}
                    aria-pressed={active}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-bold transition active:scale-95',
                      active
                        ? 'border-brand bg-brand-soft text-brand-ink'
                        : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink',
                    )}
                  >
                    {active && <Check className="size-3" strokeWidth={3} />}
                    {s.fullName}
                  </button>
                )
              })}
            </div>
            {formError && <p className="mt-1.5 text-xs font-semibold text-danger">{formError}</p>}
          </div>

          {form.activity === 'meal' && (
            <TextInput
              label="What did they eat?"
              placeholder="e.g. Lunch — rice, grilled chicken & greens"
              value={form.mealType}
              onChange={(e) => setForm({ ...form, mealType: e.target.value })}
            />
          )}

          {form.activity === 'nap' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextInput
                label="Slept since"
                type="time"
                value={form.sleepStart}
                onChange={(e) => setForm({ ...form, sleepStart: e.target.value })}
              />
              <TextInput
                label="Slept until"
                type="time"
                value={form.sleepEnd}
                onChange={(e) => setForm({ ...form, sleepEnd: e.target.value })}
              />
            </div>
          )}

          {form.activity === 'temperature' && (
            <TextInput
              label="Temperature (°C)"
              type="number"
              step="0.1"
              min="35"
              max="42"
              value={form.temperature}
              onChange={(e) => setForm({ ...form, temperature: e.target.value })}
              hint="Normal range is 35.0 °C to 42.0 °C."
            />
          )}

          {form.activity === 'health' && (
            <div className="space-y-4">
              <SelectInput
                label="Healthy?"
                value={form.healthy}
                onChange={(e) => setForm({ ...form, healthy: e.target.value })}
              >
                <option value="yes">Yes — feeling well</option>
                <option value="no">No — showing symptoms</option>
              </SelectInput>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextInput
                  label="Symptoms (if any)"
                  placeholder="e.g. Mild runny nose"
                  value={form.symptoms}
                  onChange={(e) => setForm({ ...form, symptoms: e.target.value })}
                />
                <TextInput
                  label="Medicine given (if any)"
                  placeholder="e.g. None — parents notified"
                  value={form.medicine}
                  onChange={(e) => setForm({ ...form, medicine: e.target.value })}
                />
              </div>
            </div>
          )}

          {form.activity === 'activity' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectInput
                label="Activity category"
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as LogFormState['category'] })
                }
              >
                <option value="learning">Learning</option>
                <option value="activity">Outdoor / activity</option>
                <option value="other">Other</option>
              </SelectInput>
              <TextInput
                label="What happened?"
                placeholder="e.g. Phonics circle time — letter Bb"
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </div>
          )}

          {form.activity !== 'activity' && (
            <TextArea
              label="Note for families (optional)"
              placeholder="Anything families should know…"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          )}
        </div>
      </Modal>
    </motion.div>
  )
}

function combineToday(time: string) {
  const [h, m] = (time || '00:00').split(':').map(Number)
  const d = new Date()
  d.setHours(h || 0, m || 0, 0, 0)
  return d.toISOString()
}
