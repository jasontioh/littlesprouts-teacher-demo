import { motion } from 'motion/react'
import {
  BookOpenCheck,
  CalendarDays,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { useSearchParams } from 'react-router-dom'
import type { LessonPlan } from '../data/types'
import { Button } from '../components/ui/Button'
import { ClassChip } from '../components/ui/ClassChip'
import { TextInput } from '../components/ui/Field'
import { Drawer, Modal } from '../components/ui/Overlays'
import {
  Avatar,
  Badge,
  EmptyState,
  Panel,
  SegmentedControl,
} from '../components/ui/primitives'
import { fadeUp, staggerContainer } from '../lib/motion'
import {
  cn,
  formatLessonTime,
  formatLongDate,
  parseDateKey,
  relativeDayLabel,
  toDateKey,
} from '../lib/utils'
import { useAppStore } from '../store/AppStore'
import { useTeacherClass } from '../store/ClassContext'
import { useToast } from '../store/ToastContext'

type PlanTab = 'upcoming' | 'past' | 'all'

export function LessonsPage() {
  const { lessonPlans, classes, teachers, students, addLessonPlan, updateLessonPlan, deleteLessonPlan } =
    useAppStore()
  const { classId } = useTeacherClass()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<PlanTab>('upcoming')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState<LessonPlan | null>(null)

  const cls = classes.find((c) => c.id === classId)!
  const todayKey = toDateKey(new Date())
  const selectedId = searchParams.get('plan')
  const selected = lessonPlans.find((p) => p.id === selectedId) ?? null

  const openPlan = (id: string) => {
    const next = new URLSearchParams(searchParams)
    next.set('plan', id)
    setSearchParams(next)
  }
  const closeDrawer = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('plan')
    setSearchParams(next, { replace: true })
  }

  const classPlans = useMemo(
    () => lessonPlans.filter((p) => p.classIds.includes(classId)),
    [lessonPlans, classId],
  )

  const filtered = useMemo(() => {
    return classPlans
      .filter((p) => {
        if (tab === 'upcoming' && p.date < todayKey) return false
        if (tab === 'past' && p.date >= todayKey) return false
        return true
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
  }, [classPlans, tab, todayKey])

  const grouped = useMemo(() => {
    const map = new Map<string, LessonPlan[]>()
    filtered.forEach((plan) => {
      const list = map.get(plan.date)
      if (list) list.push(plan)
      else map.set(plan.date, [plan])
    })
    return Array.from(map.entries())
  }, [filtered])

  const teacherFor = (id: string) => teachers.find((t) => t.id === id)

  const openCreate = () => {
    setEditingPlan(null)
    setModalOpen(true)
  }

  const openEdit = (plan: LessonPlan) => {
    closeDrawer()
    setEditingPlan(plan)
    setModalOpen(true)
  }

  const handleDelete = (plan: LessonPlan) => {
    deleteLessonPlan(plan.id)
    closeDrawer()
    toast({
      title: 'Lesson plan removed',
      description: `${plan.subject} was deleted from the planner.`,
      tone: 'info',
    })
  }

  const handleSave = (payload: Omit<LessonPlan, 'id'>) => {
    if (editingPlan) {
      updateLessonPlan(editingPlan.id, payload)
      toast({
        title: 'Lesson plan updated!',
        description: `${payload.subject} has been saved.`,
      })
    } else {
      addLessonPlan(payload)
      toast({
        title: 'Lesson plan added!',
        description: `${payload.subject} is now on the ${cls.name} planner.`,
      })
    }
    setModalOpen(false)
    setEditingPlan(null)
  }

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-4">
      <motion.div variants={fadeUp}>
        <Panel className="space-y-3 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <ClassChip classRoom={cls} />
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" strokeWidth={2.6} />
              New plan
            </Button>
          </div>
          <SegmentedControl<PlanTab>
            layoutId="plans-tab"
            value={tab}
            onChange={setTab}
            size="sm"
            options={[
              { value: 'upcoming', label: 'Upcoming' },
              { value: 'past', label: 'Past' },
              { value: 'all', label: 'All', count: classPlans.length },
            ]}
          />
        </Panel>
      </motion.div>

      {grouped.length === 0 ? (
        <motion.div variants={fadeUp}>
          <EmptyState
            icon={BookOpenCheck}
            title="Nothing planned here yet"
            description="Switch tabs or sketch out a new lesson for your class."
            action={
              <Button onClick={openCreate}>
                <Plus className="size-4" /> New plan
              </Button>
            }
          />
        </motion.div>
      ) : (
        grouped.map(([dateKey, plans]) => {
          const date = parseDateKey(dateKey)
          return (
            <motion.div key={dateKey} variants={fadeUp}>
              <div className="mb-2 flex items-center gap-2.5 px-1">
                <span
                  className={cn(
                    'flex size-9 flex-col items-center justify-center rounded-xl text-[10px] font-extrabold uppercase leading-none',
                    dateKey === todayKey ? 'bg-brand text-on-brand' : 'bg-surface-2 text-ink-3',
                  )}
                >
                  <span className="text-sm font-extrabold normal-case leading-none">
                    {format(date, 'd')}
                  </span>
                  <span>{format(date, 'MMM')}</span>
                </span>
                <div>
                  <h2 className="font-display text-[1.05rem] font-semibold leading-tight tracking-[-0.01em] text-ink">
                    {relativeDayLabel(date)}
                  </h2>
                  <p className="text-[11px] font-semibold text-ink-3">{formatLongDate(date)}</p>
                </div>
              </div>
              <div className="space-y-2">
                {plans.map((plan, idx) => {
                  const teacher = teacherFor(plan.teacherId)
                  return (
                    <motion.button
                      key={plan.id}
                      type="button"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.04, 0.2), duration: 0.3 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => openPlan(plan.id)}
                      className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left shadow-card transition-colors hover:border-line-strong"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-ink">
                        <BookOpenCheck className="size-4" strokeWidth={2.2} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-[13.5px] font-extrabold leading-tight text-ink">
                          {plan.subject}
                        </h3>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold text-ink-3">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3" />
                            {formatLessonTime(plan.time)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="size-3" />
                            {plan.numberOfChildren} children
                          </span>
                          {teacher && (
                            <span className="inline-flex items-center gap-1 text-ink-2">
                              <Avatar name={teacher.name} tone={teacher.avatarTone} size="xs" />
                              {teacher.name.replace(/^(Ms\.|Mr\.)\s+/, '')}
                            </span>
                          )}
                        </p>
                      </div>
                      <ChevronRight className="size-4 shrink-0 text-ink-3" />
                    </motion.button>
                  )
                })}
              </div>
            </motion.div>
          )
        })
      )}

      <PlanDrawer
        plan={selected}
        onClose={closeDrawer}
        onEdit={openEdit}
        onDelete={handleDelete}
        classes={classes}
        teachers={teachers}
      />

      <PlanModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditingPlan(null)
        }}
        onSave={handleSave}
        plan={editingPlan}
        cls={cls}
        classSize={students.filter((s) => s.classId === classId).length}
      />
    </motion.div>
  )
}

