import { motion } from 'motion/react'
import {
  CalendarRange,
  Check,
  ImagePlus,
  Pencil,
  Plus,
  SearchX,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { differenceInCalendarDays, format, isToday } from 'date-fns'
import { useSearchParams } from 'react-router-dom'
import { ACTIVITY_META, ACTIVITY_ORDER } from '../data/meta'
import type { ActivityType, DailyLog } from '../data/types'
import { Button } from '../components/ui/Button'
import { SelectInput, TextArea, TextInput } from '../components/ui/Field'
import { Modal } from '../components/ui/Overlays'
import {
  Avatar,
  Badge,
  EmptyState,
  Panel,
  SegmentedControl,
} from '../components/ui/primitives'
import { describeLog, logTitle } from '../lib/logs'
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
  media: string[]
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
  media: [],
})

function formFromLog(log: DailyLog, fallbackTeacherId: string): LogFormState {
  const toTime = (iso?: string) => (iso ? format(new Date(iso), 'HH:mm') : '')
  return {
    activity: log.activity,
    studentIds: log.studentIds,
    teacherId: log.teacherId || fallbackTeacherId,
    mealType: log.mealType ?? '',
    sleepStart: toTime(log.sleepStart) || '13:00',
    sleepEnd: toTime(log.sleepEnd) || '14:40',
    temperature: log.temperature != null ? String(log.temperature) : '36.8',
    healthy: log.healthy === false ? 'no' : 'yes',
    symptoms: log.symptoms ?? '',
    medicine: log.medicine ?? '',
    category: log.category ?? 'learning',
    note: log.note ?? '',
    media: log.media ?? [],
  }
}

function combineTime(time: string, baseISO?: string) {
  const base = baseISO ? new Date(baseISO) : new Date()
  const [h, m] = (time || '00:00').split(':').map(Number)
  base.setHours(h || 0, m || 0, 0, 0)
  return base.toISOString()
}

