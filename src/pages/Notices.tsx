import { motion } from 'motion/react'
import { CheckCircle2, Plus, Send } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Announcement } from '../data/types'
import { Button } from '../components/ui/Button'
import { ClassChip } from '../components/ui/ClassChip'
import { SelectInput, TextArea, TextInput } from '../components/ui/Field'
import { Modal } from '../components/ui/Overlays'
import {
  Avatar,
  Badge,
  EmptyState,
  Panel,
  SegmentedControl,
} from '../components/ui/primitives'
import { fadeUp, staggerContainer } from '../lib/motion'
import { timeAgo } from '../lib/utils'
import { useAppStore } from '../store/AppStore'
import { useTeacherClass } from '../store/ClassContext'
import { useToast } from '../store/ToastContext'

type AnnKind = Announcement['kind']

export function NoticesPage() {
  const { announcements, classes, students, publishAnnouncement, addAnnouncement } = useAppStore()
  const { classId } = useTeacherClass()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const cls = classes.find((c) => c.id === classId)!
  const kids = useMemo(() => students.filter((s) => s.classId === classId), [students, classId])

  const [kind, setKind] = useState<AnnKind>('class')
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    kind: 'class' as AnnKind,
    studentId: kids[0]?.id ?? 's1',
    title: '',
    description: '',
  })

  const classNotices = useMemo(
    () =>
      announcements
        .filter((a) => a.kind === 'class' && a.classId === classId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [announcements, classId],
  )
  const studentNotices = useMemo(
    () =>
      announcements
        .filter((a) => a.kind === 'student' && kids.some((k) => k.id === a.studentId))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [announcements, kids],
  )
  const visible = kind === 'class' ? classNotices : studentNotices

  const openCompose = () => {
    setForm({
      kind,
      studentId: kids[0]?.id ?? 's1',
      title: '',
      description: '',
    })
    setError('')
    setModalOpen(true)
  }

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCompose()
      const next = new URLSearchParams(searchParams)
      next.delete('new')
      setSearchParams(next, { replace: true })
    }
    // Deep link opens the composer once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const targetLabel = (ann: Announcement) =>
    ann.kind === 'class'
      ? cls.name
      : (kids.find((k) => k.id === ann.studentId)?.fullName ?? 'Student')

  const handlePublish = (ann: Announcement) => {
    publishAnnouncement(ann.id)
    toast({
      title: 'Notification sent!',
      description: `The families of ${targetLabel(ann)} have been notified in the parent app.`,
    })
  }

  const handleCreate = () => {
    if (!form.title.trim() || !form.description.trim()) {
      setError('Add a short title and a friendly message.')
      return
    }
    addAnnouncement({
      kind: form.kind,
      title: form.title.trim(),
      description: form.description.trim(),
      classId: form.kind === 'class' ? classId : undefined,
      studentId: form.kind === 'student' ? form.studentId : undefined,
    })
    toast({
      title: 'Draft saved!',
      description: 'Press “Send notification” when you are ready to share it with families.',
    })
    setModalOpen(false)
    setKind(form.kind)
  }

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-4 sm:space-y-5">
      <motion.div variants={fadeUp}>
        <Panel className="p-4">
          <div className="flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
                  Notes to families
                </h2>
                <ClassChip classRoom={cls} />
              </div>
              <Button onClick={openCompose} className="w-full sm:w-auto">
                <Plus className="size-4.5" strokeWidth={2.6} />
                New notice
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedControl<AnnKind>
                layoutId="notices-kind"
                value={kind}
                onChange={setKind}
                options={[
                  { value: 'class', label: '🏫 Class notices', count: classNotices.length },
                  { value: 'student', label: '🧒 For a child', count: studentNotices.length },
                ]}
              />
              <p className="text-xs font-semibold text-ink-3">
                {visible.filter((a) => !a.publishedAt).length} draft
                {visible.filter((a) => !a.publishedAt).length === 1 ? '' : 's'} ·{' '}
                {visible.filter((a) => a.publishedAt).length} sent
              </p>
            </div>
          </div>
        </Panel>
      </motion.div>

      {visible.length === 0 ? (
        <motion.div variants={fadeUp}>
          <EmptyState
            icon={Send}
            title="No notices yet"
            description="Write a quick note to keep your families in the loop."
            action={
              <Button onClick={openCompose}>
                <Plus className="size-4" /> New notice
              </Button>
            }
          />
        </motion.div>
      ) : (
        <motion.div variants={fadeUp} className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visible.map((ann) => {
            const student = ann.studentId
              ? students.find((s) => s.id === ann.studentId)
              : undefined
            const published = Boolean(ann.publishedAt)
            return (
              <motion.article
                key={ann.id}
                layout
                whileHover={{ y: -3 }}
                transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                className="flex flex-col rounded-3xl border border-line bg-surface p-5 shadow-card"
              >
                <div className="flex items-center justify-between gap-3">
                  {kind === 'class' ? (
                    <ClassChip classRoom={cls} />
                  ) : student ? (
                    <span className="inline-flex items-center gap-2 rounded-full bg-surface-2 py-1 pl-1 pr-2.5 text-[11.5px] font-bold text-ink">
                      <Avatar name={student.fullName} tone={student.avatarTone} size="xs" />
                      {student.fullName}
                    </span>
                  ) : (
                    <span />
                  )}
                  <Badge tone={published ? 'brand' : 'sun'}>
                    {published ? (
                      <>
                        <CheckCircle2 className="size-3.5" /> Published
                      </>
                    ) : (
                      'Draft'
                    )}
                  </Badge>
                </div>
                <h2 className="mt-3.5 font-display text-[1.25rem] font-semibold leading-snug tracking-[-0.01em] text-ink">
                  {ann.title}
                </h2>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-2">
                  {ann.description}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
                  <span className="text-xs font-semibold text-ink-3">
                    Created {timeAgo(ann.createdAt)}
                  </span>
                  {published ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-ink">
                      <CheckCircle2 className="size-4" />
                      Sent {timeAgo(ann.publishedAt!)}
                    </span>
                  ) : (
                    <Button size="sm" onClick={() => handlePublish(ann)}>
                      <Send className="size-3.5" />
                      Send notification
                    </Button>
                  )}
                </div>
              </motion.article>
            )
          })}
        </motion.div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        eyebrow={<Badge tone="berry">{cls.name}</Badge>}
        title="Write a note to families"
        description="It saves as a draft first — send it when it feels just right."
        width="max-w-xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate}>Save draft</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectInput
              label="Notice type"
              value={form.kind}
              onChange={(e) => setForm({ ...form, kind: e.target.value as AnnKind })}
            >
              <option value="class">Whole class</option>
              <option value="student">One child</option>
            </SelectInput>
            {form.kind === 'student' ? (
              <SelectInput
                label="About child"
                value={form.studentId}
                onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              >
                {kids.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName}
                  </option>
                ))}
              </SelectInput>
            ) : (
              <div className="space-y-1.5">
                <span className="block text-[13px] font-bold text-ink">Send to</span>
                <div className="flex h-11 items-center rounded-2xl border border-line bg-surface-2/70 px-3.5">
                  <ClassChip classRoom={cls} />
                </div>
              </div>
            )}
          </div>
          <TextInput
            label="Title"
            placeholder="e.g. Picnic Day on Friday"
            value={form.title}
            onChange={(e) => {
              setForm({ ...form, title: e.target.value })
              if (error) setError('')
            }}
            error={error && !form.title.trim() ? error : undefined}
            autoFocus
          />
          <TextArea
            label="Message"
            placeholder="Write a warm, clear note for families…"
            value={form.description}
            onChange={(e) => {
              setForm({ ...form, description: e.target.value })
              if (error) setError('')
            }}
            error={error && form.title.trim() && !form.description.trim() ? error : undefined}
            rows={4}
          />
        </div>
      </Modal>
    </motion.div>
  )
}
