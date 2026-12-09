/** Shared data model of the AKSIOMA product. Pure types: used by the web server, the CRM, the site and the Expo app. */

export type Lang = 'ru' | 'uz'
/** A text in both languages. */
export type T = { ru: string; uz: string }

export interface Centre {
  name: string
  tagline: T
  city: T
  address: T
  building: T
  landmark: T
  phone: string
  telegram: string
  instagram: string
  /** Working days, Monday = 0 ... Saturday = 5. */
  days: number[]
  open: string
  close: string
  lunch: [string, string]
  since: number
}

export type Subject = 'math' | 'english'
/** Price tiers from the centre's own price list. */
export type TrackId = 'school' | 'senior' | 'sat'
export interface Track {
  id: TrackId
  name: T
  who: T
  price: number
  oldPrice?: number
}

export type Exam = 'sat_math' | 'sat_english' | 'dtm' | 'milliy' | 'ielts' | 'cefr'
/** How a test is scored: percent, SAT total (400–1600) or IELTS band (0–9). */
export type Scale = 'pct' | 'sat' | 'ielts'
export type TopicSet = 'm56' | 'm78' | 'm911' | 'sat' | 'en_a' | 'en_b' | 'ielts'

export interface Teacher {
  id: string
  name: T
  subject: Subject
  role: T
  about: T
  photo: string
  since: number
}

export interface Room {
  id: string
  name: T
}

export interface Group {
  id: string
  name: T
  subject: Subject
  track: TrackId
  level: T
  exams: Exam[]
  /** Lessons rotate through these teachers in order (the SAT group alternates maths and English). */
  teachers: string[]
  room: string
  /** Weekdays, Monday = 0. Three lessons a week. */
  days: number[]
  /** Start, local time; every lesson lasts two hours. */
  time: string
  capacity: number
  /** Takes new students. */
  open: boolean
  scale: Scale
  topics: TopicSet
  startedAt: number
}

export interface Lesson {
  id: string
  group: string
  start: number
  teacher: string
  topic: T
  homework: T
  cancelled?: boolean
  /** When attendance was saved for this lesson. */
  markedAt?: number
}

export type Mark = 'present' | 'late' | 'absent' | 'excused'

export interface Attendance {
  lesson: string
  student: string
  mark: Mark
  at: number
  by: string
}

export type Source = 'site' | 'instagram' | 'telegram' | 'call' | 'walkin' | 'friend'
export type StudentStatus = 'active' | 'paused' | 'left'

export interface Student {
  id: string
  name: string
  /** The student's own phone (teenagers); parents log in with theirs. */
  phone?: string
  parentName: string
  parentPhone: string
  school: string
  /** 1–11 school grade, 12 = applicant (абитуриент), 13 = adult. */
  grade: number
  lang: Lang
  source: Source
  createdAt: number
  status: StudentStatus
  note?: string
  appAt?: number
  parentAppAt?: number
}

export interface Enrollment {
  id: string
  student: string
  group: string
  from: number
  to?: number
  /** Monthly fee, sum. */
  price: number
}

export interface Test {
  id: string
  group: string
  title: T
  at: number
  scale: Scale
  kind: 'diag' | 'test' | 'mock'
}

export interface Score {
  test: string
  student: string
  value: number
  at: number
}

export interface Invoice {
  id: string
  student: string
  group: string
  /** yyyymm of the month it covers. */
  month: number
  amount: number
  paid: number
  /** Pay by this moment (the 5th of the month). */
  due: number
}

export type PayMethod = 'cash' | 'card' | 'payme' | 'click'

export interface Payment {
  id: string
  student: string
  amount: number
  method: PayMethod
  at: number
  via: 'desk' | 'app'
  invoices: string[]
}

export type LeadStage = 'new' | 'contacted' | 'trial' | 'came' | 'won' | 'lost'
export type Goal = 'school' | 'gaps' | 'dtm' | 'sat' | 'ielts' | 'cefr' | 'unsure'
/** Question sets of the short online diagnostic. */
export type Band = 'm56' | 'm78' | 'm911' | 'en'

export interface Diag {
  band: Band
  score: number
  total: number
  /** Level code from the diagnostic rules (see core/diag.ts). */
  level: string
  /** Topic codes of the questions answered wrong. */
  weak: string[]
  at: number
}

export interface Lead {
  id: string
  /** Student's name. */
  name: string
  phone: string
  kind: 'trial' | 'callback'
  subject: Subject | 'both'
  grade?: number
  goal: Goal
  diag?: Diag
  /** Group suggested or chosen for the trial. */
  group?: string
  /** Trial lesson booked. */
  trial?: string
  contact: 'call' | 'telegram'
  stage: LeadStage
  source: Source
  createdAt: number
  updatedAt: number
  note?: string
  lang: Lang
  student?: string
  lost?: string
}

export type FeedKind = 'lead' | 'pay' | 'attend' | 'score' | 'student' | 'login' | 'trial'

export interface FeedItem {
  id: string
  at: number
  kind: FeedKind
  student?: string
  lead?: string
  lesson?: string
  group?: string
  amount?: number
  via?: string
}

export interface DB {
  v: 2
  rev: number
  seededAt: number
  students: Student[]
  enrollments: Enrollment[]
  groups: Group[]
  lessons: Lesson[]
  attendance: Attendance[]
  tests: Test[]
  scores: Score[]
  invoices: Invoice[]
  payments: Payment[]
  leads: Lead[]
  feed: FeedItem[]
  /** App sessions: token -> phone (a parent sees all their children, a student sees themselves). */
  tokens: Record<string, string>
  /** Background demo life (lessons get marked after they end) on/off. */
  sim: boolean
}
