'use client'
/**
 * A request from the first call to the first payment: who and what for, the site diagnostic, the trial lesson,
 * and the enrolment form (the centre's anketa) that turns it into a student with a bill and app access.
 */
import { useState } from 'react'
import { roomById, teacherById } from '@core/centre'
import { LEVELS, TOPIC_WORDS, groupsFor, suggestGroups } from '@core/diag'
import { ago, dayLabel, daysLabel, formatPhone, gradeLabel, hhmm, money, normalizePhone, telHref, typePhone } from '@core/domain'
import { CONTACT, GOAL, PAY, SOURCE, STAGE, SUBJECT } from '@core/i18n'
import type { Lead, PayMethod, Source, Subject } from '@core/types'
import { trackById } from '@core/centre'
import { useNow } from '@/components/hooks'
import { Chip, FieldError, Label, PhoneField, Pill, Segment, TextField, cx } from '@/components/ui'
import { DrawerBody, DrawerHead, Section, SubjectDot, tgHref } from './parts'
import { useCrm, useDrawer } from './store'
import { fill } from './text'

export function LeadDrawer({ id }: { id: string }) {
  const { t, state } = useCrm()
  const { close } = useDrawer()
  const lead = state?.leads.find((l) => l.id === id)
  if (!lead)
    return (
      <DrawerHead onClose={close} label={t.common.close}>
        <p className="text-[15px] text-muted">{state ? t.nav.noResults : t.common.loading}</p>
      </DrawerHead>
    )
  return <LeadBody lead={lead} />
}

