'use client'
/** Small CRM pieces: avatars, cards, page header, tabs, attendance cells, seats, money and score badges. */
import type { ReactNode } from 'react'
import { formatScore, initials, money, pct } from '@core/domain'
import { MARK } from '@core/i18n'
import type { Lang, Mark, Scale, Subject } from '@core/types'
import { cx } from '@/components/ui'

export function Avatar({ name, size = 40, tone = 'soft', photo }: { name: string; size?: number; tone?: 'soft' | 'ink' | 'red'; photo?: string }) {
  if (photo) return <img src={`/photos/${photo}.webp`} alt="" style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover" />
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
      className={cx('grid shrink-0 place-items-center rounded-full font-semibold', tone === 'ink' ? 'bg-ink text-white' : tone === 'red' ? 'bg-red text-white' : 'bg-soft text-ink ring-1 ring-rule')}
    >
      {initials(name)}
    </span>
  )
}

export function Card({ title, action, children, className, pad = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cx('rounded-[22px] bg-white ring-1 ring-rule', className)}>
      {(title || action) && (
        <header className="flex min-h-14 items-center justify-between gap-3 border-b border-rule px-5 py-3">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {action}
        </header>
      )}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </section>
  )
}

export function PageHead({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-6">
      <div>
        <h1 className="display-2 text-[28px] leading-none sm:text-[32px]">{title}</h1>
        {sub && <p className="mt-2.5 max-w-[70ch] text-[15px] text-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function Tabs<T extends string>({ value, items, onChange, label }: { value: T; items: { v: T; label: ReactNode; count?: number }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1">
      {items.map((it) => (
        <button
          key={it.v}
          role="tab"
          aria-selected={value === it.v}
          onClick={() => onChange(it.v)}
          className={cx('inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[14px] font-medium transition-colors', value === it.v ? 'bg-ink text-white' : 'text-ink/75 hover:bg-soft hover:text-ink')}
        >
          {it.label}
          {it.count != null && <span className={cx('font-mono text-[12px] tabular', value === it.v ? 'text-white/70' : 'text-muted')}>{it.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-5 py-10 text-center text-[14px] text-muted">{children}</p>
}

export function IconButton({ label, onClick, children, href, tone = 'soft' }: { label: string; onClick?: () => void; children: ReactNode; href?: string; tone?: 'soft' | 'ink' }) {
  const cls = cx('grid size-9 shrink-0 place-items-center rounded-full transition-colors', tone === 'ink' ? 'bg-ink text-white hover:bg-ink-3' : 'bg-soft text-ink hover:bg-rule')
  if (href)
    return (
      <a href={href} aria-label={label} title={label} className={cls} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" onClick={(e) => e.stopPropagation()}>
        {children}
      </a>
    )
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={cls}>
      {children}
    </button>
  )
}

export const tgHref = (phone: string) => `https://t.me/${phone.replace(/\s/g, '')}`

/** Top of every drawer: title block on the left, close on the right. */
export function DrawerHead({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
  return (
    <header className="flex shrink-0 items-start gap-4 border-b border-rule px-5 pt-4 pb-5 md:px-7 md:pt-6">
      <div className="min-w-0 flex-1">{children}</div>
      <button onClick={onClose} aria-label={label} className="grid size-10 shrink-0 place-items-center rounded-full bg-white ring-1 ring-rule-2 transition hover:ring-ink">
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
          <path d="M5 5l10 10M15 5L5 15" />
        </svg>
      </button>
    </header>
  )
}

export function DrawerBody({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 md:px-7" data-lenis-prevent>
      {children}
    </div>
  )
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="mt-8 first:mt-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-[15px] font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

const MARK_CELL: Record<Mark, string> = {
  present: 'bg-ink text-white',
  late: 'bg-warn-dot text-ink',
  absent: 'bg-red text-white',
  excused: 'bg-info-bg text-info ring-1 ring-info/30',
}
const MARK_SHORT: Record<Lang, Record<Exclude<Mark, 'present'>, string>> = {
  ru: { late: 'оп', absent: 'н', excused: 'ув' },
  uz: { late: 'kch', absent: 'y', excused: 'sb' },
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}

/** One lesson in an attendance strip. A lesson that has not happened or was not marked is drawn as an empty cell. */
export function MarkCell({ mark, lang, size = 28, title }: { mark?: Mark; lang: Lang; size?: number; title?: string }) {
  return (
    <span
      title={title ?? (mark ? MARK[mark][lang] : undefined)}
      style={{ width: size, height: size }}
      className={cx('grid shrink-0 place-items-center rounded-lg text-[11px] font-semibold', mark ? MARK_CELL[mark] : 'border border-dashed border-rule-2 text-faint')}
    >
      {mark === 'present' ? <CheckIcon className="size-[55%]" /> : mark ? MARK_SHORT[lang][mark] : ''}
    </span>
  )
}

/** Seats of a group as twelve cells: taken ones ink, free ones empty. */
export function Seats({ count, capacity }: { count: number; capacity: number }) {
  return (
    <span className="flex gap-[3px]" aria-hidden>
      {Array.from({ length: capacity }, (_, i) => (
        <span key={i} className={cx('h-3 w-[7px] rounded-[2px]', i < count ? 'bg-ink' : 'border border-rule-2')} />
      ))}
    </span>
  )
}

export function AttBadge({ value }: { value: number | null }) {
  if (value === null) return <span className="text-faint">—</span>
  return <span className={cx('font-mono text-[13px] tabular', value < 0.75 ? 'font-semibold text-bad' : value < 0.88 ? 'text-warn' : 'text-ink')}>{pct(value)}</span>
}

export function Score({ value, scale, trend }: { value: number; scale: Scale; trend?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[13px] tabular">
      {formatScore(value, scale)}
      {trend !== undefined && Math.abs(trend) >= 0.01 && (
        <svg viewBox="0 0 10 10" aria-hidden className={cx('size-2.5', trend > 0 ? 'text-ok' : 'rotate-180 text-bad')} fill="currentColor">
          <path d="M5 1.5 9 8.5H1z" />
        </svg>
      )}
    </span>
  )
}

export function MoneyState({ debt, soon, lang, t }: { debt: number; soon: number; lang: Lang; t: { ok: string; soon: string } }) {
  if (debt > 0) return <span className="inline-flex h-7 items-center rounded-full bg-bad-bg px-2.5 font-mono text-[12.5px] font-semibold whitespace-nowrap text-bad tabular">−{money(debt, lang)}</span>
  if (soon > 0) return <span className="inline-flex h-7 items-center rounded-full bg-warn-bg px-2.5 text-[12.5px] font-medium whitespace-nowrap text-warn">{t.soon}</span>
  return <span className="inline-flex h-7 items-center rounded-full bg-ok-bg px-2.5 text-[12.5px] font-medium whitespace-nowrap text-ok">{t.ok}</span>
}

export const SubjectDot = ({ subject }: { subject: Subject }) => <span aria-hidden className={cx('inline-block size-2 shrink-0 rounded-full', subject === 'math' ? 'bg-red' : 'bg-info')} />

export function Kpi({ label, value, sub, onClick, tone }: { label: string; value: ReactNode; sub?: ReactNode; onClick?: () => void; tone?: 'bad' | 'red' }) {
  const body = (
    <>
      <span className="text-[13px] font-medium text-muted">{label}</span>
      <span className={cx('mt-2 block font-display text-[26px] leading-none font-[560] tracking-[-0.02em] tabular', tone === 'bad' && 'text-bad', tone === 'red' && 'text-red')}>{value}</span>
      {sub && <span className="mt-2 block text-[13px] text-muted">{sub}</span>}
    </>
  )
  const cls = 'block rounded-[20px] bg-white p-4 text-left ring-1 ring-rule transition md:p-5'
  return onClick ? (
    <button onClick={onClick} className={cx(cls, 'hover:ring-ink')}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  )
}
