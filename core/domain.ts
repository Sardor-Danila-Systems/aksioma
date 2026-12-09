/** Rules and formatting shared by the server, the CRM, the site and the app. No platform APIs here. */
import { CENTRE, LESSON_MIN } from './centre'
import type { Attendance, Invoice, Lang, Lesson, Mark, Scale, T } from './types'

export const MIN = 60_000
export const HOUR = 60 * MIN
export const DAY = 24 * HOUR
/** Samarkand is UTC+5 all year. Every local date and time is computed with this offset, whatever the device zone. */
export const TZ = 5 * HOUR

export const tr = (t: T, lang: Lang) => t[lang]

// ---------- time ----------

export const dayStart = (ts: number) => Math.floor((ts + TZ) / DAY) * DAY - TZ
export const addDays = (ts: number, n: number) => ts + n * DAY
/** Monday = 0 ... Sunday = 6, local time. */
export const weekday = (ts: number) => (Math.floor((ts + TZ) / DAY) + 3) % 7
export const weekStart = (ts: number) => dayStart(ts) - weekday(ts) * DAY
export const minuteOfDay = (ts: number) => Math.floor(((ts + TZ) % DAY) / MIN)
export const sameDay = (a: number, b: number) => dayStart(a) === dayStart(b)

/** Timestamp of HH:MM on the given day. */
export function at(day: number, hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  return dayStart(day) + h * HOUR + m * MIN
}

const pad = (n: number) => String(n).padStart(2, '0')
export function hhmm(ts: number) {
  const m = minuteOfDay(ts)
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}
function parts(ts: number) {
  const d = new Date(ts + TZ)
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate() }
}

