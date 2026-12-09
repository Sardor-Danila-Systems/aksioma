// Usage: node scripts/shot.mjs <url> <outPrefix> [--reduce] [--sizes=1440x900,390x844] [--full]
import { chromium } from 'playwright-core'
const [url, out] = process.argv.slice(2)
const reduce = process.argv.includes('--reduce')
const full = process.argv.includes('--full')
const at = process.argv.find((a) => a.startsWith('--at='))?.slice(5)
const click = process.argv.find((a) => a.startsWith('--click='))?.slice(8)
const sizes = (process.argv.find((a) => a.startsWith('--sizes='))?.slice(8) ?? '1440x900,390x844').split(',').map((s) => s.split('x').map(Number))
const b = await chromium.launch()
for (const [w, h] of sizes) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 600 ? 2 : 1, reducedMotion: reduce ? 'reduce' : 'no-preference' })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
  p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text().slice(0, 300)))
  await p.goto(url, { waitUntil: 'networkidle' })
  await p.waitForTimeout(2500)
  if (full) {
    const total = await p.evaluate(() => document.body.scrollHeight)
    for (let y = 0; y < total; y += h * 0.8) {
      await p.evaluate((yy) => window.scrollTo(0, yy), y)
      await p.waitForTimeout(250)
    }
    await p.evaluate(() => window.scrollTo(0, 0))
    await p.waitForTimeout(800)
  }
  if (at) {
    await p.evaluate((sel) => { const el = document.querySelector(sel); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 40) }, at)
    await p.waitForTimeout(1800)
  }
  if (click) {
    await p.click(click)
    await p.waitForTimeout(900)
  }
  await p.screenshot({ path: `${out}-${w}.png`, fullPage: full })
  console.log('saved', `${out}-${w}.png`)
  await ctx.close()
}
await b.close()
