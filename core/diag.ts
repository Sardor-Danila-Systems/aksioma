/**
 * The short online diagnostic from the site: five questions per set, easy to hard. It does not replace the
 * diagnostic on the trial lesson; it gives a first level and the group to try. Fractions in question texts use
 * {a/b}, ^{x} and _{x}, which the screens typeset as stacked fractions, superscripts and subscripts.
 */
import type { Band, Diag, Lang, Subject, T } from './types'

export interface Question {
  id: string
  topic: string
  q: T
  /** Math expression shown large under the question, optional. */
  expr?: string
  options: string[]
  answer: number
}

const t = (ru: string, uz: string): T => ({ ru, uz })

export const BANDS: { id: Band; subject: Subject; label: T; grades: [number, number] }[] = [
  { id: 'm56', subject: 'math', label: t('5–6 класс', '5–6-sinf'), grades: [5, 6] },
  { id: 'm78', subject: 'math', label: t('7–8 класс', '7–8-sinf'), grades: [7, 8] },
  { id: 'm911', subject: 'math', label: t('9–11 и абитуриенты', '9–11 va abituriyentlar'), grades: [9, 12] },
  { id: 'en', subject: 'english', label: t('Английский', 'Ingliz tili'), grades: [5, 13] },
]
export const bandOf = (id: Band) => BANDS.find((b) => b.id === id) ?? BANDS[1]

export const QUESTIONS: Record<Band, Question[]> = {
  m56: [
    { id: 'm56-1', topic: 'percent', q: t('Сколько будет 15% от 240?', '240 ning 15 foizi nechaga teng?'), options: ['24', '36', '40', '160'], answer: 1 },
    { id: 'm56-2', topic: 'fractions', q: t('Сложите дроби', "Kasrlarni qo'shing"), expr: '{3/4} + {1/6}', options: ['{4/10}', '{11/12}', '{4/24}', '{5/6}'], answer: 1 },
    { id: 'm56-3', topic: 'equations', q: t('Решите уравнение', 'Tenglamani yeching'), expr: '3x + 7 = 25', options: ['x = 6', 'x = 8', 'x = 5', 'x = 32/3'], answer: 0 },
    { id: 'm56-4', topic: 'geometry', q: t('Периметр квадрата 36 см. Чему равна его площадь?', 'Kvadratning perimetri 36 sm. Uning yuzasi nechaga teng?'), options: ['36 см²', '81 см²', '144 см²', '9 см²'], answer: 1 },
    { id: 'm56-5', topic: 'motion', q: t('Машина едет 60 км/ч. Сколько минут займут 45 км?', 'Mashina 60 km/soat tezlikda yuradi. 45 km necha daqiqa oladi?'), options: ['45', '75', '40', '50'], answer: 0 },
  ],
  m78: [
    { id: 'm78-1', topic: 'formulas', q: t('Упростите выражение', 'Ifodani soddalashtiring'), expr: '(a + 3)² − a²', options: ['9', '6a + 9', '3a + 9', 'a² + 9'], answer: 1 },
    { id: 'm78-2', topic: 'equations', q: t('Решите уравнение', 'Tenglamani yeching'), expr: '2(x − 3) = x + 4', options: ['x = 7', 'x = 10', 'x = 1', 'x = −2'], answer: 1 },
    { id: 'm78-3', topic: 'percent', q: t('Цена выросла с 80 000 до 100 000 сум. На сколько процентов?', "Narx 80 000 dan 100 000 so'mga oshdi. Necha foizga?"), options: ['20%', '25%', '80%', '125%'], answer: 1 },
    { id: 'm78-4', topic: 'powers', q: t('Вычислите', 'Hisoblang'), expr: '2^{5} · 2^{−3}', options: ['4', '2^{−15}', '8', '{1/4}'], answer: 0 },
    { id: 'm78-5', topic: 'functions', q: t('В какой точке прямая y = 2x − 4 пересекает ось Ox?', "y = 2x − 4 to'g'ri chiziq Ox o'qini qaysi nuqtada kesadi?"), options: ['(0; −4)', '(2; 0)', '(−2; 0)', '(4; 0)'], answer: 1 },
  ],
  m911: [
    { id: 'm911-1', topic: 'quadratic', q: t('Найдите корни уравнения', 'Tenglamaning ildizlarini toping'), expr: 'x² − 5x + 6 = 0', options: ['−2 и −3', '2 и 3', '1 и 6', '−1 и 6'], answer: 1 },
    { id: 'm911-2', topic: 'logs', q: t('Вычислите', 'Hisoblang'), expr: 'log_{2} 32', options: ['5', '16', '6', '4'], answer: 0 },
    { id: 'm911-3', topic: 'progressions', q: t('Найдите сумму первых 10 членов прогрессии 3, 7, 11, …', "3, 7, 11, … progressiyaning dastlabki 10 ta hadi yig'indisini toping"), options: ['210', '39', '420', '190'], answer: 0 },
    { id: 'm911-4', topic: 'trig', q: t('Вычислите', 'Hisoblang'), expr: 'sin 30° · cos 60°', options: ['{1/2}', '{1/4}', '1', '{√3/4}'], answer: 1 },
    { id: 'm911-5', topic: 'derivative', q: t('Найдите f′(2), если', "f′(2) ni toping, agar"), expr: 'f(x) = x³ − 2x', options: ['10', '4', '6', '12'], answer: 0 },
  ],
  en: [
    { id: 'en-1', topic: 'present', q: t('Выберите верный вариант', "To'g'ri variantni tanlang"), expr: 'She ___ to school every day.', options: ['go', 'goes', 'going', 'gone'], answer: 1 },
    { id: 'en-2', topic: 'perfect', q: t('Выберите верный вариант', "To'g'ri variantni tanlang"), expr: 'I have lived here ___ 2019.', options: ['for', 'since', 'from', 'at'], answer: 1 },
    { id: 'en-3', topic: 'conditionals', q: t('Выберите верный вариант', "To'g'ri variantni tanlang"), expr: 'If I ___ more time, I would learn Japanese.', options: ['have', 'had', 'will have', 'would have'], answer: 1 },
    { id: 'en-4', topic: 'passive', q: t('Выберите верный вариант', "To'g'ri variantni tanlang"), expr: 'The report ___ by Friday.', options: ['must finish', 'must be finished', 'must finishing', 'must have finish'], answer: 1 },
    { id: 'en-5', topic: 'inversion', q: t('Выберите верный вариант', "To'g'ri variantni tanlang"), expr: 'Hardly ___ the station when the train left.', options: ['I had reached', 'had I reached', 'I reached', 'did I reached'], answer: 1 },
  ],
}

