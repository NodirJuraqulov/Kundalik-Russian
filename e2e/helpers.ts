import { expect, type Page } from '@playwright/test'

/** Onboarding'siz toza holat. */
export async function freshApp(page: Page, path = '/') {
  await page.addInitScript(() => {
    if (!localStorage.getItem('kr-settings')) {
      localStorage.setItem('kr-settings', JSON.stringify({ state: { onboarded: true, theme: 'light' }, version: 1 }))
    }
  })
  await page.goto(path)
}

/**
 * Sessiyani oxirigacha o'tkazadi: har qadamda "biror javob" beradi.
 * `stopAt` berilsa — shu turdagi qadamda to'xtaydi.
 * Xato javoblar faqat bir marta qaytadi, shuning uchun sessiya albatta tugaydi.
 */
export async function playSession(page: Page, maxSteps = 120, stopAt?: string): Promise<number> {
  let steps = 0
  for (; steps < maxSteps; steps++) {
    const summary = page.getByRole('button', { name: 'Bosh sahifaga' })
    if (await summary.isVisible().catch(() => false)) return steps

    const cont = page.getByRole('button', { name: /^Davom etish/ })
    if (await cont.first().isVisible().catch(() => false)) {
      await cont.first().click({ timeout: 4000 }).catch(() => undefined)
      continue
    }
    const step = page.getByTestId('step')
    await expect(step.or(summary)).toBeVisible()
    if (await summary.isVisible()) return steps
    const kind = await step.getAttribute('data-step-kind')
    if (stopAt && kind === stopAt) return steps
    switch (kind) {
      case 'flashcard':
        if (await page.getByRole('button', { name: /^Ko‘rsatish/ }).isVisible()) await page.getByRole('button', { name: /^Ko‘rsatish/ }).click()
        await page.getByRole('button', { name: /^Bildim/ }).click()
        break
      case 'mc':
      case 'listening':
      case 'gap':
      case 'ru-uz':
      case 'dialogue':
        await step.getByRole('group', { name: 'Javob variantlari' }).getByRole('button').first().click()
        break
      case 'type':
        await page.locator('#type-answer').fill('ответ')
        await page.getByRole('button', { name: 'Tekshirish' }).click()
        break
      case 'match': {
        const left = step.locator('[data-side="l"]')
        const n = await left.count()
        for (let i = 0; i < n; i++) {
          const id = await left.nth(i).getAttribute('data-pair')
          await left.nth(i).click()
          await step.locator(`[data-side="r"][data-pair="${id}"]`).click()
        }
        await page.waitForTimeout(600)
        break
      }
      case 'order':
      case 'uz-ru':
        await step.getByRole('group', { name: 'So‘z chiplari' }).getByRole('button').first().click()
        await page.getByRole('button', { name: 'Tekshirish' }).click()
        break
      case 'pattern':
        await page.getByRole('button', { name: 'Tushundim, mashq qilamiz' }).click()
        break
      case 'produce':
        await page.getByRole('button', { name: 'Keyinroq' }).click()
        break
      case 'speak':
        await page.getByRole('button', { name: /o‘tkazib yuborish/ }).click()
        break
      case 'scene':
        await finishScene(page)
        break
      default:
        throw new Error(`Noma'lum qadam: ${kind}`)
    }
    await page.waitForTimeout(80)
  }
  throw new Error('Sessiya tugamadi')
}

/** Tabrik oynalarini (nishon, daraja) yopish. */
export async function dismissCelebrations(page: Page) {
  for (let i = 0; i < 6; i++) {
    const btn = page.getByRole('button', { name: 'Zo‘r!' })
    if (!(await btn.isVisible({ timeout: 800 }).catch(() => false))) return
    await btn.click()
    await page.waitForTimeout(250)
  }
}

export async function finishScene(page: Page) {
  await page.getByRole('button', { name: 'Iboralarni ko‘rish' }).click()
  await page.getByRole('button', { name: 'Savollarga o‘tish' }).click()
  for (let i = 0; i < 6; i++) {
    await page.getByRole('group', { name: 'Javob variantlari' }).getByRole('button').first().click()
    const next = page.getByRole('button', { name: /Keyingi savol|Natijani ko‘rish/ })
    const label = await next.textContent()
    await next.click()
    if (label?.includes('Natijani')) break
  }
  await expect(page.getByText('Sahna tugadi!')).toBeVisible()
  await page.getByRole('button', { name: /Davom etish|Saqlash va chiqish/ }).click()
}
