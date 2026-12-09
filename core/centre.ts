/**
 * Everything that makes the product look like AKSIOMA Centre: brand facts, prices, teachers, rooms, groups and topic
 * plans. Address, phone, hours, prices, lesson format and exams come from aksioma-centre.uz (December 2026).
 * Teachers, groups and topic plans are demo placeholders until the centre gives the real ones (see README).
 */
import type { Centre, Group, Room, Subject, T, Teacher, TopicSet, Track, TrackId } from './types'

export const CENTRE: Centre = {
  name: 'AKSIOMA',
  tagline: { ru: 'Математика и английский', uz: 'Matematika va ingliz tili' },
  city: { ru: 'Самарканд', uz: 'Samarqand' },
  address: { ru: 'ул. Мухаммада Аль-Хорезми, 115А', uz: "Muhammad al-Xorazmiy ko'chasi, 115A" },
  building: { ru: 'Бизнес-центр «ЭлХолдинг», 3 этаж, офис 304', uz: '«ElXolding» biznes-markazi, 3-qavat, 304-ofis' },
  landmark: { ru: 'Бывший завод «Кинап», Табака 24, перекрёсток Tenge Bank', uz: "Sobiq «Kinap» zavodi, Tabaka 24, Tenge Bank chorrahasi" },
  phone: '+998 91 264 56 56',
  telegram: 'AksiomA_centre',
  instagram: 'aksioma_math',
  days: [0, 1, 2, 3, 4, 5],
  open: '10:00',
  close: '18:00',
  lunch: ['12:30', '13:30'],
  since: 2021,
}

export const LESSON_MIN = 120
export const GROUP_SIZE = 12
export const LESSONS_PER_WEEK = 3

export const TRACKS: Track[] = [
  { id: 'school', name: { ru: 'До 8 класса', uz: '8-sinfgacha' }, who: { ru: 'Ученики 5–8 классов, включительно', uz: "5–8-sinf o'quvchilari" }, price: 420_000 },
  { id: 'senior', name: { ru: 'С 9 класса и абитуриенты', uz: '9-sinfdan va abituriyentlar' }, who: { ru: 'Старшеклассники, DTM и Milliy sertifikat', uz: "Yuqori sinflar, DTM va Milliy sertifikat" }, price: 600_000 },
  { id: 'sat', name: { ru: 'SAT Math & English', uz: 'SAT Math & English' }, who: { ru: 'Подготовка к SAT, оба раздела', uz: "SAT ga tayyorgarlik, ikkala bo'lim" }, price: 1_100_000, oldPrice: 1_200_000 },
]
export const trackById = (id: TrackId) => TRACKS.find((t) => t.id === id) ?? TRACKS[0]

export const TEACHERS: Teacher[] = [
  {
    id: 'dilshod',
    name: { ru: 'Дилшод Каримов', uz: 'Dilshod Karimov' },
    subject: 'math',
    role: { ru: 'Математика 9–11, SAT Math', uz: 'Matematika 9–11, SAT Math' },
    about: { ru: 'Готовит к SAT и олимпиадам. Объясняет через задачи, а не через формулы.', uz: "SAT va olimpiadalarga tayyorlaydi. Formulalar orqali emas, masalalar orqali tushuntiradi." },
    photo: 't-dilshod',
    since: 2021,
  },
  {
    id: 'nigora',
    name: { ru: 'Нигора Рахимова', uz: 'Nigora Rahimova' },
    subject: 'math',
    role: { ru: 'Математика 5–8 класс', uz: 'Matematika 5–8-sinf' },
    about: { ru: 'Закрывает пробелы школьной программы: дроби, проценты, уравнения.', uz: "Maktab dasturidagi bo'shliqlarni yopadi: kasrlar, foizlar, tenglamalar." },
    photo: 't-nigora',
    since: 2021,
  },
  {
    id: 'bobur',
    name: { ru: 'Бобур Тошпулатов', uz: "Bobur Toshpo'latov" },
    subject: 'math',
    role: { ru: 'DTM и Milliy sertifikat', uz: 'DTM va Milliy sertifikat' },
    about: { ru: 'Разбирает варианты DTM по темам, ведёт статистику ошибок каждого ученика.', uz: "DTM variantlarini mavzular bo'yicha tahlil qiladi, har bir o'quvchining xatolarini kuzatadi." },
    photo: 't-bobur',
    since: 2022,
  },
  {
    id: 'malika',
    name: { ru: 'Малика Юсупова', uz: 'Malika Yusupova' },
    subject: 'english',
    role: { ru: 'IELTS и английский для школьников', uz: "IELTS va maktab o'quvchilari uchun ingliz tili" },
    about: { ru: 'Ведёт IELTS-группу и детские группы с нуля. Много разговорной практики.', uz: "IELTS guruhini va noldan bolalar guruhlarini olib boradi. Ko'p og'zaki amaliyot." },
    photo: 't-malika',
    since: 2022,
  },
  {
    id: 'timur',
    name: { ru: 'Тимур Ахмедов', uz: 'Temur Axmedov' },
    subject: 'english',
    role: { ru: 'CEFR B1–B2, SAT English', uz: 'CEFR B1–B2, SAT English' },
    about: { ru: 'Готовит к CEFR и разделу Reading & Writing в SAT.', uz: "CEFR va SAT dagi Reading & Writing bo'limiga tayyorlaydi." },
    photo: 't-timur',
    since: 2023,
  },
]
export const teacherById = (id: string) => TEACHERS.find((t) => t.id === id)

