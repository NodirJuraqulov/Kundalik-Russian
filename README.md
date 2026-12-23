# Kundalik Rus

Ruschani tushunadigan, lekin gapirishga qiynaladiganlar uchun shaxsiy PWA. Har kuni 3–30 daqiqa: so‘zlar, tayyor gap andozalari, ovoz chiqarib gapirish va original kino sahnalari. Interfeys to‘liq o‘zbek tilida (lotin yozuvi).

- **Kontent:** 1000 so‘z, 75 gap andozasi, 100 dars (4 bosqich), 40 ta original kino sahnasi, 80 ta og‘zaki nutq shakli (*щас*, *чё*, *ваще*, *норм*…), 60 ta kun iborasi, 64 ta qiziqarli fakt.
- **Mashg‘ulot rejimlari:** ⚡ Tezkor (3–5 daq), ☕ Tanaffus (10–15 daq), 🛋️ Uyda (25–30 daq). Har bir sessiyani yarmida qoldirib, keyin davom ettirish mumkin.
- **Manzil:** https://kundalik-russian.vercel.app
- **Rus tiliga xos qulayliklar:**
  - urg‘u belgilari (*молоко́*) — o‘chirib qo‘ysa bo‘ladi;
  - ekrandagi kirill klaviaturasi — telefonda ruscha klaviatura o‘rnatish shart emas;
  - misollar sizning jinsingizga moslanadi (*Я был* / *Я была*), javobda ikkala shakl ham to‘g‘ri;
  - otlarda jins va kelishik, fe’llarda juft va tuslanish ko‘rsatiladi.
- **Ishlash tartibi:** internetsiz ishlaydi, ma’lumotlar faqat telefoningizda saqlanadi. Bulutga sinxronlash ixtiyoriy.

---

## 1. Kompyuterda ishga tushirish

Talab: **Node.js 20+** (22 tavsiya etiladi).

```bash
cd Russian
npm install
npm run dev          # http://localhost:5173
```

Production yig‘masini sinash (service worker va offline faqat shu rejimda to‘liq ishlaydi):

```bash
npm run build
npm run preview      # http://localhost:4173
```

## 2. Telefonda sinash (bir xil Wi‑Fi tarmog‘ida)

```bash
npm run dev:host        # yoki: npm run build && npm run preview:host
```

Terminalda `Network: http://192.168.x.x:5173` manzili chiqadi. Telefon brauzerida shu manzilni oching.

> **Eslatma.** Brauzerlar mikrofon, nutqni tanish, service worker va “O‘rnatish” funksiyalarini faqat **HTTPS** yoki `localhost` da beradi. Wi‑Fi orqali (`http://192.168…`) ochilganda ilova ishlaydi, lekin bu funksiyalar o‘chiq bo‘lishi mumkin. Ilova buni sezib, muqobil yo‘lni taklif qiladi: “Aytdim” tugmasi bilan o‘zingiz baholaysiz. To‘liq sinash uchun internetdagi manzildan foydalaning (6-bo‘lim).

## 3. iPhone / Android’ga o‘rnatish

- **iPhone (Safari):** saytni oching → **Ulashish** tugmasi → **“Bosh ekranga qo‘shish”** (Add to Home Screen).
- **Android (Chrome):** menyu (⋮) → **“Ilovani o‘rnatish”**. Ba’zan Chrome buni o‘zi taklif qiladi.

O‘rnatilgandan keyin ilova internetsiz ham ochiladi. Yangi versiya chiqsa, pastda **“Yangilash”** tugmasi paydo bo‘ladi.

## 4. Zaxira nusxa (backup)

**Men → Sozlamalar → Zaxira nusxa:**

- **Eksport (JSON):** butun progress (so‘zlar, gaplaringiz, streak, nishonlar) bitta fayl sifatida yuklab olinadi.
- **Import:** faylni tanlang. Ma’lumotlar **birlashtiriladi**: har bir yozuvning eng yangi holati olinadi, hech narsa ko‘r-ko‘rona o‘chirilmaydi.

Telefonni almashtirishdan oldin eksport qilib qo‘ying.

## 5. Qurilmalar o‘rtasida sinxronlash (Supabase)

Sinxronlash **sozlangan va yoqilgan**: Supabase loyihasi `kundalik-russian`, Frankfurt, bepul reja.

**Foydalanish:**

1. **Men → Sozlamalar → Sinxronizatsiya** bo‘limini oching.
2. Birinchi marta **“Yangi hisob”** ni tanlang, email va parol (kamida 8 belgi) kiriting.
3. Boshqa qurilmalarda shu email va parol bilan **“Kirish”** ni bosing.

Shundan keyin:

- Progress ilova ochilganda, har 5 daqiqada va ilovaga qaytganda o‘zi sinxronlanadi.
- Internet bo‘lmasa, ilova odatdagidek ishlayveradi va ulanganda sinxronlaydi.
- **Parolni unutsangiz:** “Parolni unutdingizmi?” tugmasini bosing, emailga keladigan havolani oching va yangi parol o‘rnating.

**Nega parol, emailga havola emas?** iPhone’ga o‘rnatilgan ilova Safari’dan alohida xotiraga ega. Emaildagi havola Safari’da ochiladi, shuning uchun o‘rnatilgan ilovada kirish amalga oshmay qoladi. Bepul rejada xatga kod qo‘shib bo‘lmaydi. Parol esa ilovaning o‘zida kiritiladi va hamma joyda ishlaydi.

**Qanday ishlaydi:**

- Har bir yozuv bo‘yicha “oxirgi o‘zgartirish yutadi” (LWW) qoidasi ishlaydi.
- Kunlik faollik maydonlar bo‘yicha birlashtiriladi, shuning uchun ikki qurilmadagi mashqlar yo‘qolmaydi.
- RLS himoyasi tufayli har bir foydalanuvchi faqat o‘z yozuvlarini ko‘radi.

