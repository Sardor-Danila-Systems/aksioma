/** Read models for each screen, computed from the database and memoized per revision. */
import 'server-only'
import type { Analytics, AppGroup, AppKid, AppState, CrmState, GroupDetail, GroupRow, LessonView, SiteState, StudentDetail, StudentRow } from '@core/api'
import { TEACHERS, roomById, teacherById } from '@core/centre'
import { DAY, addMonths, attendanceRate, balanceOf, dayStart, lessonEnd, monthKey, monthStartOf, scoreShare, weekStart } from '@core/domain'
import { STAGES } from '@core/i18n'
import type { Attendance, Group, LeadStage, Lesson, Score, Source, Student, Test } from '@core/types'
import { familyOf } from './auth'
import { cached, db } from './db'

function groupBy<X, K>(list: X[], key: (x: X) => K) {
  const m = new Map<K, X[]>()
  for (const x of list) {
    const k = key(x)
    const arr = m.get(k)
    if (arr) arr.push(x)
    else m.set(k, [x])
  }
  return m
}

/** Lookup tables shared by every view of one revision. */
function idx() {
  return cached('idx', () => {
    const d = db()
    return {
      d,
      invoicesBy: groupBy(d.invoices, (i) => i.student),
      attBy: groupBy(d.attendance, (a) => a.student),
      attByLesson: groupBy(d.attendance, (a) => a.lesson),
      scoresBy: groupBy(d.scores, (s) => s.student),
      scoresByTest: groupBy(d.scores, (s) => s.test),
      enrollBy: groupBy(d.enrollments, (e) => e.student),
      enrollByGroup: groupBy(d.enrollments, (e) => e.group),
      lessonsByGroup: groupBy(d.lessons, (l) => l.group),
      lesson: new Map(d.lessons.map((l) => [l.id, l])),
      test: new Map(d.tests.map((t) => [t.id, t])),
      group: new Map(d.groups.map((g) => [g.id, g])),
    }
  })
}
type Idx = ReturnType<typeof idx>

const rosterAt = (x: Idx, gid: string, ts: number) => (x.enrollByGroup.get(gid) ?? []).filter((e) => e.from <= ts && (!e.to || e.to > ts)).map((e) => e.student)

function recentAtt(x: Idx, list: Attendance[] | undefined, now: number, days = 30) {
  return (list ?? []).filter((a) => {
    const l = x.lesson.get(a.lesson)
    return l && l.start > now - days * DAY && l.start <= now
  })
}

function testAvg(x: Idx, testId: string) {
  const t = x.test.get(testId)
  const list = x.scoresByTest.get(testId) ?? []
  if (!t || !list.length) return null
  return list.reduce((s, v) => s + v.value, 0) / list.length
}

function studentRow(x: Idx, s: Student, now: number): StudentRow {
  const groups = (x.enrollBy.get(s.id) ?? []).filter((e) => e.from <= now && (!e.to || e.to > now)).map((e) => e.group)
  const bal = balanceOf(x.invoicesBy.get(s.id) ?? [], now)
  const scores = (x.scoresBy.get(s.id) ?? []).slice().sort((a, b) => a.at - b.at)
  const lastS = scores[scores.length - 1]
  const prevS = scores[scores.length - 2]
  const lastT = lastS && x.test.get(lastS.test)
  const prevT = prevS && x.test.get(prevS.test)
  return {
    ...s,
    groups,
    debt: bal.overdue,
    soon: bal.soon,
    att: attendanceRate(recentAtt(x, x.attBy.get(s.id), now)),
    last: lastS && lastT ? { value: lastS.value, scale: lastT.scale, at: lastS.at } : undefined,
    trend: lastS && prevS && lastT && prevT && lastT.scale === prevT.scale ? scoreShare(lastS.value, lastT.scale) - scoreShare(prevS.value, prevT.scale) : undefined,
  }
}

