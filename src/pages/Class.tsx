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
    label: `${c.emoji} ${c.name.replace(' Class', '')}`,
  }))

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-4 sm:space-y-5">
      <motion.div variants={fadeUp}>
        <SegmentedControl
          options={classOptions}
          value={classId}
          onChange={setClassId}
          layoutId="class-page-picker"
          size="sm"
        />
      </motion.div>

      {/* Class header */}
      <motion.section
        variants={fadeUp}
        className={cn(
          'relative overflow-hidden rounded-[30px] border border-line p-5 shadow-card sm:p-6',
          THEME_GRADIENT[cls.theme],
        )}
      >
        <div className="paper-dots pointer-events-none absolute inset-0 opacity-35" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span
              className="flex size-16 items-center justify-center rounded-[22px] bg-surface text-3xl shadow-soft"
              aria-hidden="true"
            >
              {cls.emoji}
            </span>
            <div>
              <h1 className="font-display text-[1.8rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
                {cls.name}
              </h1>
              <p className="mt-1 text-sm font-semibold text-ink-2">
                {cls.room} · {cls.ageGroup}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone="neutral">{kids.length} little sprouts</Badge>
                <Badge tone="neutral">
                  {cls.teacherId === 't1' ? teacher.name : `${teacher.name} · ${teacher.role}`}
                </Badge>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-line/80 bg-surface/75 p-3.5 backdrop-blur-sm sm:w-52">
            <div className="flex items-center justify-between text-xs font-bold text-ink-2">
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck2 className="size-3.5 text-brand" />
                Here today
              </span>
              <span className="tabular font-extrabold text-ink">{summary.rate.toFixed(0)}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-3">
              <motion.div
                className={cn('h-full rounded-full', CLASS_THEMES[cls.theme].bar)}
                initial={{ width: 0 }}
                animate={{ width: `${summary.rate}%` }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <p className="mt-2 text-[11px] font-semibold text-ink-3">
              {summary.present} present · {summary.absent} absent
            </p>
          </div>
        </div>
      </motion.section>

      {/* Allergy reminders */}
      {allergyKids.length > 0 && (
        <motion.div
          variants={fadeUp}
          className="flex flex-wrap items-start gap-3 rounded-3xl border border-berry/30 bg-berry-soft/70 p-4"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface text-berry">
            <AlertTriangle className="size-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-extrabold text-ink">Allergy reminders</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {allergyKids.map((k) => (
                <span
                  key={k.id}
                  className="rounded-full bg-surface px-2.5 py-1 text-xs font-bold text-ink shadow-sm"
                >
                  {k.fullName} · {k.allergies}
                </span>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* Roster */}
      <motion.div variants={fadeUp}>
        <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
          <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
            Meet the class
          </h2>
          <span className="text-xs font-bold text-ink-3">Tap a child for details</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {kids.map((kid, idx) => {
            const status = todayRecord?.statuses[kid.id]
            const absent = status === 'absent'
            return (
              <motion.button
                key={kid.id}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.03, 0.28), duration: 0.3 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => openStudent(kid.id)}
                className="group flex cursor-pointer items-center gap-3.5 rounded-3xl border border-line bg-surface p-4 text-left shadow-card transition-colors hover:border-line-strong"
              >
                <Avatar name={kid.fullName} tone={kid.avatarTone} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink">{kid.fullName}</p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-ink-3">
                    {kid.age} yrs · {kid.studentId}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge tone={absent ? 'danger' : 'brand'}>
                      {absent ? 'Absent today' : 'Present today'}
                    </Badge>
                    {kid.allergies && <Badge tone="berry">Allergy note</Badge>}
                  </div>
                </div>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-ink-3 transition group-hover:bg-brand-soft group-hover:text-brand-ink">
                  <ChevronRight className="size-4" />
                </span>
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
                <div className="mt-3 flex flex-col gap-1.5 text-xs font-semibold text-ink-2 sm:flex-row sm:flex-wrap sm:gap-x-5">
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
