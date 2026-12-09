'use client'
/** Small building blocks shared by the site and the CRM. */
import { Fragment, forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { typePhone } from '@core/domain'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10h11M10.5 5l5 5-5 5" />
    </svg>
  )
}

type Tone = 'red' | 'ink' | 'line' | 'light' | 'soft'
type Size = 'lg' | 'md' | 'sm'

const tones: Record<Tone, string> = {
  red: 'bg-red text-white hover:bg-red-2 shadow-[var(--shadow-soft)] [--arrow-bg:white] [--arrow-fg:var(--color-red)]',
  ink: 'bg-ink text-white hover:bg-ink-3 [--arrow-bg:var(--color-red)] [--arrow-fg:white]',
  line: 'bg-transparent text-ink ring-[1.5px] ring-inset ring-ink/80 hover:bg-ink hover:text-white [--arrow-bg:var(--color-ink)] [--arrow-fg:white] hover:[--arrow-bg:white] hover:[--arrow-fg:var(--color-ink)]',
  light: 'bg-white text-ink shadow-[var(--shadow-soft)] ring-1 ring-inset ring-rule hover:ring-ink/40 [--arrow-bg:var(--color-ink)] [--arrow-fg:white]',
  soft: 'bg-soft text-ink hover:bg-rule [--arrow-bg:var(--color-ink)] [--arrow-fg:white]',
}
const sizes: Record<Size, string> = {
  lg: 'h-[60px] pl-7 pr-2.5 text-[18px] gap-4',
  md: 'h-12 pl-6 pr-1.5 text-base gap-3',
  sm: 'h-10 pl-4 pr-1 text-[15px] gap-2.5',
}
const arrowSize: Record<Size, string> = { lg: 'size-10', md: 'size-9', sm: 'size-8' }

type PillProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone; size?: Size; arrow?: boolean; full?: boolean; busy?: boolean }

/**
 * Pill button in sentence case with a live arrow: on hover the arrow leaves to the right and a new one slides in
 * (the "arrow shift" button). Press squashes it slightly.
 */
export const Pill = forwardRef<HTMLButtonElement, PillProps>(function Pill({ tone = 'red', size = 'md', arrow = true, full, busy, className, children, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      {...rest}
      className={cx(
        'group/pill relative inline-flex select-none items-center justify-between rounded-full font-medium whitespace-nowrap transition-[background-color,color,transform,box-shadow] duration-200 ease-out active:scale-[0.97] disabled:opacity-45 disabled:active:scale-100',
        tones[tone],
        sizes[size],
        !arrow && (size === 'sm' ? 'pr-4' : size === 'md' ? 'pr-6' : 'pr-7'),
        full && 'w-full',
        className,
      )}
    >
      <span className={cx('truncate', busy && 'opacity-70')}>{children}</span>
      {arrow && (
        <span className={cx('relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--arrow-bg)] text-[var(--arrow-fg)] transition-colors duration-200', arrowSize[size])}>
          {busy ? (
            <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
          ) : (
            <>
              <ArrowIcon className="size-[45%] transition-transform duration-300 ease-[var(--ease-out)] group-hover/pill:translate-x-[160%] group-disabled/pill:translate-x-0" />
              <ArrowIcon className="absolute size-[45%] -translate-x-[160%] transition-transform duration-300 ease-[var(--ease-out)] group-hover/pill:translate-x-0 group-disabled/pill:-translate-x-[160%]" />
            </>
          )}
        </span>
      )}
    </button>
  )
})

/** Choice chip: grades, days, times, filters. Selected state is ink, so red stays reserved for actions. */
export function Chip({ on, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...rest}
      className={cx(
        'inline-flex h-11 items-center justify-center rounded-full px-4 text-[15px] font-medium transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.97] disabled:opacity-40',
        on ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-inset ring-rule-2 hover:ring-ink',
        className,
      )}
    >
      {children}
    </button>
  )
}

