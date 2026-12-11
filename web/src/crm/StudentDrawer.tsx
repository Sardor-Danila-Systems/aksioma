'use client'
/** A student's card: parent contacts, groups, attendance, test results, bills and payments, and the anketa. */
import { useState } from 'react'
import type { StudentDetail } from '@core/api'
import { daysLabel, dateLong, dateShort, formatPhone, formatScore, gradeLabel, hhmm, money, monthName, normalizePhone, owed, scoreShare, telHref, typePhone } from '@core/domain'
import { PAY } from '@core/i18n'
import type { PayMethod } from '@core/types'
import { useNow } from '@/components/hooks'
import { Chip, FieldError, Label, PhoneField, Pill, TextField, cx } from '@/components/ui'
import { StudentForm } from './LeadDrawer'
import { AttBadge, DrawerBody, DrawerHead, MarkCell, MoneyState, Section, SubjectDot, Tabs, tgHref } from './parts'
import { useCrm, useDetail, useDrawer } from './store'
import { fill } from './text'

type Tab = 'overview' | 'attendance' | 'tests' | 'money' | 'profile'

export function StudentDrawer({ id, tab: initial }: { id: string; tab?: string }) {
  const { lang, t, student, group } = useCrm()
  const { close } = useDrawer()
  const { data } = useDetail<StudentDetail>(`/api/crm/student/${id}`)
  const [tab, setTab] = useState<Tab>((['overview', 'attendance', 'tests', 'money', 'profile'] as Tab[]).includes(initial as Tab) ? (initial as Tab) : 'overview')
  const row = student(id) ?? data?.student
  const ts = t.student
  if (!row)
    return (
      <DrawerHead onClose={close} label={t.common.close}>
        <p className="text-[15px] text-muted">{t.common.loading}</p>
      </DrawerHead>
    )
  return (
    <>
      <DrawerHead onClose={close} label={t.common.close}>
        <p className="text-[13px] text-muted">
          {gradeLabel(row.grade, lang)}
          {row.school ? ` · ${row.school}` : ''}
        </p>
        <h2 className="display-2 mt-1.5 text-[24px]">{row.name}</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {row.groups.map((g) => {
            const gr = group(g)
            return (
              gr && (
                <span key={g} className="inline-flex h-8 items-center gap-2 rounded-full bg-soft px-3 text-[13px] font-medium">
                  <SubjectDot subject={gr.subject} />
                  {gr.name[lang]}
                </span>
              )
            )
          })}
          <MoneyState debt={row.debt} soon={row.soon} lang={lang} t={t.students} />
        </div>
        <div className="mt-4">
          <Tabs
            label={row.name}
            value={tab}
            onChange={setTab}
            items={(['overview', 'attendance', 'tests', 'money', 'profile'] as Tab[]).map((v) => ({ v, label: ts.tabs[v] }))}
          />
        </div>
      </DrawerHead>
      <DrawerBody>
        {!data ? (
          <div className="h-48 animate-pulse rounded-[18px] bg-white" />
        ) : tab === 'overview' ? (
          <Overview d={data} onTab={setTab} />
        ) : tab === 'attendance' ? (
          <Attendance d={data} />
        ) : tab === 'tests' ? (
          <Tests d={data} />
        ) : tab === 'money' ? (
          <Money d={data} />
        ) : (
          <Profile d={data} />
        )}
      </DrawerBody>
    </>
  )
}

