import { motion } from 'motion/react'
import {
  AlertTriangle,
  CalendarCheck2,
  Car,
  ChevronRight,
  Mail,
  MapPin,
  Phone,
  Star,
} from 'lucide-react'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ClassRoom, Guardian, Student } from '../data/types'
import { ACTIVITY_META } from '../data/meta'
import { Avatar, Badge, SegmentedControl } from '../components/ui/primitives'
import { ClassChip } from '../components/ui/ClassChip'
import { Drawer } from '../components/ui/Overlays'
import { describeLog, logTitle } from '../lib/logs'
import { fadeUp, staggerContainer } from '../lib/motion'
import { CLASS_THEMES, type ClassTheme } from '../lib/tones'
import {
  cn,
  formatDayLabel,
  formatShortDate,
  formatTime,
  toDateKey,
} from '../lib/utils'
import { summarizeAttendance, useAppStore } from '../store/AppStore'
import { useTeacherClass } from '../store/ClassContext'

const THEME_GRADIENT: Record<ClassTheme, string> = {
  sun: 'bg-[linear-gradient(135deg,var(--color-sun-soft),var(--color-surface)_68%)]',
  sky: 'bg-[linear-gradient(135deg,var(--color-sky-soft),var(--color-surface)_68%)]',
  coral: 'bg-[linear-gradient(135deg,var(--color-accent-soft),var(--color-surface)_68%)]',
  leaf: 'bg-[linear-gradient(135deg,var(--color-brand-soft),var(--color-surface)_68%)]',
}