/** Topic codes in words, for "gaps" in results and in the CRM. */
export const TOPIC_WORDS: Record<string, T> = {
  percent: t('проценты', 'foizlar'),
  fractions: t('дроби', 'kasrlar'),
  equations: t('уравнения', 'tenglamalar'),
  geometry: t('геометрия', 'geometriya'),
  motion: t('текстовые задачи', 'matnli masalalar'),
  formulas: t('формулы сокращённого умножения', "qisqa ko'paytirish formulalari"),
  powers: t('степени', 'darajalar'),
  functions: t('линейная функция', 'chiziqli funksiya'),
  quadratic: t('квадратные уравнения', 'kvadrat tenglamalar'),
  logs: t('логарифмы', 'logarifmlar'),
  progressions: t('прогрессии', 'progressiyalar'),
  trig: t('тригонометрия', 'trigonometriya'),
  derivative: t('производная', 'hosila'),
  present: t('Present Simple', 'Present Simple'),
  perfect: t('Present Perfect', 'Present Perfect'),
  conditionals: t('условные предложения', 'shart gaplar'),
  passive: t('пассивный залог', 'majhul nisbat'),
  inversion: t('инверсия', 'inversiya'),
}

export const LEVELS: Record<string, { title: T; text: T }> = {
  base: {
    title: t('Начнём с базы', "Asosdan boshlaymiz"),
    text: t('Есть пробелы в основе. Это нормально: на пробном уроке найдём, с какой темы начать.', "Asosda bo'shliqlar bor. Bu normal: sinov darsida qaysi mavzudan boshlashni aniqlaymiz."),
  },
  gaps: {
    title: t('Хорошая база, есть пробелы', "Yaxshi asos, bo'shliqlar bor"),
    text: t('Основное понятно, но пара тем просела. Закроем их в группе своего уровня.', "Asosiysi tushunarli, lekin bir-ikki mavzu oqsayapti. Ularni o'z darajangizdagi guruhda yopamiz."),
  },
  strong: {
    title: t('Сильный уровень', 'Kuchli daraja'),
    text: t('Можно идти углублённо или сразу готовиться к экзаменам.', "Chuqurlashtirib o'rganish yoki darhol imtihonlarga tayyorlanish mumkin."),
  },
  A1: { title: t('Уровень A1', 'A1 darajasi'), text: t('Знакомые слова и простые фразы. Начнём с основ грамматики и разговора.', "Tanish so'zlar va oddiy iboralar. Grammatika va suhbat asoslaridan boshlaymiz.") },
  A2: { title: t('Уровень A2', 'A2 darajasi'), text: t('Базовая грамматика есть. Добавим времена и словарь, чтобы говорить свободнее.', "Asosiy grammatika bor. Erkinroq gapirish uchun zamonlar va so'z boyligini qo'shamiz.") },
  B1: { title: t('Уровень B1', 'B1 darajasi'), text: t('Уверенный средний уровень. Можно готовиться к CEFR.', "Ishonchli o'rta daraja. CEFR ga tayyorlanish mumkin.") },
  B2: { title: t('Уровень B2', 'B2 darajasi'), text: t('Высокий уровень. Подойдут группа B2 и подготовка к IELTS.', "Yuqori daraja. B2 guruhi va IELTS ga tayyorgarlik mos keladi.") },
}