function LeadBody({ lead }: { lead: Lead }) {
  const { lang, t, state, act, toast, errorText, group } = useCrm()
  const { close, open } = useDrawer()
  const now = useNow()
  const tl = t.lead
  const [mode, setMode] = useState<'view' | 'trial' | 'enroll' | 'lost'>('view')
  const [note, setNote] = useState(lead.note ?? '')
  const trial = lead.trial ? state?.lessons.find((l) => l.id === lead.trial) : undefined
  const trialGroup = group(trial?.group ?? lead.group)

  async function stage(s: Lead['stage'], reason?: string) {
    const r = await act({ type: 'lead.stage', id: lead.id, stage: s, reason })
    if (r.ok) toast(fill(t.toast.stage, { stage: STAGE[s][lang] }))
    else toast(errorText(r.error, r.extra), 'bad')
    setMode('view')
  }
  async function setTrial(lesson: string) {
    const r = await act({ type: 'lead.trial', id: lead.id, lesson })
    if (r.ok) {
      toast(t.toast.trial)
      setMode('view')
    } else toast(errorText(r.error, r.extra), 'bad')
  }
  async function saveNote() {
    if (note === (lead.note ?? '')) return
    const r = await act({ type: 'lead.note', id: lead.id, note })
    if (r.ok) toast(t.toast.saved)
  }

  const level = lead.diag ? LEVELS[lead.diag.level] : undefined

  return (
    <>
      <DrawerHead onClose={close} label={t.common.close}>
        <p className="text-[13px] text-muted">
          {fill(tl.created, { ago: ago(lead.createdAt, now, lang) })} · {SOURCE[lead.source][lang]}
        </p>
        <h2 className="display-2 mt-1.5 text-[24px]">{lead.name}</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a href={telHref(lead.phone)} className="inline-flex h-10 items-center rounded-full bg-ink px-4 font-mono text-[14px] text-white tabular hover:bg-ink-3">
            {formatPhone(lead.phone)}
          </a>
          <a href={tgHref(lead.phone)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center rounded-full bg-soft px-4 text-[14px] font-medium hover:bg-rule">
            Telegram
          </a>
          <span className="inline-flex h-7 items-center rounded-full bg-soft px-2.5 text-[12.5px] font-medium">{STAGE[lead.stage][lang]}</span>
        </div>
      </DrawerHead>
      <DrawerBody>
        {mode === 'view' && (
          <>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-[15px] sm:grid-cols-4">
              <div>
                <dt className="text-[13px] text-muted">{tl.subject}</dt>
                <dd className="mt-0.5 flex items-center gap-2 font-medium">
                  {lead.subject !== 'both' && <SubjectDot subject={lead.subject} />}
                  {SUBJECT[lead.subject][lang]}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-muted">{tl.grade}</dt>
                <dd className="mt-0.5 font-medium">{gradeLabel(lead.grade, lang) || '—'}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-muted">{tl.goal}</dt>
                <dd className="mt-0.5 font-medium">{GOAL[lead.goal][lang]}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-muted">{tl.contactBy}</dt>
                <dd className="mt-0.5 font-medium">{lead.contact === 'telegram' ? 'Telegram' : CONTACT.call[lang]}</dd>
              </div>
            </dl>

            <Section title={tl.diag}>
              {lead.diag && level ? (
                <div className="rounded-[18px] bg-chalk p-4">
                  <div className="flex items-center gap-1.5" aria-label={`${lead.diag.score}/${lead.diag.total}`}>
                    {Array.from({ length: lead.diag.total }, (_, k) => (
                      <span key={k} className={cx('grid size-7 place-items-center rounded-lg text-[12px] font-semibold', k < lead.diag!.score ? 'bg-ink text-white' : 'border border-dashed border-rule-2 bg-white text-faint')}>
                        {k + 1}
                      </span>
                    ))}
                  </div>
                  <p className="mt-3 text-[16px] font-semibold">{level.title[lang]}</p>
                  {lead.diag.weak.length > 0 && (
                    <p className="mt-1 text-[14px] text-body">
                      {tl.gaps}: {lead.diag.weak.map((w) => TOPIC_WORDS[w]?.[lang] ?? w).join(', ')}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[14px] text-muted">{tl.noDiag}</p>
              )}
            </Section>

            {(trial || lead.kind === 'callback') && (
              <Section title={tl.trialTitle}>
                {trial && trialGroup ? (
                  <div className="flex items-center gap-3 rounded-[18px] bg-white p-4 ring-1 ring-rule">
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-semibold">{trialGroup.name[lang]}</p>
                      <p className="text-[14px] text-muted">
                        {dayLabel(trial.start, now, lang)}, <span className="font-mono tabular">{hhmm(trial.start)}</span> · {roomById(trialGroup.room).name[lang]}
                      </p>
                      {lead.stage === 'new' && <p className="mt-1 text-[13px] font-medium text-red-3">{tl.requested}</p>}
                    </div>
                    {lead.stage === 'new' && (
                      <Pill size="sm" onClick={() => setTrial(trial.id)}>
                        {tl.confirm}
                      </Pill>
                    )}
                  </div>
                ) : (
                  <p className="text-[14px] text-muted">{t.leads.callback}</p>
                )}
              </Section>
            )}

            <Section title={tl.next}>
              <div className="flex flex-wrap gap-2">
                {lead.stage === 'new' && (
                  <Pill tone="ink" size="sm" onClick={() => stage('contacted')}>
                    {tl.contacted}
                  </Pill>
                )}
                {(lead.stage === 'new' || lead.stage === 'contacted' || lead.stage === 'trial') && (
                  <Pill tone={lead.stage === 'trial' ? 'line' : 'red'} size="sm" onClick={() => setMode('trial')}>
                    {tl.pick}
                  </Pill>
                )}
                {lead.stage === 'trial' && (
                  <Pill size="sm" onClick={() => stage('came')}>
                    {tl.came}
                  </Pill>
                )}
                {(lead.stage === 'came' || lead.stage === 'trial' || lead.stage === 'contacted') && (
                  <Pill tone={lead.stage === 'came' ? 'red' : 'line'} size="sm" onClick={() => setMode('enroll')}>
                    {tl.enroll}
                  </Pill>
                )}
                {lead.stage === 'won' && lead.student && (
                  <Pill tone="ink" size="sm" onClick={() => open('student', lead.student!)}>
                    {tl.toStudent}
                  </Pill>
                )}
                {lead.stage === 'lost' && (
                  <Pill tone="ink" size="sm" onClick={() => stage('new')}>
                    {tl.reopen}
                  </Pill>
                )}
                {lead.stage !== 'won' && lead.stage !== 'lost' && (
                  <button onClick={() => setMode('lost')} className="h-10 rounded-full px-4 text-[14px] font-medium text-muted hover:bg-soft hover:text-ink">
                    {tl.lost}
                  </button>
                )}
              </div>
              {lead.stage === 'lost' && lead.lost && <p className="mt-3 text-[14px] text-muted">{tl.lostWhy}: {tl.reasons[lead.lost] ?? lead.lost}</p>}
            </Section>

            <Section title={tl.note}>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} onBlur={saveNote} placeholder={tl.notePh} rows={3} className="w-full resize-none rounded-2xl bg-white px-4 py-3 text-[15px] ring-1 ring-rule-2 outline-none focus:ring-2 focus:ring-ink" />
            </Section>
          </>
        )}

        {mode === 'trial' && <PickTrial lead={lead} onPick={setTrial} onBack={() => setMode('view')} />}
        {mode === 'enroll' && <EnrollForm lead={lead} onBack={() => setMode('view')} />}
        {mode === 'lost' && (
          <section>
            <h3 className="text-[17px] font-semibold">{tl.lostWhy}</h3>
            <div className="mt-4 grid gap-2">
              {Object.entries(tl.reasons).map(([k, v]) => (
                <button key={k} onClick={() => stage('lost', k)} className="flex h-14 items-center rounded-2xl bg-white px-4 text-left text-[15px] font-medium ring-1 ring-rule hover:ring-ink">
                  {v}
                </button>
              ))}
            </div>
            <button onClick={() => setMode('view')} className="mt-4 h-10 text-[14px] font-medium text-muted hover:text-ink">
              {t.common.back}
            </button>
          </section>
        )}
      </DrawerBody>
    </>
  )
}

function PickTrial({ lead, onPick, onBack }: { lead: Lead; onPick: (lesson: string) => void; onBack: () => void }) {
  const { lang, t, state } = useCrm()
  const now = useNow()
  const groups = state?.groups ?? []
  const ids = lead.diag ? groupsFor(lead.diag, groups) : suggestGroups(lead.subject, lead.grade, lead.goal, groups)
  const list = ids.map((id) => groups.find((g) => g.id === id)).filter((g) => !!g)
  return (
    <section>
      <h3 className="text-[17px] font-semibold">{t.lead.pick}</h3>
      <p className="mt-1 text-[14px] text-muted">{t.lead.pickLead}</p>
      <div className="mt-4 space-y-3">
        {list.map((g) => {
          const lessons = (state?.lessons ?? []).filter((l) => l.group === g!.id && !l.cancelled && l.start > now).slice(0, 4)
          return (
            <div key={g!.id} className="rounded-[18px] bg-white p-4 ring-1 ring-rule">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[15px] font-semibold">{g!.name[lang]}</p>
                  <p className="text-[13px] text-muted">
                    {daysLabel(g!.days, lang)}, {g!.time} · {teacherById(g!.teachers[0])?.name[lang]}
                  </p>
                </div>
                <span className={cx('rounded-full px-2.5 py-1 font-mono text-[12px] tabular', g!.free > 0 ? 'bg-ok-bg text-ok' : 'bg-soft text-muted')}>{g!.free > 0 ? fill(t.lead.seats, { n: g!.free }) : t.lead.full}</span>
              </div>
              {g!.free > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {lessons.map((l) => (
                    <button key={l.id} onClick={() => onPick(l.id)} className={cx('h-10 rounded-full px-3.5 text-[13.5px] font-medium ring-1 ring-rule hover:ring-ink', lead.trial === l.id ? 'bg-ink text-white' : 'bg-chalk')}>
                      {dayLabel(l.start, now, lang)}, <span className="font-mono tabular">{hhmm(l.start)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <button onClick={onBack} className="mt-4 h-10 text-[14px] font-medium text-muted hover:text-ink">
        {t.common.back}
      </button>
    </section>
  )
}

const METHODS: PayMethod[] = ['cash', 'card', 'payme', 'click']

/** The centre's anketa, in the CRM: student, school, grade, parent; plus the group and the first payment. */
export function StudentForm({ lead, onBack, onDone }: { lead?: Lead; onBack?: () => void; onDone?: (id: string) => void }) {
  const { lang, t, state, act, toast, errorText } = useCrm()
  const tf = t.form
  const groups = state?.groups ?? []
  const suggested = lead ? (lead.diag ? groupsFor(lead.diag, groups) : suggestGroups(lead.subject, lead.grade, lead.goal, groups)) : []
  const [name, setName] = useState(lead?.name ?? '')
  const [school, setSchool] = useState('')
  const [grade, setGrade] = useState<number>(lead?.grade ?? 8)
  const [phone, setPhone] = useState('')
  const [parentName, setParentName] = useState('')
  const [parentPhone, setParentPhone] = useState(lead ? typePhone(lead.phone) : '')
  const [gid, setGid] = useState<string>(lead?.group ?? suggested[0] ?? groups.find((g) => g.free > 0)?.id ?? '')
  const [method, setMethod] = useState<PayMethod | 'later'>('later')
  const [lang2, setLang2] = useState<'ru' | 'uz'>(lead?.lang ?? lang)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const g = groups.find((x) => x.id === gid)

  async function submit() {
    const e: Record<string, string> = {}
    if (name.trim().length < 2) e.name = t.errors.name_required
    if (parentName.trim().length < 2) e.parentName = t.errors.parent_required
    if (!normalizePhone(parentPhone)) e.parentPhone = t.errors.parent_phone_invalid
    if (phone && !normalizePhone(phone)) e.phone = t.errors.phone_invalid
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    const body = { name, school, grade, phone, parentName, parentPhone, group: gid, method: method === 'later' ? undefined : method, lang: lang2 }
    const r = lead ? await act<{ id: string }>({ type: 'lead.enroll', id: lead.id, ...body }) : await act<{ id: string }>({ type: 'student.new', ...body })
    setBusy(false)
    if (!r.ok) {
      toast(errorText(r.error, r.extra), 'bad')
      return
    }
    toast(t.toast.enrolled)
    onDone?.(r.data.id)
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className="space-y-5"
    >
      <p className="text-[14px] leading-relaxed text-muted">{lead ? t.lead.enrollLead : tf.lead}</p>
      <div>
        <Label htmlFor="f-name">{tf.name}</Label>
        <TextField id="f-name" value={name} onChange={setName} placeholder={tf.namePh} invalid={!!errors.name} />
        <FieldError>{errors.name}</FieldError>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-[1fr_auto]">
        <div>
          <Label htmlFor="f-school">{tf.school}</Label>
          <TextField id="f-school" value={school} onChange={setSchool} placeholder={tf.schoolPh} />
        </div>
        <div>
          <Label htmlFor="f-grade">{tf.grade}</Label>
          <select id="f-grade" value={grade} onChange={(e) => setGrade(Number(e.target.value))} className="h-14 w-full rounded-2xl bg-white px-4 text-[16px] ring-1 ring-rule-2 outline-none focus:ring-2 focus:ring-ink sm:w-44">
            {[5, 6, 7, 8, 9, 10, 11, 12, 13].map((x) => (
              <option key={x} value={x}>
                {gradeLabel(x, lang)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <Label htmlFor="f-phone">{tf.phone}</Label>
        <PhoneField id="f-phone" value={phone} onChange={setPhone} invalid={!!errors.phone} />
        <p className="mt-1.5 text-[13px] text-muted">{tf.phoneHint}</p>
        <FieldError>{errors.phone}</FieldError>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="f-pname">{tf.parentName}</Label>
          <TextField id="f-pname" value={parentName} onChange={setParentName} placeholder={tf.parentNamePh} invalid={!!errors.parentName} />
          <FieldError>{errors.parentName}</FieldError>
        </div>
        <div>
          <Label htmlFor="f-pphone">{tf.parentPhone}</Label>
          <PhoneField id="f-pphone" value={parentPhone} onChange={setParentPhone} invalid={!!errors.parentPhone} />
          <FieldError>{errors.parentPhone}</FieldError>
        </div>
      </div>
      <div>
        <Label>{tf.group}</Label>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
          {[...new Set([...suggested, ...groups.map((x) => x.id)])].map((id) => {
            const x = groups.find((y) => y.id === id)!
            return (
              <button
                type="button"
                key={id}
                disabled={x.free <= 0}
                onClick={() => setGid(id)}
                className={cx('flex items-center gap-3 rounded-2xl px-3.5 py-3 text-left ring-1 transition disabled:opacity-40', gid === id ? 'bg-ink text-white ring-ink' : 'bg-white ring-rule hover:ring-ink')}
              >
                <SubjectDot subject={x.subject} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">{x.name[lang]}</span>
                  <span className={cx('block truncate text-[12.5px]', gid === id ? 'text-white/70' : 'text-muted')}>
                    {daysLabel(x.days, lang)}, {x.time} · {x.free > 0 ? fill(t.lead.seats, { n: x.free }) : t.lead.full}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div>
        <Label>
          {tf.pay}
          {g && <span className="ml-2 font-mono text-[14px] font-normal text-muted tabular">{money(trackById(g.track).price, lang)}</span>}
        </Label>
        <div className="flex flex-wrap gap-2">
          <Chip on={method === 'later'} onClick={() => setMethod('later')}>
            {tf.payLater}
          </Chip>
          {METHODS.map((m) => (
            <Chip key={m} on={method === m} onClick={() => setMethod(m)}>
              {PAY[m][lang]}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <Label>{tf.lang}</Label>
        <Segment label={tf.lang} value={lang2} onChange={setLang2} options={[{ v: 'ru', label: 'Русский' }, { v: 'uz', label: "O'zbekcha" }]} className="max-w-[320px]" />
      </div>
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Pill type="submit" size="lg" busy={busy} disabled={busy || !gid}>
          {tf.submit}
        </Pill>
        {onBack && (
          <button type="button" onClick={onBack} className="h-12 px-3 text-[15px] font-medium text-muted hover:text-ink">
            {t.common.back}
          </button>
        )}
      </div>
    </form>
  )
}

function EnrollForm({ lead, onBack }: { lead: Lead; onBack: () => void }) {
  const { t } = useCrm()
  const { open } = useDrawer()
  return (
    <section>
      <h3 className="mb-4 text-[17px] font-semibold">{t.lead.enrollTitle}</h3>
      <StudentForm lead={lead} onBack={onBack} onDone={(id) => open('student', id)} />
    </section>
  )
}

const SOURCES: Source[] = ['call', 'instagram', 'telegram', 'walkin', 'friend', 'site']

export function NewLeadDrawer() {
  const { lang, t, act, toast, errorText } = useCrm()
  const { close, open } = useDrawer()
  const tf = t.leads.form
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [subject, setSubject] = useState<Subject | 'both'>('math')
  const [grade, setGrade] = useState(8)
  const [source, setSource] = useState<Source>('call')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  async function submit() {
    const e: Record<string, string> = {}
    if (name.trim().length < 2) e.name = t.errors.name_required
    if (!normalizePhone(phone)) e.phone = t.errors.phone_invalid
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    const r = await act<{ id: string }>({ type: 'lead.new', name, phone, subject, grade, source, note, lang })
    setBusy(false)
    if (!r.ok) return toast(errorText(r.error, r.extra), 'bad')
    open('lead', r.data.id)
  }
  return (
    <>
      <DrawerHead onClose={close} label={t.common.close}>
        <h2 className="display-2 text-[24px]">{t.leads.add}</h2>
      </DrawerHead>
      <DrawerBody>
        <form
          noValidate
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <div>
            <Label htmlFor="l-name">{tf.name}</Label>
            <TextField id="l-name" value={name} onChange={setName} invalid={!!errors.name} autoFocus />
            <FieldError>{errors.name}</FieldError>
          </div>
          <div>
            <Label htmlFor="l-phone">{tf.phone}</Label>
            <PhoneField id="l-phone" value={phone} onChange={setPhone} invalid={!!errors.phone} />
            <FieldError>{errors.phone}</FieldError>
          </div>
          <div>
            <Label>{tf.subject}</Label>
            <Segment label={tf.subject} value={subject} onChange={setSubject} options={(['math', 'english', 'both'] as const).map((s) => ({ v: s, label: s === 'both' ? (lang === 'ru' ? 'Оба' : 'Ikkalasi') : SUBJECT[s][lang] }))} />
          </div>
          <div>
            <Label htmlFor="l-grade">{tf.grade}</Label>
            <select id="l-grade" value={grade} onChange={(e) => setGrade(Number(e.target.value))} className="h-14 w-full rounded-2xl bg-white px-4 text-[16px] ring-1 ring-rule-2 outline-none focus:ring-2 focus:ring-ink">
              {[5, 6, 7, 8, 9, 10, 11, 12, 13].map((x) => (
                <option key={x} value={x}>
                  {gradeLabel(x, lang)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>{tf.source}</Label>
            <div className="flex flex-wrap gap-2">
              {SOURCES.map((s) => (
                <Chip key={s} on={source === s} onClick={() => setSource(s)}>
                  {SOURCE[s][lang]}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <Label htmlFor="l-note">{tf.note}</Label>
            <textarea id="l-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="w-full resize-none rounded-2xl bg-white px-4 py-3 text-[15px] ring-1 ring-rule-2 outline-none focus:ring-2 focus:ring-ink" />
          </div>
          <Pill type="submit" size="lg" full busy={busy} disabled={busy}>
            {tf.submit}
          </Pill>
        </form>
      </DrawerBody>
    </>
  )
}