const MONTHS: Record<Lang, string[]> = {
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
}
const MONTHS_SHORT: Record<Lang, string[]> = {
  ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  uz: ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'],
}
export const MONTHS_NOMINATIVE: Record<Lang, string[]> = {
  ru: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
  uz: ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'],
}
export const WEEKDAYS: Record<Lang, string[]> = {
  ru: ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'],
  uz: ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'],
}
export const WEEKDAYS_SHORT: Record<Lang, string[]> = {
  ru: ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'],
  uz: ['du', 'se', 'ch', 'pa', 'ju', 'sh', 'ya'],
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "12 декабря" / "12-dekabr". */
export function dateLong(ts: number, lang: Lang, withYear = false) {
  const p = parts(ts)
  const y = withYear ? ` ${p.y}` : ''
  return lang === 'ru' ? `${p.d} ${MONTHS.ru[p.mo]}${y}` : `${p.d}-${MONTHS.uz[p.mo]}${y}`
}
/** "12 дек" / "12-dek". */
export function dateShort(ts: number, lang: Lang) {
  const p = parts(ts)
  return lang === 'ru' ? `${p.d} ${MONTHS_SHORT.ru[p.mo]}` : `${p.d}-${MONTHS_SHORT.uz[p.mo]}`
}
/** "декабря 2026" / "2026-yil dekabr". */
export function monthYear(ts: number, lang: Lang) {
  const p = parts(ts)
  return lang === 'ru' ? `${MONTHS.ru[p.mo]} ${p.y}` : `${p.y}-yil ${MONTHS.uz[p.mo]}`
}
/** "12.12.2026". */
export function dateNumeric(ts: number) {
  const p = parts(ts)
  return `${pad(p.d)}.${pad(p.mo + 1)}.${p.y}`
}
export const monthOf = (ts: number) => parts(ts).mo
export const yearOf = (ts: number) => parts(ts).y
export const dayOfMonth = (ts: number) => parts(ts).d

const REL: Record<Lang, [string, string, string]> = { ru: ['Вчера', 'Сегодня', 'Завтра'], uz: ['Kecha', 'Bugun', 'Ertaga'] }
/** "Сегодня" / "Завтра" / "Чт, 12 дек". */
export function dayLabel(ts: number, now: number, lang: Lang) {
  const diff = Math.round((dayStart(ts) - dayStart(now)) / DAY)
  if (diff >= -1 && diff <= 1) return REL[lang][diff + 1]
  return `${cap(WEEKDAYS_SHORT[lang][weekday(ts)])}, ${dateShort(ts, lang)}`
}
/** "Пн, Ср, Пт" for a group's weekdays. */
export const daysLabel = (days: number[], lang: Lang) => days.map((d) => cap(WEEKDAYS_SHORT[lang][d])).join(', ')

// ---------- months and bills ----------

/** yyyymm of a moment, local time. */
export const monthKey = (ts: number) => {
  const p = parts(ts)
  return p.y * 100 + p.mo + 1
}
/** First moment of a yyyymm month, local time. */
export function monthStartOf(key: number) {
  const y = Math.floor(key / 100)
  const m = (key % 100) - 1
  return Date.UTC(y, m, 1) - TZ
}
export const addMonths = (key: number, n: number) => {
  const total = Math.floor(key / 100) * 12 + (key % 100) - 1 + n
  return Math.floor(total / 12) * 100 + (total % 12) + 1
}
/** Pay by the end of the 5th. */
export const dueOf = (key: number) => monthStartOf(key) + 5 * DAY - 1
export function monthName(key: number, lang: Lang) {
  return MONTHS_NOMINATIVE[lang][(key % 100) - 1]
}

export const owed = (i: Invoice) => Math.max(0, i.amount - i.paid)

/** What a student owes: overdue now, due soon (this month, before the 5th), and the oldest unpaid bills first. */
export function balanceOf(invoices: Invoice[], now: number) {
  const open = invoices.filter((i) => owed(i) > 0 && monthStartOf(i.month) <= now).sort((a, b) => a.month - b.month)
  const overdue = open.filter((i) => i.due < now)
  const soon = open.filter((i) => i.due >= now)
  return {
    overdue: overdue.reduce((s, i) => s + owed(i), 0),
    soon: soon.reduce((s, i) => s + owed(i), 0),
    total: open.reduce((s, i) => s + owed(i), 0),
    dueAt: (overdue[0] ?? soon[0])?.due ?? null,
    open,
  }
}

// ---------- lessons and attendance ----------

export const lessonEnd = (l: Pick<Lesson, 'start'>) => l.start + LESSON_MIN * MIN
export const lessonNow = (l: Pick<Lesson, 'start'>, now: number) => now >= l.start && now < lessonEnd(l)
export const attended = (m: Mark) => m === 'present' || m === 'late'

/** Share of held lessons the student came to; excused absences do not count against them. */
export function attendanceRate(list: Pick<Attendance, 'mark'>[]) {
  const counted = list.filter((a) => a.mark !== 'excused')
  if (!counted.length) return null
  return counted.filter((a) => attended(a.mark)).length / counted.length
}

// ---------- scores ----------

/** "78%", "1340", "6.5". */
export function formatScore(v: number, scale: Scale) {
  if (scale === 'pct') return `${Math.round(v)}%`
  if (scale === 'ielts') return v.toFixed(1)
  return String(Math.round(v))
}
/** 0..1 on the scale, for charts. */
export function scoreShare(v: number, scale: Scale) {
  if (scale === 'pct') return v / 100
  if (scale === 'ielts') return v / 9
  return (v - 400) / 1200
}
export const SCALE_RANGE: Record<Scale, [number, number, number]> = { pct: [0, 100, 1], sat: [400, 1600, 10], ielts: [0, 9, 0.5] }
export function clampScore(v: number, scale: Scale) {
  const [lo, hi, step] = SCALE_RANGE[scale]
  return Math.min(hi, Math.max(lo, Math.round(v / step) * step))
}

// ---------- numbers and words ----------

const NBSP = ' '
export const num = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)
export const money = (n: number, lang: Lang) => `${num(n)}${NBSP}${lang === 'ru' ? 'сум' : "so'm"}`
/** Short money for charts: "4,2 млн" / "4,2 mln". */
export function moneyShort(n: number, lang: Lang) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '')}${NBSP}${lang === 'ru' ? 'млн' : 'mln'}`
  if (n >= 1_000) return `${Math.round(n / 1_000)}${NBSP}${lang === 'ru' ? 'тыс' : 'ming'}`
  return num(n)
}
export const pct = (share: number) => `${Math.round(share * 100)}%`

/** Russian plural forms [1, 2-4, 5+]; Uzbek does not change the noun after a number. */
export function plural(n: number, lang: Lang, forms: { ru: [string, string, string]; uz: string }) {
  if (lang === 'uz') return forms.uz
  const a = Math.abs(n) % 100
  const b = a % 10
  if (a > 10 && a < 20) return forms.ru[2]
  if (b > 1 && b < 5) return forms.ru[1]
  if (b === 1) return forms.ru[0]
  return forms.ru[2]
}
export const W = {
  day: { ru: ['день', 'дня', 'дней'], uz: 'kun' },
  place: { ru: ['место', 'места', 'мест'], uz: "o'rin" },
  student: { ru: ['ученик', 'ученика', 'учеников'], uz: "o'quvchi" },
  request: { ru: ['заявка', 'заявки', 'заявок'], uz: 'ariza' },
  lesson: { ru: ['урок', 'урока', 'уроков'], uz: 'dars' },
  group: { ru: ['группа', 'группы', 'групп'], uz: 'guruh' },
  month: { ru: ['месяц', 'месяца', 'месяцев'], uz: 'oy' },
  minute: { ru: ['минута', 'минуты', 'минут'], uz: 'daqiqa' },
  test: { ru: ['тест', 'теста', 'тестов'], uz: 'test' },
  answer: { ru: ['ответ', 'ответа', 'ответов'], uz: 'javob' },
} satisfies Record<string, { ru: [string, string, string]; uz: string }>
export const count = (n: number, lang: Lang, w: keyof typeof W) => `${num(n)}${NBSP}${plural(n, lang, W[w])}`

/** "5 минут назад" style, short. */
export function ago(ts: number, now: number, lang: Lang) {
  const m = Math.max(0, Math.round((now - ts) / MIN))
  if (m < 1) return lang === 'ru' ? 'только что' : 'hozirgina'
  if (m < 60) return lang === 'ru' ? `${m} мин назад` : `${m} daqiqa oldin`
  const h = Math.round(m / 60)
  if (h < 24) return lang === 'ru' ? `${h} ч назад` : `${h} soat oldin`
  const d = Math.round(h / 24)
  return lang === 'ru' ? `${count(d, 'ru', 'day')} назад` : `${d} kun oldin`
}

/** "8 класс", "Абитуриент", "Взрослый". */
export function gradeLabel(g: number | undefined, lang: Lang) {
  if (!g) return ''
  if (g === 12) return lang === 'ru' ? 'Абитуриент' : 'Abituriyent'
  if (g >= 13) return lang === 'ru' ? 'Взрослый' : 'Katta yoshli'
  return lang === 'ru' ? `${g} класс` : `${g}-sinf`
}

// ---------- phones and names ----------

/** Accepts "90 123 45 67", "+998 (90) 123-45-67", "998901234567"... Returns "+998901234567" or null. */
export function normalizePhone(input: string): string | null {
  const d = input.replace(/\D/g, '')
  if (d.length === 9) return `+998${d}`
  if (d.length === 12 && d.startsWith('998')) return `+${d}`
  return null
}
export function formatPhone(p: string) {
  const d = p.replace(/\D/g, '')
  if (d.length !== 12) return p
  return `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`
}
/** Live formatting while typing the 9 local digits: "90 123 45 67". */
export function typePhone(input: string) {
  let d = input.replace(/\D/g, '')
  if (d.startsWith('998') && d.length > 9) d = d.slice(3)
  d = d.slice(0, 9)
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ')
}
export const telHref = (p: string) => `tel:${p.replace(/[^\d+]/g, '')}`
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
export const firstName = (name: string) => name.split(/\s+/)[0] ?? name

// ---------- the centre ----------

/** Reception hours: Mon–Sat 10:00–18:00 with a lunch break. */
export function isOpen(ts: number) {
  if (!CENTRE.days.includes(weekday(ts))) return false
  const m = minuteOfDay(ts)
  const mm = (s: string) => {
    const [h, x] = s.split(':').map(Number)
    return h * 60 + x
  }
  if (m >= mm(CENTRE.lunch[0]) && m < mm(CENTRE.lunch[1])) return false
  return m >= mm(CENTRE.open) && m < mm(CENTRE.close)
}