export function ClassPage() {
  const { students, classes, teachers, guardians, attendance, logs } = useAppStore()
  const { classId, setClassId } = useTeacherClass()
  const [searchParams, setSearchParams] = useSearchParams()

  const cls = classes.find((c) => c.id === classId)!
  const teacher = teachers.find((t) => t.id === cls.teacherId)!
  const kids = useMemo(() => students.filter((s) => s.classId === classId), [students, classId])
  const todayKey = toDateKey(new Date())
  const todayRecord = attendance.find((r) => r.date === todayKey && r.classId === classId)
  const summary = summarizeAttendance(
    todayRecord,
    kids.map((k) => k.id),
  )
  const allergyKids = kids.filter((k) => k.allergies)

  const selectedId = searchParams.get('student')
  const selectedStudent = students.find((s) => s.id === selectedId) ?? null
  const selectedGuardians = selectedStudent
    ? guardians.filter((g) => g.studentIds.includes(selectedStudent.id))
    : []
  const selectedLogs = selectedStudent
    ? logs.filter((l) => l.studentIds.includes(selectedStudent.id))
    : []

  const openStudent = (id: string) => {
    const next = new URLSearchParams(searchParams)
    next.set('student', id)
    setSearchParams(next)
  }
  const closeDrawer = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('student')
    setSearchParams(next, { replace: true })
  }

  const classOptions = classes.map((c) => ({
    value: c.id,
    label: `${c.emoji} ${c.name === 'Little Explorers' ? 'Explorers' : c.name.replace(' Class', '')}`,
  }))

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-4">
      <motion.div variants={fadeUp}>
        <SegmentedControl
          options={classOptions}
          value={classId}
          onChange={setClassId}
          layoutId="class-page-picker"
          size="sm"
        />
      </motion.div>

      {/* Compact class header */}
      <motion.section
        variants={fadeUp}
        className={cn(
          'relative overflow-hidden rounded-[28px] border border-line p-4 shadow-card',
          THEME_GRADIENT[cls.theme],
        )}
      >
        <div className="paper-dots pointer-events-none absolute inset-0 opacity-35" />
        <div className="relative flex items-center gap-3.5">
          <span
            className="flex size-14 shrink-0 items-center justify-center rounded-[20px] bg-surface text-2xl shadow-soft"
            aria-hidden="true"
          >
            {cls.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[1.55rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
              {cls.name}
            </h1>
            <p className="mt-0.5 truncate text-xs font-semibold text-ink-2">
              {cls.ageGroup} · {teacher.name}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-display text-xl font-semibold leading-none text-ink">
              {summary.rate.toFixed(0)}%
            </p>
            <p className="mt-1 text-[10px] font-bold text-ink-3">here today</p>
          </div>
        </div>
        <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-surface/80">
          <motion.div
            className={cn('h-full rounded-full', CLASS_THEMES[cls.theme].bar)}
            initial={{ width: 0 }}
            animate={{ width: `${summary.rate}%` }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </motion.section>

      {/* Allergy reminders */}
      {allergyKids.length > 0 && (
        <motion.div
          variants={fadeUp}
          className="flex items-center gap-2.5 rounded-2xl border border-berry/30 bg-berry-soft/70 px-3.5 py-2.5"
        >
          <AlertTriangle className="size-4 shrink-0 text-berry" />
          <p className="text-[11.5px] leading-relaxed text-ink-2">
            <span className="font-extrabold text-ink">Allergy reminders:</span>{' '}
            {allergyKids
              .map((k) => `${k.fullName} (${k.allergies?.toLowerCase()})`)
              .join(' · ')}
          </p>
        </motion.div>
      )}

      {/* Roster */}
      <motion.div variants={fadeUp}>
        <div className="mb-2 flex items-center justify-between gap-2 px-1">
          <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">
            Meet the class
          </h2>
          <span className="text-[11px] font-bold text-ink-3">
            {kids.length} children · tap for details
          </span>
        </div>
        <div className="space-y-2">
          {kids.map((kid, idx) => {
            const status = todayRecord?.statuses[kid.id]
            const absent = status === 'absent'
            return (
              <motion.button
                key={kid.id}
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.025, 0.24), duration: 0.28 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => openStudent(kid.id)}
                className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left shadow-card transition-colors hover:border-line-strong"
              >
                <Avatar name={kid.fullName} tone={kid.avatarTone} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-bold text-ink">{kid.fullName}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-ink-3">
                    <span>{kid.age} yrs</span>
                    <span>·</span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 font-bold',
                        absent ? 'text-danger' : 'text-brand-ink',
                      )}
                    >
                      <span
                        className={cn(
                          'size-1.5 rounded-full',
                          absent ? 'bg-danger' : 'bg-brand',
                        )}
                      />
                      {absent ? 'Absent today' : 'Present today'}
                    </span>
                  </p>
                </div>
                {kid.allergies && (
                  <span
                    title={`Allergy: ${kid.allergies}`}
                    className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-berry-soft text-berry"
                  >
                    <AlertTriangle className="size-3.5" />
                  </span>
                )}
                <ChevronRight className="size-4 shrink-0 text-ink-3" />
              </motion.button>
            )
          })}
        </div>
      </motion.div>

      <StudentSheet
        student={selectedStudent}
        classRoom={cls}
        onClose={closeDrawer}
        guardians={selectedGuardians}
        attendance={attendance}
        logs={selectedLogs}
        teacherName={(id) => teachers.find((t) => t.id === id)?.name ?? 'Teacher'}
      />
    </motion.div>
  )
}

