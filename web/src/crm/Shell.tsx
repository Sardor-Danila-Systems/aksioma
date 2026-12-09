'use client'
/** CRM frame: login gate, sidebar, quick search (⌘K), and the drawers that open from the URL. */
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CalendarDots, ChartBar, GearSix, MagnifyingGlass, SignOut, SquaresFour, Student, Tray, UsersThree, Wallet } from '@phosphor-icons/react'
import { formatPhone } from '@core/domain'
import { useIsClient } from '@/components/hooks'
import { Sheet } from '@/components/Sheet'
import { Logo, Pill, Segment, cx } from '@/components/ui'
import { GroupDrawer, NewTestDrawer } from './GroupDrawer'
import { LeadDrawer, NewLeadDrawer } from './LeadDrawer'
import { LessonDrawer } from './LessonDrawer'
import { NewStudentDrawer, StudentDrawer } from './StudentDrawer'
import { Avatar } from './parts'
import { CrmProvider, LANG_KEY, useCrm, useDrawer, type Staff } from './store'
import { CRM } from './text'

type Auth = { staff: Staff | null; accounts: Staff[] }

export function CrmShell({ children }: { children: ReactNode }) {
  const client = useIsClient()
  const [auth, setAuth] = useState<Auth | null>(null)
  useEffect(() => {
    fetch('/api/crm/login', { cache: 'no-store' })
      .then((r) => r.json())
      .then((a: Auth) => setAuth(a))
      .catch(() => setAuth({ staff: null, accounts: [] }))
  }, [])
  const logout = useCallback(() => {
    fetch('/api/crm/login', { method: 'DELETE' }).finally(() => setAuth((a) => ({ staff: null, accounts: a?.accounts ?? [] })))
  }, [])

  if (!client || !auth) return <div className="min-h-dvh bg-chalk" />
  if (!auth.staff) return <Login accounts={auth.accounts} onDone={(staff) => setAuth({ ...auth, staff })} />
  return (
    <CrmProvider staff={auth.staff} onLogout={logout}>
      <Suspense fallback={null}>
        <Frame>{children}</Frame>
        <Drawers />
      </Suspense>
    </CrmProvider>
  )
}

