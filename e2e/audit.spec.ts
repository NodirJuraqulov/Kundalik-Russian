import { expect, test, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const VIEWPORTS = [
  { w: 360, h: 740, touch: true },
  { w: 390, h: 844, touch: true },
  { w: 768, h: 1024, touch: true },
  { w: 1024, h: 768, touch: false },
  { w: 1440, h: 900, touch: false },
  { w: 1920, h: 1080, touch: false },
]

const PAGES: Array<{ name: string; path: string; ready: (p: Page) => Promise<void> }> = [
  { name: 'bugun', path: '/', ready: (p) => expect(p.getByRole('heading', { name: 'Bugun nima qilamiz?' })).toBeVisible() },
  { name: 'organish', path: '/learn', ready: (p) => expect(p.getByTestId('lesson-1')).toBeVisible() },
  { name: 'mavzu', path: '/learn/topic/food', ready: (p) => expect(p.getByText('Boss quiz')).toBeVisible() },
  { name: 'gaplar', path: '/patterns', ready: (p) => expect(p.getByRole('heading', { name: 'Gaplar', exact: true })).toBeVisible() },
  { name: 'studiya', path: '/studio?p=ya-khochu', ready: (p) => expect(p.getByTestId('studio-sentence')).toBeVisible() },
  { name: 'kino', path: '/kino', ready: (p) => expect(p.getByTestId('scene-cafe-order')).toBeVisible() },
  { name: 'sahna', path: '/kino/cafe-order', ready: (p) => expect(p.getByRole('list', { name: 'Sahna matni' })).toBeVisible() },
  { name: 'men', path: '/me', ready: (p) => expect(p.getByRole('heading', { name: 'Nishonlar' })).toBeVisible() },
  { name: 'sozlamalar', path: '/settings', ready: (p) => expect(p.getByRole('heading', { name: 'Sozlamalar', exact: true })).toBeVisible() },
]

mkdirSync('audit', { recursive: true })

for (const vp of VIEWPORTS) {
  test.describe(`${vp.w}x${vp.h}`, () => {
    test.use({ viewport: { width: vp.w, height: vp.h }, hasTouch: vp.touch, isMobile: vp.touch && vp.w < 700, deviceScaleFactor: 1 })

    test('sahifalar', async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('kr-settings', JSON.stringify({ state: { onboarded: true, theme: 'light' }, version: 1 })))
      for (const pg of PAGES) {
        await page.goto(pg.path)
        await pg.ready(page)
        await page.waitForTimeout(350)
        // Gorizontal skroll bo'lmasligi kerak
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        expect(overflow, `${pg.name}: gorizontal toshib chiqish`).toBeLessThanOrEqual(1)
        // Bosiladigan elementlar kamida 44px (touch)
        if (vp.touch) {
          const small = await page.evaluate(() =>
            Array.from(document.querySelectorAll<HTMLElement>('button, a[href], [role="radio"], [role="tab"], input, select'))
              .filter((el) => {
                const r = el.getBoundingClientRect()
                const st = getComputedStyle(el)
                if (!r.width || !r.height || st.visibility === 'hidden' || el.closest('[aria-hidden="true"]') || el.classList.contains('sr-only')) return false
                if (el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'checkbox') return false
                // Kirill klaviaturasi: 12 ta harf bir qatorda, telefonda eni torroq bo'ladi — balandligi tekshiriladi
                if (el.closest('[data-testid="cyr-keyboard"]')) return r.height < 44
                return Math.min(r.width, r.height) < 40
              })
              .map((el) => `${el.tagName} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`),
          )
          expect(small, `${pg.name}: kichik bosish maydonlari`).toEqual([])
        }
        await page.screenshot({ path: `audit/${vp.w}x${vp.h}-${pg.name}.png`, fullPage: true })
      }
      // Sessiya ekrani
      await page.goto('/')
      await page.getByTestId('mode-tanaffus').click()
      await expect(page.getByTestId('step')).toBeVisible()
      await page.waitForTimeout(400)
      await page.screenshot({ path: `audit/${vp.w}x${vp.h}-sessiya.png` })
      await page.getByRole('button', { name: /^Ko‘rsatish/ }).click()
      await page.waitForTimeout(300)
      await page.screenshot({ path: `audit/${vp.w}x${vp.h}-sessiya-karta.png` })
    })
  })
}

test.describe('tungi rejim', () => {
  for (const vp of [VIEWPORTS[1]!, VIEWPORTS[4]!]) {
    test(`${vp.w}x${vp.h}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.w, height: vp.h })
      await page.addInitScript(() => localStorage.setItem('kr-settings', JSON.stringify({ state: { onboarded: true, theme: 'dark' }, version: 1 })))
      for (const pg of [PAGES[0]!, PAGES[3]!, PAGES[6]!]) {
        await page.goto(pg.path)
        await pg.ready(page)
        await page.waitForTimeout(300)
        await page.screenshot({ path: `audit/dark-${vp.w}x${vp.h}-${pg.name}.png`, fullPage: true })
      }
    })
  }
})
