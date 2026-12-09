'use client'
/**
 * One lesson: the register and the homework. Teachers open this on a phone during the lesson, so it is instant:
 * no animation, one tap per student, "Все были" for the common case. Parents see the marks in the app at once.
 */
import { useState } from 'react'
import type { GroupDetail, LessonView } from '@core/api'
import { LESSON_MIN, roomById, teacherById } from '@core/centre'
import { MIN, dayLabel, hhmm } from '@core/domain'
import { MARK, MARKS } from '@core/i18n'
import type { Mark } from '@core/types'
import { useNow } from '@/components/hooks'
import { Pill, cx } from '@/components/ui'
import { Avatar, DrawerBody, DrawerHead, Section, SubjectDot } from './parts'
import { useCrm, useDetail, useDrawer } from './store'
import { fill } from './text'

const MARK_ON: Record<Mark, string> = {
  present: 'bg-ink text-white',
  late: 'bg-warn-dot text-ink',
  absent: 'bg-red text-white',
  excused: 'bg-info text-white',
}

export function LessonDrawer({ id }: { id: string }) {
  const { t, state } = useCrm()
  const { close } = useDrawer()
  const inWindow = state?.lessons.find((l) => l.id === id)
  const gid = id.split('-')[1]
  const { data } = useDetail<GroupDetail>(inWindow ? null : `/api/crm/group/${gid}`)
  const lesson = inWindow ?? data?.lessons.find((l) => l.id === id)
  if (!lesson)
    return (
      <>
        <DrawerHead onClose={close} label={t.common.close}>
          <p className="text-[15px] text-muted">{t.common.loading}</p>
        </DrawerHead>
      </>
    )
  return <LessonBody key={`${lesson.id}:${lesson.markedAt ?? 0}`} lesson={lesson} />
}

