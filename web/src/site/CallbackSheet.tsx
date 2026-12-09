'use client'
/** "Call me back": a name and a phone, nothing else. Lands in the CRM as a request for a call. */
import { useState } from 'react'
import { CENTRE } from '@core/centre'
import { normalizePhone, typePhone } from '@core/domain'
import { readSavedContact } from '@/components/hooks'
import { FieldError, Label, PhoneField, Pill, TextField } from '@/components/ui'
import { fill } from './text'
import { useSite } from './state'

export function CallbackFlow({ onClose }: { onClose: () => void }) {
  const { lang, t } = useSite()
  const tc = t.callback
  const [name, setName] = useState(() => readSavedContact().name ?? '')
  const [phone, setPhone] = useState(() => typePhone(readSavedContact().phone ?? ''))
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string }>({})
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)

  async function submit() {
    const errs: typeof errors = {}
    if (name.trim().length < 2) errs.name = t.errors.name_required
    const p = normalizePhone(phone)
    if (!p) errs.phone = t.errors.phone_invalid
    setErrors(errs)
    if (errs.name || errs.phone) return
    setSending(true)
    try {
      const r = await fetch('/api/public', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'callback', name, phone: p, lang, contact: 'call' }) })
      if (!r.ok) throw new Error()
      try {
        localStorage.setItem('aksioma-contact', JSON.stringify({ name: name.trim(), phone: p }))
      } catch {}
      setDone(true)
    } catch {
      setErrors({ form: fill(t.errors.server, { phone: CENTRE.phone }) })
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <header className="flex shrink-0 items-center justify-end px-5 pt-3 pb-2 md:px-8 md:pt-6">
        <button onClick={onClose} className="grid size-11 place-items-center rounded-full bg-white ring-1 ring-rule-2 transition hover:ring-ink" aria-label={t.nav.close}>
          <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-8 md:px-8" data-lenis-prevent>
        {done ? (
          <section className="pt-6 text-center">
            <div className="mx-auto grid size-20 place-items-center rounded-full bg-red text-white [animation:pop_560ms_var(--ease-out)_both]">
              <svg viewBox="0 0 24 24" className="size-9" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12.5l4.5 4.5L19 7.5" className="[stroke-dasharray:24] [stroke-dashoffset:24] [animation:draw_420ms_220ms_var(--ease-out)_forwards]" />
              </svg>
            </div>
            <h2 className="display mt-6 text-[34px]">{tc.doneTitle}</h2>
            <p className="mx-auto mt-3 max-w-[36ch] text-[16px] text-body">{tc.done}</p>
            <button onClick={onClose} className="mt-8 h-12 text-[16px] font-medium text-muted hover:text-ink">
              {t.booking.close}
            </button>
          </section>
        ) : (
          <section>
            <h2 className="display-2 text-[26px] md:text-[30px]">{tc.title}</h2>
            <p className="mt-3 text-[15px] text-body">{tc.text}</p>
            <form
              className="mt-6 space-y-5"
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                submit()
              }}
            >
              <div>
                <Label htmlFor="c-name">{tc.name}</Label>
                <TextField id="c-name" value={name} onChange={setName} placeholder={tc.namePh} invalid={!!errors.name} autoComplete="given-name" />
                <FieldError>{errors.name}</FieldError>
              </div>
              <div>
                <Label htmlFor="c-phone">{t.booking.phone}</Label>
                <PhoneField id="c-phone" value={phone} onChange={setPhone} invalid={!!errors.phone} />
                <FieldError>{errors.phone}</FieldError>
              </div>
              {errors.form && (
                <p role="alert" className="rounded-2xl bg-bad-bg px-4 py-3 text-[15px] font-medium text-bad">
                  {errors.form}
                </p>
              )}
              <Pill type="submit" size="lg" full busy={sending} disabled={sending}>
                {tc.submit}
              </Pill>
            </form>
          </section>
        )}
      </div>
    </>
  )
}