function groupRow(x: Idx, g: Group, now: number): GroupRow {
  const count = rosterAt(x, g.id, now).length
  const lessons = x.lessonsByGroup.get(g.id) ?? []
  const next = lessons.find((l) => !l.cancelled && lessonEnd(l) > now)?.start
  const recent = lessons.filter((l) => l.start > now - 30 * DAY && l.start <= now).flatMap((l) => x.attByLesson.get(l.id) ?? [])
  const tests = x.d.tests.filter((t) => t.group === g.id && t.kind !== 'diag').sort((a, b) => b.at - a.at)
  const lastAvg = tests[0] ? testAvg(x, tests[0].id) : null
  return { ...g, count, free: Math.max(0, g.capacity - count), next, att: attendanceRate(recent), avg: lastAvg === null ? null : scoreShare(lastAvg, g.scale) }
}

function lessonView(x: Idx, l: Lesson): LessonView {
  const marks: LessonView['marks'] = {}
  for (const a of x.attByLesson.get(l.id) ?? []) marks[a.student] = a.mark
  const trials = x.d.leads.filter((ld) => ld.trial === l.id && ld.stage !== 'lost' && ld.stage !== 'won').map((ld) => ({ id: ld.id, name: ld.name }))
  return { ...l, roster: rosterAt(x, l.group, l.start), marks, trials }
}

// ---------- CRM ----------

export function crmState(): CrmState {
  return cached('crm', () => {
    const x = idx()
    const d = x.d
    const now = Date.now()
    const students = d.students.map((s) => studentRow(x, s, now))
    const from = weekStart(now) - 7 * DAY
    const to = dayStart(now) + 15 * DAY
    const month = monthKey(now)
    const today = dayStart(now)
    const paidToday = d.payments.filter((p) => p.at >= today)
    const debtors = students.filter((s) => s.debt > 0)
    return {
      rev: d.rev,
      now,
      students,
      groups: d.groups.map((g) => groupRow(x, g, now)),
      lessons: d.lessons.filter((l) => l.start >= from && l.start < to).map((l) => lessonView(x, l)),
      leads: d.leads,
      feed: d.feed.slice(0, 40),
      money: {
        month: d.invoices.filter((i) => i.month === month).reduce((s, i) => s + i.paid, 0),
        billed: d.invoices.filter((i) => i.month === month).reduce((s, i) => s + i.amount, 0),
        overdue: debtors.reduce((s, x2) => s + x2.debt, 0),
        debtors: debtors.length,
        today: paidToday.reduce((s, p) => s + p.amount, 0),
        paymentsToday: paidToday.length,
      },
      payments: d.payments.slice().sort((a, b) => b.at - a.at).slice(0, 30),
      sim: d.sim,
    }
  })
}

export function studentDetail(id: string): StudentDetail | null {
  const x = idx()
  const d = x.d
  const s = d.students.find((v) => v.id === id)
  if (!s) return null
  const now = Date.now()
  const enrollments = x.enrollBy.get(id) ?? []
  const lessons: StudentDetail['lessons'] = []
  const marks = new Map((x.attBy.get(id) ?? []).map((a) => [a.lesson, a.mark]))
  for (const e of enrollments)
    for (const l of x.lessonsByGroup.get(e.group) ?? [])
      if (l.start >= Math.max(e.from, now - 70 * DAY) && (!e.to || l.start < e.to) && l.start < now + 15 * DAY) lessons.push({ id: l.id, group: l.group, start: l.start, topic: l.topic, mark: marks.get(l.id), cancelled: l.cancelled })
  lessons.sort((a, b) => a.start - b.start)
  const tests = (x.scoresBy.get(id) ?? [])
    .map((sc: Score) => {
      const t = x.test.get(sc.test)
      return t ? { test: t, value: sc.value, avg: t.kind === 'diag' ? null : testAvg(x, t.id) } : null
    })
    .filter((v): v is { test: Test; value: number; avg: number | null } => !!v)
    .sort((a, b) => a.test.at - b.test.at)
  return {
    student: studentRow(x, s, now),
    enrollments,
    lessons,
    tests,
    invoices: (x.invoicesBy.get(id) ?? []).slice().sort((a, b) => b.month - a.month || a.group.localeCompare(b.group)),
    payments: d.payments.filter((p) => p.student === id).sort((a, b) => b.at - a.at),
    leads: d.leads.filter((l) => l.student === id),
  }
}

