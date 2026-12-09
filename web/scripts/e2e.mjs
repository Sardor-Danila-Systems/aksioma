// End-to-end check of the three surfaces against a running dev server (npm run dev).
// Site diagnostic + trial booking -> CRM request -> enrolment with payment -> app login; register and test in the CRM
// show up in the parent's app; payment from the app shows up in the CRM. Resets the demo data at the end.
import { chromium } from 'playwright-core'
const B = process.env.BASE ?? 'http://localhost:5290'
const ok = (cond, msg) => { if (!cond) { console.error('FAIL', msg); process.exitCode = 1 } else console.log('ok  ', msg) }
const rnd = () => String(Math.floor(1_000_000 + Math.random() * 8_999_999))

const b = await chromium.launch()
const errors = []

// 1. site on a phone: the diagnostic in the first screen, then the trial booking with the result attached
const site = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
site.on('pageerror', (e) => errors.push(e.message))
await site.goto(B + '/', { waitUntil: 'load' })
await site.waitForTimeout(1800)
for (let i = 0; i < 5; i++) {
  await site.locator(`[data-hero-stage] [data-option="${i % 2}"]`).click()
  await site.waitForTimeout(1700)
}
ok(await site.locator('[data-hero-stage]').getByText(/из 5 верно/).count() > 0, 'site: diagnostic finished with a score')
await site.locator('[data-hero-stage]').getByRole('button', { name: /Записаться на пробный/ }).click()
await site.waitForTimeout(900)
await site.locator('[role=dialog] [data-lesson]').first().click()
await site.waitForTimeout(500)
const leadPhone = '93' + rnd()
await site.fill('#b-name', 'Тест Диагностиков')
await site.fill('#b-phone', leadPhone)
await site.locator('[role=dialog] form button[type=submit]').click()
await site.waitForTimeout(1500)
ok(await site.getByText(/Вы записаны/).count() > 0, 'site: trial booked, success screen shown')

// 2. the CRM sees it with the diagnostic and the chosen lesson
const crm = await b.newContext()
const req = crm.request
await req.post(B + '/api/crm/login', { data: { id: 'gulnoza', pin: '1111' } })
let state = await (await req.get(B + '/api/crm/state')).json()
const lead = state.leads.find((l) => l.phone === '+998' + leadPhone)
ok(lead && lead.stage === 'new' && lead.source === 'site' && lead.trial && lead.diag && lead.diag.total === 5, 'crm: request is in "Новые" with the diagnostic and the trial lesson')

// 3. the desk confirms the trial in the drawer (UI), then enrols with the first payment
const page = await crm.newPage({ viewport: { width: 1440, height: 900 } })
page.on('pageerror', (e) => errors.push(e.message))
await page.goto(B + `/crm/leads?lead=${lead.id}`, { waitUntil: 'load' })
await page.waitForTimeout(2000)
await page.getByRole('button', { name: /Подтвердить этот урок/ }).click()
await page.waitForTimeout(1000)
state = await (await req.get(B + '/api/crm/state')).json()
ok(state.leads.find((l) => l.id === lead.id).stage === 'trial', 'crm: trial confirmed from the request card')
await req.post(B + '/api/crm/act', { data: { type: 'lead.stage', id: lead.id, stage: 'came' } })
const parentPhone = '97' + rnd()
const enr = await (await req.post(B + '/api/crm/act', { data: { type: 'lead.enroll', id: lead.id, group: lead.group, parentName: 'Родитель Тестов', parentPhone, school: 'Школа № 1', grade: 8, method: 'cash' } })).json()
ok(!!enr.id, 'crm: request turned into a student with the anketa and a cash payment')
state = await (await req.get(B + '/api/crm/state')).json()
const st = state.students.find((s) => s.id === enr.id)
ok(st && st.groups.includes(lead.group) && st.debt === 0 && st.soon === 0, 'crm: student is in the group and the month is paid')

