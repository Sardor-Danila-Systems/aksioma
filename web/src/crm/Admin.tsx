'use client'
/** The director's view of the centre (analytics) and the settings page. */
import { useEffect, useState } from 'react'
import type { Analytics as A } from '@core/api'
import { CENTRE, TEACHERS, TRACKS } from '@core/centre'
import { daysLabel, formatPhone, money, moneyShort, monthName, num, pct } from '@core/domain'
import { SOURCE, STAGE, STAGES } from '@core/i18n'
import type { Source } from '@core/types'
import { ArrowIcon, Pill, cx } from '@/components/ui'
import { AttBadge, Avatar, Card, Kpi, PageHead, SubjectDot } from './parts'
import { useCrm } from './store'
import { fill } from './text'

export function Analytics() {
  const { lang, t, state, group } = useCrm()
  const [data, setData] = useState<A | null>(null)
  const rev = state?.rev ?? 0
  useEffect(() => {
    let off = false
    fetch('/api/crm/analytics', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: A | null) => !off && d && setData(d))
      .catch(() => {})
    return () => {
      off = true
    }
  }, [rev])
  const ta = t.analytics
  if (!data) return <div className="h-96 animate-pulse rounded-[22px] bg-white" />
  const maxMoney = Math.max(...data.months.map((m) => Math.max(m.billed, m.paid)), 1)
  const funnelMax = Math.max(...STAGES.map((s) => data.funnel[s]), 1)
  const sources = (Object.entries(data.sources) as [Source, number][]).sort((a, b) => b[1] - a[1])
  const srcMax = Math.max(...sources.map(([, n]) => n), 1)
  return (
    <>
      <PageHead title={ta.title} sub={ta.sub} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-3">
        <Kpi label={ta.active} value={data.activeStudents} sub={ta.students} />
        <Kpi label={ta.attendance} value={data.attendance === null ? '—' : pct(data.attendance)} />
        <Kpi label={ta.conversion} value={pct(data.conversion)} sub={ta.conversionSub} />
      </div>

      <Card title={ta.revenue} className="mt-6">
        <div className="flex h-[220px] items-end gap-3 sm:gap-6" role="img" aria-label={data.months.map((m) => `${monthName(m.month, lang)}: ${money(m.paid, lang)}`).join('; ')}>
          {data.months.map((m, i) => (
            <div key={m.month} className="flex h-full flex-1 flex-col justify-end">
              <span className="mb-1.5 text-center font-mono text-[12px] tabular">{moneyShort(m.paid, lang)}</span>
              <div className="relative flex-1">
                <div className="absolute inset-x-0 bottom-0 rounded-t-lg border border-dashed border-rule-2" style={{ height: `${(m.billed / maxMoney) * 100}%` }} />
                <div className={cx('absolute inset-x-[18%] bottom-0 rounded-t-lg', i === data.months.length - 1 ? 'bg-red' : 'bg-ink')} style={{ height: `${(m.paid / maxMoney) * 100}%` }} />
              </div>
              <span className="mt-2 text-center text-[12.5px] text-muted">{monthName(m.month, lang).slice(0, 3)}</span>
              <span className="text-center text-[11.5px] text-faint">
                {m.students} {ta.students}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-4 flex flex-wrap gap-4 text-[12.5px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-ink" />
            {ta.paid}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm border border-dashed border-rule-2" />
            {ta.billed}
          </span>
        </p>
      </Card>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card title={ta.funnel}>
          <ul className="space-y-2.5">
            {STAGES.map((s) => (
              <li key={s} className="grid grid-cols-[140px_1fr_40px] items-center gap-3 text-[13.5px]">
                <span className="truncate">{STAGE[s][lang]}</span>
                <span className="h-2.5 rounded-full bg-soft">
                  <span className={cx('block h-full rounded-full', s === 'won' ? 'bg-ok' : s === 'lost' ? 'bg-rule-2' : 'bg-ink')} style={{ width: `${(data.funnel[s] / funnelMax) * 100}%` }} />
                </span>
                <span className="text-right font-mono tabular">{data.funnel[s]}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={ta.sources}>
          <ul className="space-y-2.5">
            {sources.map(([s, n]) => (
              <li key={s} className="grid grid-cols-[140px_1fr_40px] items-center gap-3 text-[13.5px]">
                <span className="truncate">{SOURCE[s][lang]}</span>
                <span className="h-2.5 rounded-full bg-soft">
                  <span className={cx('block h-full rounded-full', s === 'site' ? 'bg-red' : 'bg-ink')} style={{ width: `${(n / srcMax) * 100}%` }} />
                </span>
                <span className="text-right font-mono tabular">{n}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title={ta.groups} className="mt-6" pad={false}>
        <ul className="divide-y divide-rule">
          {data.groups.map((g) => {
            const gr = group(g.id)
            const delta = g.first !== null && g.last !== null ? g.last - g.first : null
            return (
              <li key={g.id} className="grid grid-cols-[minmax(0,1fr)_60px_70px] items-center gap-3 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_60px_70px_200px]">
                <span className="flex min-w-0 items-center gap-2">
                  {gr && <SubjectDot subject={gr.subject} />}
                  <span className="truncate text-[14px] font-medium">{gr?.name[lang]}</span>
                </span>
                <span className="text-right font-mono text-[13px] text-muted tabular">{g.count}</span>
                <span className="text-right">
                  <AttBadge value={g.att} />
                </span>
                <span className="col-span-3 flex items-center gap-2 text-[13px] sm:col-span-1 sm:justify-end">
                  {g.first !== null && g.last !== null ? (
                    <>
                      <span className="font-mono text-muted tabular">{pct(g.first)}</span>
                      <ArrowIcon className="size-3.5 text-faint" />
                      <span className="font-mono font-semibold tabular">{pct(g.last)}</span>
                      {delta !== null && <span className={cx('font-mono text-[12px] tabular', delta >= 0 ? 'text-ok' : 'text-bad')}>{delta >= 0 ? '+' : ''}{Math.round(delta * 100)}</span>}
                    </>
                  ) : (
                    <span className="text-faint">—</span>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
        <p className="flex items-center gap-1.5 border-t border-rule px-5 py-3 text-[12.5px] text-muted">
          {ta.first} <ArrowIcon className="size-3.5" /> {ta.last}
        </p>
      </Card>

      <Card title={ta.teachers} className="mt-6" pad={false}>
        <ul className="divide-y divide-rule">
          {data.teachers.map((x) => {
            const tc = TEACHERS.find((y) => y.id === x.id)
            return (
              <li key={x.id} className="flex items-center gap-3 px-5 py-3">
                {tc && <Avatar name={tc.name[lang]} photo={tc.photo} size={36} />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">{tc?.name[lang]}</span>
                  <span className="block truncate text-[12.5px] text-muted">{tc?.role[lang]}</span>
                </span>
                <span className="text-right text-[13px] text-muted">
                  {fill(ta.lessonsMonth, { n: x.lessons })}
                  <br />
                  {fill(ta.studentsN, { n: x.students })}
                </span>
              </li>
            )
          })}
        </ul>
      </Card>
    </>
  )
}

export function Settings() {
  const { lang, t, state, staff, act, toast } = useCrm()
  const ts = t.settings
  const [confirm, setConfirm] = useState(false)
  if (!state) return <div className="h-96 animate-pulse rounded-[22px] bg-white" />
  const director = staff.role === 'director'
  return (
    <>
      <PageHead title={ts.title} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card title={ts.centre}>
          <p className="text-[15px] font-semibold">AKSIOMA · {CENTRE.tagline[lang]}</p>
          <p className="mt-1 text-[14px]">
            {CENTRE.city[lang]}, {CENTRE.address[lang]}
          </p>
          <p className="text-[14px] text-muted">{CENTRE.building[lang]}</p>
          <p className="mt-3 font-mono text-[14px] tabular">{formatPhone(CENTRE.phone.replace(/\s/g, ''))}</p>
          <p className="text-[14px] text-muted">
            Telegram @{CENTRE.telegram} · Instagram @{CENTRE.instagram}
          </p>
        </Card>
        <Card title={ts.prices}>
          <ul className="space-y-2.5">
            {TRACKS.map((tr) => (
              <li key={tr.id} className="flex items-baseline justify-between gap-4">
                <span className="text-[14px]">{tr.name[lang]}</span>
                <span className="font-mono text-[14px] font-semibold tabular">{money(tr.price, lang)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={ts.groups} pad={false}>
          <ul className="divide-y divide-rule">
            {state.groups.map((g) => (
              <li key={g.id} className="flex items-center gap-3 px-5 py-2.5">
                <SubjectDot subject={g.subject} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">{g.name[lang]}</span>
                  <span className="block text-[12px] text-muted">
                    {daysLabel(g.days, lang)}, {g.time} · {num(g.count)}/{g.capacity}
                  </span>
                </span>
                <button
                  role="switch"
                  aria-checked={g.open}
                  aria-label={g.name[lang]}
                  onClick={() => act({ type: 'group.open', id: g.id, open: !g.open }).then((r) => r.ok && toast(t.toast.saved))}
                  className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors', g.open ? 'bg-ink' : 'bg-rule-2')}
                >
                  <span className={cx('absolute top-1 size-5 rounded-full bg-white shadow transition-[left]', g.open ? 'left-6' : 'left-1')} />
                </button>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={ts.staff}>
          <ul className="space-y-3">
            {[
              { name: 'Гульноза Ахмедова', role: 'admin', pin: '1111' },
              { name: 'Нигора Рахимова', role: 'teacher', pin: '2222' },
              { name: lang === 'ru' ? 'Руководитель центра' : 'Markaz rahbari', role: 'director', pin: '3333' },
            ].map((s) => (
              <li key={s.role} className="flex items-start gap-3">
                <Avatar name={s.name} size={34} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-medium">{s.name}</span>
                  <span className="block text-[12.5px] text-muted">{ts.roles[s.role]}</span>
                </span>
                <span className="font-mono text-[12.5px] text-muted tabular">PIN {s.pin}</span>
              </li>
            ))}
          </ul>
        </Card>
        {director && (
          <Card title={ts.demo} className="lg:col-span-2">
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="text-[15px] font-medium">{ts.sim}</p>
                <p className="mt-1 max-w-[60ch] text-[13.5px] text-muted">{ts.simText}</p>
              </div>
              <button role="switch" aria-checked={state.sim} aria-label={ts.sim} onClick={() => act({ type: 'sim', on: !state.sim })} className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors', state.sim ? 'bg-ink' : 'bg-rule-2')}>
                <span className={cx('absolute top-1 size-5 rounded-full bg-white shadow transition-[left]', state.sim ? 'left-6' : 'left-1')} />
              </button>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-rule pt-5">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium">{ts.reset}</p>
                <p className="mt-1 text-[13.5px] text-muted">{ts.resetText}</p>
              </div>
              {confirm ? (
                <Pill
                  size="sm"
                  onClick={async () => {
                    const r = await act({ type: 'demo.reset' })
                    setConfirm(false)
                    if (r.ok) toast(t.toast.reset)
                  }}
                >
                  {ts.resetConfirm}
                </Pill>
              ) : (
                <Pill tone="line" size="sm" onClick={() => setConfirm(true)}>
                  {ts.reset}
                </Pill>
              )}
            </div>
          </Card>
        )}
      </div>
    </>
  )
}
