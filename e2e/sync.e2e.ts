import { expect, test, type Browser, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

/**
 * Haqiqiy Supabase loyihasiga qarshi sinxronlash testi.
 * Faqat quyidagilar berilganda ishlaydi (aks holda o'tkazib yuboriladi):
 *   VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY — .env.local'dan (build ham shularni oladi)
 *   E2E_SUPABASE_SECRET — test foydalanuvchilarini yaratish/o'chirish uchun maxfiy kalit (repoga yozilmaydi)
 */
function envLocal(): Record<string, string> {
  try {
    return Object.fromEntries(
      readFileSync('.env.local', 'utf8')
        .split('\n')
        .filter((l) => /^[A-Z_]+=/.test(l))
        .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
    )
  } catch {
    return {}
  }
}
const env = { ...envLocal(), ...process.env } as Record<string, string | undefined>
const URL_ = env.VITE_SUPABASE_URL
const ANON = env.VITE_SUPABASE_ANON_KEY
const SECRET = env.E2E_SUPABASE_SECRET

test.skip(!URL_ || !ANON || !SECRET, 'Supabase sinxronlash testi uchun kalitlar berilmagan')

const stamp = Date.now().toString(36)
const userA = { email: `kr-e2e-a-${stamp}@example.com`, password: `Aa-${stamp}-pass` }
const userB = { email: `kr-e2e-b-${stamp}@example.com`, password: `Bb-${stamp}-pass` }
const signupEmail = `kr-e2e-new-${stamp}@example.com`
const created: string[] = []

async function admin(path: string, init: RequestInit = {}) {
  const res = await fetch(`${URL_}/auth/v1/admin${path}`, {
    ...init,
    // Yangi sb_secret_ kalitlari faqat apikey sarlavhasida yuboriladi (JWT emas)
    headers: { apikey: SECRET!, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  })
  if (!res.ok) throw new Error(`admin ${path}: ${res.status} ${await res.text()}`)
  return res.status === 204 ? null : res.json()
}

async function createUser(u: { email: string; password: string }) {
  const user = (await admin('/users', { method: 'POST', body: JSON.stringify({ ...u, email_confirm: true }) })) as { id: string }
  created.push(user.id)
}

async function tokenFor(u: { email: string; password: string }): Promise<string> {
  const res = await fetch(`${URL_}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON!, 'Content-Type': 'application/json' },
    body: JSON.stringify(u),
  })
  const json = (await res.json()) as { access_token: string }
  return json.access_token
}

/** token berilmasa — anonim so'rov. */
async function rowsVisibleTo(token?: string): Promise<number> {
  const headers: Record<string, string> = { apikey: ANON! }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${URL_}/rest/v1/progress_items?select=key`, { headers })
  return ((await res.json()) as unknown[]).length
}

async function device(browser: Browser): Promise<Page> {
  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  await page.addInitScript(() => {
    if (!localStorage.getItem('kr-settings')) {
      localStorage.setItem('kr-settings', JSON.stringify({ state: { onboarded: true, theme: 'light' }, version: 1 }))
    }
  })
  return page
}

async function signIn(page: Page, u: { email: string; password: string }) {
  await page.goto('/settings')
  await page.getByLabel('Email').fill(u.email)
  await page.getByLabel('Parol', { exact: true }).fill(u.password)
  await page.getByRole('button', { name: 'Kirish', exact: true }).click()
  await expect(page.getByText(u.email)).toBeVisible()
  await expect(page.getByText(/Oxirgi sinxronizatsiya/)).toBeVisible({ timeout: 15_000 })
}

test.beforeAll(async () => {
  await createUser(userA)
  await createUser(userB)
})

test.afterAll(async () => {
  const list = (await admin('/users?per_page=200')) as { users: { id: string; email: string }[] }
  for (const u of list.users) if (u.email.startsWith(`kr-e2e-`) && u.email.includes(stamp) && !created.includes(u.id)) created.push(u.id)
  for (const id of created) await admin(`/users/${id}`, { method: 'DELETE' }).catch(() => undefined)
})

test('ikki qurilma o‘rtasida progress sinxronlanadi, boshqa foydalanuvchi uni ko‘rmaydi', async ({ browser }) => {
  // 1-qurilma: so'z o'rganadi va kiradi
  const phone = await device(browser)
  await phone.goto('/learn/topic/basics')
  await expect(phone.getByRole('button', { name: /Bilaman/ })).toHaveCount(50)
  await phone.getByRole('button', { name: /Bilaman/ }).first().click()
  await expect(phone.getByRole('button', { name: /Bilaman/ })).toHaveCount(49)
  await signIn(phone, userA)

  // 2-qurilma: toza holatda kiradi — progress bulutdan keladi
  const laptop = await device(browser)
  await signIn(laptop, userA)
  await laptop.goto('/learn/topic/basics')
  await expect(laptop.getByRole('button', { name: /Bilaman/ })).toHaveCount(49)

  // RLS: A ning yozuvlari bor, B va anonim hech narsa ko'rmaydi
  expect(await rowsVisibleTo(await tokenFor(userA))).toBeGreaterThan(0)
  expect(await rowsVisibleTo(await tokenFor(userB))).toBe(0)
  expect(await rowsVisibleTo()).toBe(0)

  // Chiqish
  await laptop.goto('/settings')
  await laptop.getByRole('button', { name: 'Chiqish' }).click()
  await expect(laptop.getByLabel('Parol', { exact: true })).toBeVisible()
})

test('ilova ichida yangi hisob ochish va noto‘g‘ri parol xabari', async ({ browser }) => {
  const page = await device(browser)
  await page.goto('/settings')
  await page.getByRole('radio', { name: 'Yangi hisob' }).click()
  await page.getByLabel('Email').fill(signupEmail)
  await page.getByLabel('Parol', { exact: true }).fill(`Nn-${stamp}-pass`)
  await page.getByRole('button', { name: 'Hisob yaratish' }).click()
  await expect(page.getByText(signupEmail)).toBeVisible({ timeout: 15_000 })

  const other = await device(browser)
  await other.goto('/settings')
  await other.getByLabel('Email').fill(userB.email)
  await other.getByLabel('Parol', { exact: true }).fill('noto-g-ri-parol')
  await other.getByRole('button', { name: 'Kirish', exact: true }).click()
  await expect(other.getByText('Email yoki parol noto‘g‘ri.')).toBeVisible()
})
