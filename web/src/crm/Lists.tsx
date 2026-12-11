'use client'
/** Leads board, students table, groups, weekly schedule and payments. */
import { useMemo, useState } from 'react'
import type { LessonView } from '@core/api'
import { roomById, teacherById } from '@core/centre'
import { DAY, ago, dateShort, dayLabel, dayStart, formatPhone, gradeLabel, hhmm, monthKey, monthName, money, moneyShort, pct, weekStart, WEEKDAYS_SHORT } from '@core/domain'
import { PAY, SOURCE, STAGE, STAGES, SUBJECT } from '@core/i18n'
import type { LeadStage } from '@core/types'
import { useNow } from '@/components/hooks'
import { Chip, Pill, cx } from '@/components/ui'
import { DIAG_SHORT } from './diagShort'
import { AttBadge, Avatar, Card, Empty, Kpi, MoneyState, PageHead, Score, Seats, SubjectDot, tgHref } from './parts'
import { useCrm, useDrawer } from './store'
import { fill } from './text'

// ---------- leads ----------

const STAGE_TONE: Record<LeadStage, string> = { new: 'bg-red', contacted: 'bg-warn-dot', trial: 'bg-info', came: 'bg-ink', won: 'bg-ok', lost: 'bg-rule-2' }

export function Leads() {
  const { lang, t, state, group } = useCrm()
  const { open } = useDrawer()
  const now = useNow()
  if (!state) return <div className="h-96 animate-pulse rounded-[22px] bg-white" />
  return (
    <>
      <PageHead title={t.leads.title} sub={t.leads.sub}>
        <Pill size="sm" onClick={() => open('new', 'lead')}>
          {t.leads.add}
        </Pill>
      </PageHead>
      <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        {STAGES.map((st) => {
          const list = state.leads.filter((l) => l.stage === st && (st !== 'won' && st !== 'lost' ? true : now - l.updatedAt < 45 * DAY))
          return (
            <section key={st} className="flex w-[280px] shrink-0 flex-col rounded-[22px] bg-soft/70 p-2" aria-label={STAGE[st][lang]}>
              <header className="flex items-center gap-2 px-3 py-2.5">
                <span className={cx('size-2 rounded-full', STAGE_TONE[st])} aria-hidden />
                <h2 className="flex-1 text-[14px] font-semibold">{STAGE[st][lang]}</h2>
                <span className="font-mono text-[12px] text-muted tabular">{list.length}</span>
              </header>
              <div className="flex flex-col gap-2">
                {list.map((l) => {
                  const trial = l.trial ? state.lessons.find((x) => x.id === l.trial) : undefined
                  return (
                    <button key={l.id} onClick={() => open('lead', l.id)} className="rounded-[16px] bg-white p-3.5 text-left ring-1 ring-rule transition hover:ring-ink">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[15px] leading-snug font-semibold">{l.name}</p>
                        <span className="shrink-0 text-[11.5px] text-muted">{ago(l.createdAt, now, lang)}</span>
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
                        {l.subject !== 'both' && <SubjectDot subject={l.subject} />}
                        {SUBJECT[l.subject][lang]}
                        {l.grade ? ` · ${gradeLabel(l.grade, lang)}` : ''}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-chalk px-2 py-0.5 text-[11.5px] font-medium text-muted">{SOURCE[l.source][lang]}</span>
                        {l.diag && <span className="rounded-full bg-red-bg px-2 py-0.5 text-[11.5px] font-medium text-red-3">{DIAG_SHORT(l.diag, lang)}</span>}
                        {l.kind === 'callback' && <span className="rounded-full bg-warn-bg px-2 py-0.5 text-[11.5px] font-medium text-warn">{t.leads.callback}</span>}
                      </div>
                      {trial && (
                        <p className="mt-2 text-[12.5px] font-medium">
                          {fill(t.leads.trialAt, { when: `${dayLabel(trial.start, now, lang).toLowerCase()}, ${hhmm(trial.start)}` })} · {group(trial.group)?.name[lang]}
                        </p>
                      )}
                    </button>
                  )
                })}
                {list.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-muted">{t.leads.empty}</p>}
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}

// ---------- students ----------

type SFilter = 'all' | 'debt' | 'low' | 'left'

export function Students() {
  const { lang, t, state, group } = useCrm()
  const { open } = useDrawer()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<SFilter>('all')
  const [gid, setGid] = useState('')
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    const digits = s.replace(/\D/g, '')
    return (state?.students ?? [])
      .filter((x) => (filter === 'left' ? x.status === 'left' : x.status !== 'left'))
      .filter((x) => filter !== 'debt' || x.debt > 0)
      .filter((x) => filter !== 'low' || (x.att !== null && x.att < 0.8))
      .filter((x) => !gid || x.groups.includes(gid))
      .filter((x) => !s || x.name.toLowerCase().includes(s) || x.parentName.toLowerCase().includes(s) || (digits.length >= 2 && (x.parentPhone.includes(digits) || (x.phone ?? '').includes(digits))))
      .sort((a, b) => (filter === 'debt' ? b.debt - a.debt : a.name.localeCompare(b.name)))
  }, [state, q, filter, gid])
  if (!state) return <div className="h-96 animate-pulse rounded-[22px] bg-white" />
  const ts = t.students
  const counts = { all: state.students.filter((x) => x.status !== 'left').length, debt: state.students.filter((x) => x.debt > 0).length, low: state.students.filter((x) => x.status !== 'left' && x.att !== null && x.att < 0.8).length, left: state.students.filter((x) => x.status === 'left').length }
  return (
    <>
      <PageHead title={ts.title} sub={fill(ts.count, { n: counts.all })}>
        <Pill size="sm" onClick={() => open('new', 'student')}>
          {ts.add}
        </Pill>
      </PageHead>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={ts.search} className="h-11 w-full rounded-full bg-white px-5 text-[15px] ring-1 ring-rule outline-none focus:ring-2 focus:ring-ink lg:w-[320px]" />
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'debt', 'low', 'left'] as SFilter[]).map((f) => (
            <Chip key={f} on={filter === f} onClick={() => setFilter(f)} className="h-10 px-3.5 text-[14px]">
              {ts.filters[f]} <span className="ml-1.5 font-mono text-[12px] opacity-60">{counts[f]}</span>
            </Chip>
          ))}
        </div>
        <select value={gid} onChange={(e) => setGid(e.target.value)} aria-label={t.nav.groups} className="h-10 rounded-full bg-white px-4 text-[14px] ring-1 ring-rule outline-none lg:ml-auto">
          <option value="">{t.common.all}</option>
          {state.groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name[lang]}
            </option>
          ))}
        </select>
      </div>
      <Card pad={false}>
        <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.1fr)_minmax(0,1.2fr)_70px_110px_150px] gap-4 border-b border-rule px-5 py-3 text-[12.5px] font-medium text-muted lg:grid">
          <span>{ts.cols.student}</span>
          <span>{ts.cols.groups}</span>
          <span>{ts.cols.parent}</span>
          <span className="text-right">{ts.cols.att}</span>
          <span className="text-right">{ts.cols.score}</span>
          <span className="text-right">{ts.cols.balance}</span>
        </div>
        {list.length === 0 && <Empty>{ts.none}</Empty>}
        <ul className="divide-y divide-rule">
          {list.map((s) => (
            <li key={s.id}>
              <button onClick={() => open('student', s.id)} className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-5 py-3 text-left hover:bg-chalk lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.1fr)_minmax(0,1.2fr)_70px_110px_150px]">
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar name={s.name} size={34} />
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-medium">{s.name}</span>
                    <span className="block truncate text-[12.5px] text-muted">{gradeLabel(s.grade, lang)}</span>
                  </span>
                </span>
                <span className="justify-self-end lg:hidden">
                  <MoneyState debt={s.debt} soon={s.soon} lang={lang} t={ts} />
                </span>
                <span className="col-span-2 flex flex-wrap gap-1 pl-[46px] lg:col-span-1 lg:pl-0">
                  {s.groups.map((g) => {
                    const gr = group(g)
                    return (
                      gr && (
                        <span key={g} className="inline-flex items-center gap-1.5 rounded-full bg-soft px-2 py-0.5 text-[12px] font-medium">
                          <SubjectDot subject={gr.subject} />
                          {gr.name[lang]}
                        </span>
                      )
                    )
                  })}
                </span>
                <span className="hidden min-w-0 lg:block">
                  <span className="block truncate text-[14px]">{s.parentName}</span>
                  <span className="flex items-center gap-1.5 font-mono text-[12px] text-muted tabular">
                    {formatPhone(s.parentPhone)}
                    {s.parentAppAt && <span className="size-1.5 rounded-full bg-ok" title={ts.appUser} />}
                  </span>
                </span>
                <span className="hidden text-right lg:block">
                  <AttBadge value={s.att} />
                </span>
                <span className="hidden text-right lg:block">{s.last ? <Score value={s.last.value} scale={s.last.scale} trend={s.trend} /> : <span className="text-faint">—</span>}</span>
                <span className="hidden justify-self-end lg:block">
                  <MoneyState debt={s.debt} soon={s.soon} lang={lang} t={ts} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

// ---------- groups ----------

export function Groups() {
  const { lang, t, state, myGroups } = useCrm()
  const { open } = useDrawer()
  const now = useNow()
  if (!state) return <div className="h-96 animate-pulse rounded-[22px] bg-white" />
  return (
    <>
      <PageHead title={t.groups.title} sub={t.groups.sub} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-3">
        {myGroups.map((g) => (
          <button key={g.id} onClick={() => open('group', g.id)} className="flex flex-col rounded-[22px] bg-white p-5 text-left ring-1 ring-rule transition hover:ring-ink">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[12.5px] text-muted">
                  <SubjectDot subject={g.subject} />
                  {g.level[lang]}
                </p>
                <h2 className="mt-1 text-[18px] font-semibold">{g.name[lang]}</h2>
              </div>
              <span className="flex -space-x-2">
                {g.teachers.map((tid) => {
                  const tc = teacherById(tid)
                  return tc && <Avatar key={tid} name={tc.name[lang]} photo={tc.photo} size={34} />
                })}
              </span>
            </div>
            <p className="mt-2 text-[14px] text-muted">
              {g.days.map((d) => WEEKDAYS_SHORT[lang][d]).join(', ')} · <span className="font-mono tabular">{g.time}</span> · {roomById(g.room).name[lang]}
            </p>
            <div className="mt-4 flex items-center gap-3">
              <Seats count={g.count} capacity={g.capacity} />
              <span className="font-mono text-[12.5px] tabular">{fill(t.groups.seats, { n: g.count, cap: g.capacity })}</span>
              {!g.open && <span className="rounded-full bg-soft px-2 py-0.5 text-[11.5px] font-medium text-muted">{t.groups.closed}</span>}
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-rule pt-4 text-[13px]">
              <div>
                <dt className="text-muted">{t.groups.att}</dt>
                <dd className="mt-0.5">
                  <AttBadge value={g.att} />
                </dd>
              </div>
              <div>
                <dt className="text-muted">{t.groups.avg}</dt>
                <dd className="mt-0.5 font-mono tabular">{g.avg === null ? '—' : pct(g.avg)}</dd>
              </div>
              <div>
                <dt className="text-muted">{t.groups.next}</dt>
                <dd className="mt-0.5 truncate">{g.next ? `${dayLabel(g.next, now, lang)}` : '—'}</dd>
              </div>
            </dl>
          </button>
        ))}
      </div>
    </>
  )
}

// ---------- schedule ----------

export function Schedule() {
  const { lang, t, state, myGroups, staff, group } = useCrm()
  const { open } = useDrawer()
  const now = useNow()
  const [offset, setOffset] = useState(0)
  if (!state) return <div className="h-96 animate-pulse rounded-[22px] bg-white" />
  const mine = new Set(myGroups.map((g) => g.id))
  const start = weekStart(now) + offset * 7 * DAY
  const days = Array.from({ length: 6 }, (_, i) => start + i * DAY)
  const lessons = state.lessons.filter((l) => l.start >= start && l.start < start + 7 * DAY && (staff.role !== 'teacher' || mine.has(l.group)))
  const slots = [...new Set(lessons.map((l) => hhmm(l.start)))].sort()
  const cell = (day: number, slot: string) => lessons.filter((l) => dayStart(l.start) === day && hhmm(l.start) === slot)
  return (
    <>
      <PageHead title={t.schedule.title} sub={`${dateShort(days[0], lang)} — ${dateShort(days[5], lang)}`}>
        <div className="flex gap-1.5">
          <Chip on={offset === -1} onClick={() => setOffset(-1)} className="h-10 text-[14px]">
            {t.schedule.prev}
          </Chip>
          <Chip on={offset === 0} onClick={() => setOffset(0)} className="h-10 text-[14px]">
            {t.schedule.now}
          </Chip>
          <Chip on={offset === 1} onClick={() => setOffset(1)} className="h-10 text-[14px]">
            {t.schedule.next}
          </Chip>
        </div>
      </PageHead>
      <div className="overflow-x-auto rounded-[22px] bg-white ring-1 ring-rule">
        <div className="grid min-w-[980px] grid-cols-[72px_repeat(6,minmax(0,1fr))]">
          <div className="border-b border-rule" />
          {days.map((d) => (
            <div key={d} className={cx('border-b border-l border-rule px-3 py-3 text-[13px] font-semibold', dayStart(d) === dayStart(now) && 'bg-red-bg text-red-3')}>
              {dayLabel(d, now, lang)}
            </div>
          ))}
          {slots.map((slot) => (
            <div key={slot} className="contents">
              <div className="border-b border-rule px-3 py-3 font-mono text-[13px] text-muted tabular">{slot}</div>
              {days.map((d) => (
                <div key={d} className="space-y-1.5 border-b border-l border-rule p-1.5">
                  {cell(d, slot).map((l) => (
                    <LessonChip key={l.id} l={l} onOpen={() => open('lesson', l.id)} name={group(l.group)?.name[lang] ?? ''} subject={group(l.group)?.subject ?? 'math'} />
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

function LessonChip({ l, onOpen, name, subject }: { l: LessonView; onOpen: () => void; name: string; subject: 'math' | 'english' }) {
  const { lang, t, group } = useCrm()
  const now = useNow()
  const g = group(l.group)
  const live = now >= l.start && now < l.start + 120 * 60_000
  return (
    <button
      onClick={onOpen}
      className={cx(
        'block w-full rounded-xl px-2.5 py-2 text-left transition hover:ring-ink',
        l.cancelled ? 'bg-soft text-muted line-through' : live ? 'bg-red-bg ring-1 ring-red/40' : 'bg-chalk ring-1 ring-rule',
      )}
    >
      <span className="flex items-center gap-1.5 text-[12.5px] font-semibold">
        <SubjectDot subject={subject} />
        <span className="truncate">{name}</span>
      </span>
      <span className="mt-0.5 block truncate text-[11.5px] text-muted">
        {teacherById(l.teacher)?.name[lang].split(' ')[0]} · {g && roomById(g.room).name[lang]}
      </span>
      <span className="mt-0.5 block text-[11.5px] text-muted">
        {l.roster.length}
        {l.markedAt ? ` · ${t.schedule.marked}` : ''}
        {l.trials.length > 0 && <span className="ml-1 font-medium text-red-3">+{l.trials.length}</span>}
      </span>
    </button>
  )
}

// ---------- payments ----------

export function Payments() {
  const { lang, t, state, toast, group, student } = useCrm()
  const { open } = useDrawer()
  const now = useNow()
  if (!state) return <div className="h-96 animate-pulse rounded-[22px] bg-white" />
  const tp = t.payments
  const debtors = state.students.filter((s) => s.debt > 0).sort((a, b) => b.debt - a.debt)
  const share = state.money.billed ? Math.min(1, state.money.month / state.money.billed) : 0
  const remind = (s: (typeof debtors)[number]) => fill(tp.remindText, { parent: s.parentName.split(' ')[0], student: s.name.split(' ')[0], amount: money(s.debt, lang) })
  return (
    <>
      <PageHead title={tp.title} sub={tp.sub} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-4">
        <Kpi label={`${tp.billed} · ${monthName(monthKey(now), lang)}`} value={moneyShort(state.money.billed, lang)} sub={money(state.money.billed, lang)} />
        <Kpi label={tp.paid} value={moneyShort(state.money.month, lang)} sub={pct(share)} />
        <Kpi label={tp.overdue} value={moneyShort(state.money.overdue, lang)} tone={state.money.overdue ? 'bad' : undefined} sub={money(state.money.overdue, lang)} />
        <Kpi label={tp.debtors} value={state.money.debtors} tone={state.money.debtors ? 'bad' : undefined} />
      </div>
      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white ring-1 ring-rule" aria-hidden>
        <div className="h-full rounded-full bg-ink" style={{ width: `${share * 100}%` }} />
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card title={tp.debtors} pad={false}>
          {debtors.length === 0 ? (
            <Empty>{tp.noDebtors}</Empty>
          ) : (
            <ul className="divide-y divide-rule">
              {debtors.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <button onClick={() => open('student', s.id, { tab: 'money' })} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-[15px] font-medium hover:underline">{s.name}</span>
                    <span className="block truncate text-[12.5px] text-muted">
                      {s.parentName} · <span className="font-mono tabular">{formatPhone(s.parentPhone)}</span>
                    </span>
                    <span className="block truncate text-[12px] text-muted">{s.groups.map((g) => group(g)?.name[lang]).join(', ')}</span>
                  </button>
                  <span className="font-mono text-[14px] font-semibold text-bad tabular">{money(s.debt, lang)}</span>
                  <div className="flex gap-1.5">
                    <a href={`${tgHref(s.parentPhone)}?text=${encodeURIComponent(remind(s))}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center rounded-full bg-soft px-3 text-[13px] font-medium hover:bg-rule">
                      {tp.remind}
                    </a>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(remind(s)).then(() => toast(t.toast.copied), () => {})
                      }}
                      className="h-9 rounded-full px-3 text-[13px] font-medium text-muted hover:bg-soft hover:text-ink"
                    >
                      {tp.copy}
                    </button>
                    <Pill size="sm" onClick={() => open('student', s.id, { tab: 'money' })}>
                      {tp.pay}
                    </Pill>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={tp.journal} pad={false}>
          <ul className="divide-y divide-rule">
            {state.payments.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-5 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">{student(p.student)?.name}</span>
                  <span className="block text-[12px] text-muted">
                    {PAY[p.method][lang]} · {t.student.via[p.via]} · {ago(p.at, now, lang)}
                  </span>
                </span>
                <span className="font-mono text-[13px] font-semibold tabular">{money(p.amount, lang)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}