export function groupDetail(id: string): GroupDetail | null {
  const x = idx()
  const g = x.group.get(id)
  if (!g) return null
  const now = Date.now()
  const tests = x.d.tests.filter((t) => t.group === id && t.kind !== 'diag').sort((a, b) => a.at - b.at)
  const roster = (x.enrollByGroup.get(id) ?? [])
    .filter((e) => e.from <= now && (!e.to || e.to > now))
    .map((e) => {
      const scores: Record<string, number> = {}
      for (const sc of x.scoresBy.get(e.student) ?? []) if (x.test.get(sc.test)?.group === id && x.test.get(sc.test)?.kind !== 'diag') scores[sc.test] = sc.value
      const att = recentAtt(x, x.attBy.get(e.student), now).filter((a) => x.lesson.get(a.lesson)?.group === id)
      return { id: e.student, since: e.from, att: attendanceRate(att), scores }
    })
  const lessons = x.lessonsByGroup.get(id) ?? []
  const past = lessons.filter((l) => l.start <= now).slice(-12)
  const ahead = lessons.filter((l) => l.start > now).slice(0, 6)
  return { group: groupRow(x, g, now), roster, lessons: [...past, ...ahead].map((l) => lessonView(x, l)), tests }
}

export function analytics(): Analytics {
  return cached('analytics', () => {
    const x = idx()
    const d = x.d
    const now = Date.now()
    const cur = monthKey(now)
    const months: Analytics['months'] = []
    for (let i = 5; i >= 0; i--) {
      const m = addMonths(cur, -i)
      const end = Math.min(now, monthStartOf(addMonths(m, 1)) - 1)
      const active = new Set(d.enrollments.filter((e) => e.from <= end && (!e.to || e.to > end)).map((e) => e.student))
      months.push({
        month: m,
        paid: d.payments.filter((p) => monthKey(p.at) === m).reduce((s, p) => s + p.amount, 0),
        billed: d.invoices.filter((iv) => iv.month === m).reduce((s, iv) => s + iv.amount, 0),
        students: active.size,
      })
    }
    const recentLeads = d.leads.filter((l) => l.createdAt > now - 90 * DAY)
    const funnel = Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<LeadStage, number>
    const sources = { site: 0, instagram: 0, telegram: 0, call: 0, walkin: 0, friend: 0 } as Record<Source, number>
    for (const l of recentLeads) {
      funnel[l.stage]++
      sources[l.source]++
    }
    const closed = recentLeads.filter((l) => l.stage === 'won' || l.stage === 'lost').length
    const groups = d.groups.map((g) => {
      const tests = d.tests.filter((t) => t.group === g.id && t.kind !== 'diag').sort((a, b) => a.at - b.at)
      const avgShare = (t?: Test) => {
        if (!t) return null
        const v = testAvg(x, t.id)
        return v === null ? null : scoreShare(v, g.scale)
      }
      const lessons = (x.lessonsByGroup.get(g.id) ?? []).filter((l) => l.start > now - 30 * DAY && l.start <= now)
      return { id: g.id, att: attendanceRate(lessons.flatMap((l) => x.attByLesson.get(l.id) ?? [])), first: avgShare(tests[0]), last: avgShare(tests[tests.length - 1]), count: rosterAt(x, g.id, now).length }
    })
    const teachers = TEACHERS.map((t) => {
      const mine = d.groups.filter((g) => g.teachers.includes(t.id))
      const lessons = d.lessons.filter((l) => l.teacher === t.id && !l.cancelled && monthKey(l.start) === cur && l.start <= now).length
      const students = new Set(mine.flatMap((g) => rosterAt(x, g.id, now))).size
      return { id: t.id, lessons, students }
    })
    const allRecent = d.lessons.filter((l) => l.start > now - 30 * DAY && l.start <= now).flatMap((l) => x.attByLesson.get(l.id) ?? [])
    return {
      months,
      funnel,
      sources,
      conversion: closed ? funnel.won / Math.max(1, recentLeads.length - funnel.new) : 0,
      groups,
      teachers,
      activeStudents: new Set(d.enrollments.filter((e) => e.from <= now && (!e.to || e.to > now)).map((e) => e.student)).size,
      attendance: attendanceRate(allRecent),
    }
  })
}

// ---------- the app ----------

