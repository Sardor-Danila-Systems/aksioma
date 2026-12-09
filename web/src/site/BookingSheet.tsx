'use client'
/**
 * Trial-lesson booking, one question per step: who studies, which subject, what for, which lesson, how to reach you.
 * The diagnostic, a group row or a price card can start it further along. The request lands in the CRM at once.
 */
import { useMemo, useState } from 'react'
import { CENTRE, roomById, teacherById } from '@core/centre'
import { groupsFor, suggestGroups } from '@core/diag'
import { dayLabel, daysLabel, formatPhone, gradeLabel, hhmm, normalizePhone, typePhone } from '@core/domain'
import { GOAL, SUBJECT } from '@core/i18n'
import type { Goal, Subject } from '@core/types'
import { readSavedContact, useClientNow } from '@/components/hooks'
import { ArrowIcon, FieldError, Label, PhoneField, Pill, Segment, TextField, cx } from '@/components/ui'
import { fill } from './text'
import { useSite, type BookingStart } from './state'

type Step = 'who' | 'subject' | 'goal' | 'time' | 'contact' | 'done'
const STORE = 'aksioma-contact'
const GRADES = [5, 6, 7, 8, 9, 10, 11, 12, 13]

export const routeHref = (lang: 'ru' | 'uz') => `https://yandex.uz/maps/?text=${encodeURIComponent(`${CENTRE.city[lang]}, ${CENTRE.address[lang]}`)}`

export function goalsFor(subject: Subject | 'both' | undefined, grade: number | undefined): Goal[] {
  const g = grade ?? 8
  if (subject === 'english') return g >= 9 ? ['school', 'cefr', 'ielts', 'sat', 'unsure'] : ['school', 'gaps', 'unsure']
  if (subject === 'math') return g >= 9 ? ['school', 'gaps', 'dtm', 'sat', 'unsure'] : ['school', 'gaps', 'unsure']
  return g >= 9 ? ['school', 'dtm', 'sat', 'ielts', 'unsure'] : ['school', 'gaps', 'unsure']
}