/** +998 prefix and the nine local digits, formatted while typing. Accepts pasted numbers in any format. */
export function PhoneField({ value, onChange, id, invalid, autoFocus }: { value: string; onChange: (v: string) => void; id: string; invalid?: boolean; autoFocus?: boolean }) {
  return (
    <div className={cx('flex h-14 items-center rounded-2xl bg-white ring-1 ring-inset transition-shadow focus-within:ring-2 focus-within:ring-ink', invalid ? 'ring-bad' : 'ring-rule-2')}>
      <span className="pl-4 pr-2 font-mono text-[17px] text-muted tabular">+998</span>
      <input
        id={id}
        autoFocus={autoFocus}
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="90 123 45 67"
        aria-invalid={invalid || undefined}
        value={value}
        onChange={(e) => onChange(typePhone(e.target.value))}
        className="h-full min-w-0 flex-1 rounded-r-2xl bg-transparent pr-4 font-mono text-[17px] tabular outline-none placeholder:text-faint"
      />
    </div>
  )
}

export function TextField({ id, value, onChange, placeholder, invalid, autoFocus, autoComplete, className }: { id: string; value: string; onChange: (v: string) => void; placeholder?: string; invalid?: boolean; autoFocus?: boolean; autoComplete?: string; className?: string }) {
  return (
    <input
      id={id}
      autoFocus={autoFocus}
      autoComplete={autoComplete}
      value={value}
      placeholder={placeholder}
      aria-invalid={invalid || undefined}
      onChange={(e) => onChange(e.target.value)}
      className={cx('h-14 w-full rounded-2xl bg-white px-4 text-[17px] outline-none ring-1 ring-inset transition-shadow placeholder:text-faint focus:ring-2 focus:ring-ink', invalid ? 'ring-bad' : 'ring-rule-2', className)}
    />
  )
}

export function Label({ htmlFor, children }: { htmlFor?: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-[15px] font-medium text-ink">
      {children}
    </label>
  )
}

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="mt-2 text-[14px] font-medium text-bad">
      {children}
    </p>
  )
}

/** Segmented control (call / Telegram, languages, subjects). */
export function Segment<T extends string>({ value, options, onChange, label, className }: { value: T; options: { v: T; label: ReactNode }[]; onChange: (v: T) => void; label: string; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cx('grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-soft p-1', className)}>
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          className={cx('h-10 rounded-full px-3 text-[15px] font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-150', value === o.v ? 'bg-white text-ink shadow-[0_1px_3px_rgb(20_20_20/0.14)]' : 'text-muted hover:text-ink')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** The AKSIOMA mark: two rounded triangles, drawn as strokes like the original logo. */
export function Mark({ className, color = 'var(--color-red)' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="296 160 690 676" aria-hidden className={className} fill="none" stroke={color} strokeWidth={58} strokeLinejoin="round" strokeLinecap="round">
      <path d="M480 500 L622 800 L330 800 Z" />
      <path d="M555 348 L645 196 L952 804 L788 804 Z" />
    </svg>
  )
}

export function Logo({ className, dark }: { className?: string; dark?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <Mark className="h-[1.15em] w-auto shrink-0" />
      <span className={cx('font-display text-[1em] leading-none font-[700] tracking-[0.04em]', dark ? 'text-white' : 'text-ink')}>AKSIOMA</span>
    </span>
  )
}

/** A stacked fraction, for maths in questions and answers. */
export function Frac({ n, d }: { n: string; d: string }) {
  return (
    <span className="mx-[0.12em] inline-flex flex-col items-center align-middle text-[0.8em] leading-[1.05]">
      <span className="px-[0.15em]">{n}</span>
      <span aria-hidden className="h-px w-full bg-current" />
      <span className="px-[0.15em]">{d}</span>
      <span className="sr-only">/</span>
    </span>
  )
}

/** Renders "{3/4} + {1/6}", "2^{5}" and "log_{2} 32" with typeset fractions, superscripts and subscripts. */
export function MathText({ text }: { text: string }) {
  const parts = text.split(/(\{[^}]+\/[^}]+\}|\^\{[^}]+\}|_\{[^}]+\})/g)
  return (
    <>
      {parts.map((p, i) => {
        const f = /^\{([^}/]+)\/([^}]+)\}$/.exec(p)
        if (f) return <Frac key={i} n={f[1]} d={f[2]} />
        const sup = /^\^\{([^}]+)\}$/.exec(p)
        if (sup) return <sup key={i} className="text-[0.62em]">{sup[1]}</sup>
        const sub = /^_\{([^}]+)\}$/.exec(p)
        if (sub) return <sub key={i} className="text-[0.62em]">{sub[1]}</sub>
        return <Fragment key={i}>{p}</Fragment>
      })}
    </>
  )
}