function Login({ accounts, onDone }: { accounts: Staff[]; onDone: (s: Staff) => void }) {
  const [lang] = useState<'ru' | 'uz'>(() => (localStorage.getItem(LANG_KEY) === 'uz' ? 'uz' : 'ru'))
  const t = CRM[lang].login
  const [who, setWho] = useState(accounts[0]?.id ?? '')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit() {
    setBusy(true)
    setError('')
    const r = await fetch('/api/crm/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: who, pin }) })
    setBusy(false)
    if (!r.ok) {
      setError(t.wrong)
      setPin('')
      return
    }
    const out = (await r.json()) as { staff: Staff }
    onDone(out.staff)
  }
  return (
    <main className="notebook grid min-h-dvh place-items-center bg-chalk px-5 py-10">
      <form
        className="w-full max-w-[440px] rounded-[28px] bg-white p-7 shadow-[var(--shadow-lift)] ring-1 ring-rule sm:p-9"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <div className="flex items-baseline gap-2 text-[22px]">
          <Logo />
          <span className="text-[12px] font-semibold text-muted">CRM</span>
        </div>
        <h1 className="display-2 mt-8 text-[26px]">{t.title}</h1>
        <p className="mt-6 mb-2.5 text-[14px] font-medium text-muted">{t.who}</p>
        <div className="grid gap-2">
          {accounts.map((a) => (
            <button
              type="button"
              key={a.id}
              aria-pressed={who === a.id}
              onClick={() => setWho(a.id)}
              className={cx('flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition-colors', who === a.id ? 'bg-ink text-white' : 'bg-chalk ring-1 ring-rule hover:ring-ink')}
            >
              <Avatar name={a.name[lang]} tone={who === a.id ? 'red' : 'soft'} photo={a.teacher ? `t-${a.teacher}` : undefined} />
              <span>
                <span className="block text-[15px] font-semibold">{a.name[lang]}</span>
                <span className={cx('block text-[13px]', who === a.id ? 'text-white/70' : 'text-muted')}>{a.title[lang]}</span>
              </span>
            </button>
          ))}
        </div>
        <label htmlFor="pin" className="mt-6 mb-2.5 block text-[14px] font-medium text-muted">
          {t.pin}
        </label>
        <input
          id="pin"
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={4}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          className={cx('h-14 w-full rounded-2xl bg-white px-4 text-center font-mono text-[24px] tracking-[0.5em] tabular ring-1 ring-rule-2 outline-none focus:ring-2 focus:ring-ink', error && '[animation:shake_420ms_ease-in-out] ring-bad')}
        />
        {error && (
          <p role="alert" className="mt-3 text-[14px] font-medium text-bad">
            {error}
          </p>
        )}
        <Pill type="submit" size="lg" full className="mt-5" disabled={pin.length < 4 || busy} busy={busy}>
          {t.submit}
        </Pill>
        <p className="mt-5 text-center text-[13px] text-muted">{t.hint}</p>
      </form>
    </main>
  )
}

function Frame({ children }: { children: ReactNode }) {
  const { t, lang, setLang, staff, state, logout } = useCrm()
  const pathname = usePathname()
  const [palette, setPalette] = useState(false)
  const [nav, setNav] = useState(false)
  const newLeads = state?.leads.filter((l) => l.stage === 'new').length ?? 0
  const debtors = state?.money.debtors ?? 0
  const teacher = staff.role === 'teacher'
  const items = [
    { href: '/crm', label: t.nav.today, icon: SquaresFour },
    ...(teacher ? [] : [{ href: '/crm/leads', label: t.nav.leads, icon: Tray, count: newLeads }]),
    ...(teacher ? [] : [{ href: '/crm/students', label: t.nav.students, icon: Student }]),
    { href: '/crm/groups', label: teacher ? t.groups.mine : t.nav.groups, icon: UsersThree },
    { href: '/crm/schedule', label: t.nav.schedule, icon: CalendarDots },
    ...(teacher ? [] : [{ href: '/crm/payments', label: t.nav.payments, icon: Wallet, count: debtors, muted: true }]),
    ...(staff.role === 'director' ? [{ href: '/crm/analytics', label: t.nav.analytics, icon: ChartBar }] : []),
    ...(teacher ? [] : [{ href: '/crm/settings', label: t.nav.settings, icon: GearSix }]),
  ]
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((p) => !p)
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  const side = (
    <div className="flex h-full flex-col gap-1 overflow-y-auto px-3 py-4">
      <div className="flex items-baseline gap-2 px-3 pb-5 text-[19px]">
        <Logo />
        <span className="text-[11px] font-semibold text-muted">CRM</span>
      </div>
      <button onClick={() => setPalette(true)} className="mb-3 flex h-10 items-center gap-2.5 rounded-xl bg-white px-3 text-[14px] text-muted ring-1 ring-rule transition hover:ring-ink">
        <MagnifyingGlass size={17} />
        <span className="flex-1 text-left">{t.nav.search}</span>
        <kbd className="font-mono text-[11px] text-faint">⌘K</kbd>
      </button>
      <nav className="flex flex-col gap-0.5" aria-label="CRM">
        {items.map((it) => {
          const on = it.href === '/crm' ? pathname === '/crm' : pathname.startsWith(it.href)
          const Icon = it.icon
          return (
            <Link
              key={it.href}
              href={it.href}
              onClick={() => setNav(false)}
              aria-current={on ? 'page' : undefined}
              className={cx('flex h-10 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors', on ? 'bg-white text-ink shadow-[0_1px_2px_rgb(20_20_20/0.08)] ring-1 ring-rule' : 'text-ink/70 hover:bg-white/70 hover:text-ink')}
            >
              <Icon size={19} weight={on ? 'fill' : 'regular'} />
              <span className="flex-1">{it.label}</span>
              {!!('count' in it && it.count) && (
                <span className={cx('grid h-5 min-w-5 place-items-center rounded-full px-1.5 font-mono text-[11px] font-semibold tabular', 'muted' in it ? 'bg-soft text-ink' : 'bg-red text-white')}>{it.count}</span>
              )}
            </Link>
          )
        })}
      </nav>
      <div className="mt-auto space-y-3 px-1 pt-6">
        <Segment label={t.common.lang} value={lang} onChange={setLang} options={[{ v: 'ru', label: 'RU' }, { v: 'uz', label: 'UZ' }]} />
        <a href={lang === 'uz' ? '/uz' : '/'} target="_blank" rel="noreferrer" className="block px-2 text-[13px] text-muted underline-offset-4 hover:text-ink hover:underline">
          {t.nav.site}
        </a>
        <div className="flex items-center gap-3 rounded-xl bg-white p-2.5 ring-1 ring-rule">
          <Avatar name={staff.name[lang]} size={36} tone="ink" photo={staff.teacher ? `t-${staff.teacher}` : undefined} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-semibold">{staff.name[lang]}</span>
            <span className="block truncate text-[12px] text-muted">{staff.title[lang]}</span>
          </span>
          <button onClick={logout} aria-label={t.nav.logout} title={t.nav.logout} className="grid size-9 place-items-center rounded-full text-muted hover:bg-soft hover:text-ink">
            <SignOut size={18} />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-chalk">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] lg:block">{side}</aside>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-rule bg-chalk/90 px-4 text-[18px] backdrop-blur lg:hidden">
        <Logo />
        <div className="flex gap-2">
          <button onClick={() => setPalette(true)} aria-label={t.nav.search} className="grid size-10 place-items-center rounded-full bg-white ring-1 ring-rule">
            <MagnifyingGlass size={18} />
          </button>
          <button onClick={() => setNav(true)} aria-label={t.nav.menu} className="grid size-10 place-items-center rounded-full bg-ink text-white">
            <SquaresFour size={18} />
          </button>
        </div>
      </div>
      {nav && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label={t.nav.menu}>
          <div className="absolute inset-0 bg-ink/40" onClick={() => setNav(false)} />
          <div className="absolute inset-y-0 left-0 w-[280px] bg-chalk shadow-[var(--shadow-pop)]">{side}</div>
        </div>
      )}
      <main className="px-4 pt-6 pb-16 sm:px-6 lg:ml-[248px] lg:px-8 lg:pt-8">
        <div className="mx-auto max-w-[1280px]">{children}</div>
      </main>
      {palette && <Palette onClose={() => setPalette(false)} />}
    </div>
  )
}

