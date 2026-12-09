'use client'
/**
 * The signature of the site: a working diagnostic in a tall white stage. Five questions, easy to hard; a tap answers
 * and shows the right answer at once; the result names the level, the gaps and the group to try, and books the trial
 * with everything already filled in. Scored again on the server when the request is sent.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { BANDS, LEVELS, QUESTIONS, TOPIC_WORDS, groupsFor, scoreDiag } from '@core/diag'
import { dayLabel, daysLabel, hhmm } from '@core/domain'
import type { SiteGroup } from '@core/api'
import type { Band, Diag } from '@core/types'
import { useClientNow } from '@/components/hooks'
import { Chip, MathText, Pill, Segment, cx } from '@/components/ui'
import { fill } from './text'
import { useSite } from './state'

const MATH_BANDS: Band[] = ['m56', 'm78', 'm911']

export function Diagnostic() {
  const { lang, t, data, book, diagSubject } = useSite()
  const td = t.diag
  const [band, setBand] = useState<Band>('m78')
  const [answers, setAnswers] = useState<number[]>([])
  const [picked, setPicked] = useState<number | null>(null)
  const [result, setResult] = useState<Diag | null>(null)
  const [touched, setTouched] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clientNow = useClientNow()
  const now = data?.now ?? clientNow ?? 0

  const qs = QUESTIONS[band]
  const i = answers.length
  const q = qs[Math.min(i, qs.length - 1)]
  const subject = band === 'en' ? 'english' : 'math'

  // "Проверить уровень" buttons elsewhere on the page switch the subject here
  const [seen, setSeen] = useState(0)
  if (diagSubject.n !== seen) {
    setSeen(diagSubject.n)
    if (diagSubject.n > 0) {
      const want: Band = diagSubject.subject === 'english' ? 'en' : band === 'en' ? 'm78' : band
      if (want !== band || result) {
        setBand(want)
        setAnswers([])
        setPicked(null)
        setResult(null)
      }
    }
  }

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  function restart(b: Band = band) {
    if (timer.current) clearTimeout(timer.current)
    setBand(b)
    setAnswers([])
    setPicked(null)
    setResult(null)
  }

  function answer(k: number) {
    if (picked !== null || result) return
    setTouched(true)
    setPicked(k)
    const right = k === q.answer
    timer.current = setTimeout(
      () => {
        const next = [...answers, k]
        setAnswers(next)
        setPicked(null)
        if (next.length === qs.length) setResult(scoreDiag(band, next, Date.now()))
      },
      right ? 700 : 1500,
    )
  }

  const fits = useMemo(() => {
    if (!result || !data) return []
    return groupsFor(result, data.groups)
      .map((id) => data.groups.find((g) => g.id === id))
      .filter((g): g is SiteGroup => !!g && g.free > 0)
      .slice(0, 2)
  }, [result, data])

  return (
    <div className="relative flex min-h-[560px] flex-col overflow-hidden rounded-[32px] bg-white shadow-[var(--shadow-lift)] ring-1 ring-rule md:min-h-[600px]">
      {/* the notebook margin */}
      <span aria-hidden className="absolute inset-y-0 left-7 w-[2px] bg-red/55 md:left-9" />
      <div className="relative flex flex-1 flex-col py-6 pr-5 pl-12 md:py-8 md:pr-8 md:pl-16">
        <p className="text-[15px] font-semibold">{td.title}</p>
        <Segment
          className="mt-4 max-w-[300px]"
          label={td.subject}
          value={subject}
          onChange={(s) => restart(s === 'english' ? 'en' : 'm78')}
          options={[
            { v: 'math', label: td.math },
            { v: 'english', label: td.english },
          ]}
        />
        {subject === 'math' && (
          <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={td.band}>
            {MATH_BANDS.map((b) => (
              <Chip key={b} on={band === b} onClick={() => restart(b)} className="h-9 px-3.5 text-[14px]">
                {BANDS.find((x) => x.id === b)!.label[lang]}
              </Chip>
            ))}
          </div>
        )}

        {!result ? (
          <div className="mt-6 flex flex-1 flex-col" aria-live="polite">
            <div className="flex items-center gap-3">
              <div className="flex gap-1.5" aria-hidden>
                {qs.map((x, k) => (
                  <span
                    key={x.id}
                    className={cx(
                      'h-1.5 w-7 rounded-full transition-colors duration-300',
                      k < i ? (answers[k] === qs[k].answer ? 'bg-ink' : 'bg-red') : k === i ? 'bg-ink/30' : 'bg-rule',
                    )}
                  />
                ))}
              </div>
              <span className="text-[13px] text-muted tabular">{fill(td.step, { n: Math.min(i + 1, qs.length), total: qs.length })}</span>
            </div>
            <div key={q.id} className="[animation:rise_420ms_var(--ease-out)_both]">
              <p className="mt-5 text-[16px] text-body">{q.q[lang]}</p>
              {q.expr && (
                <p className={cx('mt-3 leading-tight text-ink', band === 'en' ? 'text-[21px] font-medium md:text-[24px]' : 'text-[30px] font-[560] tracking-[-0.01em] md:text-[36px]')}>
                  <MathText text={q.expr} />
                </p>
              )}
              <div className="mt-6 grid grid-cols-2 gap-2.5">
                {q.options.map((o, k) => {
                  const state = picked === null ? 'idle' : k === q.answer ? 'right' : k === picked ? 'wrong' : 'dim'
                  return (
                    <button
                      key={k}
                      data-option={k}
                      onClick={() => answer(k)}
                      disabled={picked !== null}
                      aria-label={`${o.replace(/[{}^_]/g, '')}`}
                      className={cx(
                        'relative flex min-h-[64px] items-center justify-center rounded-2xl px-3 py-3 text-center text-[18px] font-medium transition-[background-color,box-shadow,color,transform,opacity] duration-200 active:scale-[0.97]',
                        band === 'en' && 'text-[16px]',
                        state === 'idle' && 'bg-chalk ring-1 ring-rule hover:bg-white hover:ring-ink',
                        state === 'right' && 'bg-ok-bg text-ok ring-2 ring-ok',
                        state === 'wrong' && 'bg-bad-bg text-bad ring-2 ring-bad [animation:shake_420ms_ease-in-out]',
                        state === 'dim' && 'bg-chalk opacity-45',
                      )}
                    >
                      <MathText text={o} />
                      {state === 'right' && (
                        <span className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-ok text-white [animation:pop_420ms_var(--ease-out)_both]" aria-hidden>
                          <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
                            <path d="M5 12.5l4.5 4.5L19 7.5" />
                          </svg>
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
              <div className="mt-4 h-6 text-[14px]">
                {picked === null ? (
                  <button onClick={() => answer(-1)} className="font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
                    {td.dontKnow}
                  </button>
                ) : picked === q.answer ? (
                  <span className="font-semibold text-ok">{td.right}</span>
                ) : (
                  <span className="font-semibold text-bad">
                    {fill(td.wrong, { answer: '' })}
                    <MathText text={q.options[q.answer]} />
                  </span>
                )}
              </div>
            </div>
            {/* the oversized pointer from the reference: shows the stage is for touching, disappears after the first answer */}
            {!touched && (
              <svg aria-hidden viewBox="0 0 32 32" className="pointer-events-none absolute right-[3%] bottom-[30%] hidden size-12 drop-shadow-[0_6px_10px_rgb(0_0_0/0.22)] [animation:rise_700ms_900ms_var(--ease-out)_both] md:block">
                <path d="M7 4l18 11.5-8 1.7 4.6 9.2-3.6 1.8-4.6-9.2-6.4 5.4z" fill="#141414" stroke="white" strokeWidth={2.4} strokeLinejoin="round" />
              </svg>
            )}
          </div>
        ) : (
          <Result result={result} fits={fits} now={now} onRestart={() => restart()} onBook={(g) => book({ diag: { band, answers, result }, subject, group: g })} />
        )}
        <p className="mt-5 text-[12.5px] leading-snug text-muted">{td.note}</p>
      </div>
    </div>
  )
}

function Result({ result, fits, now, onRestart, onBook }: { result: Diag; fits: SiteGroup[]; now: number; onRestart: () => void; onBook: (group?: string) => void }) {
  const { lang, t } = useSite()
  const td = t.diag
  const level = LEVELS[result.level]
  return (
    <div className="mt-6 flex flex-1 flex-col [animation:rise_480ms_var(--ease-out)_both]" aria-live="polite">
      <div className="flex items-center gap-2" aria-label={fill(td.score, { score: result.score, total: result.total })}>
        {Array.from({ length: result.total }, (_, k) => (
          <span key={k} className={cx('grid size-7 place-items-center rounded-lg text-[12px] font-semibold', k < result.score ? 'bg-ink text-white' : 'border border-dashed border-rule-2 bg-white text-faint')}>
            {k + 1}
          </span>
        ))}
        <span className="ml-1 text-[14px] text-muted">{fill(td.score, { score: result.score, total: result.total })}</span>
      </div>
      <h3 className="display-2 mt-5 text-[26px] md:text-[30px]">{level.title[lang]}</h3>
      <p className="mt-2 text-[15px] leading-relaxed text-body">{level.text[lang]}</p>
      <p className="mt-4 text-[13px] font-medium text-muted">{result.weak.length ? td.gaps : td.noGaps}</p>
      {result.weak.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {result.weak.map((w) => (
            <span key={w} className="rounded-full bg-red-bg px-3 py-1 text-[13px] font-medium text-red-3">
              {TOPIC_WORDS[w]?.[lang] ?? w}
            </span>
          ))}
        </div>
      )}
      {fits[0] && (
        <div className="mt-5 rounded-[20px] bg-chalk p-4">
          <p className="text-[12.5px] font-medium text-muted">{td.fits}</p>
          <p className="mt-1 text-[17px] font-semibold">{fits[0].name[lang]}</p>
          <p className="text-[14px] text-muted">
            {daysLabel(fits[0].days, lang)}, {fits[0].time} · {fill(td.seats, { n: fits[0].free })}
          </p>
          {fits[0].next[0] && now > 0 && <p className="mt-1 text-[14px] text-ink">{fill(td.next, { day: dayLabel(fits[0].next[0].start, now, lang), time: hhmm(fits[0].next[0].start) })}</p>}
        </div>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
        <Pill onClick={() => onBook(fits[0]?.id)}>{td.book}</Pill>
        <button onClick={onRestart} className="h-12 px-3 text-[15px] font-medium text-muted hover:text-ink">
          {td.again}
        </button>
      </div>
    </div>
  )
}