function PlanDrawer({
  plan,
  onClose,
  onEdit,
  onDelete,
  classes,
  teachers,
}: {
  plan: LessonPlan | null
  onClose: () => void
  onEdit: (plan: LessonPlan) => void
  onDelete: (plan: LessonPlan) => void
  classes: ReturnType<typeof useAppStore>['classes']
  teachers: ReturnType<typeof useAppStore>['teachers']
}) {
  if (!plan) {
    return (
      <Drawer open={false} onClose={onClose} title="">
        {null}
      </Drawer>
    )
  }
  const date = parseDateKey(plan.date)
  const teacher = teachers.find((t) => t.id === plan.teacherId)
  const sections: Array<{ title: string; body?: string }> = [
    { title: 'Content standard', body: plan.contentStandard },
    { title: 'Learning standard', body: plan.learningStandard },
    { title: 'Learning outcomes', body: plan.learningOutcomes },
    { title: 'Activity of lesson', body: plan.activityOfLesson },
    { title: 'Materials', body: plan.materials },
    { title: 'Notes', body: plan.notes },
  ].filter((s) => s.body)

  return (
    <Drawer
      open
      onClose={onClose}
      eyebrow={
        <>
          <Badge tone="coral">
            <CalendarDays className="size-3.5" />
            {relativeDayLabel(date)} · {format(date, 'd MMM yyyy')}
          </Badge>
          <Badge tone="neutral">
            <Clock className="size-3.5" />
            {formatLessonTime(plan.time)}
          </Badge>
        </>
      }
      title={plan.subject}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-1.5">
          {plan.classIds.map((id) => {
            const c = classes.find((x) => x.id === id)
            return c ? <ClassChip key={id} classRoom={c} /> : null
          })}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-line bg-surface-2/50 p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-ink-3">Teacher</p>
            {teacher && (
              <div className="mt-1.5 flex items-center gap-2">
                <Avatar name={teacher.name} tone={teacher.avatarTone} size="xs" />
                <p className="text-xs font-bold leading-tight text-ink">{teacher.name}</p>
              </div>
            )}
          </div>
          <div className="rounded-2xl border border-line bg-surface-2/50 p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-ink-3">
              Children · Age
            </p>
            <p className="mt-1 text-base font-extrabold leading-none text-ink">
              {plan.numberOfChildren}{' '}
              <span className="text-xs font-bold text-ink-3">· age {plan.ageOfChildren}</span>
            </p>
          </div>
        </div>

        {sections.map((section) => (
          <section key={section.title}>
            <h3 className="mb-1.5 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-ink-3">
              <span className="size-1.5 rounded-full bg-accent" />
              {section.title}
            </h3>
            <p className="rounded-2xl border border-line bg-surface-2/50 p-3.5 text-[13px] leading-relaxed text-ink">
              {section.body}
            </p>
          </section>
        ))}

        <div className="flex gap-2.5 border-t border-line pt-4">
          <Button variant="danger" onClick={() => onDelete(plan)}>
            <Trash2 className="size-4" />
            Delete
          </Button>
          <Button variant="secondary" className="flex-1" onClick={() => onEdit(plan)}>
            <Pencil className="size-4" />
            Edit plan
          </Button>
        </div>
      </div>
    </Drawer>
  )
}

