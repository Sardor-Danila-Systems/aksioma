/**
 * Every change to the data goes through here: requests from the site, the desk's and teachers' actions in the CRM,
 * and payments from the app. Validation failures are thrown as `Fail(code)`; the screens translate the code.
 */
import 'server-only'
import { trackById } from '@core/centre'
import { BANDS, QUESTIONS, scoreDiag } from '@core/diag'
import { DAY, addMonths, balanceOf, clampScore, dueOf, lessonEnd, monthKey, normalizePhone, owed } from '@core/domain'
import type { DB, Diag, Goal, Group, Invoice, Lang, Lead, LeadStage, Mark, PayMethod, Source, Student, Subject } from '@core/types'
import { STAGES } from '@core/i18n'
import type { StaffMember } from './auth'
import { db, mutate, newId } from './db'

export class Fail extends Error {
  constructor(
    public code: string,
    public extra: Record<string, unknown> = {},
    public status = 400,
  ) {
    super(code)
  }
}

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '')
const oneOf = <X extends string>(v: unknown, list: readonly X[]): X | undefined => (list.includes(v as X) ? (v as X) : undefined)
const need = (ok: unknown, code: string, extra: Record<string, unknown> = {}): void => {
  if (!ok) throw new Fail(code, extra)
}

const GOALS: Goal[] = ['school', 'gaps', 'dtm', 'sat', 'ielts', 'cefr', 'unsure']
const SOURCES: Source[] = ['site', 'instagram', 'telegram', 'call', 'walkin', 'friend']
const METHODS: PayMethod[] = ['cash', 'card', 'payme', 'click']
const MARK_LIST: Mark[] = ['present', 'late', 'absent', 'excused']

function feed(d: DB, item: Omit<DB['feed'][number], 'id' | 'at'> & { at?: number }) {
  d.feed.unshift({ id: newId('f'), at: Date.now(), ...item })
  if (d.feed.length > 200) d.feed.length = 200
}

const groupOf = (d: DB, id: unknown) => {
  const g = d.groups.find((x) => x.id === id)
  if (!g) throw new Fail('group_not_found', {}, 404)
  return g
}
const studentOf = (d: DB, id: unknown) => {
  const s = d.students.find((x) => x.id === id)
  if (!s) throw new Fail('student_not_found', {}, 404)
  return s
}
const leadOf = (d: DB, id: unknown) => {
  const l = d.leads.find((x) => x.id === id)
  if (!l) throw new Fail('lead_not_found', {}, 404)
  return l
}
const lessonOf = (d: DB, id: unknown) => {
  const l = d.lessons.find((x) => x.id === id)
  if (!l) throw new Fail('lesson_not_found', {}, 404)
  return l
}

export const activeIn = (d: DB, gid: string, ts = Date.now()) => d.enrollments.filter((e) => e.group === gid && e.from <= ts && (!e.to || e.to > ts))
const freeIn = (d: DB, g: Group) => g.capacity - activeIn(d, g.id).length

function name(v: unknown, code = 'name_required') {
  const n = str(v, 60)
  need(n.length >= 2, code)
  return n
}
function phone(v: unknown, code = 'phone_invalid') {
  const p = normalizePhone(str(v, 30))
  need(p, code)
  return p!
}
function grade(v: unknown) {
  const g = Number(v)
  return Number.isInteger(g) && g >= 1 && g <= 13 ? g : undefined
}

// ---------- bills and payments ----------

/** This month's bill for an enrolment; created when someone joins a group or when a new month starts. */
function billMonth(d: DB, student: string, g: Group, month: number, price = trackById(g.track).price) {
  let inv = d.invoices.find((i) => i.student === student && i.group === g.id && i.month === month)
  if (!inv) {
    inv = { id: newId('i'), student, group: g.id, month, amount: price, paid: 0, due: dueOf(month) }
    d.invoices.push(inv)
  }
  return inv
}

/** Every active enrolment has a bill for the current month. Idempotent; called before reading balances. */
export function billCurrent(d: DB, now = Date.now()) {
  const key = monthKey(now)
  let added = false
  for (const e of d.enrollments) {
    if (e.from > now || (e.to && e.to <= now)) continue
    if (d.invoices.some((i) => i.student === e.student && i.group === e.group && i.month === key)) continue
    const g = d.groups.find((x) => x.id === e.group)
    if (!g) continue
    billMonth(d, e.student, g, key, e.price)
    added = true
  }
  return added
}