function LessonBody({ lesson }: { lesson: LessonView }) {
  const { lang, t, act, toast, errorText, student, group, staff } = useCrm()
  const { close, open } = useDrawer()
  const now = useNow()
  const g = group(lesson.group)
  const tl = t.lesson
  const [marks, setMarks] = useState<Record<string, Mark>>(lesson.marks)
  const [hw, setHw] = useState(lesson.homework[lang])
  const [saving, setSaving] = useState(false)
  const [savingHw, setSavingHw] = useState(false)
  const early = lesson.start - now > 30 * MIN
  const canMark = !lesson.cancelled && !early
  const dirty = lesson.roster.some((sid) => marks[sid] !== lesson.marks[sid])
  const teacher = teacherById(lesson.teacher)

  async function save() {
    setSaving(true)
    const r = await act({ type: 'attend', lesson: lesson.id, marks })
    setSaving(false)
    if (r.ok) toast(t.toast.marked)
    else toast(errorText(r.error, r.extra), 'bad')
  }
  async function saveHw() {
    setSavingHw(true)
    const r = await act({ type: 'lesson.update', id: lesson.id, homework: hw })
    setSavingHw(false)
    if (r.ok) toast(t.toast.saved)
    else toast(errorText(r.error, r.extra), 'bad')
  }

  return (
    <>
      <DrawerHead onClose={close} label={t.common.close}>
        <div className="flex items-center gap-2 text-[13px] text-muted">
          {g && <SubjectDot subject={g.subject} />}
          {dayLabel(lesson.start, now, lang)}, <span className="font-mono tabular">{hhmm(lesson.start)}–{hhmm(lesson.start + LESSON_MIN * MIN)}</span>
        </div>
        <h2 className="display-2 mt-1.5 text-[24px]">{g?.name[lang]}</h2>
        <p className="mt-1 text-[14px] text-muted">
          {teacher?.name[lang]} · {g && roomById(g.room).name[lang]}
        </p>
      </DrawerHead>
      <DrawerBody>
        <Section title={tl.topic}>
          <p className="text-[16px] font-medium">{lesson.topic[lang]}</p>
        </Section>

        <Section
          title={tl.roster}
          action={
            canMark && lesson.roster.length > 0 ? (
              <button onClick={() => setMarks(Object.fromEntries(lesson.roster.map((sid) => [sid, 'present' as Mark])))} className="h-9 rounded-full bg-soft px-3.5 text-[14px] font-medium hover:bg-rule">
                {tl.allPresent}
              </button>
            ) : undefined
          }
        >
          <p className={cx('mb-3 text-[13px]', lesson.cancelled ? 'text-bad' : 'text-muted')}>
            {lesson.cancelled ? tl.cancelled : early ? tl.early : lesson.markedAt ? fill(tl.savedAt, { time: hhmm(lesson.markedAt) }) : tl.notMarked}
          </p>
          {lesson.roster.length === 0 && <p className="text-[14px] text-muted">{tl.empty}</p>}
          <ul className="divide-y divide-rule overflow-hidden rounded-[18px] ring-1 ring-rule">
            {lesson.roster.map((sid) => {
              const s = student(sid)
              return (
                <li key={sid} className="flex flex-col gap-2.5 bg-white px-3.5 py-3 sm:flex-row sm:items-center sm:gap-3">
                  <button onClick={() => open('student', sid)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <Avatar name={s?.name ?? '?'} size={34} />
                    <span className="truncate text-[15px] font-medium hover:underline">{s?.name}</span>
                  </button>
                  <div className="grid w-full grid-cols-4 gap-1 sm:w-auto" role="radiogroup" aria-label={s?.name}>
                    {MARKS.map((m) => (
                      <button
                        key={m}
                        role="radio"
                        aria-checked={marks[sid] === m}
                        disabled={!canMark}
                        onClick={() => setMarks((x) => ({ ...x, [sid]: m }))}
                        className={cx('h-9 min-w-0 rounded-full px-1.5 text-[12px] font-medium whitespace-nowrap disabled:opacity-40 sm:px-2.5 sm:text-[12.5px]', marks[sid] === m ? MARK_ON[m] : 'bg-chalk text-ink hover:bg-soft')}
                      >
                        {MARK[m][lang]}
                      </button>
                    ))}
                  </div>
                </li>
              )
            })}
          </ul>
          {lesson.trials.length > 0 && staff.role !== 'teacher' && (
            <div className="mt-3 rounded-[16px] bg-red-bg px-4 py-3 text-[14px]">
              <span className="font-medium text-red-3">{tl.trials}: </span>
              {lesson.trials.map((tr, k) => (
                <button key={tr.id} onClick={() => open('lead', tr.id)} className="font-medium underline-offset-2 hover:underline">
                  {tr.name}
                  {k < lesson.trials.length - 1 ? ', ' : ''}
                </button>
              ))}
            </div>
          )}
          {lesson.trials.length > 0 && staff.role === 'teacher' && (
            <p className="mt-3 rounded-[16px] bg-red-bg px-4 py-3 text-[14px] font-medium text-red-3">
              {tl.trials}: {lesson.trials.map((x) => x.name).join(', ')}
            </p>
          )}
          {canMark && lesson.roster.length > 0 && (
            <div className="mt-4">
              <Pill full size="lg" onClick={save} disabled={saving || !dirty} busy={saving}>
                {tl.save}
              </Pill>
              <p className="mt-2 text-center text-[13px] text-muted">{tl.parentsSee}</p>
            </div>
          )}
        </Section>

        <Section title={tl.homework}>
          <textarea
            value={hw}
            onChange={(e) => setHw(e.target.value)}
            placeholder={tl.hwPh}
            rows={3}
            className="w-full resize-none rounded-2xl bg-white px-4 py-3 text-[15px] ring-1 ring-rule-2 outline-none focus:ring-2 focus:ring-ink"
          />
          <div className="mt-2 flex justify-end">
            <button onClick={saveHw} disabled={savingHw || hw === lesson.homework[lang]} className="h-10 rounded-full bg-ink px-4 text-[14px] font-medium text-white disabled:opacity-40">
              {tl.hwSave}
            </button>
          </div>
        </Section>

        {g && (
          <div className="mt-8">
            <button onClick={() => open('group', g.id)} className="text-[14px] font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
              {tl.toGroup}
            </button>
          </div>
        )}
      </DrawerBody>
    </>
  )
}