function StudentSheet({
  student,
  classRoom,
  onClose,
  guardians,
  attendance,
  logs,
  teacherName,
}: {
  student: Student | null
  classRoom: ClassRoom
  onClose: () => void
  guardians: Guardian[]
  attendance: ReturnType<typeof useAppStore>['attendance']
  logs: ReturnType<typeof useAppStore>['logs']
  teacherName: (id: string) => string
}) {
  if (!student) {
    return (
      <Drawer open={false} onClose={onClose} title="">
        {null}
      </Drawer>
    )
  }
  let presentDays = 0
  let totalDays = 0
  attendance.forEach((r) => {
    const st = r.statuses[student.id]
    if (st === 'present') {
      presentDays += 1
      totalDays += 1
    } else if (st === 'absent') {
      totalDays += 1
    }
  })
  const attendanceRate = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : null

  return (
    <Drawer
      open
      onClose={onClose}
      eyebrow={
        <>
          <ClassChip classRoom={classRoom} />
          <Badge tone="neutral">{student.studentId}</Badge>
        </>
      }
      title={student.fullName}
    >
      <div className="space-y-6">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-[linear-gradient(130deg,var(--color-sun-soft),var(--color-surface)_60%,var(--color-accent-soft))] p-5">
          <div className="paper-dots pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative flex items-center gap-4">
            <Avatar
              name={student.fullName}
              tone={student.avatarTone}
              size="2xl"
              className="shadow-soft ring-4 ring-surface"
            />
            <div className="min-w-0">
              <p className="font-display text-2xl font-semibold leading-tight text-ink">
                {student.fullName}
              </p>
              <p className="mt-1 text-sm font-semibold text-ink-2">
                {student.age} years old · {classRoom.ageGroup}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone="neutral">Joined {student.joinedOn}</Badge>
                {student.allergies && <Badge tone="berry">⚠ {student.allergies}</Badge>}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-line bg-surface-2/50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-ink-3">
              <CalendarCheck2 className="size-3.5 text-brand" /> Attendance (last 12 days)
            </p>
            <p className="mt-1.5 font-display text-2xl font-semibold text-ink">
              {attendanceRate != null ? `${attendanceRate}%` : '—'}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-surface-2/50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-ink-3">
              <MapPin className="size-3.5 text-accent" /> Home address
            </p>
            <p className="mt-1.5 text-xs font-bold leading-snug text-ink">{student.address}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface-2/50 p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-ink-3">
            <Car className="size-3.5 text-sky" /> Approved pick-up plates
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {student.approvedPlates.length > 0 ? (
              student.approvedPlates.map((p) => (
                <span
                  key={p}
                  className="rounded-lg border border-line bg-surface px-2 py-0.5 font-mono text-xs font-bold text-ink-2"
                >
                  {p}
                </span>
              ))
            ) : (
              <span className="text-sm text-ink-3">None recorded yet</span>
            )}
          </div>
        </div>

        <section>
          <h3 className="mb-2.5 font-display text-lg font-semibold text-ink">
            Guardians{' '}
            <span className="ml-1 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-ink-3">
              {guardians.length}
            </span>
          </h3>
          <div className="space-y-2.5">
            {guardians.length === 0 && (
              <p className="rounded-2xl border border-dashed border-line-strong/70 p-4 text-sm text-ink-3">
                No guardians linked yet.
              </p>
            )}
            {guardians.map((g) => (
              <div key={g.id} className="rounded-2xl border border-line bg-surface-2/50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar
                      name={g.fullName}
                      tone={
                        g.relationship === 'Mother'
                          ? 'rose'
                          : g.relationship === 'Father'
                            ? 'sky'
                            : 'sand'
                      }
                      size="md"
                    />
                    <div>
                      <p className="text-sm font-bold text-ink">{g.fullName}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-ink-3">
                        {g.relationship}
                        {g.primaryContact && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 text-ink-2">
                              <Star className="size-3 fill-sun text-sun" /> Primary
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  <Badge tone={g.appAccess === 'connected' ? 'brand' : 'neutral'}>
                    {g.appAccess === 'connected' ? 'App connected' : 'Invite pending'}
                  </Badge>
                </div>
                <div className="mt-3 flex flex-col gap-1.5 text-xs font-semibold text-ink-2">
                  <span className="inline-flex items-center gap-1.5 break-all">
                    <Mail className="size-3.5 shrink-0 text-ink-3" /> {g.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="size-3.5 shrink-0 text-ink-3" /> {g.phone}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="mb-2.5 font-display text-lg font-semibold text-ink">Recent moments</h3>
          {logs.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line-strong/70 p-4 text-sm text-ink-3">
              No daily logs for {student.fullName.split(' ')[0]} yet.
            </p>
          ) : (
            <div className="divide-y divide-line/70 rounded-2xl border border-line bg-surface-2/40 px-4">
              {logs.slice(0, 4).map((log) => {
                const meta = ACTIVITY_META[log.activity]
                const Icon = meta.icon
                return (
                  <div key={log.id} className="flex items-center gap-3 py-3">
                    <span
                      className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-xl',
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
                      <p className="mt-0.5 text-[11px] font-semibold text-ink-3">
                        {formatDayLabel(new Date(log.loggedAt))} ·{' '}
                        {formatTime(new Date(log.loggedAt))} · {teacherName(log.teacherId)}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <p className="text-center text-[11px] font-semibold text-ink-3">
          Profile checked {formatShortDate(new Date())} · Demo data
        </p>
      </div>
    </Drawer>
  )
}
