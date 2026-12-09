/**
 * Demo data for AKSIOMA, generated relative to "now" so the CRM and the app always look lived-in: about a hundred
 * students in twelve groups, five months of lessons with attendance, tests with scores that grow, monthly bills and
 * payments, and requests at every stage. Deterministic for a given seed. Every student name and phone is invented.
 */
import { CENTRE, GROUP_DEFS, TOPICS, homeworkFor, trackById } from './centre'
import { BANDS, QUESTIONS, levelOf } from './diag'
import { DAY, HOUR, MIN, addMonths, at, clampScore, dayStart, dueOf, lessonEnd, monthKey, monthStartOf, weekday } from './domain'
import type { Attendance, Band, DB, Enrollment, FeedItem, Goal, Group, Invoice, Lang, Lead, LeadStage, Lesson, Mark, PayMethod, Payment, Scale, Score, Source, Student, Test } from './types'

export function rng(seed: number) {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type R = () => number
const pick = <X,>(r: R, list: readonly X[]) => list[Math.floor(r() * list.length)]
const between = (r: R, a: number, b: number) => a + r() * (b - a)
const int = (r: R, a: number, b: number) => Math.floor(between(r, a, b + 1))
function weighted<X>(r: R, items: readonly [X, number][]): X {
  const total = items.reduce((s, [, w]) => s + w, 0)
  let x = r() * total
  for (const [v, w] of items) if ((x -= w) < 0) return v
  return items[items.length - 1][0]
}

// [Cyrillic, Latin]
const GIRLS: [string, string][] = [
  ['Мадина', 'Madina'], ['Самира', 'Samira'], ['Сабина', 'Sabina'], ['Зарина', 'Zarina'], ['Нигина', 'Nigina'], ['Севинч', 'Sevinch'],
  ['Мохинур', 'Mohinur'], ['Шахзода', 'Shahzoda'], ['Лола', 'Lola'], ['Камила', 'Kamila'], ['Мадинабону', 'Madinabonu'], ['Азиза', 'Aziza'],
  ['Дилноза', 'Dilnoza'], ['Феруза', 'Feruza'], ['Малика', 'Malika'], ['Амина', 'Amina'], ['Хадича', 'Xadicha'], ['Диана', 'Diana'],
  ['Алина', 'Alina'], ['Виктория', 'Viktoriya'], ['Мария', 'Mariya'], ['Софья', 'Sofya'], ['Ясмина', 'Yasmina'], ['Ширин', 'Shirin'],
]
const BOYS: [string, string][] = [
  ['Алишер', 'Alisher'], ['Жасур', 'Jasur'], ['Бехруз', 'Behruz'], ['Санжар', 'Sanjar'], ['Отабек', 'Otabek'], ['Шахзод', 'Shahzod'],
  ['Фаррух', 'Farrux'], ['Достон', 'Doston'], ['Ислом', 'Islom'], ['Жамшид', 'Jamshid'], ['Абдулла', 'Abdulla'], ['Умар', 'Umar'],
  ['Даниил', 'Daniil'], ['Артём', 'Artyom'], ['Тимур', 'Temur'], ['Сардор', 'Sardor'], ['Азиз', 'Aziz'], ['Мухаммад', 'Muhammad'],
  ['Эльдор', 'Eldor'], ['Бахтиёр', 'Baxtiyor'], ['Акмаль', 'Akmal'], ['Шохрух', 'Shohrux'], ['Камрон', 'Kamron'], ['Амир', 'Amir'],
]
const MOMS: [string, string][] = [
  ['Нодира', 'Nodira'], ['Гульноза', 'Gulnoza'], ['Шахноза', 'Shahnoza'], ['Барно', 'Barno'], ['Наргиза', 'Nargiza'], ['Умида', 'Umida'],
  ['Мохира', 'Mohira'], ['Дилфуза', 'Dilfuza'], ['Зульфия', "Zulfiya"], ['Ирина', 'Irina'], ['Елена', 'Yelena'], ['Хилола', 'Hilola'],
]
const DADS: [string, string][] = [
  ['Рустам', 'Rustam'], ['Бобур', 'Bobur'], ['Улугбек', "Ulug'bek"], ['Фуркат', 'Furqat'], ['Шухрат', 'Shuhrat'], ['Анвар', 'Anvar'],
  ['Мурод', 'Murod'], ['Зафар', 'Zafar'], ['Сергей', 'Sergey'], ['Олим', 'Olim'], ['Равшан', 'Ravshan'], ['Хуршид', 'Xurshid'],
]
const SURNAMES: [string, string][] = [
  ['Каримов', 'Karimov'], ['Юсупов', 'Yusupov'], ['Рахимов', 'Rahimov'], ['Алиев', 'Aliyev'], ['Ахмедов', 'Axmedov'], ['Султанов', 'Sultonov'],
  ['Исмоилов', 'Ismoilov'], ['Назаров', 'Nazarov'], ['Турсунов', 'Tursunov'], ['Мирзаев', 'Mirzayev'], ['Хасанов', 'Hasanov'], ['Абдуллаев', 'Abdullayev'],
  ['Эргашев', 'Ergashev'], ['Усмонов', 'Usmonov'], ['Холматов', 'Xolmatov'], ['Шарипов', 'Sharipov'], ['Саидов', 'Saidov'], ['Рашидов', 'Rashidov'],
  ['Норматов', 'Normatov'], ['Жураев', "Jo'rayev"], ['Ким', 'Kim'], ['Пак', 'Pak'], ['Кузнецов', 'Kuznetsov'], ['Самадов', 'Samadov'],
]
const FIXED = new Set(['Ким', 'Пак', 'Kim', 'Pak'])
const fem = (s: string, lang: Lang) => (FIXED.has(s) ? s : s + (lang === 'uz' ? 'a' : 'а'))

const SCHOOLS: [string, string][] = [
  ['Школа № 12', '12-maktab'], ['Школа № 37', '37-maktab'], ['Школа № 51', '51-maktab'], ['Школа № 7', '7-maktab'], ['Школа № 21', '21-maktab'],
  ['Президентская школа', 'Prezident maktabi'], ['Специализированная школа № 2', '2-ixtisoslashtirilgan maktab'], ['Лицей при СамГУ', 'SamDU akademik litseyi'],
  ['Школа № 44', '44-maktab'], ['Школа № 16', '16-maktab'], ['Школа им. Ибн Сино', 'Ibn Sino nomidagi maktab'], ['Школа № 3', '3-maktab'],
]

/** Demo families for the app (see README). */
export const DEMO = {
  parent: '+998901112233',
  student: '+998904445566',
  late: '+998907778899',
}

const HOLIDAYS = ['01-01', '03-08', '03-21', '05-09', '09-01', '10-01', '12-08']
const isHoliday = (ts: number) => {
  const d = new Date(ts + 5 * HOUR)
  const key = `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
  return HOLIDAYS.includes(key)
}

const SIZE: Record<string, number> = { m56: 10, m78a: 12, m78b: 7, m911: 8, dtm1: 11, dtm2: 9, sat: 9, ekids: 10, ezero: 6, eb1: 9, eb2: 7, ielts: 10 }
const GRADES: Record<string, [number, number]> = { m56: [5, 6], m78a: [7, 8], m78b: [7, 8], m911: [9, 11], dtm1: [11, 12], dtm2: [10, 12], sat: [10, 12], ekids: [5, 8], ezero: [5, 13], eb1: [9, 12], eb2: [9, 12], ielts: [10, 13] }
/** Second group for students who take both subjects. */
const PAIR: Record<string, string[]> = { m56: ['ekids'], m78a: ['ekids', 'ezero'], m78b: ['ekids'], m911: ['eb1', 'ielts'], dtm1: ['ielts'], dtm2: ['eb1', 'eb2'] }

const HISTORY_DAYS = 150
const AHEAD_DAYS = 14

/** Lesson number since the group's first lesson: keeps topics and teachers rotating the same way after a reseed. */
function lessonNo(g: Group, start: number) {
  const weeks = Math.floor((dayStart(start) - dayStart(g.startedAt)) / (7 * DAY))
  return Math.max(0, weeks * g.days.length + g.days.indexOf(weekday(start)))
}

function makeLesson(g: Group, start: number): Lesson {
  const n = lessonNo(g, start)
  const topics = TOPICS[g.topics]
  const topic = topics[n % topics.length]
  return {
    id: `l-${g.id}-${monthKey(start)}-${new Date(start + 5 * HOUR).getUTCDate()}`,
    group: g.id,
    start,
    teacher: g.teachers[n % g.teachers.length],
    topic,
    homework: homeworkFor(g.subject, g.topics, topic, n),
    cancelled: isHoliday(start) || undefined,
  }
}

/** Keeps the timetable two weeks ahead of `now`. Returns true when lessons were added. */
export function extendLessons(db: DB, now: number) {
  let added = false
  const have = new Set(db.lessons.map((l) => l.id))
  for (const g of db.groups) {
    for (let d = dayStart(now) - 2 * DAY; d <= dayStart(now) + AHEAD_DAYS * DAY; d += DAY) {
      if (!g.days.includes(weekday(d)) || d < dayStart(g.startedAt)) continue
      const l = makeLesson(g, at(d, g.time))
      if (have.has(l.id)) continue
      db.lessons.push(l)
      have.add(l.id)
      added = true
    }
  }
  if (added) db.lessons.sort((a, b) => a.start - b.start)
  return added
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const toScale = (share: number, scale: Scale) => clampScore(scale === 'pct' ? share * 100 : scale === 'ielts' ? share * 9 : 400 + share * 1200, scale)

type Profile = { ability: number; growth: number; reliable: number; pays: number }

export function seed(now: number, salt = 20261209): DB {
  const r = rng(salt)
  let seq = 0
  const id = (p: string) => `${p}${(++seq).toString(36)}`
  const today = dayStart(now)
  const from = today - HISTORY_DAYS * DAY

  const groups: Group[] = GROUP_DEFS.map((g, i) => ({ ...g, startedAt: today - (200 + i * 23) * DAY }))
  const db: DB = { v: 2, rev: 1, seededAt: now, students: [], enrollments: [], groups, lessons: [], attendance: [], tests: [], scores: [], invoices: [], payments: [], leads: [], feed: [], tokens: {}, sim: true }

  // ---- lessons ----
  for (const g of groups)
    for (let d = from; d <= today + AHEAD_DAYS * DAY; d += DAY) if (g.days.includes(weekday(d))) db.lessons.push(makeLesson(g, at(d, g.time)))
  db.lessons.sort((a, b) => a.start - b.start)
  const lessonsOf = (gid: string) => db.lessons.filter((l) => l.group === gid)

  // ---- students ----
  const profiles = new Map<string, Profile>()
  const usedPhones = new Set<string>(Object.values(DEMO))
  const phone = () => {
    for (;;) {
      const p = `+998${pick(r, ['90', '91', '93', '94', '97', '99', '88', '33'])}${int(r, 1000000, 9999999)}`
      if (!usedPhones.has(p)) {
        usedPhones.add(p)
        return p
      }
    }
  }

  function addStudent(o: { gid: string; grade?: number; since?: number; fixed?: Partial<Student> & { id?: string }; profile?: Partial<Profile> }) {
    const lang: Lang = o.fixed?.lang ?? (r() < 0.55 ? 'ru' : 'uz')
    const girl = r() < 0.5
    const [fc, fl] = pick(r, girl ? GIRLS : BOYS)
    const [sc, sl] = pick(r, SURNAMES)
    const sur = lang === 'uz' ? sl : sc
    const name = `${lang === 'uz' ? fl : fc} ${girl ? fem(sur, lang) : sur}`
    const mom = r() < 0.65
    const [pc, pl] = pick(r, mom ? MOMS : DADS)
    const parentName = `${lang === 'uz' ? pl : pc} ${mom ? fem(sur, lang) : sur}`
    const [g1, g2] = GRADES[o.gid]
    const grade = o.grade ?? int(r, g1, g2)
    const ownPhone = r() < (grade >= 9 ? 0.8 : grade >= 7 ? 0.4 : 0.1)
    // most students have been with the centre for a while; about a third joined during the last five months
    const since = o.since ?? (r() < 0.68 ? from - int(r, 10, 300) * DAY : today - int(r, 4, HISTORY_DAYS) * DAY)
    const [schC, schL] = pick(r, SCHOOLS)
    const s: Student = {
      id: o.fixed?.id ?? id('s'),
      name,
      phone: ownPhone ? phone() : undefined,
      parentName,
      parentPhone: phone(),
      school: grade >= 12 ? (lang === 'ru' ? 'Окончил(а) школу' : 'Maktabni tugatgan') : lang === 'ru' ? schC : schL,
      grade,
      lang,
      source: weighted<Source>(r, [['instagram', 30], ['site', 22], ['friend', 22], ['telegram', 14], ['walkin', 6], ['call', 6]]),
      createdAt: since - int(r, 1, 6) * DAY,
      status: 'active',
      ...o.fixed,
    }
    if (s.parentAppAt === undefined && r() < 0.6) s.parentAppAt = s.createdAt + int(r, 1, 20) * DAY
    if (s.appAt === undefined && s.phone && r() < 0.55) s.appAt = s.createdAt + int(r, 1, 20) * DAY
    db.students.push(s)
    profiles.set(s.id, {
      ability: clamp(0.62 + (r() + r() + r() - 1.5) * 0.18, 0.32, 0.93),
      growth: between(r, 0.012, 0.05),
      reliable: between(r, 0.82, 0.99),
      pays: r(),
      ...o.profile,
    })
    return { s, since }
  }

  function enroll(s: Student, gid: string, since: number, to?: number) {
    const g = groups.find((x) => x.id === gid)!
    const e: Enrollment = { id: id('e'), student: s.id, group: gid, from: Math.max(since, g.startedAt), to, price: trackById(g.track).price }
    db.enrollments.push(e)
    return e
  }

  // demo families first, with fixed ids and phones
  const demoKids: { s: Student; gids: string[] }[] = []
  {
    const a = addStudent({ gid: 'm78a', grade: 8, since: today - 120 * DAY, fixed: { id: 's-alisher', name: 'Алишер Рахимов', parentName: 'Дилноза Рахимова', parentPhone: DEMO.parent, phone: undefined, lang: 'ru', school: 'Школа № 37', source: 'instagram', parentAppAt: today - 100 * DAY }, profile: { ability: 0.55, growth: 0.055, reliable: 0.95, pays: 0.1 } })
    demoKids.push({ s: a.s, gids: ['m78a', 'ekids'] })
    const m = addStudent({ gid: 'dtm1', grade: 11, since: today - 140 * DAY, fixed: { id: 's-madina', name: 'Мадина Рахимова', parentName: 'Дилноза Рахимова', parentPhone: DEMO.parent, phone: '+998905556677', lang: 'ru', school: 'Школа № 37', source: 'instagram', parentAppAt: today - 100 * DAY }, profile: { ability: 0.66, growth: 0.04, reliable: 0.97, pays: 0.1 } })
    demoKids.push({ s: m.s, gids: ['dtm1', 'ielts'] })
    const j = addStudent({ gid: 'sat', grade: 12, since: today - 130 * DAY, fixed: { id: 's-jasur', name: 'Jasur Karimov', parentName: 'Shohista Karimova', parentPhone: '+998904445500', phone: DEMO.student, lang: 'uz', school: 'Maktabni tugatgan', source: 'site', appAt: today - 120 * DAY }, profile: { ability: 0.55, growth: 0.04, reliable: 0.96, pays: 0.1 } })
    demoKids.push({ s: j.s, gids: ['sat'] })
    const k = addStudent({ gid: 'm56', grade: 6, since: today - 95 * DAY, fixed: { id: 's-samira', name: 'Самира Юсупова', parentName: 'Феруза Юсупова', parentPhone: DEMO.late, phone: undefined, lang: 'ru', school: 'Школа № 12', source: 'friend', parentAppAt: today - 80 * DAY }, profile: { ability: 0.48, growth: 0.02, reliable: 0.74, pays: 0.995 } })
    demoKids.push({ s: k.s, gids: ['m56'] })
    for (const { s, gids } of demoKids) for (const gid of gids) enroll(s, gid, s.createdAt + 3 * DAY)
  }

  // regular students; a share of them take a second subject
  for (const g of groups) {
    const have = db.enrollments.filter((e) => e.group === g.id).length
    for (let i = have; i < SIZE[g.id]; i++) {
      const { s, since } = addStudent({ gid: g.id })
      enroll(s, g.id, since)
      const pair = PAIR[g.id]
      if (pair && r() < 0.3) {
        const other = pick(r, pair)
        const taken = db.enrollments.filter((e) => e.group === other && !e.to).length
        if (taken < (SIZE[other] ?? 12)) enroll(s, other, since + int(r, 0, 20) * DAY)
      }
    }
  }
  // a few who already left
  for (let i = 0; i < 7; i++) {
    const g = pick(r, groups)
    const since = from + int(r, 0, 60) * DAY
    const { s } = addStudent({ gid: g.id, since })
    s.status = 'left'
    enroll(s, g.id, since, since + int(r, 25, 70) * DAY)
  }

  const studentById = new Map(db.students.map((s) => [s.id, s]))

  // ---- attendance (lessons that ended) ----
  for (const l of db.lessons) {
    if (l.cancelled || lessonEnd(l) > now) continue
    const roster = db.enrollments.filter((e) => e.group === l.group && e.from <= l.start && (!e.to || e.to > l.start))
    if (!roster.length) continue
    l.markedAt = l.start + int(r, 8, 25) * MIN
    for (const e of roster) {
      const p = profiles.get(e.student)!
      const x = r()
      const mark: Mark = x < p.reliable * 0.9 ? 'present' : x < p.reliable ? 'late' : r() < 0.25 ? 'excused' : 'absent'
      db.attendance.push({ lesson: l.id, student: e.student, mark, at: l.markedAt, by: l.teacher })
    }
  }
  const markOf = (lid: string, sid: string) => db.attendance.find((a) => a.lesson === lid && a.student === sid)?.mark

  // ---- tests: every sixth lesson is a test, plus an entry diagnostic for each enrolment ----
  for (const g of groups) {
    const done = lessonsOf(g.id).filter((l) => !l.cancelled && lessonEnd(l) <= now)
    let k = 0
    done.forEach((l, i) => {
      if (i % 6 !== 5) return
      k++
      const title =
        g.scale === 'sat' ? { ru: `SAT Practice Test ${k}`, uz: `SAT Practice Test ${k}` }
        : g.scale === 'ielts' ? { ru: `IELTS Mock ${k}`, uz: `IELTS Mock ${k}` }
        : g.subject === 'english' ? { ru: `Unit test: ${l.topic.ru}`, uz: `Unit test: ${l.topic.uz}` }
        : { ru: `Контрольная: ${l.topic.ru}`, uz: `Nazorat ishi: ${l.topic.uz}` }
      const test: Test = { id: id('t'), group: g.id, title, at: l.start + 100 * MIN, scale: g.scale, kind: g.scale === 'pct' ? 'test' : 'mock' }
      db.tests.push(test)
      for (const e of db.enrollments.filter((x) => x.group === g.id && x.from <= l.start && (!x.to || x.to > l.start))) {
        const m = markOf(l.id, e.student)
        if (!m || m === 'absent' || m === 'excused') continue
        const p = profiles.get(e.student)!
        const months = (l.start - e.from) / (30 * DAY)
        const growth = g.scale === 'ielts' ? p.growth * 0.35 : g.scale === 'sat' ? p.growth * 0.8 : p.growth
        const share = clamp(p.ability + growth * months + (r() - 0.5) * 0.1, 0.12, 0.99)
        db.scores.push({ test: test.id, student: e.student, value: toScale(share, g.scale), at: test.at + int(r, 1, 30) * HOUR })
      }
    })
  }
  for (const e of db.enrollments) {
    const g = groups.find((x) => x.id === e.group)!
    const p = profiles.get(e.student)!
    const test: Test = { id: id('t'), group: g.id, title: { ru: 'Входная диагностика', uz: 'Kirish diagnostikasi' }, at: e.from - DAY, scale: g.scale, kind: 'diag' }
    db.tests.push(test)
    db.scores.push({ test: test.id, student: e.student, value: toScale(clamp(p.ability - 0.07 + (r() - 0.5) * 0.06, 0.1, 0.95), g.scale), at: test.at })
  }

  // ---- bills and payments ----
  const nowKey = monthKey(now)
  for (const e of db.enrollments) {
    const s = studentById.get(e.student)!
    const p = profiles.get(e.student)!
    const last = e.to ? monthKey(e.to) : nowKey
    for (let m = monthKey(e.from); m <= last; m = addMonths(m, 1)) {
      const inv: Invoice = { id: id('i'), student: s.id, group: e.group, month: m, amount: e.price, paid: 0, due: dueOf(m) }
      db.invoices.push(inv)
      const isNow = m === nowKey
      const behind = nowKey - m === 1 || (Math.floor(nowKey / 100) > Math.floor(m / 100) && m % 100 === 12 && nowKey % 100 === 1)
      // most pay on time; unreliable payers keep the current and sometimes the previous month open
      let pays = true
      if (isNow) pays = p.pays < (now > inv.due ? 0.93 : 0.5)
      else if (behind) pays = p.pays < 0.985
      if (!pays) continue
      const payAt = Math.min(now - HOUR, monthStartOf(m) - int(r, 0, 4) * DAY + int(r, 0, 6) * DAY + int(r, 10, 17) * HOUR)
      const method = weighted<PayMethod>(r, [['cash', 35], ['click', 25], ['payme', 25], ['card', 15]])
      const viaApp = (method === 'payme' || method === 'click') && !!s.parentAppAt && s.parentAppAt < payAt && r() < 0.6
      inv.paid = inv.amount
      db.payments.push({ id: id('p'), student: s.id, amount: inv.amount, method, at: payAt, via: viaApp ? 'app' : 'desk', invoices: [inv.id] })
    }
  }
  // the demo parent still owes Madina's DTM bill for this month, so paying from the app can be shown
  for (const inv of db.invoices.filter((i) => i.student === 's-madina' && i.group === 'dtm1' && i.month === nowKey)) {
    inv.paid = 0
    db.payments = db.payments.filter((pmt) => !pmt.invoices.includes(inv.id))
  }

  // a few families pay this month's bill today, so the desk's "today" is not empty
  const todayStart = at(today, CENTRE.open)
  if (now - todayStart > 40 * MIN && CENTRE.days.includes(weekday(now))) {
    const late = db.payments.filter((p) => p.invoices.some((iid) => db.invoices.find((i) => i.id === iid)?.month === nowKey) && !p.student.startsWith('s-')).slice(-40)
    for (let k = 0; k < 4 && late.length; k++) {
      const p = late.splice(Math.floor(r() * late.length), 1)[0]
      p.at = todayStart + Math.floor(r() * (now - todayStart - 20 * MIN))
    }
  }

  // ---- requests ----
  const stageMix: [LeadStage, number, number][] = [
    ['new', 5, 2],
    ['contacted', 6, 6],
    ['trial', 6, 9],
    ['came', 4, 14],
    ['won', 9, 40],
    ['lost', 5, 45],
  ]
  for (const [stage, n, maxAge] of stageMix) {
    for (let i = 0; i < n; i++) {
      const lang: Lang = r() < 0.55 ? 'ru' : 'uz'
      const girl = r() < 0.5
      const [fc, fl] = pick(r, girl ? GIRLS : BOYS)
      const [sc, sl] = pick(r, SURNAMES)
      const sur = lang === 'uz' ? sl : sc
      const band = pick<Band>(r, ['m56', 'm78', 'm78', 'm911', 'm911', 'en', 'en'])
      const subject = BANDS.find((b) => b.id === band)!.subject
      const grade = band === 'm56' ? int(r, 5, 6) : band === 'm78' ? int(r, 7, 8) : band === 'm911' ? int(r, 9, 12) : int(r, 6, 12)
      const source = weighted<Source>(r, [['site', 40], ['instagram', 28], ['telegram', 14], ['call', 10], ['friend', 8]])
      const createdAt = stage === 'new' ? now - int(r, 10, 60 * 30) * MIN : now - int(r, 1, maxAge) * DAY - int(r, 0, 9) * HOUR
      const goal: Goal = subject === 'english' ? pick<Goal>(r, ['ielts', 'cefr', 'school', 'unsure']) : grade >= 10 ? pick<Goal>(r, ['dtm', 'sat', 'dtm', 'gaps']) : pick<Goal>(r, ['school', 'gaps', 'gaps'])
      const lead: Lead = {
        id: id('d'),
        name: `${lang === 'uz' ? fl : fc} ${girl ? fem(sur, lang) : sur}`,
        phone: phone(),
        kind: r() < 0.88 ? 'trial' : 'callback',
        subject,
        grade,
        goal,
        contact: r() < 0.6 ? 'call' : 'telegram',
        stage,
        source,
        createdAt,
        updatedAt: createdAt + (stage === 'new' ? 0 : int(r, 1, 30) * HOUR),
        lang,
      }
      if (source === 'site' && lead.kind === 'trial') {
        const answers = QUESTIONS[band].map((q) => (r() < 0.62 ? q.answer : (q.answer + 1) % q.options.length))
        const weak = QUESTIONS[band].filter((q, k) => answers[k] !== q.answer).map((q) => q.topic)
        const score = QUESTIONS[band].length - weak.length
        lead.diag = { band, score, total: QUESTIONS[band].length, level: levelOf(band, score), weak, at: createdAt - 4 * MIN }
      }
      const gid = subject === 'english' ? pick(r, ['ekids', 'eb1', 'ielts', 'ezero']) : band === 'm56' ? 'm56' : band === 'm78' ? pick(r, ['m78a', 'm78b']) : pick(r, ['m911', 'dtm1', 'dtm2', 'sat'])
      if (stage !== 'new' && stage !== 'contacted') lead.group = gid
      if (stage === 'trial') {
        const next = lessonsOf(gid).find((l) => !l.cancelled && l.start > now + int(r, 0, 4) * DAY)
        if (next) lead.trial = next.id
      }
      if (stage === 'came') {
        const prev = [...lessonsOf(gid)].reverse().find((l) => !l.cancelled && lessonEnd(l) < now - int(r, 0, 6) * DAY)
        if (prev) lead.trial = prev.id
      }
      if (stage === 'lost') lead.lost = pick(r, ['far', 'price', 'time', 'other'])
      if (stage === 'won') {
        // the request became one of the students above
        const cand = db.students.find((s) => s.status === 'active' && !s.id.startsWith('s-') && !db.leads.some((x) => x.student === s.id) && s.createdAt > now - 60 * DAY)
        if (cand) {
          lead.student = cand.id
          lead.name = cand.name
          lead.phone = cand.parentPhone
          lead.createdAt = cand.createdAt - int(r, 2, 6) * DAY
          lead.updatedAt = cand.createdAt
          lead.lang = cand.lang
          lead.source = cand.source
        }
      }
      db.leads.push(lead)
    }
  }
  db.leads.sort((a, b) => b.createdAt - a.createdAt)

  // ---- feed: the last few days ----
  const feed: FeedItem[] = []
  for (const p of db.payments.filter((x) => x.at > now - 3 * DAY)) feed.push({ id: id('f'), at: p.at, kind: 'pay', student: p.student, amount: p.amount, via: p.method })
  for (const l of db.lessons.filter((x) => x.markedAt && x.markedAt > now - 2 * DAY)) feed.push({ id: id('f'), at: l.markedAt!, kind: 'attend', lesson: l.id, group: l.group })
  for (const t of db.tests.filter((x) => x.kind !== 'diag' && x.at > now - 5 * DAY)) feed.push({ id: id('f'), at: t.at + 3 * HOUR, kind: 'score', group: t.group })
  for (const l of db.leads.filter((x) => x.createdAt > now - 3 * DAY)) feed.push({ id: id('f'), at: l.createdAt, kind: 'lead', lead: l.id })
  db.feed = feed.filter((f) => f.at <= now).sort((a, b) => b.at - a.at).slice(0, 60)

  return db
}
