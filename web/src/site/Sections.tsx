'use client'
/** The middle of the page: proof capsules, directions and exams, the method, prices, live groups, teachers. */
import { useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { CENTRE, TEACHERS, TRACKS, roomById, teacherById } from '@core/centre'
import { dayLabel, daysLabel, hhmm, num } from '@core/domain'
import { EXAM, EXAMS } from '@core/i18n'
import type { Subject } from '@core/types'
import { useClientNow } from '@/components/hooks'
import { scrollToId } from '@/components/SmoothScroll'
import { ArrowIcon, Chip, Pill, cx } from '@/components/ui'
import { fill } from './text'
import { useSite } from './state'

gsap.registerPlugin(useGSAP, ScrollTrigger)

export const Wrap = ({ children, className }: { children: React.ReactNode; className?: string }) => <div className={cx('mx-auto max-w-[1216px] px-4 sm:px-8', className)}>{children}</div>

export function Capsules() {
  const { t } = useSite()
  return (
    <section className="bg-white pt-10 md:pt-14" aria-label={t.hero.note}>
      <Wrap className="grid gap-3 sm:grid-cols-3 sm:gap-5 lg:gap-9">
        {t.capsules.map((c) => (
          <div key={c.big} className="flex flex-col items-center justify-center gap-2 rounded-[44px] border border-rule px-4 py-7 text-center md:py-8">
            <span className="font-display text-[24px] font-[520] tracking-[-0.02em] md:text-[28px]">{c.big}</span>
            <span className="text-[15px] text-muted">{c.text}</span>
          </div>
        ))}
      </Wrap>
    </section>
  )
}

export function Directions() {
  const { lang, t, book, checkLevel } = useSite()
  const td = t.directions
  const cards: { id: Subject; photo: string; data: typeof td.math }[] = [
    { id: 'math', photo: '/photos/math.webp', data: td.math },
    { id: 'english', photo: '/photos/english.webp', data: td.english },
  ]
  return (
    <section id="directions" className="scroll-mt-20 bg-white py-20 md:py-28">
      <Wrap>
        <h2 className="display-2 text-[32px] md:text-[44px]">{td.title}</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2 md:gap-7">
          {cards.map((c) => (
            <article key={c.id} className="flex flex-col overflow-hidden rounded-[28px] bg-chalk">
              <img src={c.photo} alt="" className="aspect-[16/10] w-full object-cover" loading="lazy" />
              <div className="flex flex-1 flex-col p-6 md:p-8">
                <h3 className="display-2 text-[26px] md:text-[30px]">{c.data.title}</h3>
                <p className="mt-3 max-w-[48ch] text-[16px] leading-relaxed text-body">{c.data.text}</p>
                <ul className="mt-5 space-y-2.5">
                  {c.data.points.map((p) => (
                    <li key={p} className="flex gap-3 text-[15px] leading-snug">
                      <span aria-hidden className="mt-[7px] h-[2px] w-3 shrink-0 bg-red" />
                      {p}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-7">
                  <Pill size="sm" onClick={() => book({ subject: c.id })}>
                    {td.book}
                  </Pill>
                  <button
                    onClick={() => {
                      checkLevel(c.id)
                      scrollToId('top')
                    }}
                    className="h-10 rounded-full px-4 text-[15px] font-medium text-ink ring-1 ring-rule-2 ring-inset transition hover:bg-white hover:ring-ink"
                  >
                    {td.check}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-16 md:mt-20">
          <h3 className="display-2 text-[24px] md:text-[28px]">{td.exams}</h3>
          <dl className="mt-6 grid gap-x-12 sm:grid-cols-2">
            {EXAMS.map((e) => (
              <div key={e} className="flex items-baseline justify-between gap-4 border-t border-rule py-4">
                <dt className="font-display text-[19px] font-[520] tracking-[-0.01em] md:text-[22px]">{EXAM[e][lang]}</dt>
                <dd className="text-right text-[14px] text-muted">{td.examsText[e]}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Wrap>
    </section>
  )
}

/** A small progress chart for the method row; the line draws itself once when scrolled into view. */
function ProgressSample() {
  const { t } = useSite()
  const tm = t.method
  const values = [52, 58, 61, 66, 71, 76]
  const ref = useRef<SVGSVGElement>(null)
  const W = 460
  const H = 220
  const x = (i: number) => 58 + (i * (W - 92)) / values.length
  const y = (v: number) => H - 30 - ((v - 40) / 50) * (H - 60)
  const path = values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const line = ref.current?.querySelector<SVGPathElement>('[data-line]')
        if (!line) return
        const len = line.getTotalLength()
        gsap.fromTo(line, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: ref.current, start: 'top 80%', once: true } })
        gsap.from(ref.current!.querySelectorAll('[data-dot]'), { scale: 0, transformOrigin: 'center', duration: 0.45, stagger: 0.18, delay: 0.2, ease: 'back.out(2)', scrollTrigger: { trigger: ref.current, start: 'top 80%', once: true } })
      })
      return () => mm.revert()
    },
    { scope: ref },
  )
  return (
    <div className="w-full rounded-[20px] bg-white p-5 shadow-[var(--shadow-soft)]">
      <p className="text-[13px] font-medium text-muted">{tm.sample}</p>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full" role="img" aria-label={`${tm.sample}: ${values.join('%, ')}%`}>
        {[50, 70, 90].map((v) => (
          <g key={v}>
            <line x1={24} x2={W - 10} y1={y(v)} y2={y(v)} stroke="var(--color-rule)" strokeDasharray="3 5" />
            <text x={0} y={y(v) + 4} className="fill-[var(--color-faint)] font-mono text-[11px]">
              {v}
            </text>
          </g>
        ))}
        <path data-line d={path} fill="none" stroke="var(--color-ink)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {values.map((v, i) => (
          <g key={i}>
            <circle data-dot cx={x(i)} cy={y(v)} r={i === values.length - 1 ? 7 : 5} fill={i === values.length - 1 ? 'var(--color-red)' : 'white'} stroke={i === values.length - 1 ? 'var(--color-red)' : 'var(--color-ink)'} strokeWidth={2.2} />
            <text x={x(i)} y={y(v) - 14} textAnchor="middle" className="fill-[var(--color-ink)] font-mono text-[12px] font-medium">
              {v}%
            </text>
            <text x={x(i)} y={H - 6} textAnchor="middle" className="fill-[var(--color-faint)] text-[10.5px]">
              {tm.sampleTests[i]}
            </text>
          </g>
        ))}
        {/* the next test is not written yet: drawn as an empty cell, not left out */}
        <circle cx={x(values.length)} cy={y(80)} r={6} fill="white" stroke="var(--color-faint)" strokeWidth={1.6} strokeDasharray="2.5 3" />
        <text x={x(values.length)} y={H - 6} textAnchor="middle" className="fill-[var(--color-faint)] text-[10.5px]">
          {tm.sampleTests[values.length]}
        </text>
      </svg>
    </div>
  )
}

function ResultSample() {
  const { t } = useSite()
  const rc = t.method.resultCard
  return (
    <div className="w-full max-w-[380px] rounded-[20px] bg-white p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center gap-1.5" aria-hidden>
        {[0, 1, 2, 3, 4].map((k) => (
          <span key={k} className={cx('grid size-7 place-items-center rounded-lg text-[12px] font-semibold', k < 3 ? 'bg-ink text-white' : 'border border-dashed border-rule-2 text-faint')}>
            {k + 1}
          </span>
        ))}
      </div>
      <p className="display-2 mt-4 text-[20px]">{rc.level}</p>
      <p className="mt-2 inline-flex rounded-full bg-red-bg px-3 py-1 text-[13px] font-medium text-red-3">{rc.gaps}</p>
      <div className="mt-4 rounded-2xl bg-chalk px-4 py-3">
        <p className="text-[15px] font-semibold">{rc.group}</p>
        <p className="text-[13px] text-muted">{rc.when}</p>
      </div>
    </div>
  )
}

function PhoneShot({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <div className={cx('rounded-[38px] bg-ink p-[7px] shadow-[var(--shadow-pop)]', className)}>
      <img src={src} alt={alt} className="w-full rounded-[31px]" loading="lazy" />
    </div>
  )
}

export function Method() {
  const { t } = useSite()
  const tm = t.method
  const media = [
    <div key="r" className="flex aspect-[555/387] w-full items-center justify-center rounded-[24px] bg-blush p-6">
      <ResultSample />
    </div>,
    <img key="p" src="/photos/group.webp" alt={tm.photo} className="aspect-[555/387] w-full rounded-[24px] object-cover" loading="lazy" />,
    <div key="c" className="flex aspect-[555/387] w-full items-center justify-center rounded-[24px] bg-sky p-5 md:p-8">
      <ProgressSample />
    </div>,
    <div key="a" className="flex aspect-[555/387] w-full items-end justify-center overflow-hidden rounded-[24px] bg-mint px-6 pt-8">
      <PhoneShot src="/app/home.jpg" alt={t.app.alt} className="w-[46%] translate-y-[22%]" />
    </div>,
  ]
  return (
    <section className="bg-white pb-12 md:pb-20">
      <Wrap>
        <h2 className="display-2 mx-auto max-w-[20ch] text-center text-[32px] md:text-[44px]">{tm.title}</h2>
        <div className="mt-12 space-y-14 md:mt-16 md:space-y-0">
          {tm.rows.map((r, i) => (
            <div key={r.title} className={cx('grid items-center gap-7 md:grid-cols-2 md:gap-[min(112px,8vw)] md:py-10', i % 2 === 1 && 'md:[&>*:first-child]:order-2')}>
              {media[i]}
              <div className="max-w-[443px]">
                <h3 className="text-[26px] leading-[1.2] font-medium tracking-[-0.01em] md:text-[32px]">{r.title}</h3>
                <p className="mt-4 text-[16px] leading-[1.6] text-body md:text-[17px]">{r.text}</p>
              </div>
            </div>
          ))}
        </div>
      </Wrap>
    </section>
  )
}

export function Prices() {
  const { lang, t, book, callback } = useSite()
  const tp = t.prices
  return (
    <section id="prices" className="scroll-mt-20 bg-chalk py-20 md:py-28">
      <Wrap>
        <h2 className="display-2 text-[32px] md:text-[44px]">{tp.title}</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
          {TRACKS.map((tr) => (
            <article key={tr.id} className="flex flex-col rounded-[28px] bg-white p-6 ring-1 ring-rule md:p-7">
              <h3 className="font-display text-[19px] font-[560] tracking-[-0.015em]">{tr.name[lang]}</h3>
              <p className="mt-1.5 text-[15px] text-muted">{tr.who[lang]}</p>
              <div className="mt-8">
                <p className="h-6 text-[15px] text-muted tabular">
                  {tr.oldPrice && (
                    <>
                      <span className="sr-only">{tp.was} </span>
                      <s>{num(tr.oldPrice)}</s>
                    </>
                  )}
                </p>
                <p className="font-display text-[36px] leading-none font-[560] tracking-[-0.03em] tabular md:text-[40px]">{num(tr.price)}</p>
                <p className="mt-2.5 text-[15px] text-muted">{tp.per}</p>
              </div>
              <div className="mt-auto pt-8">
                <Pill full onClick={() => book(tr.id === 'sat' ? { goal: 'sat', subject: 'both', grade: 11 } : tr.id === 'senior' ? { grade: 10 } : { grade: 7 })}>
                  {tp.cta}
                </Pill>
              </div>
            </article>
          ))}
        </div>
        <ul className="mt-8 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
          {tp.includes.map((x) => (
            <li key={x} className="flex items-center gap-3 text-[15px]">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white ring-1 ring-rule" aria-hidden>
                <svg viewBox="0 0 24 24" className="size-3.5 text-red" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              {x}
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-col gap-4 rounded-[24px] bg-white p-5 ring-1 ring-rule sm:flex-row sm:items-center sm:justify-between md:px-7">
          <p className="text-[16px]">
            <span className="font-semibold">{tp.note}</span> <span className="text-body">{tp.question}</span>
          </p>
          <Pill tone="ink" size="sm" onClick={callback} className="self-start sm:self-auto">
            {tp.callback}
          </Pill>
        </div>
      </Wrap>
    </section>
  )
}

type Filter = 'all' | 'math' | 'english' | 'exams'

export function Groups() {
  const { lang, t, data, failed, book } = useSite()
  const tg = t.groups
  const [filter, setFilter] = useState<Filter>('all')
  const clientNow = useClientNow()
  const now = data?.now ?? clientNow ?? 0
  const list = useMemo(
    () =>
      (data?.groups ?? [])
        .filter((g) => filter === 'all' || (filter === 'exams' ? g.exams.length > 0 : g.subject === filter))
        .sort((a, b) => Number(b.free > 0) - Number(a.free > 0) || (a.next[0]?.start ?? 0) - (b.next[0]?.start ?? 0)),
    [data, filter],
  )
  return (
    <section id="groups" className="scroll-mt-20 bg-white py-20 md:py-28">
      <Wrap>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="display-2 text-[32px] md:text-[44px]">{tg.title}</h2>
            <p className="mt-4 max-w-[52ch] text-[16px] text-body">{tg.lead}</p>
          </div>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {(['all', 'math', 'english', 'exams'] as Filter[]).map((f) => (
              <Chip key={f} on={filter === f} onClick={() => setFilter(f)} className="shrink-0">
                {tg[f]}
              </Chip>
            ))}
          </div>
        </div>

        <div className="mt-8 overflow-hidden rounded-[28px] ring-1 ring-rule">
          {!data && !failed && (
            <div className="space-y-px bg-rule" aria-label={tg.loading}>
              {[0, 1, 2, 3].map((k) => (
                <div key={k} className="h-[88px] animate-pulse bg-chalk" />
              ))}
            </div>
          )}
          {failed && !data && <p className="p-6 text-[15px] text-bad">{fill(tg.error, { phone: CENTRE.phone })}</p>}
          {data && list.length === 0 && <p className="p-6 text-[15px] text-muted">{tg.empty}</p>}
          {list.map((g) => {
            const teacher = teacherById(g.teachers[0])
            const nextL = g.next[0]
            return (
              <div key={g.id} className="grid gap-3 border-b border-rule bg-white px-5 py-5 last:border-b-0 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_auto] md:items-center md:gap-6 md:px-7">
                <div className="flex items-start gap-3">
                  <span aria-hidden className={cx('mt-2 size-2.5 shrink-0 rounded-full', g.subject === 'math' ? 'bg-red' : 'bg-info')} />
                  <div className="min-w-0">
                    <p className="text-[17px] font-semibold">{g.name[lang]}</p>
                    <p className="text-[14px] text-muted">
                      {g.level[lang]} · <span className={g.free > 0 ? 'font-medium text-ok' : ''}>{g.free > 0 ? fill(tg.free, { n: g.free }) : tg.full}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 pl-[22px] md:pl-0">
                  {teacher && <img src={`/photos/${teacher.photo}.webp`} alt="" className="size-9 shrink-0 rounded-full object-cover" loading="lazy" />}
                  <div className="min-w-0 text-[14px]">
                    <p className="font-medium">
                      {daysLabel(g.days, lang)} · <span className="font-mono tabular">{g.time}</span>
                    </p>
                    <p className="truncate text-muted">
                      {teacher?.name[lang]} · {roomById(g.room).name[lang]}
                    </p>
                  </div>
                </div>
                <div className="flex items-center pl-[22px] md:justify-end md:pl-0">
                  {g.free > 0 && nextL && now > 0 ? (
                    <button
                      onClick={() => book({ group: g.id, lesson: nextL.id, subject: g.subject })}
                      className="group/b inline-flex h-10 items-center gap-2 rounded-full bg-ink pr-2 pl-4 text-[14px] font-medium whitespace-nowrap text-white transition hover:bg-ink-3 active:scale-[0.97]"
                    >
                      {fill(tg.trial, { day: dayLabel(nextL.start, now, lang).toLowerCase(), time: hhmm(nextL.start) })}
                      <span className="grid size-7 place-items-center overflow-hidden rounded-full bg-red">
                        <ArrowIcon className="size-3.5 transition-transform duration-300 group-hover/b:translate-x-0.5" />
                      </span>
                    </button>
                  ) : (
                    <span className="rounded-full bg-soft px-3 py-1.5 text-[13px] text-muted">{tg.full}</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </Wrap>
    </section>
  )
}

export function Teachers() {
  const { lang, t } = useSite()
  const tt = t.teachers
  const rail = useRef<HTMLDivElement>(null)
  const scroll = (dir: number) => rail.current?.scrollBy({ left: dir * Math.min(360, rail.current.clientWidth * 0.8), behavior: 'smooth' })
  return (
    <section id="teachers" className="scroll-mt-20 bg-chalk py-20 md:py-28">
      <Wrap>
        <div className="flex items-end justify-between gap-6">
          <h2 className="display-2 text-[32px] md:text-[44px]">{tt.title}</h2>
          <div className="hidden gap-2 md:flex">
            <button onClick={() => scroll(-1)} aria-label={tt.prev} className="grid size-12 place-items-center rounded-full bg-white ring-1 ring-rule transition hover:ring-ink">
              <ArrowIcon className="size-5 rotate-180" />
            </button>
            <button onClick={() => scroll(1)} aria-label={tt.next} className="grid size-12 place-items-center rounded-full bg-white ring-1 ring-rule transition hover:ring-ink">
              <ArrowIcon className="size-5" />
            </button>
          </div>
        </div>
      </Wrap>
      <div
        ref={rail}
        data-lenis-prevent-wheel
        style={{ paddingInline: 'max(1rem, calc((100vw - 1216px) / 2 + 2rem))', scrollPaddingInline: 'max(1rem, calc((100vw - 1216px) / 2 + 2rem))' }}
        className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-4 [scrollbar-width:none] md:gap-5"
      >
        {TEACHERS.map((tc) => (
          <article key={tc.id} className="w-[78vw] max-w-[300px] shrink-0 snap-start">
            <img src={`/photos/${tc.photo}.webp`} alt={tc.name[lang]} className="aspect-[4/5] w-full rounded-[24px] object-cover" loading="lazy" />
            <h3 className="mt-4 text-[18px] font-semibold">{tc.name[lang]}</h3>
            <p className="text-[14px] font-medium text-red-3">{tc.role[lang]}</p>
            <p className="mt-2 text-[15px] leading-relaxed text-body">{tc.about[lang]}</p>
            <p className="mt-2 text-[13px] text-muted">{fill(tt.since, { year: tc.since })}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
