'use client'
/** A group: who studies in it, the attendance journal by lesson, and the tests with every student's score. */
import { useState } from 'react'
import type { GroupDetail } from '@core/api'
import { SCALE_RANGE, dateShort, daysLabel, formatScore } from '@core/domain'
import { roomById, teacherById } from '@core/centre'
import { useNow } from '@/components/hooks'
import { Pill, TextField, cx } from '@/components/ui'
import { AttBadge, Avatar, DrawerBody, DrawerHead, MarkCell, Seats, SubjectDot, Tabs } from './parts'
import { useCrm, useDetail, useDrawer } from './store'
import { fill } from './text'

type Tab = 'roster' | 'journal' | 'tests'

export function GroupDrawer({ id }: { id: string }) {
  const { lang, t, staff, act, toast } = useCrm()
  const { close, open } = useDrawer()
  const { data } = useDetail<GroupDetail>(`/api/crm/group/${id}`)
  const [tab, setTab] = useState<Tab>('roster')
  const tg = t.groups
  if (!data)
    return (
      <DrawerHead onClose={close} label={t.common.close}>
        <p className="text-[15px] text-muted">{t.common.loading}</p>
      </DrawerHead>
    )
  const g = data.group
  async function toggleOpen() {
    const r = await act({ type: 'group.open', id: g.id, open: !g.open })
    if (r.ok) toast(t.toast.saved)
  }
  return (
    <>
      <DrawerHead onClose={close} label={t.common.close}>
        <p className="flex items-center gap-2 text-[13px] text-muted">
          <SubjectDot subject={g.subject} />
          {g.level[lang]}
        </p>
        <h2 className="display-2 mt-1.5 text-[24px]">{g.name[lang]}</h2>
        <p className="mt-1 text-[14px] text-muted">
          {daysLabel(g.days, lang)}, <span className="font-mono tabular">{g.time}</span> · {roomById(g.room).name[lang]} · {g.teachers.map((x) => teacherById(x)?.name[lang]).join(', ')}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Seats count={g.count} capacity={g.capacity} />
          <span className="font-mono text-[13px] tabular">{fill(tg.seats, { n: g.count, cap: g.capacity })}</span>
          {staff.role !== 'teacher' ? (
            <button onClick={toggleOpen} className={cx('h-8 rounded-full px-3 text-[12.5px] font-medium', g.open ? 'bg-ok-bg text-ok' : 'bg-soft text-muted')}>
              {g.open ? tg.open : tg.closed}
            </button>
          ) : null}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Tabs label={g.name[lang]} value={tab} onChange={setTab} items={[{ v: 'roster', label: tg.roster, count: data.roster.length }, { v: 'journal', label: tg.journal }, { v: 'tests', label: tg.tests, count: data.tests.length }]} />
          <Pill size="sm" tone="ink" onClick={() => open('new', 'test', { g: g.id })}>
            {tg.newTest}
          </Pill>
        </div>
      </DrawerHead>
      <DrawerBody>{tab === 'roster' ? <Roster d={data} /> : tab === 'journal' ? <Journal d={data} /> : <TestsTable d={data} />}</DrawerBody>
    </>
  )
}