/** Quick search: a name or a few digits of a phone, Enter opens the card. Instant, no animation. */
function Palette({ onClose }: { onClose: () => void }) {
  const { t, state, staff } = useCrm()
  const { open } = useDrawer()
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const teacher = staff.role === 'teacher'
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    const digits = s.replace(/\D/g, '')
    if (!state) return []
    if (!s)
      return teacher
        ? []
        : [
            { key: 'new-student', label: t.students.add, sub: '', plus: true, run: () => open('new', 'student') },
            { key: 'new-lead', label: t.leads.add, sub: '', plus: true, run: () => open('new', 'lead') },
          ]
    const has = (p?: string) => !!p && digits.length >= 2 && p.replace(/\D/g, '').includes(digits)
    const students = state.students
      .filter((x) => x.status !== 'left' && (!teacher || x.groups.some((g) => state.groups.find((gg) => gg.id === g)?.teachers.includes(staff.teacher ?? ''))))
      .filter((x) => x.name.toLowerCase().includes(s) || x.parentName.toLowerCase().includes(s) || has(x.parentPhone) || has(x.phone))
      .slice(0, 6)
      .map((x) => ({ key: x.id, label: x.name, sub: `${x.parentName} · ${formatPhone(x.parentPhone)}`, plus: false, run: () => open('student', x.id) }))
    const leads = teacher
      ? []
      : state.leads
          .filter((x) => x.stage !== 'won' && (x.name.toLowerCase().includes(s) || has(x.phone)))
          .slice(0, 4)
          .map((x) => ({ key: x.id, label: x.name, sub: `${t.nav.leads} · ${formatPhone(x.phone)}`, plus: false, run: () => open('lead', x.id) }))
    return [...students, ...leads]
  }, [q, state, teacher, staff.teacher, t, open])
  const go = (k: number) => {
    const item = list[k]
    if (!item) return
    onClose()
    item.run()
  }
  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-ink/35 px-4 pt-[12vh]" onMouseDown={onClose}>
      <div className="w-full max-w-[560px] overflow-hidden rounded-[22px] bg-white shadow-[var(--shadow-pop)]" role="dialog" aria-modal="true" aria-label={t.nav.search} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-rule px-5">
          <MagnifyingGlass size={20} className="text-muted" />
          <input
            ref={input}
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setI(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setI((x) => Math.min(list.length - 1, x + 1))
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault()
                setI((x) => Math.max(0, x - 1))
              }
              if (e.key === 'Enter') go(i)
            }}
            placeholder={t.nav.searchPh}
            className="h-16 flex-1 bg-transparent text-[18px] outline-none placeholder:text-faint"
          />
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
          {list.map((it, k) => (
            <li key={it.key} role="option" aria-selected={k === i}>
              <button onMouseEnter={() => setI(k)} onClick={() => go(k)} className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', k === i && 'bg-soft')}>
                {it.plus ? <span className="grid size-[34px] place-items-center rounded-full bg-red text-[18px] leading-none font-semibold text-white">+</span> : <Avatar name={it.label} size={34} />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{it.label}</span>
                  {it.sub && <span className="block truncate text-[12px] text-muted">{it.sub}</span>}
                </span>
              </button>
            </li>
          ))}
          {q.trim() && !list.length && <li className="px-3 py-6 text-center text-[14px] text-muted">{t.nav.noResults}</li>}
        </ul>
        <p className="border-t border-rule px-5 py-2.5 text-[12px] text-muted">{t.nav.hint}</p>
      </div>
    </div>
  )
}

