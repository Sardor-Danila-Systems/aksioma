'use client'
/** The first screen of the day: today's lessons and registers, new requests, trials, money and debtors, live feed. */
import Link from 'next/link'
import type { CrmState, LessonView } from '@core/api'
import { roomById, teacherById } from '@core/centre'
import { DIAG_SHORT } from './diagShort'
import { MIN, ago, dateLong, dayStart, firstName, hhmm, lessonEnd, money, moneyShort, WEEKDAYS, weekday } from '@core/domain'
import { FEED, PAY, SUBJECT } from '@core/i18n'
import { useNow } from '@/components/hooks'
import { Pill, cx } from '@/components/ui'
import { Avatar, Card, Empty, Kpi, PageHead, SubjectDot } from './parts'
import { useCrm, useDrawer } from './store'
import { fill } from './text'

export function Today() {
  const { staff } = useCrm()
  return staff.role === 'teacher' ? <TeacherToday /> : <DeskToday />
}

function useLessonState() {
  const { t, lang } = useCrm()
  const now = useNow()
  return (l: LessonView) => {
    if (l.cancelled) return { text: t.schedule.cancelled, tone: 'muted' as const }
    if (now >= l.start && now < lessonEnd(l)) return { text: t.today.now, tone: 'live' as const }
    if (l.markedAt) return { text: fill(t.today.marked, { n: Object.values(l.marks).filter((m) => m === 'present' || m === 'late').length, total: l.roster.length }), tone: 'ok' as const }
    if (l.start > now) {
      const m = Math.round((l.start - now) / MIN)
      // a lesson on another day already shows its date; a countdown is only useful today
      if (m > 12 * 60) return null
      const h = lang === 'ru' ? 'ч' : 'soat'
      const mm = lang === 'ru' ? 'мин' : 'daq'
      return { text: fill(t.today.in, { t: m >= 60 ? `${Math.floor(m / 60)} ${h} ${m % 60} ${mm}` : `${m} ${mm}` }), tone: 'muted' as const }
    }
    return { text: t.today.notMarked, tone: 'warn' as const }
  }
}

function LessonRow({ l, big }: { l: LessonView; big?: boolean }) {
  const { lang, t, group } = useCrm()
  const { open } = useDrawer()
  const st = useLessonState()(l)
  const g = group(l.group)
  return (
    <button onClick={() => open('lesson', l.id)} className={cx('flex w-full items-center gap-4 px-5 text-left transition-colors hover:bg-chalk', big ? 'py-4' : 'py-3')}>
      <span className="w-14 shrink-0 font-mono text-[15px] font-medium tabular">{hhmm(l.start)}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          {g && <SubjectDot subject={g.subject} />}
          <span className="truncate text-[15px] font-semibold">{g?.name[lang]}</span>
        </span>
        <span className="block truncate text-[13px] text-muted">
          {teacherById(l.teacher)?.name[lang]} · {g && roomById(g.room).name[lang]} · {fill(t.today.students, { n: l.roster.length })}
        </span>
        {l.trials.length > 0 && <span className="mt-1 block truncate text-[12.5px] font-medium text-red-3">{fill(t.today.trial, { names: l.trials.map((x) => x.name).join(', ') })}</span>}
      </span>
      {st && (
      <span
        className={cx(
          'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-medium',
          st.tone === 'live' && 'bg-red-bg text-red-3',
          st.tone === 'ok' && 'bg-ok-bg text-ok',
          st.tone === 'warn' && 'bg-warn-bg text-warn',
          st.tone === 'muted' && 'bg-soft text-muted',
        )}
      >
        {st.tone === 'live' && (
          <span className="relative grid size-2 place-items-center" aria-hidden>
            <span className="absolute size-2 rounded-full bg-red [animation:breathe_2.4s_ease-out_infinite]" />
            <span className="size-1.5 rounded-full bg-red" />
          </span>
        )}
        {st.text}
      </span>
      )}
    </button>
  )
}

function todayOf(state: CrmState, now: number) {
  return state.lessons.filter((l) => dayStart(l.start) === dayStart(now))
}

