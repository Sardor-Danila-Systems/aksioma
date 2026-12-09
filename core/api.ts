/** Shapes the server sends to the CRM, the site and the app. */
import type { Enrollment, FeedItem, Group, Invoice, Lang, Lead, LeadStage, Lesson, Mark, Payment, Scale, Source, Student, Subject, T, Test, TrackId } from './types'

export interface StudentRow extends Student {
  /** Active groups. */
  groups: string[]
  /** Overdue now. */
  debt: number
  /** This month's bill, not overdue yet. */
  soon: number
  /** Attendance over the last 30 days, 0..1. */
  att: number | null
  last?: { value: number; scale: Scale; at: number }
  /** Change of the last score against the previous one, in share of the scale (−1..1). */
  trend?: number
}

export interface GroupRow extends Group {
  count: number
  free: number
  next?: number
  att: number | null
  /** Average of the last test, share of the scale. */
  avg: number | null
}

export interface LessonView extends Lesson {
  /** Students enrolled on the lesson day. */
  roster: string[]
  marks: Record<string, Mark>
  /** Requests booked for a trial on this lesson. */
  trials: { id: string; name: string }[]
}

export interface CrmState {
  rev: number
  now: number
  students: StudentRow[]
  groups: GroupRow[]
  /** Last week to two weeks ahead. */
  lessons: LessonView[]
  leads: Lead[]
  feed: FeedItem[]
  money: { month: number; billed: number; overdue: number; debtors: number; today: number; paymentsToday: number }
  /** Latest payments, newest first. */
  payments: Payment[]
  sim: boolean
}

export interface StudentDetail {
  student: StudentRow
  enrollments: Enrollment[]
  lessons: { id: string; group: string; start: number; topic: T; mark?: Mark; cancelled?: boolean }[]
  tests: { test: Test; value: number; avg: number | null }[]
  invoices: Invoice[]
  payments: Payment[]
  leads: Lead[]
}

export interface GroupDetail {
  group: GroupRow
  roster: { id: string; since: number; att: number | null; scores: Record<string, number> }[]
  lessons: LessonView[]
  tests: Test[]
}

export interface Analytics {
  months: { month: number; paid: number; billed: number; students: number }[]
  funnel: Record<LeadStage, number>
  sources: Record<Source, number>
  /** Requests that became students, last 90 days. */
  conversion: number
  groups: { id: string; att: number | null; first: number | null; last: number | null; count: number }[]
  teachers: { id: string; lessons: number; students: number }[]
  activeStudents: number
  attendance: number | null
}

export interface AppGroup {
  id: string
  name: T
  subject: Subject
  level: T
  teachers: { id: string; name: T; photo: string }[]
  room: T
  days: number[]
  time: string
  price: number
  scale: Scale
}

export interface AppLesson {
  id: string
  group: string
  start: number
  topic: T
  homework: T
  mark?: Mark
  cancelled?: boolean
}

export interface AppTest {
  id: string
  group: string
  title: T
  at: number
  scale: Scale
  kind: Test['kind']
  value: number
  avg: number | null
}

export interface AppKid {
  id: string
  name: string
  grade: number
  school: string
  /** The phone owner is this student (not a parent). */
  self: boolean
  parentName: string
  groups: AppGroup[]
  lessons: AppLesson[]
  tests: AppTest[]
  att: { rate: number | null; present: number; late: number; absent: number; excused: number }
  balance: { overdue: number; soon: number; total: number; dueAt: number | null }
  invoices: Invoice[]
  payments: Payment[]
}

export interface AppState {
  rev: number
  now: number
  me: { phone: string; name: string; role: 'parent' | 'student'; lang: Lang }
  kids: AppKid[]
}

export interface SiteGroup {
  id: string
  name: T
  subject: Subject
  track: TrackId
  level: T
  exams: Group['exams']
  days: number[]
  time: string
  teachers: string[]
  room: string
  free: number
  /** Next lesson starts, for picking a trial date. */
  next: { id: string; start: number }[]
}

export interface SiteState {
  now: number
  groups: SiteGroup[]
}

export type { Lesson }