// 4. the parent logs into the app with the phone from the anketa
const login = await (await req.post(B + '/api/app/login', { data: { phone: '+998' + parentPhone } })).json()
ok(!!login.demoCode, 'app: parent phone from the anketa can request a code')
const verify = await (await req.post(B + '/api/app/verify', { data: { phone: '+998' + parentPhone, code: login.demoCode } })).json()
ok(!!verify.token, 'app: code accepted, token issued')
const auth = { Authorization: 'Bearer ' + verify.token }
let app = await (await req.get(B + '/api/app/state', { headers: auth })).json()
ok(app.me.role === 'parent' && app.kids.length === 1 && app.kids[0].groups[0].id === lead.group, 'app: the parent sees the child and the group')

// 5. register and a test in the CRM -> the demo parent's app
const dl = await (await req.post(B + '/api/app/login', { data: { phone: '+998901112233' } })).json()
const dv = await (await req.post(B + '/api/app/verify', { data: { phone: '+998901112233', code: dl.demoCode } })).json()
const dauth = { Authorization: 'Bearer ' + dv.token }
app = await (await req.get(B + '/api/app/state', { headers: dauth })).json()
const alisher = app.kids.find((k) => k.id === 's-alisher')
const lastLesson = alisher.lessons.filter((l) => l.start < Date.now() && !l.cancelled).at(-1)
const teacher = await b.newContext()
await teacher.request.post(B + '/api/crm/login', { data: { id: 'nigora', pin: '2222' } })
const wrongGroup = await teacher.request.post(B + '/api/crm/act', { data: { type: 'pay', student: 's-alisher', amount: 1000, method: 'cash' } })
ok(wrongGroup.status() === 403, 'crm: a teacher cannot take payments')
const lessonGroup = lastLesson.group === 'm78a' ? 'nigora' : 'gulnoza'
const marker = lessonGroup === 'nigora' ? teacher.request : req
await marker.post(B + '/api/crm/act', { data: { type: 'attend', lesson: lastLesson.id, marks: { 's-alisher': 'absent' } } })
app = await (await req.get(B + '/api/app/state', { headers: dauth })).json()
ok(app.kids.find((k) => k.id === 's-alisher').lessons.find((l) => l.id === lastLesson.id).mark === 'absent', 'app: the register change is on the parent\'s phone')
await marker.post(B + '/api/crm/act', { data: { type: 'attend', lesson: lastLesson.id, marks: { 's-alisher': 'present' } } })
const testRes = await (await teacher.request.post(B + '/api/crm/act', { data: { type: 'test.new', group: 'm78a', title: 'E2E контрольная', scores: { 's-alisher': 81 } } })).json()
ok(!!testRes.id, 'crm: the teacher saved a test for her group')
app = await (await req.get(B + '/api/app/state', { headers: dauth })).json()
ok(app.kids.find((k) => k.id === 's-alisher').tests.some((x) => x.id === testRes.id && x.value === 81), 'app: the new score is on the parent\'s phone')

// 6. payment from the app -> the CRM
const madina = app.kids.find((k) => k.id === 's-madina')
ok(madina.balance.total > 0, 'app: Madina has a bill to pay')
const paid = await (await req.post(B + '/api/app/act', { headers: dauth, data: { type: 'pay', student: 's-madina', method: 'payme' } })).json()
ok(paid.amount === madina.balance.total, 'app: paid the whole bill with Payme')
state = await (await req.get(B + '/api/crm/state')).json()
ok(state.students.find((s) => s.id === 's-madina').debt === 0 && state.payments[0].via === 'app', 'crm: the debt is gone and the payment is marked "в приложении"')

// 7. the other pages render without errors
for (const path of ['/uz', '/crm', '/crm/students', '/crm/groups', '/crm/schedule', '/crm/payments', '/crm/settings']) {
  const p = path === '/uz' ? site : page
  await p.goto(B + path, { waitUntil: 'load' })
  await p.waitForTimeout(1300)
}
ok(await site.getByText(/Darajangizni/).count() > 0, 'site: Uzbek page shows Uzbek text')
ok(errors.length === 0, `no page errors (${errors.join('; ')})`)

// 8. back to the demo state
const director = await b.newContext()
await director.request.post(B + '/api/crm/login', { data: { id: 'director', pin: '3333' } })
const reset = await director.request.post(B + '/api/crm/act', { data: { type: 'demo.reset' } })
ok(reset.ok(), 'demo data reset')
await b.close()
