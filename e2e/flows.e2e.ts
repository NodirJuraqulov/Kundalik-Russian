import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { dismissCelebrations, finishScene, freshApp, playSession } from './helpers'

test('Tanaffus mashg‘uloti boshidan oxirigacha', async ({ page }) => {
  await freshApp(page)
  await page.getByTestId('mode-tanaffus').click()
  await expect(page).toHaveURL(/\/session/)
  const steps = await playSession(page)
  expect(steps).toBeGreaterThan(10)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByText('Endi siz ayta olasiz').or(page.getByText('XP')).first()).toBeVisible()
  await dismissCelebrations(page)
  await page.getByRole('button', { name: 'Bosh sahifaga' }).click()
  await expect(page.getByText(/kunlik streak/)).toBeVisible()
  await expect(page.getByText('1 kunlik streak')).toBeVisible()
})

test('Tezkor raund va “Yana bir raund”', async ({ page }) => {
  await freshApp(page)
  await page.getByTestId('mode-tezkor').click()
  await playSession(page)
  await dismissCelebrations(page)
  await page.getByRole('button', { name: /Yana bir raund/ }).click()
  await expect(page.getByTestId('step')).toBeVisible()
  await playSession(page)
  await expect(page.getByRole('button', { name: 'Bosh sahifaga' })).toBeVisible()
})

test('sessiyani yarmida qoldirib, sahifa yangilanganda davom ettirish', async ({ page }) => {
  await freshApp(page)
  await page.getByTestId('mode-tanaffus').click()
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: /^Ko‘rsatish/ }).click()
    await page.getByRole('button', { name: /^Bildim/ }).click()
  }
  await page.reload()
  await expect(page.getByTestId('step')).toBeVisible()
  await page.goto('/')
  await expect(page.getByText('Tugallanmagan mashg‘ulot')).toBeVisible()
  await page.getByRole('button', { name: 'Davom' }).click()
  await expect(page).toHaveURL(/\/session/)
})

test('Studiyada gap tuzish va “Mening gaplarim”ga saqlash', async ({ page }) => {
  await freshApp(page, '/studio?p=i-want')
  await page.getByRole('radiogroup', { name: 'So‘zlar' }).getByRole('radio').first().waitFor()
  await page.getByRole('searchbox', { name: 'So‘z qidirish' }).fill('buy')
  await page.getByRole('radiogroup', { name: 'So‘zlar' }).getByRole('radio').first().click()
  await page.getByRole('textbox', { name: '1-bo‘sh joy' }).fill('a coffee with milk')
  await expect(page.getByTestId('studio-sentence')).toContainText('a coffee with milk')
  const sentence = (await page.getByTestId('studio-sentence').textContent())?.trim() ?? ''
  await page.getByLabel('O‘zbekcha ma’nosi (ixtiyoriy)').fill('Sutli qahva xohlayman.')
  await page.getByTestId('studio-save').click()
  await expect(page.getByTestId('studio-save')).toHaveText(/Saqlandi/)
  await expect(page.getByRole('dialog', { name: /Yangi nishon/ })).toBeVisible()
  await dismissCelebrations(page)
  await page.getByRole('link', { name: 'Mening gaplarim' }).click()
  await expect(page.getByTestId('notebook-list')).toContainText(sentence)
  // sevimli va tahrirlash
  await page.getByRole('button', { name: 'Sevimliga qo‘shish' }).first().click()
  await page.getByRole('button', { name: 'Tahrirlash' }).first().click()
  await page.getByLabel('Inglizcha').fill('I want a coffee with oat milk.')
  await page.getByRole('button', { name: 'Saqlash' }).click()
  await expect(page.getByTestId('notebook-list')).toContainText('oat milk')
  await page.reload()
  await expect(page.getByTestId('notebook-list')).toContainText('oat milk')
})

test('Kino sahnasini tugatish', async ({ page }) => {
  await freshApp(page, '/kino')
  await page.getByTestId('scene-cafe-order').click()
  await expect(page.getByRole('list', { name: 'Sahna matni' })).toBeVisible()
  await expect(page.locator('mark').first()).toBeVisible()
  await finishScene(page)
  await expect(page).toHaveURL(/\/kino$/)
  await expect(page.getByTestId('scene-cafe-order')).toContainText('/')
})

test('eksport va import', async ({ page }) => {
  await freshApp(page, '/learn/topic/basics')
  await page.getByRole('button', { name: /Bilaman: hello|^Bilaman$/ }).first().click()
  await page.goto('/settings')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export').click()])
  const path = await download.path()
  const json = JSON.parse(readFileSync(path, 'utf8'))
  expect(json.app).toBe('kundalik-ingliz')
  expect(json.items.length).toBeGreaterThan(0)

  // Tozalash
  await page.getByRole('button', { name: 'Progressni tozalash' }).click()
  await page.getByRole('button', { name: 'Ha, tozalash' }).click()
  await expect(page.getByText(/Progress tozalandi/)).toBeVisible()
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/learn/topic/basics')
  // Hamma bosqichlar yuklanguncha kutamiz: 50 ta so'zning hammasi yana "yangi"
  await expect(page.getByRole('button', { name: /Bilaman/ })).toHaveCount(50)

  // Import
  await page.goto('/settings')
  await page.getByTestId('import-input').setInputFiles(path)
  await expect(page.getByText(/Import qilindi/)).toBeVisible()
  await page.goto('/learn/topic/basics')
  await expect(page.getByRole('button', { name: /Bilaman/ })).toHaveCount(49)
})

test('offline: o‘rnatilgandan keyin internetsiz ochiladi', async ({ page, context }) => {
  await freshApp(page)
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, undefined, { timeout: 30_000 })
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Bugun nima qilamiz?' })).toBeVisible()
  await page.goto('/kino')
  await expect(page.getByRole('heading', { name: 'Kino' })).toBeVisible()
  await page.getByTestId('mode-tezkor').count()
  await context.setOffline(false)
})