export function BookingFlow({ start, onClose }: { start?: BookingStart; onClose: () => void }) {
  const { lang, t, data, refresh } = useSite()
  const tb = t.booking
  const clientNow = useClientNow()
  const now = data?.now ?? clientNow ?? 0
  const fromDiag = !!start?.diag
  const fixedGroup = start?.group

  const steps = useMemo(() => {
    const s: Step[] = []
    if (!fromDiag && !fixedGroup) s.push('who')
    if (!fromDiag && !fixedGroup && !start?.subject) s.push('subject')
    if (!fromDiag && !fixedGroup) s.push('goal')
    if (!start?.lesson) s.push('time')
    s.push('contact')
    return s
  }, [fromDiag, fixedGroup, start])

  const [step, setStep] = useState<Step>(steps[0])
  const [grade, setGrade] = useState<number | undefined>(start?.grade)
  const [subject, setSubject] = useState<Subject | 'both' | undefined>(start?.subject ?? (start?.diag ? (start.diag.band === 'en' ? 'english' : 'math') : undefined))
  const [goal, setGoal] = useState<Goal | undefined>(start?.goal)
  const [lesson, setLesson] = useState<string | undefined>(start?.lesson)
  const [callMe, setCallMe] = useState(false)
  const [name, setName] = useState(() => readSavedContact().name ?? '')
  const [phone, setPhone] = useState(() => typePhone(readSavedContact().phone ?? ''))
  const [contact, setContact] = useState<'call' | 'telegram'>('call')
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string; time?: string }>({})
  const [sending, setSending] = useState(false)

  const index = Math.max(0, steps.indexOf(step))
  const go = (s: Step) => setStep(s)
  const next = () => setStep(steps[Math.min(steps.length - 1, index + 1)])
  const back = () => setStep(steps[Math.max(0, index - 1)])

  const candidates = useMemo(() => {
    if (!data) return []
    const ids = fixedGroup ? [fixedGroup] : start?.diag ? groupsFor(start.diag.result, data.groups) : suggestGroups(subject ?? 'math', grade, goal, data.groups)
    return ids.map((id) => data.groups.find((g) => g.id === id)).filter((g) => !!g)
  }, [data, fixedGroup, start, subject, grade, goal])

  const chosen = (() => {
    if (!lesson || !data) return null
    for (const g of data.groups) {
      const l = g.next.find((x) => x.id === lesson)
      if (l) return { g, l }
    }
    return null
  })()

  const summary = chosen ? `${chosen.g.name[lang]} · ${dayLabel(chosen.l.start, now, lang)}, ${hhmm(chosen.l.start)} · ${roomById(chosen.g.room).name[lang]}` : ''

  async function submit() {
    const errs: typeof errors = {}
    if (name.trim().length < 2) errs.name = t.errors.name_required
    const p = normalizePhone(phone)
    if (!p) errs.phone = t.errors.phone_invalid
    setErrors(errs)
    if (errs.name || errs.phone) {
      document.getElementById(errs.name ? 'b-name' : 'b-phone')?.focus()
      return
    }
    setSending(true)
    try {
      const r = await fetch('/api/public', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          kind: 'trial',
          name,
          phone: p,
          contact,
          lang,
          subject: subject ?? 'math',
          grade,
          goal,
          group: chosen?.g.id ?? fixedGroup ?? candidates[0]?.id,
          lesson: callMe ? undefined : lesson,
          band: start?.diag?.band,
          answers: start?.diag?.answers,
        }),
      })
      const out = (await r.json()) as { error?: string }
      if (!r.ok) {
        const code = out.error ?? 'server'
        if (code === 'name_required') setErrors({ name: t.errors.name_required })
        else if (code === 'phone_invalid') setErrors({ phone: t.errors.phone_invalid })
        else if (code === 'group_full' || code === 'lesson_gone') {
          refresh()
          setLesson(undefined)
          setErrors({ time: t.errors[code] })
          setStep('time')
        } else setErrors({ form: fill(t.errors.server, { phone: CENTRE.phone }) })
        return
      }
      try {
        localStorage.setItem(STORE, JSON.stringify({ name: name.trim(), phone: p }))
      } catch {}
      refresh()
      setStep('done')
    } catch {
      setErrors({ form: fill(t.errors.server, { phone: CENTRE.phone }) })
    } finally {
      setSending(false)
    }
  }

  function calendar() {
    if (!chosen) return
    const z = (ts: number) => new Date(ts).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//AKSIOMA//Trial//RU',
      'BEGIN:VEVENT',
      `UID:${chosen.l.id}-${Date.now()}@aksioma`,
      `DTSTAMP:${z(Date.now())}`,
      `DTSTART:${z(chosen.l.start)}`,
      `DTEND:${z(chosen.l.start + 120 * 60_000)}`,
      `SUMMARY:AKSIOMA: ${chosen.g.name[lang]}`,
      `LOCATION:${CENTRE.address[lang]}, ${CENTRE.building[lang]}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
    a.download = 'aksioma-trial.ics'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  const subjects: (Subject | 'both')[] = ['math', 'english', 'both']
  const goals = goalsFor(subject, grade)

  return (
    <>
      <header className="flex shrink-0 items-center gap-3 px-5 pt-3 pb-4 md:px-8 md:pt-6">
        {step !== 'done' && index > 0 ? (
          <button onClick={back} className="grid size-11 place-items-center rounded-full bg-white ring-1 ring-rule-2 transition hover:ring-ink" aria-label={tb.back}>
            <ArrowIcon className="size-5 rotate-180" />
          </button>
        ) : (
          <span className="size-11" />
        )}
        <div className="flex-1">
          {step !== 'done' && steps.length > 1 && (
            <>
              <p className="text-center text-[13px] font-medium text-muted">{fill(tb.step, { n: index + 1, total: steps.length })}</p>
              <div className="mx-auto mt-2 flex w-32 gap-1" aria-hidden>
                {steps.map((s, i) => (
                  <span key={s} className={cx('h-1 flex-1 rounded-full transition-colors duration-300', i <= index ? 'bg-ink' : 'bg-rule-2')} />
                ))}
              </div>
            </>
          )}
        </div>
        <button onClick={onClose} className="grid size-11 place-items-center rounded-full bg-white ring-1 ring-rule-2 transition hover:ring-ink" aria-label={t.nav.close}>
          <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-8 md:px-8" data-lenis-prevent>
        {step === 'who' && (
          <section>
            <h2 className="display-2 text-[26px] md:text-[30px]">{tb.whoTitle}</h2>
            <div className="mt-6 grid grid-cols-3 gap-2">
              {GRADES.map((g) => (
                <button
                  key={g}
                  onClick={() => {
                    setGrade(g)
                    next()
                  }}
                  className={cx(
                    'min-h-14 rounded-2xl px-2 text-[15px] font-medium transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.97]',
                    g >= 12 && 'col-span-3 sm:col-span-1',
                    grade === g ? 'bg-ink text-white' : 'bg-white ring-1 ring-rule hover:ring-ink',
                  )}
                >
                  {gradeLabel(g, lang)}
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 'subject' && (
          <section>
            <h2 className="display-2 text-[26px] md:text-[30px]">{tb.subjectTitle}</h2>
            <div className="mt-6 grid gap-2.5">
              {subjects.map((s) => (
                <OptionRow
                  key={s}
                  on={subject === s}
                  onClick={() => {
                    setSubject(s)
                    next()
                  }}
                  title={s === 'both' ? tb.both : SUBJECT[s][lang]}
                />
              ))}
            </div>
          </section>
        )}

        {step === 'goal' && (
          <section>
            <h2 className="display-2 text-[26px] md:text-[30px]">{tb.goalTitle}</h2>
            <div className="mt-6 grid gap-2.5">
              {goals.map((g) => (
                <OptionRow
                  key={g}
                  on={goal === g}
                  onClick={() => {
                    setGoal(g)
                    next()
                  }}
                  title={GOAL[g][lang]}
                />
              ))}
            </div>
          </section>
        )}

        {step === 'time' && (
          <section>
            <h2 className="display-2 text-[26px] md:text-[30px]">{tb.timeTitle}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-body">{tb.timeLead}</p>
            {start?.diag && <p className="mt-4 inline-flex rounded-full bg-red-bg px-3 py-1.5 text-[13px] font-medium text-red-3">{tb.byDiag}</p>}
            {errors.time && (
              <p role="alert" className="mt-4 rounded-2xl bg-bad-bg px-4 py-3 text-[15px] font-medium text-bad">
                {errors.time}
              </p>
            )}
            <div className="mt-5 space-y-3">
              {!data && <div className="h-40 animate-pulse rounded-[20px] bg-white" />}
              {data && candidates.length === 0 && <p className="rounded-[20px] bg-white p-5 text-[15px] text-body ring-1 ring-rule">{tb.noGroups}</p>}
              {candidates.map((g) => {
                const teacher = teacherById(g.teachers[0])
                return (
                  <div key={g.id} className="rounded-[22px] bg-white p-4 ring-1 ring-rule">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[17px] font-semibold">{g.name[lang]}</p>
                        <p className="mt-0.5 text-[14px] text-muted">
                          {g.level[lang]} · {daysLabel(g.days, lang)}, {g.time}
                        </p>
                        {teacher && <p className="mt-0.5 text-[14px] text-muted">{teacher.name[lang]}</p>}
                      </div>
                      <span className={cx('shrink-0 rounded-full px-2.5 py-1 font-mono text-[12px] tabular', g.free > 0 ? 'bg-ok-bg text-ok' : 'bg-soft text-muted')}>{g.free > 0 ? fill(t.groups.free, { n: g.free }) : t.groups.full}</span>
                    </div>
                    {g.free > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {g.next.slice(0, 3).map((l) => (
                          <button
                            key={l.id}
                            data-lesson={l.id}
                            onClick={() => {
                              setLesson(l.id)
                              setCallMe(false)
                              setErrors({})
                              go('contact')
                            }}
                            className={cx('h-11 rounded-full px-4 text-[14px] font-medium transition-[background-color,box-shadow] duration-150', lesson === l.id ? 'bg-ink text-white' : 'bg-chalk ring-1 ring-rule hover:ring-ink')}
                          >
                            {dayLabel(l.start, now, lang)}, <span className="font-mono tabular">{hhmm(l.start)}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
              <button
                onClick={() => {
                  setCallMe(true)
                  setLesson(undefined)
                  go('contact')
                }}
                className="flex w-full items-center gap-3 rounded-[22px] px-4 py-4 text-left text-[15px] font-medium text-ink ring-1 ring-rule ring-inset transition hover:bg-white hover:ring-ink"
              >
                <span className="flex-1">{tb.callMe}</span>
                <ArrowIcon className="size-5" />
              </button>
            </div>
          </section>
        )}

        {step === 'contact' && (
          <section>
            <h2 className="display-2 text-[26px] md:text-[30px]">{tb.contactTitle}</h2>
            {(summary || callMe) && (
              <button onClick={() => go('time')} disabled={!steps.includes('time')} className="mt-5 flex w-full items-center gap-3 rounded-[18px] bg-white px-4 py-3.5 text-left ring-1 ring-rule transition enabled:hover:ring-ink">
                <span className="size-2.5 shrink-0 rounded-full bg-red" aria-hidden />
                <span className="flex-1 text-[15px] font-medium">{callMe ? tb.callMe : summary}</span>
                {steps.includes('time') && <span className="text-[14px] text-muted underline">{tb.back}</span>}
              </button>
            )}
            <form
              className="mt-6 space-y-5"
              onSubmit={(e) => {
                e.preventDefault()
                submit()
              }}
              noValidate
            >
              <div>
                <Label htmlFor="b-name">{tb.name}</Label>
                <TextField id="b-name" value={name} onChange={setName} placeholder={tb.namePh} invalid={!!errors.name} autoComplete="given-name" />
                <FieldError>{errors.name}</FieldError>
              </div>
              <div>
                <Label htmlFor="b-phone">{tb.phone}</Label>
                <PhoneField id="b-phone" value={phone} onChange={setPhone} invalid={!!errors.phone} />
                <FieldError>{errors.phone}</FieldError>
              </div>
              <div>
                <Label>{tb.how}</Label>
                <Segment
                  label={tb.how}
                  value={contact}
                  onChange={setContact}
                  options={[
                    { v: 'call', label: tb.call },
                    { v: 'telegram', label: tb.telegram },
                  ]}
                />
              </div>
              {errors.form && (
                <p role="alert" className="rounded-2xl bg-bad-bg px-4 py-3 text-[15px] font-medium text-bad">
                  {errors.form}
                </p>
              )}
              <Pill type="submit" size="lg" full busy={sending} disabled={sending}>
                {sending ? tb.sending : tb.submit}
              </Pill>
              <p className="text-[13px] leading-snug text-muted">{tb.consent}</p>
            </form>
          </section>
        )}

        {step === 'done' && (
          <section className="pt-4 text-center">
            <div className="mx-auto grid size-20 place-items-center rounded-full bg-red text-white [animation:pop_560ms_var(--ease-out)_both]">
              <svg viewBox="0 0 24 24" className="size-9" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12.5l4.5 4.5L19 7.5" className="[stroke-dasharray:24] [stroke-dashoffset:24] [animation:draw_420ms_220ms_var(--ease-out)_forwards]" />
              </svg>
            </div>
            <h2 className="display mt-6 text-[34px]">{chosen && !callMe ? tb.doneTitle : tb.doneCallTitle}</h2>
            {chosen && !callMe && <p className="mt-4 text-[17px] font-medium">{summary}</p>}
            <p className="mx-auto mt-3 max-w-[38ch] text-[16px] text-body">{chosen && !callMe ? tb.doneText : tb.doneCall}</p>
            <p className="mt-2 font-mono text-[15px] text-muted tabular">{formatPhone(normalizePhone(phone) ?? '')}</p>
            <div className="mt-8 grid gap-2.5">
              {chosen && !callMe && (
                <Pill tone="ink" size="lg" full onClick={calendar}>
                  {tb.calendar}
                </Pill>
              )}
              <a href={routeHref(lang)} target="_blank" rel="noreferrer" className="inline-flex h-14 items-center justify-center rounded-full bg-white text-[17px] font-medium ring-1 ring-rule-2 transition hover:ring-ink">
                {tb.route}
              </a>
              <button onClick={onClose} className="h-12 text-[16px] font-medium text-muted hover:text-ink">
                {tb.close}
              </button>
            </div>
          </section>
        )}
      </div>
    </>
  )
}

function OptionRow({ on, onClick, title }: { on: boolean; onClick: () => void; title: string }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'group flex min-h-[64px] items-center gap-4 rounded-[20px] px-5 py-4 text-left transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.99]',
        on ? 'bg-ink text-white' : 'bg-white ring-1 ring-rule hover:ring-ink',
      )}
    >
      <span className="flex-1 text-[17px] font-semibold">{title}</span>
      <ArrowIcon className="size-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
    </button>
  )
}