function Roster({ d }: { d: GroupDetail }) {
  const { t, student } = useCrm()
  const { open } = useDrawer()
  const lastTest = d.tests[d.tests.length - 1]
  return (
    <ul className="divide-y divide-rule overflow-hidden rounded-[18px] bg-white ring-1 ring-rule">
      {d.roster.map((r) => {
        const s = student(r.id)
        const last = lastTest ? r.scores[lastTest.id] : undefined
        return (
          <li key={r.id}>
            <button onClick={() => open('student', r.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-chalk">
              <Avatar name={s?.name ?? '?'} size={34} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{s?.name}</span>
                <span className="block truncate text-[12.5px] text-muted">{s?.parentName}</span>
              </span>
              <span className="w-14 text-right">
                <AttBadge value={r.att} />
              </span>
              <span className="w-16 text-right font-mono text-[13px] tabular">{last !== undefined && lastTest ? formatScore(last, lastTest.scale) : <span className="text-faint">—</span>}</span>
            </button>
          </li>
        )
      })}
      {d.roster.length === 0 && <li className="px-4 py-8 text-center text-[14px] text-muted">{t.lesson.empty}</li>}
    </ul>
  )
}

function Journal({ d }: { d: GroupDetail }) {
  const { lang, student } = useCrm()
  const { open } = useDrawer()
  const now = useNow()
  return (
    <div className="overflow-x-auto rounded-[18px] bg-white ring-1 ring-rule">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-white px-4 py-3 text-[12.5px] font-medium text-muted" />
            {d.lessons.map((l) => (
              <th key={l.id} className="px-1 py-2 text-center">
                <button onClick={() => open('lesson', l.id)} className={cx('rounded-lg px-1.5 py-1 text-[11.5px] leading-tight font-medium hover:bg-soft', l.start > now ? 'text-faint' : 'text-muted', l.cancelled && 'line-through')}>
                  {dateShort(l.start, lang)}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {d.roster.map((r) => (
            <tr key={r.id} className="border-t border-rule">
              <td className="sticky left-0 z-10 max-w-[180px] truncate bg-white px-4 py-2 text-[14px] font-medium">{student(r.id)?.name}</td>
              {d.lessons.map((l) => (
                <td key={l.id} className="px-1 py-2">
                  <div className="flex justify-center">
                    <MarkCell mark={l.marks[r.id]} lang={lang} size={26} />
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function TestsTable({ d }: { d: GroupDetail }) {
  const { lang, t, student } = useCrm()
  const tests = d.tests.slice(-6)
  if (!tests.length) return <p className="text-[14px] text-muted">{t.groups.noTests}</p>
  return (
    <div className="overflow-x-auto rounded-[18px] bg-white ring-1 ring-rule">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-white px-4 py-3" />
            {tests.map((x) => (
              <th key={x.id} className="max-w-[120px] px-2 py-3 align-bottom text-[11.5px] leading-tight font-medium text-muted">
                <span className="line-clamp-2">{x.title[lang]}</span>
                <span className="mt-0.5 block font-normal text-faint">{dateShort(x.at, lang)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {d.roster.map((r) => (
            <tr key={r.id} className="border-t border-rule">
              <td className="sticky left-0 z-10 max-w-[180px] truncate bg-white px-4 py-2.5 text-[14px] font-medium">{student(r.id)?.name}</td>
              {tests.map((x) => (
                <td key={x.id} className="px-2 py-2.5 font-mono text-[13px] tabular">
                  {r.scores[x.id] !== undefined ? formatScore(r.scores[x.id], x.scale) : <span className="text-faint">{t.groups.absentTest}</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Scores of a new test for every student; parents see them in the app as soon as this is saved. */
export function NewTestDrawer({ group }: { group: string }) {
  const { lang, t, act, toast, errorText, student } = useCrm()
  const { close, open } = useDrawer()
  const { data } = useDetail<GroupDetail>(group ? `/api/crm/group/${group}` : null)
  const [title, setTitle] = useState('')
  const [scores, setScores] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const g = data?.group
  const [lo, hi] = g ? SCALE_RANGE[g.scale] : [0, 100]
  async function save() {
    if (!g) return
    setBusy(true)
    setError('')
    const r = await act({ type: 'test.new', group: g.id, title, scores: Object.fromEntries(Object.entries(scores).filter(([, v]) => v.trim() !== '')) })
    setBusy(false)
    if (!r.ok) return setError(errorText(r.error, r.extra))
    toast(t.toast.test)
    open('group', g.id)
  }
  return (
    <>
      <DrawerHead onClose={close} label={t.common.close}>
        <p className="text-[13px] text-muted">{g?.name[lang]}</p>
        <h2 className="display-2 mt-1.5 text-[24px]">{t.groups.newTest}</h2>
      </DrawerHead>
      <DrawerBody>
        {!data ? (
          <div className="h-40 animate-pulse rounded-[18px] bg-white" />
        ) : (
          <form
            noValidate
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
          >
            <div>
              <label htmlFor="t-title" className="mb-2 block text-[15px] font-medium">
                {t.groups.testTitle}
              </label>
              <TextField id="t-title" value={title} onChange={setTitle} placeholder={t.groups.testPh} autoFocus />
            </div>
            <ul className="divide-y divide-rule overflow-hidden rounded-[18px] bg-white ring-1 ring-rule">
              {data.roster.map((r) => (
                <li key={r.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{student(r.id)?.name}</span>
                  <input
                    inputMode="decimal"
                    aria-label={`${t.groups.score}: ${student(r.id)?.name}`}
                    placeholder={`${lo}–${hi}`}
                    value={scores[r.id] ?? ''}
                    onChange={(e) => setScores((x) => ({ ...x, [r.id]: e.target.value.replace(',', '.').replace(/[^\d.]/g, '').slice(0, 5) }))}
                    className="h-11 w-24 rounded-xl bg-chalk px-3 text-right font-mono text-[15px] tabular ring-1 ring-rule outline-none focus:bg-white focus:ring-2 focus:ring-ink"
                  />
                </li>
              ))}
            </ul>
            {error && (
              <p role="alert" className="text-[14px] font-medium text-bad">
                {error}
              </p>
            )}
            <Pill type="submit" size="lg" full busy={busy} disabled={busy}>
              {t.groups.saveTest}
            </Pill>
            <p className="text-center text-[13px] text-muted">{t.lesson.parentsSee}</p>
          </form>
        )}
      </DrawerBody>
    </>
  )
}