**Uxlab qolmasligi uchun:** bepul loyiha 7 kun so‘rovsiz qolsa uxlatiladi. GitHub Actions’dagi `Supabase keep-alive` vazifasi har 3 kunda bazaga kichik so‘rov yuboradi (`.github/workflows/supabase-keepalive.yml`). Shu sababli loyiha siz kirmasangiz ham uyg‘oq turadi.

**Sozlamalar qayerda:**

| Nima | Joyi |
|---|---|
| Baza sxemasi va sozlamalari | `supabase/` papkasi (batafsil: `supabase/README.md`) |
| Ommaviy kalitlar | `.env.local` (lokal), Vercel Environment Variables, GitHub Secrets |
| Baza paroli | faqat lokal `.env.local` |

Ommaviy kalit brauzerga chiqadi, bu normal holat: ma’lumotlarni RLS himoya qiladi.

**Sinxronlash testi** (haqiqiy serverda, ikki “qurilma” + RLS):

```bash
E2E_SUPABASE_SECRET=sb_secret_... npx playwright test e2e/sync.e2e.ts
```

Maxfiy kalit Supabase → Project Settings → API Keys bo‘limida. Test o‘zi yaratgan foydalanuvchilarni oxirida o‘chiradi.

## 6. Internetdagi manzil (Vercel)

Ilova joylangan: **https://kundalik-russian.vercel.app**

Vercel loyihasi GitHub repoga ulangan: **https://github.com/NodirJuraqulov/Kundalik-Russian**

- `main` branch’ga har bir push → Vercel o‘zi build qilib, production’ga chiqaradi (1–2 daqiqa).
- Boshqa branch’ga push → alohida sinov (preview) havolasi yaratiladi, asosiy sayt o‘zgarmaydi.
- Qo‘lda chiqarish kerak bo‘lsa: `npx vercel login`, keyin `npm run deploy:vercel`.

- Sozlamalar `vercel.json` da: SPA marshrutlari, `assets/` uchun uzoq kesh, `sw.js` uchun `no-cache`.
- Ochiq turgan ilovalarda pastda “Yangilash” tugmasi paydo bo‘ladi.
- `VITE_SUPABASE_URL` va `VITE_SUPABASE_ANON_KEY` Vercel loyihasining **Settings → Environment Variables** bo‘limida turibdi. O‘zgartirsangiz, qayta deploy qiling.


## 7. Cheklovlar

- **Ovoz va nutqni tanish** brauzerga bog‘liq. Ruscha ovoz bo‘lmasa, ilova buni aytadi; nutqni tanish ishlamasa, “Aytdim” tugmasi bilan o‘zingiz baholaysiz.
- **iPhone’da fon eslatmalari yo‘q** — tizim cheklovi.
- **Ovoz yozuvlaringiz** faqat shu qurilmada qoladi, bulutga chiqmaydi.
- **Parolni tiklash xatlari** bepul Supabase rejasida soatiga bir necha donagina yuboriladi.
- **Telefonda kirill klaviaturasi** tugmalarining balandligi 48px, eni esa ekranga qarab 30px atrofida: bir qatorda 12 ta harf bor.

## 8. Buyruqlar

| Buyruq | Vazifasi |
|---|---|
| `npm run dev` / `dev:host` | Ishlab chiqish serveri (lokal / Wi‑Fi) |
| `npm run build` / `preview` | Production yig‘masi va uni ko‘rish |
| `npm run typecheck` | TypeScript (strict) tekshiruvi |
| `npm run lint` | ESLint (0 ogohlantirish) |
| `npm test` | Vitest: SRS, streak, XP, sessiya, sinxronlash, kontent, backup, ruscha matn va klaviatura |
| `npm run test:e2e` | Playwright: Tanaffus, Tezkor, davom ettirish, studiya → daftar, kino, eksport/import, offline, kirill klaviaturasi |
| `npm run test:audit` | 6 ta ekran o‘lchamida responsiv audit, skrinshotlar `audit/` papkasida |
| `npm run content:check` | Kontent tekshiruvi (sxema, soni, takrorlar, bo‘sh maydonlar, havolalar) |
| `npm run content:build` | Kontentni bosqichlarga bo‘lib `src/content/generated/` ga yozadi (o‘zbekcha apostroflarni ‘ va ’ ga keltiradi) |
| `npm run content:import` | Matn faylidan ko‘p so‘zni birdan qo‘shish (`CONTENT.md`) |
| `npm run icons` | `favicon.svg` dan PWA ikonkalarini yaratadi |

## 9. Loyiha tuzilishi

```
src/
  app/        ilova qobig‘i: marshrutlar, yuqori navigatsiya, bootstrap, PWA yangilanishi
  core/       sof domen mantig‘i (React’siz): SRS, streak, XP, nishonlar, sessiya quruvchi, merge
  data/       IndexedDB, eksport/import, Supabase sinxronlash
  content/    tiplar, meta, validatsiya, manba JSON va generatsiya qilingan bosqichlar
  services/   nutq (TTS), nutqni tanish, yozib olish, ovoz/haptika, eslatma
  stores/     Zustand store’lar (progress, sessiya, sozlamalar, kontent, sync)
  ui/         dizayn tizimi komponentlari
  features/   today · learn · patterns · kino · me · session (+ 14 mashq turi)
  sw.ts       service worker (precache, offline, eslatma)
tests/unit/   Vitest      e2e/   Playwright      scripts/   kontent va ikonka skriptlari
```

Batafsil qarorlar: [DECISIONS.md](DECISIONS.md). Kontent haqida: [CONTENT.md](CONTENT.md).