/** Applies money to the oldest open bills; paying ahead opens next month's bills for the active groups. */
function takePayment(d: DB, s: Student, amount: number, method: PayMethod, via: 'desk' | 'app') {
  need(Number.isFinite(amount) && amount >= 1000, 'amount_invalid')
  const now = Date.now()
  let open = d.invoices.filter((i) => i.student === s.id && owed(i) > 0).sort((a, b) => a.month - b.month)
  if (open.reduce((x, i) => x + owed(i), 0) < amount) {
    const next = addMonths(monthKey(now), 1)
    for (const e of d.enrollments.filter((x) => x.student === s.id && !x.to)) billMonth(d, s.id, groupOf(d, e.group), next, e.price)
    open = d.invoices.filter((i) => i.student === s.id && owed(i) > 0).sort((a, b) => a.month - b.month)
  }
  const total = open.reduce((x, i) => x + owed(i), 0)
  need(amount <= total, 'amount_too_much', { max: total })
  let left = amount
  const touched: Invoice[] = []
  for (const i of open) {
    if (left <= 0) break
    const take = Math.min(left, owed(i))
    i.paid += take
    left -= take
    touched.push(i)
  }
  const p = { id: newId('p'), student: s.id, amount, method, at: now, via, invoices: touched.map((i) => i.id) }
  d.payments.push(p)
  feed(d, { kind: 'pay', student: s.id, amount, via: method })
  return p
}

function enroll(d: DB, s: Student, g: Group, pay?: { method: PayMethod } | null) {
  need(!d.enrollments.some((e) => e.student === s.id && e.group === g.id && !e.to), 'already_in_group')
  need(freeIn(d, g) > 0, 'group_full')
  const now = Date.now()
  d.enrollments.push({ id: newId('e'), student: s.id, group: g.id, from: now, price: trackById(g.track).price })
  const inv = billMonth(d, s.id, g, monthKey(now))
  if (pay) takePayment(d, s, owed(inv), pay.method, 'desk')
}

// ---------- the site ----------

/** A request from the website: a trial lesson (with the diagnostic, if taken) or a call back. */
export function siteRequest(body: Record<string, unknown>) {
  const kind = oneOf(body.kind, ['trial', 'callback'] as const) ?? 'trial'
  const n = name(body.name)
  const p = phone(body.phone)
  const lang: Lang = body.lang === 'uz' ? 'uz' : 'ru'
  const subject = oneOf<Subject | 'both'>(body.subject, ['math', 'english', 'both']) ?? 'math'
  const goal = oneOf(body.goal, GOALS) ?? 'unsure'
  const contact = body.contact === 'telegram' ? 'telegram' : 'call'
  const g = grade(body.grade)
  const d0 = db()
  let diag: Diag | undefined
  const band = oneOf(body.band, BANDS.map((b) => b.id))
  if (band && Array.isArray(body.answers) && body.answers.length === QUESTIONS[band].length) {
    diag = scoreDiag(band, body.answers.map((a) => Number(a)), Date.now())
  }
  let lessonId: string | undefined
  let groupId: string | undefined
  if (kind === 'trial' && body.lesson) {
    const l = lessonOf(d0, body.lesson)
    const grp = groupOf(d0, l.group)
    need(!l.cancelled && l.start > Date.now() + 30 * 60_000, 'lesson_gone')
    need(grp.open && freeIn(d0, grp) > 0, 'group_full')
    lessonId = l.id
    groupId = grp.id
  } else if (body.group) {
    groupId = groupOf(d0, body.group).id
  }
  return mutate((d) => {
    const now = Date.now()
    const open = d.leads.find((l) => l.phone === p && l.stage !== 'won' && l.stage !== 'lost' && now - l.createdAt < 14 * DAY)
    if (open) {
      Object.assign(open, { name: n, subject, goal, contact, lang, updatedAt: now, kind: kind === 'trial' ? 'trial' : open.kind })
      if (g) open.grade = g
      if (diag) open.diag = diag
      if (groupId) open.group = groupId
      if (lessonId) open.trial = lessonId
      if (open.stage === 'contacted' && lessonId) open.stage = 'new'
      feed(d, { kind: 'lead', lead: open.id })
      return { id: open.id, again: true }
    }
    const lead: Lead = { id: newId('d'), name: n, phone: p, kind, subject, grade: g, goal, diag, group: groupId, trial: lessonId, contact, stage: 'new', source: 'site', createdAt: now, updatedAt: now, lang }
    d.leads.unshift(lead)
    feed(d, { kind: 'lead', lead: lead.id })
    return { id: lead.id }
  })
}