export function LogsPage() {
  const { logs, students, classes, teachers, addLog, updateLog, deleteLog } = useAppStore()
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
  const [editingLog, setEditingLog] = useState<DailyLog | null>(null)
  const [detailLog, setDetailLog] = useState<DailyLog | null>(null)
  const [form, setForm] = useState<LogFormState>(() => defaultForm(cls.teacherId))
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setLogOpen(true)
      setEditingLog(null)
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
  const studentName = (id: string) => students.find((s) => s.id === id)?.fullName ?? 'Child'

  const openNewLog = () => {
    setEditingLog(null)
    setForm(defaultForm(cls.teacherId))
    setFormError('')
    setLogOpen(true)
  }

  const openEditLog = (log: DailyLog) => {
    setDetailLog(null)
    setEditingLog(log)
    setForm(formFromLog(log, cls.teacherId))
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

  const handleFiles = (files: FileList | null) => {
    if (!files) return
    const room = 3 - form.media.length
    Array.from(files)
      .slice(0, Math.max(0, room))
      .forEach((file) => {
        const reader = new FileReader()
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setForm((f) =>
              f.media.length >= 3 ? f : { ...f, media: [...f.media, reader.result as string] },
            )
          }
        }
        reader.readAsDataURL(file)
      })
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
      note:
        form.activity === 'activity'
          ? form.note.trim() || (form.category === 'activity' ? 'Outdoor play' : 'Learning activity')
          : form.note.trim() || undefined,
      mealType: form.activity === 'meal' ? form.mealType.trim() || 'Meal' : undefined,
      sleepStart:
        form.activity === 'nap' ? combineTime(form.sleepStart, editingLog?.loggedAt) : undefined,
      sleepEnd:
        form.activity === 'nap' ? combineTime(form.sleepEnd, editingLog?.loggedAt) : undefined,
      temperature: form.activity === 'temperature' ? Number(form.temperature) || 36.8 : undefined,
      healthy: form.activity === 'health' ? form.healthy === 'yes' : undefined,
      symptoms: form.activity === 'health' ? form.symptoms.trim() || undefined : undefined,
      medicine: form.activity === 'health' ? form.medicine.trim() || undefined : undefined,
      category: form.activity === 'activity' ? form.category : undefined,
      media: form.media.length > 0 ? form.media : undefined,
    }
    if (editingLog) {
      updateLog(editingLog.id, input)
      toast({
        title: 'Log updated!',
        description: 'Families will see the updated moment right away.',
      })
    } else {
      addLog(input)
      toast({
        title: `${logTitle({ id: '', loggedAt: '', teacherId: '', studentIds: [], activity: form.activity, category: form.category })} logged!`,
        description: `${form.studentIds.length} ${pluralize(form.studentIds.length, 'child', 'children')} added — families can see it now.`,
      })
    }
    setLogOpen(false)
    setEditingLog(null)
  }

  const handleDelete = (log: DailyLog) => {
    deleteLog(log.id)
    setDetailLog(null)
    toast({
      title: 'Log removed',
      description: 'The moment was deleted from the journal.',
      tone: 'info',
    })
  }

  const detailMeta = detailLog ? ACTIVITY_META[detailLog.activity] : null
  const DetailIcon = detailMeta?.icon
  const detailNotes =
    detailLog && detailLog.activity === 'health' && detailLog.medicine
      ? [`Medicine: ${detailLog.medicine}`]
      : []

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="show"
      className="space-y-4"
    >
      {/* Compact toolbar */}
      <motion.div variants={fadeUp}>
        <Panel className="space-y-3 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <h2 className="truncate font-display text-[1.15rem] font-semibold tracking-[-0.01em] text-ink">
                {cls.name} journal
              </h2>
            </div>
            <Button size="sm" onClick={openNewLog}>
              <Plus className="size-4" strokeWidth={2.6} />
              New log
            </Button>
          </div>

          {/* Single-line scrollable activity chips */}
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 no-scrollbar">
            <button
              type="button"
              onClick={() => setActivityFilter('all')}
              className={cn(
                'inline-flex shrink-0 cursor-pointer items-center rounded-full border px-3 py-1.5 text-xs font-bold transition',
                activityFilter === 'all'
                  ? 'border-brand bg-brand text-on-brand'
                  : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink',
              )}
            >
              All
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
                    'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition',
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

          <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
            <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-ink-3">
              <CalendarRange className="size-3.5 text-brand" />
              {filteredLogs.length} {pluralize(filteredLogs.length, 'log')}
            </p>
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
              <div className="mb-2 flex items-center justify-between gap-3 px-1">
                <h2 className="font-display text-[1.05rem] font-semibold tracking-[-0.01em] text-ink">
                  {formatDayLabel(date)}
                  <span className="ml-2 text-[11px] font-bold text-ink-3">
                    {dayLogs.length} {pluralize(dayLogs.length, 'log')}
                  </span>
                </h2>
                <span className="text-[11px] font-bold text-ink-3">{formatShortDate(date)}</span>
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
                  return (
                    <motion.button
                      key={log.id}
                      type="button"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.03, 0.2), duration: 0.28 }}
                      onClick={() => setDetailLog(log)}
                      className="flex w-full cursor-pointer flex-col gap-2 px-4 py-3 text-left transition-colors hover:bg-surface-2/50 active:bg-surface-2/70"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-extrabold text-ink">
                          {formatTime(new Date(log.loggedAt))}
                        </span>
                        <span
                          className={cn(
                            'flex size-9 items-center justify-center rounded-2xl',
                            meta.bubble,
                          )}
                        >
                          <Icon className="size-4" strokeWidth={2.2} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-bold text-ink">
                            {logTitle(log)}
                            <span className="font-semibold text-ink-2"> · {describeLog(log)}</span>
                          </p>
                          <p className="mt-0.5 truncate text-[11px] font-semibold text-ink-3">
                            {kids.length <= 2
                              ? kids.map((k) => k.name).join(', ')
                              : `${kids
                                  .slice(0, 2)
                                  .map((k) => k.name)
                                  .join(', ')} +${kids.length - 2}`}
                          </p>
                        </div>
                      </div>
                      {log.media && log.media.length > 0 && (
                        <div className="flex gap-2 pl-[72px]">
                          {log.media.slice(0, 3).map((src, i) => (
                            <img
                              key={i}
                              src={src}
                              alt={`Photo attached to ${logTitle(log)}`}
                              className="h-14 w-18 rounded-xl border border-line object-cover"
                            />
                          ))}
                        </div>
                      )}
                    </motion.button>
                  )
                })}
              </Panel>
            </motion.div>
          )
        })
      )}

      {/* Log detail sheet */}
      <Modal
        open={!!detailLog}
        onClose={() => setDetailLog(null)}
        eyebrow={
          detailLog ? (
            <>
              <Badge tone="sky">{formatShortDate(new Date(detailLog.loggedAt))}</Badge>
              <Badge tone="neutral">{formatTime(new Date(detailLog.loggedAt))}</Badge>
            </>
          ) : undefined
        }
        title={detailLog ? logTitle(detailLog) : ''}
        description={detailLog ? describeLog(detailLog) : undefined}
        footer={
          detailLog ? (
            <>
              <Button variant="danger" size="sm" onClick={() => handleDelete(detailLog)}>
                <Trash2 className="size-4" />
                Delete
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setDetailLog(null)}>
                Close
              </Button>
              <Button size="sm" onClick={() => openEditLog(detailLog)}>
                <Pencil className="size-3.5" />
                Edit log
              </Button>
            </>
          ) : undefined
        }
      >
        {detailLog && DetailIcon && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  'flex size-11 shrink-0 items-center justify-center rounded-2xl',
                  detailMeta!.bubble,
                )}
              >
                <DetailIcon className="size-5" strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink">
                  {studentName(detailLog.studentIds[0])}
                  {detailLog.studentIds.length > 1
                    ? ` +${detailLog.studentIds.length - 1} more`
                    : ''}
                </p>
                <p className="text-[11px] font-semibold text-ink-3">
                  Shared by {teacherName(detailLog.teacherId)}
                </p>
              </div>
            </div>

            {detailLog.media && detailLog.media.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {detailLog.media.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt="Attached photo"
                    className="h-32 w-full rounded-2xl border border-line object-cover"
                  />
                ))}
              </div>
            )}

            {detailNotes.map((n) => (
              <p key={n} className="rounded-2xl bg-surface-2/60 p-3.5 text-xs leading-relaxed text-ink-2">
                {n}
              </p>
            ))}
            {detailLog.note &&
              detailLog.activity !== 'activity' &&
              detailLog.activity !== 'health' && (
                <p className="rounded-2xl bg-surface-2/60 p-3.5 text-xs leading-relaxed text-ink-2">
                  {detailLog.note}
                </p>
              )}

            <div className="rounded-2xl border border-line bg-surface-2/40 p-3.5">
              <p className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-ink-3">
                Children ({detailLog.studentIds.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {detailLog.studentIds.map((id) => {
                  const s = students.find((x) => x.id === id)
                  if (!s) return null
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2 py-1 text-[11.5px] font-bold text-ink shadow-sm"
                    >
                      <Avatar name={s.fullName} tone={s.avatarTone} size="xs" />
                      {s.fullName}
                    </span>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* New / edit log sheet */}
      <Modal
        open={logOpen}
        onClose={() => {
          setLogOpen(false)
          setEditingLog(null)
        }}
        eyebrow={
          editingLog ? (
            <Badge tone="sun">Editing log</Badge>
          ) : (
            <Badge tone="sky">{cls.name}</Badge>
          )
        }
        title={editingLog ? 'Update this moment' : 'Log a classroom moment'}
        description={
          editingLog
            ? 'Tweak the details and save — families see the update right away.'
            : 'Pick what happened, choose the children, add photos if you like.'
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setLogOpen(false)
                setEditingLog(null)
              }}
            >
              Cancel
            </Button>
            <Button onClick={submitLog}>
              <Check className="size-4" strokeWidth={2.6} />
              {editingLog ? 'Save changes' : 'Save log'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="mb-1.5 text-[13px] font-bold text-ink">What happened?</p>
            <div className="grid grid-cols-4 gap-2">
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
                      'flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 px-1 py-2.5 text-[11px] font-extrabold transition-all duration-200 active:scale-95',
                      active
                        ? 'border-brand bg-brand-soft text-brand-ink shadow-sm'
                        : 'border-line bg-surface-2/50 text-ink-2 hover:border-line-strong hover:text-ink',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-8 items-center justify-center rounded-xl',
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
            <div className="grid grid-cols-1 gap-4">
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
          )}

          {form.activity === 'activity' && (
            <div className="space-y-4">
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

          {/* Photos */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="text-[13px] font-bold text-ink">Photos (optional)</p>
              <span className="text-[11px] font-semibold text-ink-3">{form.media.length}/3</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {form.media.map((src, i) => (
                <div key={i} className="relative">
                  <img
                    src={src}
                    alt={`Attached photo ${i + 1}`}
                    className="h-16 w-20 rounded-xl border border-line object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() =>
                      setForm((f) => ({ ...f, media: f.media.filter((_, idx) => idx !== i) }))
                    }
                    className="absolute -right-1.5 -top-1.5 flex size-5 cursor-pointer items-center justify-center rounded-full bg-ink text-surface shadow-sm"
                  >
                    <X className="size-3" strokeWidth={3} />
                  </button>
                </div>
              ))}
              {form.media.length < 3 && (
                <label className="flex h-16 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line-strong bg-surface-2/50 text-ink-3 transition hover:border-brand hover:text-brand-ink">
                  <ImagePlus className="size-4.5" />
                  <span className="text-[10px] font-bold">Add photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      handleFiles(e.target.files)
                      e.target.value = ''
                    }}
                  />
                </label>
              )}
            </div>
          </div>
        </div>
      </Modal>
    </motion.div>
  )
}