function Overview({ d, onTab }: { d: StudentDetail; onTab: (t: Tab) => void }) {
  const { lang, t, group, act, toast, errorText } = useCrm()
  const now = useNow()
  const ts = t.student
  const s = d.student
  const past = d.lessons.filter((l) => l.start <= now && !l.cancelled).slice(-10)
  const next = d.lessons.filter((l) => l.start > now && !l.cancelled).slice(0, 2)
  const scored = d.tests.filter((x) => x.test.kind !== 'diag')
  const lastTests = scored.slice(-4)
  const [adding, setAdding] = useState(false)

  async function leave(gid: string) {
    const g = group(gid)
    if (!window.confirm(fill(ts.leaveConfirm, { group: g?.name[lang] ?? '' }))) return
    const r = await act({ type: 'student.leave', id: s.id, group: gid })
    if (r.ok) toast(t.toast.left)
    else toast(errorText(r.error, r.extra), 'bad')
  }
  async function add(gid: string) {
    const r = await act({ type: 'student.enroll', id: s.id, group: gid })
    if (r.ok) {
      toast(t.toast.enrolled)
      setAdding(false)
    } else toast(errorText(r.error, r.extra), 'bad')
  }

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
        <div className="rounded-[18px] bg-white p-4 ring-1 ring-rule">
          <p className="text-[13px] text-muted">{ts.parent}</p>
          <p className="mt-0.5 text-[16px] font-semibold">{s.parentName}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={telHref(s.parentPhone)} className="inline-flex h-9 items-center rounded-full bg-ink px-3.5 font-mono text-[13px] text-white tabular hover:bg-ink-3">
              {formatPhone(s.parentPhone)}
            </a>
            <a href={tgHref(s.parentPhone)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center rounded-full bg-soft px-3.5 text-[13px] font-medium hover:bg-rule">
              Telegram
            </a>
          </div>
          <p className={cx('mt-3 text-[13px]', s.parentAppAt ? 'text-ok' : 'text-muted')}>{s.parentAppAt ? fill(ts.appOn, { date: dateShort(s.parentAppAt, lang) }) : ts.appOff}</p>
        </div>
        <div className="rounded-[18px] bg-white p-4 ring-1 ring-rule">
          <p className="text-[13px] text-muted">{ts.balance}</p>
          <p className={cx('mt-0.5 text-[16px] font-semibold', s.debt > 0 && 'text-bad')}>
            {s.debt > 0 ? fill(ts.debt, { amount: money(s.debt, lang) }) : s.soon > 0 ? fill(ts.soon, { amount: money(s.soon, lang) }) : ts.clear}
          </p>
          <div className="mt-3">
            <Pill size="sm" tone={s.debt > 0 ? 'red' : 'ink'} onClick={() => onTab('money')}>
              {ts.pay}
            </Pill>
          </div>
          {s.phone && (
            <p className="mt-3 text-[13px] text-muted">
              {ts.own}: <a href={telHref(s.phone)} className="font-mono tabular hover:underline">{formatPhone(s.phone)}</a>
            </p>
          )}
        </div>
      </div>

      <Section title={ts.groups} action={<button onClick={() => setAdding((x) => !x)} className="h-9 rounded-full bg-soft px-3.5 text-[13px] font-medium hover:bg-rule">{ts.addGroup}</button>}>
        <ul className="space-y-2">
          {d.enrollments
            .filter((e) => !e.to)
            .map((e) => {
              const g = group(e.group)
              if (!g) return null
              return (
                <li key={e.id} className="flex items-center gap-3 rounded-[16px] bg-white px-4 py-3 ring-1 ring-rule">
                  <SubjectDot subject={g.subject} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{g.name[lang]}</p>
                    <p className="truncate text-[13px] text-muted">
                      {daysLabel(g.days, lang)}, {g.time} · {fill(ts.since, { date: dateShort(e.from, lang) })} · {money(e.price, lang)}
                    </p>
                  </div>
                  <button onClick={() => leave(e.group)} className="h-8 rounded-full px-3 text-[13px] font-medium text-muted hover:bg-soft hover:text-bad">
                    {ts.leave}
                  </button>
                </li>
              )
            })}
        </ul>
        {adding && <AddGroup current={d.enrollments.filter((e) => !e.to).map((e) => e.group)} onAdd={add} />}
      </Section>

      <Section title={ts.att} action={<AttBadge value={s.att} />}>
        <div className="flex flex-wrap items-center gap-1.5">
          {past.map((l) => (
            <MarkCell key={l.id} mark={l.mark} lang={lang} title={`${dateShort(l.start, lang)} · ${group(l.group)?.name[lang] ?? ''}`} />
          ))}
          {next.map((l) => (
            <MarkCell key={l.id} lang={lang} title={`${dateShort(l.start, lang)}, ${hhmm(l.start)}`} />
          ))}
        </div>
        {past.length === 0 && <p className="text-[14px] text-muted">{ts.noLessons}</p>}
      </Section>

      <Section title={ts.results}>
        {lastTests.length === 0 ? (
          <p className="text-[14px] text-muted">{ts.noTests}</p>
        ) : (
          <ul className="space-y-2">
            {lastTests.map((x) => (
              <li key={x.test.id} className="flex items-center gap-3 rounded-[16px] bg-white px-4 py-3 ring-1 ring-rule">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium">{x.test.title[lang]}</p>
                  <p className="text-[12.5px] text-muted">
                    {dateShort(x.test.at, lang)}
                    {x.avg !== null && ` · ${fill(ts.avg, { v: formatScore(x.avg, x.test.scale) })}`}
                  </p>
                </div>
                <ScoreBar value={x.value} avg={x.avg} scale={x.test.scale} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  )
}

function ScoreBar({ value, avg, scale }: { value: number; avg: number | null; scale: StudentDetail['tests'][number]['test']['scale'] }) {
  const share = scoreShare(value, scale)
  return (
    <div className="flex w-[150px] items-center gap-2.5">
      <span className="relative h-2 flex-1 rounded-full bg-soft">
        <span className="absolute inset-y-0 left-0 rounded-full bg-ink" style={{ width: `${Math.max(4, share * 100)}%` }} />
        {avg !== null && <span className="absolute -top-1 h-4 w-[2px] rounded bg-red" style={{ left: `${scoreShare(avg, scale) * 100}%` }} aria-hidden />}
      </span>
      <span className="w-12 text-right font-mono text-[14px] font-semibold tabular">{formatScore(value, scale)}</span>
    </div>
  )
}

function AddGroup({ current, onAdd }: { current: string[]; onAdd: (gid: string) => void }) {
  const { lang, t, state } = useCrm()
  return (
    <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
      {(state?.groups ?? [])
        .filter((g) => !current.includes(g.id))
        .map((g) => (
          <button key={g.id} disabled={g.free <= 0} onClick={() => onAdd(g.id)} className="flex items-center gap-3 rounded-2xl bg-chalk px-3.5 py-3 text-left ring-1 ring-rule transition hover:ring-ink disabled:opacity-40">
            <SubjectDot subject={g.subject} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold">{g.name[lang]}</span>
              <span className="block text-[12.5px] text-muted">
                {daysLabel(g.days, lang)}, {g.time} · {g.free > 0 ? fill(t.lead.seats, { n: g.free }) : t.lead.full}
              </span>
            </span>
          </button>
        ))}
    </div>
  )
}

function Attendance({ d }: { d: StudentDetail }) {
  const { lang, t, group } = useCrm()
  const now = useNow()
  const list = d.lessons.filter((l) => l.start <= now).reverse()
  if (!list.length) return <p className="text-[14px] text-muted">{t.student.noLessons}</p>
  return (
    <ul className="divide-y divide-rule overflow-hidden rounded-[18px] bg-white ring-1 ring-rule">
      {list.map((l) => (
        <li key={l.id} className="flex items-center gap-3 px-4 py-3">
          <MarkCell mark={l.mark} lang={lang} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-medium">{l.topic[lang]}</p>
            <p className="truncate text-[12.5px] text-muted">
              {dateShort(l.start, lang)}, {hhmm(l.start)} · {group(l.group)?.name[lang]}
            </p>
          </div>
          {l.cancelled && <span className="text-[12px] text-muted">{t.schedule.cancelled}</span>}
        </li>
      ))}
    </ul>
  )
}

function Tests({ d }: { d: StudentDetail }) {
  const { lang, t, group } = useCrm()
  const ts = t.student
  if (!d.tests.length) return <p className="text-[14px] text-muted">{ts.noTests}</p>
  const byGroup = [...new Set(d.tests.map((x) => x.test.group))]
  return (
    <div className="space-y-8">
      {byGroup.map((gid) => {
        const g = group(gid)
        const list = d.tests.filter((x) => x.test.group === gid)
        const scale = list[0].test.scale
        const W = 520
        const H = 150
        const xs = (i: number) => 24 + (i * (W - 48)) / Math.max(1, list.length - 1)
        const ys = (v: number) => H - 20 - scoreShare(v, scale) * (H - 40)
        return (
          <section key={gid}>
            <h3 className="flex items-center gap-2 text-[15px] font-semibold">
              {g && <SubjectDot subject={g.subject} />}
              {g?.name[lang]}
            </h3>
            <div className="mt-3 rounded-[18px] bg-white p-4 ring-1 ring-rule">
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={list.map((x) => formatScore(x.value, scale)).join(', ')}>
                <path d={list.map((x, i) => `${i ? 'L' : 'M'}${xs(i)},${ys(x.value)}`).join(' ')} fill="none" stroke="var(--color-ink)" strokeWidth={2} strokeLinejoin="round" />
                {list.map((x, i) => (
                  <g key={x.test.id}>
                    <circle cx={xs(i)} cy={ys(x.value)} r={4.5} fill={x.test.kind === 'diag' ? 'white' : i === list.length - 1 ? 'var(--color-red)' : 'var(--color-ink)'} stroke="var(--color-ink)" strokeWidth={1.5} />
                    <text x={xs(i)} y={ys(x.value) - 10} textAnchor="middle" className="fill-[var(--color-ink)] font-mono text-[11px]">
                      {formatScore(x.value, scale)}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
            <ul className="mt-3 divide-y divide-rule overflow-hidden rounded-[18px] bg-white ring-1 ring-rule">
              {list
                .slice()
                .reverse()
                .map((x) => (
                  <li key={x.test.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-medium">{x.test.kind === 'diag' ? ts.diag : x.test.title[lang]}</p>
                      <p className="text-[12.5px] text-muted">
                        {dateLong(x.test.at, lang)}
                        {x.avg !== null && ` · ${fill(ts.avg, { v: formatScore(x.avg, scale) })}`}
                      </p>
                    </div>
                    <span className="font-mono text-[15px] font-semibold tabular">{formatScore(x.value, scale)}</span>
                  </li>
                ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

const METHODS: PayMethod[] = ['cash', 'card', 'payme', 'click']

function Money({ d }: { d: StudentDetail }) {
  const { lang, t, act, toast, errorText, group } = useCrm()
  const ts = t.student
  const s = d.student
  const open = d.invoices.reduce((x, i) => x + owed(i), 0)
  const nextMonth = d.enrollments.filter((e) => !e.to).reduce((x, e) => x + e.price, 0)
  const [amount, setAmount] = useState(String(open || nextMonth))
  const [method, setMethod] = useState<PayMethod>('cash')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function pay() {
    const n = Number(amount.replace(/\D/g, ''))
    setBusy(true)
    setError('')
    const r = await act({ type: 'pay', student: s.id, amount: n, method })
    setBusy(false)
    if (r.ok) toast(fill(t.toast.paid, { amount: money(n, lang) }))
    else setError(errorText(r.error, r.extra))
  }

  return (
    <>
      <section className="rounded-[20px] bg-white p-5 ring-1 ring-rule">
        <h3 className="text-[15px] font-semibold">{ts.pay}</h3>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-[1fr_auto]">
          <div>
            <Label htmlFor="p-amount">{ts.amount}</Label>
            <div className="flex h-14 items-center rounded-2xl bg-white ring-1 ring-rule-2 focus-within:ring-2 focus-within:ring-ink">
              <input id="p-amount" inputMode="numeric" value={amount.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 9))} className="h-full min-w-0 flex-1 rounded-2xl bg-transparent px-4 font-mono text-[18px] tabular outline-none" />
              <span className="pr-4 text-[15px] text-muted">{t.common.sum}</span>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <Label>{ts.method}</Label>
          <div className="flex flex-wrap gap-2">
            {METHODS.map((m) => (
              <Chip key={m} on={method === m} onClick={() => setMethod(m)}>
                {PAY[m][lang]}
              </Chip>
            ))}
          </div>
        </div>
        <FieldError>{error}</FieldError>
        <div className="mt-5">
          <Pill onClick={pay} busy={busy} disabled={busy || !Number(amount)}>
            {ts.payBtn} {amount ? money(Number(amount), lang) : ''}
          </Pill>
        </div>
      </section>

      <Section title={ts.invoices}>
        <ul className="divide-y divide-rule overflow-hidden rounded-[18px] bg-white ring-1 ring-rule">
          {d.invoices.map((i) => (
            <li key={i.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-medium">
                  {monthName(i.month, lang)} {Math.floor(i.month / 100)}
                </p>
                <p className="truncate text-[12.5px] text-muted">{group(i.group)?.name[lang]}</p>
              </div>
              <span className="font-mono text-[14px] tabular">{money(i.amount, lang)}</span>
              <span className={cx('w-24 text-right text-[12.5px] font-medium', i.paid >= i.amount ? 'text-ok' : i.paid > 0 ? 'text-warn' : 'text-bad')}>{i.paid >= i.amount ? ts.paid : i.paid > 0 ? ts.partly : ts.unpaid}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={ts.payments}>
        <ul className="divide-y divide-rule overflow-hidden rounded-[18px] bg-white ring-1 ring-rule">
          {d.payments.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-medium">
                  {PAY[p.method][lang]} · {ts.via[p.via]}
                </p>
                <p className="text-[12.5px] text-muted">
                  {dateLong(p.at, lang)}, {hhmm(p.at)}
                </p>
              </div>
              <span className="font-mono text-[14px] font-semibold tabular">{money(p.amount, lang)}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}

function Profile({ d }: { d: StudentDetail }) {
  const { lang, t, act, toast, errorText } = useCrm()
  const tf = t.form
  const s = d.student
  const [name, setName] = useState(s.name)
  const [school, setSchool] = useState(s.school)
  const [grade, setGrade] = useState(s.grade)
  const [phone, setPhone] = useState(s.phone ? typePhone(s.phone) : '')
  const [parentName, setParentName] = useState(s.parentName)
  const [parentPhone, setParentPhone] = useState(typePhone(s.parentPhone))
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  async function save() {
    const e: Record<string, string> = {}
    if (name.trim().length < 2) e.name = t.errors.name_required
    if (parentName.trim().length < 2) e.parentName = t.errors.parent_required
    if (!normalizePhone(parentPhone)) e.parentPhone = t.errors.parent_phone_invalid
    if (phone && !normalizePhone(phone)) e.phone = t.errors.phone_invalid
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    const r = await act({ type: 'student.update', id: s.id, name, school, grade, phone, parentName, parentPhone })
    setBusy(false)
    if (r.ok) toast(t.toast.saved)
    else toast(errorText(r.error, r.extra), 'bad')
  }
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <div>
        <Label htmlFor="pr-name">{tf.name}</Label>
        <TextField id="pr-name" value={name} onChange={setName} invalid={!!errors.name} />
        <FieldError>{errors.name}</FieldError>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-[1fr_auto]">
        <div>
          <Label htmlFor="pr-school">{tf.school}</Label>
          <TextField id="pr-school" value={school} onChange={setSchool} />
        </div>
        <div>
          <Label htmlFor="pr-grade">{tf.grade}</Label>
          <select id="pr-grade" value={grade} onChange={(e) => setGrade(Number(e.target.value))} className="h-14 w-full rounded-2xl bg-white px-4 text-[16px] ring-1 ring-rule-2 outline-none focus:ring-2 focus:ring-ink sm:w-44">
            {[5, 6, 7, 8, 9, 10, 11, 12, 13].map((x) => (
              <option key={x} value={x}>
                {gradeLabel(x, lang)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <Label htmlFor="pr-phone">{tf.phone}</Label>
        <PhoneField id="pr-phone" value={phone} onChange={setPhone} invalid={!!errors.phone} />
        <FieldError>{errors.phone}</FieldError>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="pr-pname">{tf.parentName}</Label>
          <TextField id="pr-pname" value={parentName} onChange={setParentName} invalid={!!errors.parentName} />
          <FieldError>{errors.parentName}</FieldError>
        </div>
        <div>
          <Label htmlFor="pr-pphone">{tf.parentPhone}</Label>
          <PhoneField id="pr-pphone" value={parentPhone} onChange={setParentPhone} invalid={!!errors.parentPhone} />
          <FieldError>{errors.parentPhone}</FieldError>
        </div>
      </div>
      {d.leads[0] && <p className="text-[13px] text-muted">{fill(t.student.fromLead, { date: dateLong(d.leads[0].createdAt, lang) })}</p>}
      <Pill type="submit" busy={busy} disabled={busy}>
        {t.student.saveProfile}
      </Pill>
    </form>
  )
}

export function NewStudentDrawer() {
  const { t } = useCrm()
  const { close, open } = useDrawer()
  return (
    <>
      <DrawerHead onClose={close} label={t.common.close}>
        <h2 className="display-2 text-[24px]">{t.form.title}</h2>
      </DrawerHead>
      <DrawerBody>
        <StudentForm onDone={(id) => open('student', id)} />
      </DrawerBody>
    </>
  )
}
