// PWA ikonlarini favicon.svg dan PNG ga aylantiradi (Playwright Chromium bilan).
import { chromium } from '@playwright/test'
import { readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const svg = readFileSync(join(root, 'public/favicon.svg'), 'utf8')
mkdirSync(join(root, 'public/icons'), { recursive: true })

const targets = [
  { file: 'public/icons/icon-192.png', size: 192, pad: 0, bg: 'transparent' },
  { file: 'public/icons/icon-512.png', size: 512, pad: 0, bg: 'transparent' },
  { file: 'public/icons/icon-maskable-512.png', size: 512, pad: 0.12, bg: '#0C3A22' },
  { file: 'public/apple-touch-icon.png', size: 180, pad: 0.06, bg: '#0C3A22' },
]

const browser = await chromium.launch()
const page = await browser.newPage()
for (const t of targets) {
  const inner = Math.round(t.size * (1 - t.pad * 2))
  await page.setViewportSize({ width: t.size, height: t.size })
  await page.setContent(`<html><body style="margin:0;background:${t.bg};display:grid;place-items:center;width:${t.size}px;height:${t.size}px">
    <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body></html>`)
  await page.screenshot({ path: join(root, t.file), omitBackground: t.bg === 'transparent' })
  console.log('✓', t.file)
}
await browser.close()