// ---------- the CRM ----------

type Action = Record<string, unknown> & { type?: string }

export function staffAction(a: Action, staff: StaffMember) {
  const d0 = db()
  const teacherOnly = staff.role === 'teacher'
  const mine = (gid: string) => !teacherOnly || d0.groups.find((g) => g.id === gid)?.teachers.includes(staff.teacher ?? '')
  const forbid = () => {
    throw new Fail('forbidden', {}, 403)
  }
  const TEACHER_OK = new Set(['attend', 'lesson.update', 'test.new', 'score.set'])
  if (teacherOnly && !TEACHER_OK.has(String(a.type))) forbid()

  switch (a.type) {
    // ----- requests -----
    case 'lead.new': {
      const n = name(a.name)
      const p = phone(a.phone)
      const subject = oneOf<Subject | 'both'>(a.subject, ['math', 'english', 'both']) ?? 'math'
      return mutate((d) => {
        const now = Date.now()
        const lead: Lead = {
          id: newId('d'),
          name: n,
          phone: p,
          kind: 'trial',
          subject,
          grade: grade(a.grade),
          goal: oneOf(a.goal, GOALS) ?? 'unsure',
          contact: a.contact === 'telegram' ? 'telegram' : 'call',
          stage: 'new',
          source: oneOf(a.source, SOURCES) ?? 'call',
          createdAt: now,
          updatedAt: now,
          note: str(a.note, 500) || undefined,
          lang: a.lang === 'uz' ? 'uz' : 'ru',
        }
        d.leads.unshift(lead)
        feed(d, { kind: 'lead', lead: lead.id })
        return { id: lead.id }
      })
    }
    case 'lead.stage': {
      const stage = oneOf<LeadStage>(a.stage, STAGES)
      need(stage && stage !== 'won', 'stage_invalid')
      leadOf(d0, a.id)
      return mutate((d) => {
        const l = leadOf(d, a.id)
        l.stage = stage!
        l.updatedAt = Date.now()
        if (stage === 'lost') l.lost = str(a.reason, 40) || 'other'
        return { ok: true }
      })
    }
    case 'lead.note': {
      leadOf(d0, a.id)
      return mutate((d) => {
        const l = leadOf(d, a.id)
        l.note = str(a.note, 1000) || undefined
        l.updatedAt = Date.now()
        return { ok: true }
      })
    }
    case 'lead.trial': {
      const l0 = lessonOf(d0, a.lesson)
      const g = groupOf(d0, l0.group)
      need(!l0.cancelled && lessonEnd(l0) > Date.now(), 'lesson_gone')
      need(freeIn(d0, g) > 0, 'group_full')
      leadOf(d0, a.id)
      return mutate((d) => {
        const l = leadOf(d, a.id)
        l.trial = l0.id
        l.group = g.id
        l.stage = 'trial'
        l.updatedAt = Date.now()
        feed(d, { kind: 'trial', lead: l.id, lesson: l0.id, group: g.id })
        return { ok: true }
      })
    }
    case 'lead.enroll': {
      const l0 = leadOf(d0, a.id)
      need(l0.stage !== 'won', 'already_student')
      const g = groupOf(d0, a.group)
      need(freeIn(d0, g) > 0, 'group_full')
      const sName = name(a.name ?? l0.name)
      const parentName = name(a.parentName, 'parent_required')
      const parentPhone = phone(a.parentPhone ?? l0.phone, 'parent_phone_invalid')
      const own = str(a.phone) ? phone(a.phone) : undefined
      const method = oneOf(a.method, METHODS)
      return mutate((d) => {
        const now = Date.now()
        const l = leadOf(d, a.id)
        const s: Student = {
          id: newId('s'),
          name: sName,
          phone: own,
          parentName,
          parentPhone,
          school: str(a.school, 80),
          grade: grade(a.grade) ?? l.grade ?? 8,
          lang: l.lang,
          source: l.source,
          createdAt: now,
          status: 'active',
        }
        d.students.push(s)
        enroll(d, s, groupOf(d, g.id), method ? { method } : null)
        l.stage = 'won'
        l.student = s.id
        l.group = g.id
        l.updatedAt = now
        feed(d, { kind: 'student', student: s.id, group: g.id })
        return { id: s.id }
      })
    }

    // ----- students -----
    case 'student.new': {
      const g = groupOf(d0, a.group)
      need(freeIn(d0, g) > 0, 'group_full')
      const sName = name(a.name)
      const parentName = name(a.parentName, 'parent_required')
      const parentPhone = phone(a.parentPhone, 'parent_phone_invalid')
      const own = str(a.phone) ? phone(a.phone) : undefined
      const method = oneOf(a.method, METHODS)
      return mutate((d) => {
        const s: Student = {
          id: newId('s'),
          name: sName,
          phone: own,
          parentName,
          parentPhone,
          school: str(a.school, 80),
          grade: grade(a.grade) ?? 8,
          lang: a.lang === 'uz' ? 'uz' : 'ru',
          source: oneOf(a.source, SOURCES) ?? 'walkin',
          createdAt: Date.now(),
          status: 'active',
        }
        d.students.push(s)
        enroll(d, s, groupOf(d, g.id), method ? { method } : null)
        feed(d, { kind: 'student', student: s.id, group: g.id })
        return { id: s.id }
      })
    }
    case 'student.update': {
      studentOf(d0, a.id)
      const patch: Partial<Student> = {}
      if (a.name !== undefined) patch.name = name(a.name)
      if (a.parentName !== undefined) patch.parentName = name(a.parentName, 'parent_required')
      if (a.parentPhone !== undefined) patch.parentPhone = phone(a.parentPhone, 'parent_phone_invalid')
      if (a.phone !== undefined) patch.phone = str(a.phone) ? phone(a.phone) : undefined
      if (a.school !== undefined) patch.school = str(a.school, 80)
      if (a.grade !== undefined) patch.grade = grade(a.grade) ?? undefined
      if (a.note !== undefined) patch.note = str(a.note, 1000) || undefined
      return mutate((d) => {
        Object.assign(studentOf(d, a.id), Object.fromEntries(Object.entries(patch).filter(([k, v]) => v !== undefined || k === 'phone' || k === 'note')))
        return { ok: true }
      })
    }
    case 'student.enroll': {
      const s0 = studentOf(d0, a.id)
      const g = groupOf(d0, a.group)
      need(s0.status !== 'left', 'student_left')
      need(freeIn(d0, g) > 0, 'group_full')
      need(!d0.enrollments.some((e) => e.student === s0.id && e.group === g.id && !e.to), 'already_in_group')
      return mutate((d) => {
        enroll(d, studentOf(d, a.id), groupOf(d, g.id))
        return { ok: true }
      })
    }
    case 'student.leave': {
      const s0 = studentOf(d0, a.id)
      const e0 = d0.enrollments.find((e) => e.student === s0.id && e.group === a.group && !e.to)
      need(e0, 'not_in_group')
      return mutate((d) => {
        const now = Date.now()
        const e = d.enrollments.find((x) => x.id === e0!.id)!
        e.to = now
        const s = studentOf(d, a.id)
        if (!d.enrollments.some((x) => x.student === s.id && !x.to)) s.status = 'left'
        // an unpaid bill for a month they will not study is cancelled
        const inv = d.invoices.find((i) => i.student === s.id && i.group === e.group && i.month === monthKey(now) && i.paid === 0)
        if (inv && now - e.from < 7 * DAY) d.invoices = d.invoices.filter((i) => i !== inv)
        return { ok: true }
      })
    }
    case 'pay': {
      const s0 = studentOf(d0, a.student)
      const method = oneOf(a.method, METHODS)
      need(method, 'method_invalid')
      const amount = Math.round(Number(a.amount))
      return mutate((d) => {
        billCurrent(d)
        const p = takePayment(d, studentOf(d, s0.id), amount, method!, 'desk')
        return { id: p.id }
      })
    }

    // ----- lessons, attendance, tests -----
    case 'attend': {
      const l0 = lessonOf(d0, a.lesson)
      if (!mine(l0.group)) forbid()
      need(!l0.cancelled, 'lesson_cancelled')
      need(l0.start - Date.now() < 30 * 60_000, 'lesson_not_started')
      const marks = (a.marks && typeof a.marks === 'object' ? a.marks : {}) as Record<string, unknown>
      const roster = new Set(activeIn(d0, l0.group, l0.start).map((e) => e.student))
      const clean = Object.entries(marks).filter(([sid, m]) => roster.has(sid) && oneOf(m, MARK_LIST))
      need(clean.length, 'marks_empty')
      return mutate((d) => {
        const now = Date.now()
        const l = lessonOf(d, a.lesson)
        for (const [sid, m] of clean) {
          const prev = d.attendance.find((x) => x.lesson === l.id && x.student === sid)
          if (prev) Object.assign(prev, { mark: m as Mark, at: now, by: staff.id })
          else d.attendance.push({ lesson: l.id, student: sid, mark: m as Mark, at: now, by: staff.id })
        }
        const first = !l.markedAt
        l.markedAt = now
        if (first) feed(d, { kind: 'attend', lesson: l.id, group: l.group })
        return { ok: true }
      })
    }
    case 'lesson.update': {
      const l0 = lessonOf(d0, a.id)
      if (!mine(l0.group)) forbid()
      return mutate((d) => {
        const l = lessonOf(d, a.id)
        if (typeof a.homework === 'string') {
          const h = str(a.homework, 400)
          l.homework = { ru: h, uz: h }
        }
        if (typeof a.cancelled === 'boolean' && !teacherOnly) l.cancelled = a.cancelled || undefined
        return { ok: true }
      })
    }
    case 'test.new': {
      const g = groupOf(d0, a.group)
      if (!mine(g.id)) forbid()
      const title = str(a.title, 80)
      need(title.length >= 2, 'title_required')
      const scores = (a.scores && typeof a.scores === 'object' ? a.scores : {}) as Record<string, unknown>
      const roster = new Set(activeIn(d0, g.id).map((e) => e.student))
      const clean = Object.entries(scores)
        .filter(([sid, v]) => roster.has(sid) && v !== '' && v !== null && Number.isFinite(Number(v)))
        .map(([sid, v]) => [sid, clampScore(Number(v), g.scale)] as const)
      need(clean.length, 'scores_empty')
      return mutate((d) => {
        const now = Date.now()
        const test = { id: newId('t'), group: g.id, title: { ru: title, uz: title }, at: now, scale: g.scale, kind: g.scale === 'pct' ? ('test' as const) : ('mock' as const) }
        d.tests.push(test)
        for (const [sid, v] of clean) d.scores.push({ test: test.id, student: sid, value: v, at: now })
        feed(d, { kind: 'score', group: g.id })
        return { id: test.id }
      })
    }
    case 'score.set': {
      const t0 = d0.tests.find((t) => t.id === a.test)
      need(t0, 'test_not_found')
      if (!mine(t0!.group)) forbid()
      const v = Number(a.value)
      need(Number.isFinite(v), 'score_invalid')
      return mutate((d) => {
        const sc = d.scores.find((s) => s.test === t0!.id && s.student === a.student)
        const value = clampScore(v, t0!.scale)
        if (sc) sc.value = value
        else d.scores.push({ test: t0!.id, student: String(a.student), value, at: Date.now() })
        return { ok: true }
      })
    }

    // ----- groups and settings -----
    case 'group.open': {
      groupOf(d0, a.id)
      return mutate((d) => {
        groupOf(d, a.id).open = !!a.open
        return { ok: true }
      })
    }
    case 'sim': {
      if (staff.role !== 'director') forbid()
      return mutate((d) => {
        d.sim = !!a.on
        return { ok: true }
      })
    }
    case 'demo.reset': {
      if (staff.role !== 'director') forbid()
      return { ok: true }
    }
  }
  throw new Fail('unknown_action')
}

// ---------- the app ----------

export function appAction(phoneNo: string, family: Student[], a: Action) {
  switch (a.type) {
    case 'pay': {
      const kid = family.find((s) => s.id === a.student)
      need(kid, 'student_not_found')
      const method = oneOf(a.method, ['payme', 'click', 'card'] as const)
      need(method, 'method_invalid')
      return mutate((d) => {
        billCurrent(d)
        const s = studentOf(d, kid!.id)
        const open = balanceOf(d.invoices.filter((i) => i.student === s.id), Date.now())
        const amount = a.next ? d.enrollments.filter((e) => e.student === s.id && !e.to).reduce((x, e) => x + e.price, 0) + open.total : open.total
        need(amount > 0, 'nothing_to_pay')
        const p = takePayment(d, s, amount, method!, 'app')
        return { id: p.id, amount }
      })
    }
    case 'lang': {
      const lang: Lang = a.lang === 'uz' ? 'uz' : 'ru'
      return mutate((d) => {
        for (const s of d.students) if (s.parentPhone === phoneNo || s.phone === phoneNo) s.lang = lang
        return { ok: true }
      })
    }
  }
  throw new Fail('unknown_action')
}
