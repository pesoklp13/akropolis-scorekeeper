// Renders the PNG app icons from public/icon.svg. Run after changing the SVG:
//   node scripts/generate-icons.mjs
import { readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const svg = await readFile('public/icon.svg', 'utf8')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
// The artwork stays inside the central 80% circle, so one drawing also works as maskable.
for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['icon-maskable-512', 512], ['apple-touch-icon', 180]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>*{margin:0;display:block}</style>${svg}`)
  await page.screenshot({ path: `public/${name}.png` })
  await page.close()
}
await browser.close()