export const ROOMS: Room[] = [
  { id: 'r1', name: { ru: 'Аудитория 1', uz: '1-auditoriya' } },
  { id: 'r2', name: { ru: 'Аудитория 2', uz: '2-auditoriya' } },
  { id: 'r3', name: { ru: 'Аудитория 3', uz: '3-auditoriya' } },
]
export const roomById = (id: string) => ROOMS.find((r) => r.id === id) ?? ROOMS[0]

const MWF = [0, 2, 4]
const TTS = [1, 3, 5]

/** The weekly timetable. `startedAt` is filled in by the seed. */
export const GROUP_DEFS: Omit<Group, 'startedAt'>[] = [
  { id: 'm56', name: { ru: 'Математика 5–6', uz: 'Matematika 5–6' }, subject: 'math', track: 'school', level: { ru: '5–6 класс', uz: '5–6-sinf' }, exams: [], teachers: ['nigora'], room: 'r1', days: MWF, time: '14:00', capacity: 12, open: true, scale: 'pct', topics: 'm56' },
  { id: 'm78a', name: { ru: 'Математика 7–8', uz: 'Matematika 7–8' }, subject: 'math', track: 'school', level: { ru: '7–8 класс', uz: '7–8-sinf' }, exams: [], teachers: ['nigora'], room: 'r1', days: MWF, time: '16:00', capacity: 12, open: true, scale: 'pct', topics: 'm78' },
  { id: 'm78b', name: { ru: 'Математика 7–8, утро', uz: 'Matematika 7–8, ertalab' }, subject: 'math', track: 'school', level: { ru: '7–8 класс', uz: '7–8-sinf' }, exams: [], teachers: ['nigora'], room: 'r2', days: TTS, time: '10:00', capacity: 12, open: true, scale: 'pct', topics: 'm78' },
  { id: 'm911', name: { ru: 'Математика 9–11', uz: 'Matematika 9–11' }, subject: 'math', track: 'senior', level: { ru: '9–11 класс', uz: '9–11-sinf' }, exams: ['milliy'], teachers: ['dilshod'], room: 'r2', days: MWF, time: '10:00', capacity: 12, open: true, scale: 'pct', topics: 'm911' },
  { id: 'dtm1', name: { ru: 'DTM и Milliy sertifikat', uz: 'DTM va Milliy sertifikat' }, subject: 'math', track: 'senior', level: { ru: 'Абитуриенты', uz: 'Abituriyentlar' }, exams: ['dtm', 'milliy'], teachers: ['bobur'], room: 'r2', days: TTS, time: '14:00', capacity: 12, open: true, scale: 'pct', topics: 'm911' },
  { id: 'dtm2', name: { ru: 'DTM, вечерняя', uz: 'DTM, kechki' }, subject: 'math', track: 'senior', level: { ru: '10–11 класс и абитуриенты', uz: '10–11-sinf va abituriyentlar' }, exams: ['dtm'], teachers: ['bobur'], room: 'r2', days: MWF, time: '16:00', capacity: 12, open: true, scale: 'pct', topics: 'm911' },
  { id: 'sat', name: { ru: 'SAT Math & English', uz: 'SAT Math & English' }, subject: 'math', track: 'sat', level: { ru: '10–11 класс и абитуриенты', uz: '10–11-sinf va abituriyentlar' }, exams: ['sat_math', 'sat_english'], teachers: ['dilshod', 'timur'], room: 'r1', days: TTS, time: '16:00', capacity: 12, open: true, scale: 'sat', topics: 'sat' },
  { id: 'ekids', name: { ru: 'English 5–8', uz: 'English 5–8' }, subject: 'english', track: 'school', level: { ru: 'A1–A2, 5–8 класс', uz: 'A1–A2, 5–8-sinf' }, exams: [], teachers: ['malika'], room: 'r3', days: TTS, time: '10:00', capacity: 12, open: true, scale: 'pct', topics: 'en_a' },
  { id: 'ezero', name: { ru: 'English с нуля', uz: 'English noldan' }, subject: 'english', track: 'school', level: { ru: 'A0–A1, любой возраст', uz: "A0–A1, har qanday yosh" }, exams: [], teachers: ['malika'], room: 'r3', days: TTS, time: '16:00', capacity: 12, open: true, scale: 'pct', topics: 'en_a' },
  { id: 'eb1', name: { ru: 'English B1 · CEFR', uz: 'English B1 · CEFR' }, subject: 'english', track: 'senior', level: { ru: 'B1, с 9 класса', uz: 'B1, 9-sinfdan' }, exams: ['cefr'], teachers: ['timur'], room: 'r3', days: MWF, time: '14:00', capacity: 12, open: true, scale: 'pct', topics: 'en_b' },
  { id: 'eb2', name: { ru: 'English B2 · CEFR', uz: 'English B2 · CEFR' }, subject: 'english', track: 'senior', level: { ru: 'B2, с 9 класса', uz: 'B2, 9-sinfdan' }, exams: ['cefr'], teachers: ['timur'], room: 'r3', days: TTS, time: '14:00', capacity: 12, open: true, scale: 'pct', topics: 'en_b' },
  { id: 'ielts', name: { ru: 'IELTS 6.5+', uz: 'IELTS 6.5+' }, subject: 'english', track: 'senior', level: { ru: 'B1+ и выше', uz: "B1+ va undan yuqori" }, exams: ['ielts'], teachers: ['malika'], room: 'r3', days: MWF, time: '16:00', capacity: 12, open: true, scale: 'ielts', topics: 'ielts' },
]