function DeskToday() {
  const { lang, t, state, staff, student } = useCrm()
  const { open } = useDrawer()
  const now = useNow()
  if (!state) return <div className="h-96 animate-pulse rounded-[22px] bg-white" />
  const lessons = todayOf(state, now)
  const newLeads = state.leads.filter((l) => l.stage === 'new')
  const trialsToday = state.leads.filter((l) => l.trial && l.stage !== 'lost' && l.stage !== 'won' && lessons.some((x) => x.id === l.trial))
  const debtors = state.students.filter((s) => s.debt > 0).sort((a, b) => b.debt - a.debt)
  const markedN = lessons.filter((l) => l.markedAt).length
  return (
    <>
      <PageHead title={fill(t.today.greet, { name: firstName(staff.name[lang]) })} sub={`${WEEKDAYS[lang][weekday(now)]}, ${dateLong(now, lang)}`}>
        <Pill tone="ink" size="sm" onClick={() => open('new', 'lead')}>
          {t.today.quickLead}
        </Pill>
        <Pill size="sm" onClick={() => open('new', 'student')}>
          {t.today.quickStudent}
        </Pill>
      </PageHead>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Kpi label={t.today.newLeads} value={newLeads.length} tone={newLeads.length ? 'red' : undefined} onClick={() => open('lead', newLeads[0]?.id ?? '')} />
        <Kpi label={t.today.trials} value={trialsToday.length} />
        <Kpi label={t.today.lessons} value={lessons.length} sub={fill(t.today.marked, { n: markedN, total: lessons.length })} />
        <Kpi label={t.today.paidToday} value={moneyShort(state.money.today, lang)} sub={`${state.money.paymentsToday} · ${money(state.money.today, lang)}`} />
        <Kpi label={t.today.debtors} value={state.money.debtors} tone={state.money.debtors ? 'bad' : undefined} sub={money(state.money.overdue, lang)} />
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card title={t.today.lessons} pad={false}>
          {lessons.length === 0 ? <Empty>{t.today.noLessons}</Empty> : <div className="divide-y divide-rule">{lessons.map((l) => <LessonRow key={l.id} l={l} />)}</div>}
        </Card>
        <div className="space-y-6">
          <Card title={t.today.newLeads} action={<Link href="/crm/leads" className="text-[13px] font-medium text-muted hover:text-ink">{t.today.allLeads}</Link>} pad={false}>
            {newLeads.length === 0 ? (
              <Empty>{t.today.noNew}</Empty>
            ) : (
              <ul className="divide-y divide-rule">
                {newLeads.slice(0, 5).map((l) => (
                  <li key={l.id}>
                    <button onClick={() => open('lead', l.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-chalk">
                      <Avatar name={l.name} size={34} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium">{l.name}</span>
                        <span className="block truncate text-[12.5px] text-muted">
                          {SUBJECT[l.subject][lang]}
                          {l.diag ? ` · ${DIAG_SHORT(l.diag, lang)}` : ''}
                          {l.trial ? ` · ${t.today.trialShort}` : ''}
                        </span>
                      </span>
                      <span className="shrink-0 text-[12px] text-muted">{ago(l.createdAt, now, lang)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title={t.today.debtors} action={<Link href="/crm/payments" className="text-[13px] font-medium text-muted hover:text-ink">{t.today.allDebtors}</Link>} pad={false}>
            {debtors.length === 0 ? (
              <Empty>{t.today.noDebt}</Empty>
            ) : (
              <ul className="divide-y divide-rule">
                {debtors.slice(0, 5).map((s) => (
                  <li key={s.id}>
                    <button onClick={() => open('student', s.id, { tab: 'money' })} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-chalk">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium">{s.name}</span>
                        <span className="block truncate text-[12.5px] text-muted">{s.parentName}</span>
                      </span>
                      <span className="font-mono text-[13px] font-semibold text-bad tabular">{money(s.debt, lang)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <Card title={t.today.feed} className="mt-6" pad={false}>
        <ul className="divide-y divide-rule">
          {state.feed.slice(0, 12).map((f) => {
            const s = student(f.student)
            const lead = f.lead ? state.leads.find((l) => l.id === f.lead) : undefined
            const g = f.group ? state.groups.find((x) => x.id === f.group) : undefined
            const who = s?.name ?? lead?.name ?? g?.name[lang] ?? ''
            const extra = f.kind === 'pay' && f.amount ? ` · ${money(f.amount, lang)}${f.via ? ` · ${PAY[f.via as keyof typeof PAY]?.[lang] ?? f.via}` : ''}` : ''
            return (
              <li key={f.id} className="flex items-center gap-3 px-5 py-2.5 text-[14px]">
                <span className={cx('size-2 shrink-0 rounded-full', f.kind === 'lead' ? 'bg-red' : f.kind === 'pay' ? 'bg-ok' : 'bg-rule-2')} aria-hidden />
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-medium">{who}</span> <span className="text-muted">— {FEED[f.kind][lang]}</span>
                  {extra}
                </span>
                <span className="shrink-0 text-[12px] text-muted">{ago(f.at, now, lang)}</span>
              </li>
            )
          })}
        </ul>
      </Card>
    </>
  )
}

function TeacherToday() {
  const { lang, t, state, staff, myGroups } = useCrm()
  const now = useNow()
  if (!state) return <div className="h-96 animate-pulse rounded-[22px] bg-white" />
  const mine = new Set(myGroups.map((g) => g.id))
  const lessons = todayOf(state, now).filter((l) => mine.has(l.group))
  const ahead = state.lessons.filter((l) => mine.has(l.group) && dayStart(l.start) > dayStart(now) && !l.cancelled).slice(0, 6)
  return (
    <>
      <PageHead title={fill(t.today.greet, { name: firstName(staff.name[lang]) })} sub={`${WEEKDAYS[lang][weekday(now)]}, ${dateLong(now, lang)}`} />
      <Card title={t.today.myLessons} pad={false}>
        {lessons.length === 0 ? <Empty>{t.today.noLessons}</Empty> : <div className="divide-y divide-rule">{lessons.map((l) => <LessonRow key={l.id} l={l} big />)}</div>}
      </Card>
      <Card title={t.today.myWeek} className="mt-6" pad={false}>
        <div className="divide-y divide-rule">
          {ahead.map((l) => (
            <div key={l.id} className="flex items-center gap-3 px-5 py-1">
              <span className="w-24 shrink-0 text-[13px] text-muted">
                {WEEKDAYS[lang][weekday(l.start)].slice(0, 2)}, {dateLong(l.start, lang)}
              </span>
              <div className="min-w-0 flex-1">
                <LessonRow l={l} />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}