function Drawers() {
  const { params, close } = useDrawer()
  const { t } = useCrm()
  const student = params.get('student')
  const lead = params.get('lead')
  const group = params.get('group')
  const lesson = params.get('lesson')
  const make = params.get('new')
  return (
    <>
      <Sheet open={!!student} onClose={close} label={t.nav.students} wide>
        {student && <StudentDrawer key={student} id={student} tab={params.get('tab') ?? undefined} />}
      </Sheet>
      <Sheet open={!!lead} onClose={close} label={t.nav.leads} wide>
        {lead && <LeadDrawer key={lead} id={lead} />}
      </Sheet>
      <Sheet open={!!group} onClose={close} label={t.nav.groups} wide>
        {group && <GroupDrawer key={group} id={group} />}
      </Sheet>
      <Sheet open={!!lesson} onClose={close} label={t.nav.schedule} wide>
        {lesson && <LessonDrawer key={lesson} id={lesson} />}
      </Sheet>
      <Sheet open={make === 'student'} onClose={close} label={t.form.title} wide>
        {make === 'student' && <NewStudentDrawer />}
      </Sheet>
      <Sheet open={make === 'lead'} onClose={close} label={t.leads.add}>
        {make === 'lead' && <NewLeadDrawer />}
      </Sheet>
      <Sheet open={make === 'test'} onClose={close} label={t.groups.newTest} wide>
        {make === 'test' && <NewTestDrawer group={params.get('g') ?? ''} />}
      </Sheet>
    </>
  )
}