/** Level code from the number of right answers. */
export function levelOf(band: Band, score: number) {
  if (band === 'en') return score <= 1 ? 'A1' : score === 2 ? 'A2' : score <= 4 ? 'B1' : 'B2'
  return score <= 1 ? 'base' : score <= 3 ? 'gaps' : 'strong'
}

export function scoreDiag(band: Band, answers: number[], now: number): Diag {
  const qs = QUESTIONS[band]
  const weak = qs.filter((q, i) => answers[i] !== q.answer).map((q) => q.topic)
  const score = qs.length - weak.length
  return { band, score, total: qs.length, level: levelOf(band, score), weak, at: now }
}

/** Groups that fit a diagnostic result, best first. */
export function groupsFor(diag: Pick<Diag, 'band' | 'level'>, groups: { id: string; open?: boolean }[]): string[] {
  const by = (ids: string[]) => ids.filter((id) => groups.some((g) => g.id === id && g.open !== false))
  switch (diag.band) {
    case 'm56':
      return by(diag.level === 'strong' ? ['m78a', 'm78b', 'm56'] : ['m56'])
    case 'm78':
      return by(diag.level === 'base' ? ['m56', 'm78b', 'm78a'] : ['m78a', 'm78b'])
    case 'm911':
      return by(diag.level === 'strong' ? ['sat', 'dtm1', 'dtm2', 'm911'] : ['m911', 'dtm1', 'dtm2'])
    case 'en':
      return by(diag.level === 'A1' ? ['ezero', 'ekids'] : diag.level === 'A2' ? ['ekids', 'eb1'] : diag.level === 'B1' ? ['eb1', 'ielts'] : ['eb2', 'ielts', 'sat'])
  }
}

/** "3 из 5 · пробелы: проценты, степени" for the CRM. */
export function diagSummary(d: Diag, lang: Lang) {
  const head = lang === 'ru' ? `${d.score} из ${d.total}` : `${d.total} dan ${d.score}`
  if (!d.weak.length) return head
  const gaps = d.weak.map((w) => TOPIC_WORDS[w]?.[lang] ?? w).join(', ')
  return `${head} · ${lang === 'ru' ? 'пробелы' : "bo'shliqlar"}: ${gaps}`
}

/** Groups for a request without a diagnostic: by subject, grade and goal, best first. */
export function suggestGroups(subject: Subject | 'both', grade: number | undefined, goal: string | undefined, groups: { id: string; open?: boolean }[]): string[] {
  const g = grade ?? 8
  const math = goal === 'sat' ? ['sat', 'm911'] : goal === 'dtm' ? ['dtm1', 'dtm2', 'm911'] : g <= 6 ? ['m56', 'm78b'] : g <= 8 ? ['m78a', 'm78b'] : g <= 11 ? ['m911', 'dtm2', 'dtm1'] : g === 12 ? ['dtm1', 'dtm2', 'sat'] : ['m911']
  const english = goal === 'ielts' ? ['ielts', 'eb2'] : goal === 'sat' ? ['sat', 'eb2'] : goal === 'cefr' ? ['eb1', 'eb2'] : g <= 8 ? ['ekids', 'ezero'] : g <= 12 ? ['eb1', 'eb2', 'ezero'] : ['ezero', 'eb1', 'ielts']
  const ids = subject === 'math' ? math : subject === 'english' ? english : [...math.slice(0, 2), ...english.slice(0, 2)]
  return [...new Set(ids)].filter((id) => groups.some((x) => x.id === id && x.open !== false))
}
