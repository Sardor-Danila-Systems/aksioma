// Usage: node scripts/crm-shots.mjs <outDir> [pages...]
import { chromium } from 'playwright-core'
const out = process.argv[2]
const pages = process.argv.slice(3).length ? process.argv.slice(3) : ['/crm', '/crm/checkin', '/crm/leads', '/crm/clients', '/crm/schedule', '/crm/analytics', '/crm/settings']
const b = await chromium.launch()
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
const p = await ctx.newPage()
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text().slice(0, 200)))
await p.goto('http://localhost:5280/crm')
await p.evaluate(() => fetch('/api/crm/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: 'rustam', pin: '2222' }) }))
for (const url of pages) {
  await p.goto('http://localhost:5280' + url, { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(2200)
  const name = url.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'crm'
  await p.screenshot({ path: `${out}/${name}.png` })
  console.log('saved', name)
}
await b.close()
