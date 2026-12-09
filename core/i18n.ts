/** Labels shared by every surface. Surface copy lives next to each surface; these are the product's own words. */
import type { Exam, FeedKind, Goal, LeadStage, Mark, PayMethod, Source, StudentStatus, Subject, T } from './types'

export const SUBJECT: Record<Subject | 'both', T> = {
  math: { ru: 'Математика', uz: 'Matematika' },
  english: { ru: 'Английский', uz: 'Ingliz tili' },
  both: { ru: 'Математика и английский', uz: 'Matematika va ingliz tili' },
}

export const EXAM: Record<Exam, T> = {
  sat_math: { ru: 'SAT Math', uz: 'SAT Math' },
  sat_english: { ru: 'SAT English', uz: 'SAT English' },
  dtm: { ru: 'DTM', uz: 'DTM' },
  milliy: { ru: 'Milliy sertifikat', uz: 'Milliy sertifikat' },
  ielts: { ru: 'IELTS', uz: 'IELTS' },
  cefr: { ru: 'CEFR', uz: 'CEFR' },
}
export const EXAMS: Exam[] = ['sat_math', 'sat_english', 'dtm', 'ielts', 'cefr', 'milliy']

export const GOAL: Record<Goal, T> = {
  school: { ru: 'Школьная программа', uz: 'Maktab dasturi' },
  gaps: { ru: 'Закрыть пробелы', uz: "Bo'shliqlarni yopish" },
  dtm: { ru: 'DTM и Milliy sertifikat', uz: 'DTM va Milliy sertifikat' },
  sat: { ru: 'SAT', uz: 'SAT' },
  ielts: { ru: 'IELTS', uz: 'IELTS' },
  cefr: { ru: 'CEFR', uz: 'CEFR' },
  unsure: { ru: 'Пока не решили', uz: 'Hali hal qilmadik' },
}

export const STUDENT_STATUS: Record<StudentStatus, T> = {
  active: { ru: 'Учится', uz: "O'qiyapti" },
  paused: { ru: 'Пауза', uz: 'Tanaffus' },
  left: { ru: 'Ушёл', uz: 'Ketgan' },
}

export const SOURCE: Record<Source, T> = {
  site: { ru: 'Сайт', uz: 'Sayt' },
  instagram: { ru: 'Instagram', uz: 'Instagram' },
  telegram: { ru: 'Telegram', uz: 'Telegram' },
  call: { ru: 'Звонок', uz: "Qo'ng'iroq" },
  walkin: { ru: 'Пришли сами', uz: "O'zlari kelgan" },
  friend: { ru: 'По совету', uz: 'Tavsiya bilan' },
}

export const STAGE: Record<LeadStage, T> = {
  new: { ru: 'Новые', uz: 'Yangi' },
  contacted: { ru: 'Связались', uz: "Bog'lanildi" },
  trial: { ru: 'Записаны на пробный', uz: 'Sinov darsiga yozilgan' },
  came: { ru: 'Были на пробном', uz: "Sinov darsida bo'lgan" },
  won: { ru: 'Учатся', uz: "O'qiyapti" },
  lost: { ru: 'Отказ', uz: 'Rad etgan' },
}
export const STAGES: LeadStage[] = ['new', 'contacted', 'trial', 'came', 'won', 'lost']

export const PAY: Record<PayMethod, T> = {
  cash: { ru: 'Наличные', uz: 'Naqd' },
  card: { ru: 'Карта', uz: 'Karta' },
  payme: { ru: 'Payme', uz: 'Payme' },
  click: { ru: 'Click', uz: 'Click' },
}

export const MARK: Record<Mark, T> = {
  present: { ru: 'Был', uz: 'Keldi' },
  late: { ru: 'Опоздал', uz: 'Kechikdi' },
  absent: { ru: 'Не был', uz: 'Kelmadi' },
  excused: { ru: 'По причине', uz: 'Sababli' },
}
export const MARKS: Mark[] = ['present', 'late', 'absent', 'excused']

export const CONTACT: Record<'call' | 'telegram', T> = {
  call: { ru: 'Позвонить', uz: "Qo'ng'iroq qilish" },
  telegram: { ru: 'Написать в Telegram', uz: 'Telegramda yozish' },
}

export const FEED: Record<FeedKind, T> = {
  lead: { ru: 'новая заявка', uz: 'yangi ariza' },
  pay: { ru: 'оплата', uz: "to'lov" },
  attend: { ru: 'отметили посещаемость', uz: 'davomat belgilandi' },
  score: { ru: 'новые результаты теста', uz: 'yangi test natijalari' },
  student: { ru: 'новый ученик', uz: "yangi o'quvchi" },
  login: { ru: 'вошёл в приложение', uz: 'ilovaga kirdi' },
  trial: { ru: 'записан на пробный урок', uz: 'sinov darsiga yozildi' },
}