function PlanModal({
  open,
  onClose,
  onSave,
  plan,
  cls,
  classSize,
}: {
  open: boolean
  onClose: () => void
  onSave: (plan: Omit<LessonPlan, 'id'>) => void
  plan: LessonPlan | null
  cls: ReturnType<typeof useAppStore>['classes'][number]
  classSize: number
}) {
  const [subject, setSubject] = useState('')
  const [date, setDate] = useState(toDateKey(new Date()))
  const [time, setTime] = useState('09:30')
  const [activityIdea, setActivityIdea] = useState('')
  const [materials, setMaterials] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    if (plan) {
      setSubject(plan.subject)
      setDate(plan.date)
      setTime(plan.time.slice(0, 5))
      setActivityIdea(plan.activityOfLesson ?? '')
      setMaterials(plan.materials ?? '')
    } else {
      setSubject('')
      setDate(toDateKey(new Date()))
      setTime('09:30')
      setActivityIdea('')
      setMaterials('')
    }
    setError('')
  }, [open, plan])

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow={<Badge tone="coral">{plan ? 'Editing plan' : cls.name}</Badge>}
      title={plan ? 'Edit lesson plan' : 'Plan a new lesson'}
      description={
        plan
          ? 'Update the essentials and save your changes.'
          : 'A few essentials now — you can refine details later.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (!subject.trim()) {
                setError('Give the lesson a subject first.')
                return
              }
              const payload: Omit<LessonPlan, 'id'> = {
                date,
                time,
                subject: subject.trim(),
                classIds: plan ? plan.classIds : [cls.id],
                teacherId: plan?.teacherId ?? cls.teacherId,
                numberOfChildren: plan?.numberOfChildren ?? classSize,
                ageOfChildren: plan?.ageOfChildren ?? cls.ageOfChildren,
                contentStandard: plan?.contentStandard,
                learningStandard: plan?.learningStandard,
                learningOutcomes: plan?.learningOutcomes,
                activityOfLesson: activityIdea.trim() || undefined,
                materials: materials.trim() || undefined,
                notes: plan?.notes,
                workResults: plan?.workResults ?? [],
              }
              onSave(payload)
            }}
          >
            {plan ? <Pencil className="size-4" /> : <Plus className="size-4" strokeWidth={2.6} />}
            {plan ? 'Save changes' : 'Add lesson plan'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <TextInput
          label="Subject"
          placeholder="e.g. Mini Scientists: Leaf Printing"
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value)
            if (error) setError('')
          }}
          error={error || undefined}
          autoFocus
        />
        <div className="grid grid-cols-2 gap-3">
          <TextInput
            label="Date"
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
          />
          <TextInput
            label="Start time"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>
        <TextInput
          label="Activity idea (optional)"
          placeholder="e.g. Leaf printing with paint and paper"
          value={activityIdea}
          onChange={(e) => setActivityIdea(e.target.value)}
        />
        <TextInput
          label="Materials to bring (optional)"
          placeholder="e.g. Paint, paper, aprons"
          value={materials}
          onChange={(e) => setMaterials(e.target.value)}
        />
        <div className="rounded-2xl bg-surface-2 px-3.5 py-3 text-xs font-semibold text-ink-2">
          <span className="font-bold text-ink">{cls.name}</span> · {classSize} children · age{' '}
          {cls.ageOfChildren}
        </div>
      </div>
    </Modal>
  )
}