const same = (s: string): T => ({ ru: s, uz: s })
const t = (ru: string, uz: string): T => ({ ru, uz })

/** Topic plans; lessons walk through them in order and start over. */
export const TOPICS: Record<TopicSet, T[]> = {
  m56: [
    t('Натуральные числа и действия', 'Natural sonlar va amallar'),
    t('Делимость чисел', "Sonlarning bo'linishi"),
    t('Обыкновенные дроби', 'Oddiy kasrlar'),
    t('Сложение и вычитание дробей', "Kasrlarni qo'shish va ayirish"),
    t('Умножение и деление дробей', "Kasrlarni ko'paytirish va bo'lish"),
    t('Десятичные дроби', "O'nli kasrlar"),
    t('Проценты', 'Foizlar'),
    t('Отношения и пропорции', 'Nisbat va proporsiya'),
    t('Задачи на движение', 'Harakatga doir masalalar'),
    t('Уравнения', 'Tenglamalar'),
    t('Координатная прямая', "Koordinata to'g'ri chizig'i"),
    t('Периметр и площадь', 'Perimetr va yuza'),
  ],
  m78: [
    t('Степень с натуральным показателем', "Natural ko'rsatkichli daraja"),
    t('Одночлены и многочлены', "Birhadlar va ko'phadlar"),
    t('Формулы сокращённого умножения', "Qisqa ko'paytirish formulalari"),
    t('Разложение на множители', "Ko'paytuvchilarga ajratish"),
    t('Линейные уравнения', 'Chiziqli tenglamalar'),
    t('Системы линейных уравнений', 'Chiziqli tenglamalar sistemasi'),
    t('Линейная функция и график', 'Chiziqli funksiya va grafik'),
    t('Квадратные корни', 'Kvadrat ildizlar'),
    t('Признаки равенства треугольников', 'Uchburchaklar tengligi alomatlari'),
    t('Теорема Пифагора', 'Pifagor teoremasi'),
    t('Проценты в задачах', 'Masalalarda foizlar'),
    t('Неравенства', 'Tengsizliklar'),
  ],
  m911: [
    t('Квадратные уравнения', 'Kvadrat tenglamalar'),
    t('Теорема Виета', 'Viyet teoremasi'),
    t('Системы уравнений', 'Tenglamalar sistemasi'),
    t('Неравенства и интервалы', 'Tengsizliklar va oraliqlar'),
    t('Арифметическая прогрессия', 'Arifmetik progressiya'),
    t('Геометрическая прогрессия', 'Geometrik progressiya'),
    t('Тригонометрические формулы', 'Trigonometrik formulalar'),
    t('Логарифмы', 'Logarifmlar'),
    t('Производная', 'Hosila'),
    t('Векторы', 'Vektorlar'),
    t('Окружность и вписанные углы', "Aylana va ichki chizilgan burchaklar"),
    t('Разбор варианта DTM', 'DTM variantini tahlil qilish'),
  ],
  sat: [
    same('Linear equations & inequalities'),
    same('Reading: central ideas'),
    same('Systems of equations'),
    same('Reading: words in context'),
    same('Quadratics and parabolas'),
    same('Writing: boundaries & punctuation'),
    same('Ratios, rates & percentages'),
    same('Writing: transitions'),
    same('Data analysis & statistics'),
    same('Reading: command of evidence'),
    same('Geometry & trigonometry'),
    same('Full practice test review'),
  ],
  en_a: [
    same('Present Simple'),
    same('Present Continuous'),
    same('Past Simple: regular verbs'),
    same('Past Simple: irregular verbs'),
    same('There is / there are'),
    same('Comparatives and superlatives'),
    same('Countable and uncountable nouns'),
    same('Going to and will'),
    same('Can, must, have to'),
    same('Vocabulary: school and family'),
    same('Reading: short stories'),
    same('Speaking: about myself'),
  ],
  en_b: [
    same('Present Perfect vs Past Simple'),
    same('Past Perfect'),
    same('Conditionals'),
    same('Passive voice'),
    same('Reported speech'),
    same('Relative clauses'),
    same('Modal verbs of deduction'),
    same('Phrasal verbs: study and work'),
    same('Reading for gist and detail'),
    same('Listening: note completion'),
    same('Writing: opinion essay'),
    same('CEFR practice test'),
  ],
  ielts: [
    same('Listening: maps and plans'),
    same('Reading: True / False / Not Given'),
    same('Writing Task 1: line graphs'),
    same('Speaking Part 1'),
    same('Listening: multiple choice'),
    same('Reading: matching headings'),
    same('Writing Task 2: opinion essay'),
    same('Speaking Part 2: cue cards'),
    same('Writing Task 1: process diagrams'),
    same('Reading: summary completion'),
    same('Writing Task 2: discussion essay'),
    same('Speaking Part 3'),
  ],
}

/** Homework for a lesson, from its topic and subject. */
export function homeworkFor(subject: Subject, set: TopicSet, topic: T, n: number): T {
  const from = 1 + (n % 4) * 6
  if (set === 'ielts') return { ru: `Практика по теме «${topic.ru}», 1 раздел пробника`, uz: `«${topic.uz}» bo'yicha amaliyot, sinov testining 1 bo'limi` }
  if (set === 'sat') return { ru: `Задания ${from}–${from + 11} по теме «${topic.ru}» в Bluebook`, uz: `Bluebook da «${topic.uz}» bo'yicha ${from}–${from + 11}-topshiriqlar` }
  if (subject === 'english') return { ru: `Упражнения ${from}–${from + 4} по теме «${topic.ru}», выучить 15 слов`, uz: `«${topic.uz}» bo'yicha ${from}–${from + 4}-mashqlar, 15 ta so'z yodlash` }
  return { ru: `Задачи ${from}–${from + 9} по теме «${topic.ru}», разобрать ошибки`, uz: `«${topic.uz}» bo'yicha ${from}–${from + 9}-masalalar, xatolarni tahlil qilish` }
}