function appGroup(g: Group, price: number): AppGroup {
  return {
    id: g.id,
    name: g.name,
    subject: g.subject,
    level: g.level,
    teachers: g.teachers.map((tid) => teacherById(tid)).filter((t) => !!t).map((t) => ({ id: t!.id, name: t!.name, photo: t!.photo })),
    room: roomById(g.room).name,
    days: g.days,
    time: g.time,
    price,
    scale: g.scale,
  }
}

export function appState(phone: string): AppState | null {
  const family = familyOf(phone)
  if (!family.length) return null
  return cached(`app:${phone}`, () => {
    const x = idx()
    const d = x.d
    const now = Date.now()
    const kids: AppKid[] = family.map((s) => {
      const enr = (x.enrollBy.get(s.id) ?? []).filter((e) => !e.to || e.to > now - 30 * DAY)
      const active = enr.filter((e) => e.from <= now + DAY && (!e.to || e.to > now))
      const marks = new Map((x.attBy.get(s.id) ?? []).map((a) => [a.lesson, a.mark]))
      const lessons: AppKid['lessons'] = []
      for (const e of enr)
        for (const l of x.lessonsByGroup.get(e.group) ?? [])
          if (l.start >= Math.max(e.from, now - 35 * DAY) && (!e.to || l.start < e.to) && l.start < now + 15 * DAY)
            lessons.push({ id: l.id, group: l.group, start: l.start, topic: l.topic, homework: l.homework, mark: marks.get(l.id), cancelled: l.cancelled })
      lessons.sort((a, b) => a.start - b.start)
      const att60 = recentAtt(x, x.attBy.get(s.id), now, 60)
      const tests = (x.scoresBy.get(s.id) ?? [])
        .map((sc) => {
          const t = x.test.get(sc.test)
          return t ? { id: t.id, group: t.group, title: t.title, at: t.at, scale: t.scale, kind: t.kind, value: sc.value, avg: t.kind === 'diag' ? null : testAvg(x, t.id) } : null
        })
        .filter((v) => !!v)
        .sort((a, b) => a!.at - b!.at) as AppKid['tests']
      const invoices = (x.invoicesBy.get(s.id) ?? []).slice().sort((a, b) => b.month - a.month)
      const bal = balanceOf(invoices, now)
      return {
        id: s.id,
        name: s.name,
        grade: s.grade,
        school: s.school,
        self: s.phone === phone,
        parentName: s.parentName,
        groups: active.map((e) => appGroup(x.group.get(e.group)!, e.price)).filter((g) => !!g),
        lessons,
        tests,
        att: {
          rate: attendanceRate(att60),
          present: att60.filter((a) => a.mark === 'present').length,
          late: att60.filter((a) => a.mark === 'late').length,
          absent: att60.filter((a) => a.mark === 'absent').length,
          excused: att60.filter((a) => a.mark === 'excused').length,
        },
        balance: { overdue: bal.overdue, soon: bal.soon, total: bal.total, dueAt: bal.dueAt },
        invoices: invoices.slice(0, 12),
        payments: d.payments.filter((p) => p.student === s.id).sort((a, b) => b.at - a.at).slice(0, 12),
      }
    })
    const self = family.find((s) => s.phone === phone)
    const asParent = family.some((s) => s.parentPhone === phone)
    return {
      rev: d.rev,
      now,
      me: { phone, name: asParent ? family.find((s) => s.parentPhone === phone)!.parentName : self!.name, role: asParent ? 'parent' : 'student', lang: family[0].lang },
      kids: asParent ? kids : kids.filter((k) => k.self),
    }
  })
}

// ---------- the site ----------

export function siteState(): SiteState {
  return cached('site', () => {
    const x = idx()
    const now = Date.now()
    return {
      now,
      groups: x.d.groups
        .filter((g) => g.open)
        .map((g) => {
          const count = rosterAt(x, g.id, now).length
          const next = (x.lessonsByGroup.get(g.id) ?? []).filter((l) => !l.cancelled && l.start > now + 60 * 60_000).slice(0, 6)
          return { id: g.id, name: g.name, subject: g.subject, track: g.track, level: g.level, exams: g.exams, days: g.days, time: g.time, teachers: g.teachers, room: g.room, free: Math.max(0, g.capacity - count), next: next.map((l) => ({ id: l.id, start: l.start })) }
        }),
    }
  })
}
