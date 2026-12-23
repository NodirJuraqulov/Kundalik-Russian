# Qarorlar (DECISIONS)

Spetsifikatsiyada ochiq qolgan joylar bo‘yicha qabul qilingan qarorlar va ularning sababi.

## Loyiha va jarayon

1. **Asos.** Ilova “Kundalik Ingliz” arxitekturasidan boshlangan, lekin alohida repo, alohida Vercel va alohida Supabase loyihasi. Ingliz loyihasi o‘zgartirilmagan. Kontent to‘liq yangi yozilgan.
2. **Deploy.** Vercel GitHub repoga (`NodirJuraqulov/Kundalik-Russian`) ulangan: `main`ga push avtomatik production deploy. Shuning uchun har push oldidan testlar ishga tushiriladi.
3. **Versiyalar.** Vite 8, React 19, TypeScript 5.9 (strict + `noUncheckedIndexedAccess`), Tailwind 4 (CSS tokenlari + `@theme inline`), vite-plugin-pwa 2 (`injectManifest`), Zustand 5, idb 8, React Router 7, Vitest, Playwright.

## Rus tiliga xos qarorlar

- **Belgilar kontentning o‘zida.** Urg‘u — unlidan keyin U+0301 (`молоко́`), jins — `{был|была́}` (chapda erkak, o‘ngda ayol). Belgilar faqat “chetda” ochiladi: ekranda `<Ru>`, ovozda `plainRu`, javob tekshiruvida `genderVariants`. Shu sababli kontent bitta joyda, sozlama o‘zgarsa hamma joy birdan yangilanadi.
- **Javob tekshiruvi** urg‘u, katta-kichik harf va tinish belgisiga qaramaydi, `ё = е`. Ikkala jins shakli to‘g‘ri. Og‘zaki shakllar (`щас`, `чё`, `ваще`…) to‘liq shaklga teng. Fe’lning aspekt jufti yozilsa — to‘g‘ri hisoblanadi, lekin izoh chiqadi.
- **Urg‘u va grammatika manbasi.** Jins, kelishik, tuslanish, aspekt jufti va urg‘u OpenRussian lug‘ati (CC BY-SA 4.0) bilan to‘ldirilgan. Lug‘atda bir nechta variant bo‘lgan so‘zlar (`сто́ит / стои́т`, `ру́ки / руки́`) gap ma’nosiga qarab qo‘lda tanlangan.
- **Bo‘sh joy mashqi** so‘zning gapdagi haqiqiy shaklini so‘raydi (`на ку́хне`), chalg‘ituvchi variantlar ham shu shaklga o‘xshash.
- **Gap studiyasi** so‘zni o‘zi turlaydi: `{x:gen}`, `{x:acc}`, `{x:pf}`, moslashuv `{agr:ну́жен|нужна́|…}`, predlog `{vna}`. Har bir otda ma’no belgisi bor (`thing / own / person / place`), shunda “Дайте субботу” kabi bema’ni gap taklif qilinmaydi.
- **Ekrandagi klaviatura** — ЙЦУКЕН, tugma balandligi 48px. Bir qatorda 12 ta harf bo‘lgani uchun telefonda eni 44px bo‘la olmaydi (360px ekranda ~30px). Buning o‘rniga tugmalar orasida “o‘lik” joy qoldirilmagan. Planshet va kompyuterda eni ham 44px dan katta. “Telefon klaviaturasi” tugmasi bilan o‘chiriladi.
- **Id’lar** kirilldan lotinga o‘giriladi; `ь → j`, shunda `брат` (brat) va `брать` (bratj) to‘qnashmaydi.
- **“Phrasal fe’llar” o‘rniga “Harakat fe’llari”** mavzusi: идти/ходить, ехать/ездить va old qo‘shimchali fe’llar.

## Arxitektura (qatlamlar)

Foydalanuvchi “professional arxitektura” so‘ragani uchun qatlamlar qat’iy ajratildi. Bog‘liqlik faqat bir yo‘nalishda: `features → stores/services/ui → data → core/content`.

- `core/`: sof funksiyalar, React va brauzer API’siz. SRS, streak, XP, nishonlar, haftalik vazifa, qamrov, sessiya quruvchi (seed’li RNG), merge. Unit testlar shu qatlamga yozilgan.
- `data/`: IndexedDB (`items`, `local`, `audio` store’lari), eksport/import, Supabase adapteri (lazy chunk).
- `content/`: tiplar va validatsiya. Manba JSON (`words/`, `data/`) build vaqtida `generated/` ga bosqichlarga bo‘linadi. 2–4-bosqichlar faqat kerak bo‘lganda yuklanadi.
- `stores/`: Zustand. Progress yagona `items` ro‘yxatidan hosil qilinadi (`derive()`): streak, XP, daraja, statistika, qamrov — saqlanmaydi, hisoblanadi.
- `features/`: har bir bo‘lim alohida chunk (code-split). Joriy manzil chunki IndexedDB ochilishi bilan parallel oldindan yuklanadi (LCP uchun).

## Sinxronlash (Supabase)

- **Kirish usuli — email + parol**, tasdiqlash xatisiz.
  - Magic link iPhone’ga o‘rnatilgan PWA’da ishlamaydi: havola Safari’da ochiladi, xotira esa alohida.
  - Bepul rejada standart email xizmati bilan xat shablonini (6 xonali kod) o‘zgartirib bo‘lmaydi.
  - Parolni tiklash standart xat orqali ishlaydi: `PASSWORD_RECOVERY` hodisasidan keyin yangi parol so‘raladi.
- **Loyiha:** bepul reja, Frankfurt (`eu-central-1`) — O‘zbekistonga eng yaqin hudud.
- **Uxlab qolmaslik:** GitHub Actions har 3 kunda anonim so‘rov yuboradi. RLS tufayli bu so‘rov bo‘sh javob oladi, lekin baza faol hisoblanadi.
- **Ommaviy kalit:** yangi `sb_publishable_` turidagi kalit ishlatiladi. Maxfiy kalit faqat testlarda va faqat muhit o‘zgaruvchisi orqali beriladi, repoga yozilmaydi.
- **Server sozlamalari kodda:** `supabase/config.jsonc` (serverdan `config pull` bilan olingan, faqat auth maydonlari o‘zgartirilgan). Migratsiyalar `supabase/migrations/` da.

## Ma’lumot modeli

- Butun progress `Item { key, kind, data, updatedAt, deleted? }` ko‘rinishida. Kalit prefikslari: `w:` (so‘z kartasi), `p:` (andoza), `s:` (o‘z gapingiz), `day:` (kunlik faollik), `scene:`, `boss:`, `lesson:`, `flag:`.
- **Sabab:** bitta umumiy model eksport/import, sinxronlash va merge’ni bir xil qiladi. O‘chirish “tombstone” (`deleted: true`) orqali, shunda boshqa qurilmaga ham yetib boradi.
- **Merge:** har bir yozuv uchun LWW (`updatedAt` katta bo‘lgani yutadi). `day:*` yozuvlari maydonlar bo‘yicha maksimum bilan birlashtiriladi (ikki qurilmadagi XP yo‘qolmaydi). Xuddi shu qoida serverda trigger bilan ham himoyalangan (`supabase/migrations/`).

## O‘rganish mantig‘i

- **SRS (SM-2 uslubida, soddalashtirilgan).** Baholar: Bilmadim / Qiyin / Bildim / Oson.
  - Birinchi intervallar: 0 / 1 / 3 / 8 kun.
  - Keyingi intervallar `ease` bo‘yicha o‘sadi.
  - Xato javobdan keyin 10 daqiqada qayta takrorlanadi.
  - “Bilaman” tugmasi so‘zni darhol 21 kunlik intervalga o‘tkazadi.
  - Muddat 4 soatlik ehtiyot oralig‘i bilan hisoblanadi, shuning uchun ertalabki karta kechqurun ham chiqadi.
- **Sessiya.** Quruvchi sof funksiya: seed, rejim va kontekst asosida qadamlar ro‘yxatini tuzadi. Sessiya IndexedDB’ga saqlanadi (davom ettirish uchun). Xato javob bergan qadam bir marta, 3 qadamdan keyin qaytariladi.
- **Mashq turlari** (11 + 3 yordamchi): flashcard, ko‘p tanlov, tinglab tanlash, yozish, juftlash, so‘z tartibi, bo‘sh joy, UZ→RU (chip), RU→UZ, mini dialog, ovoz chiqarib aytish, shuningdek andoza tanishtiruvi, “o‘z gapingiz” va sahna savoli.
- **Ovoz chiqarib aytish** pog‘onali ishlaydi:
  1. SpeechRecognition bor bo‘lsa — o‘xshashlik foizi bilan baho.
  2. Yo‘q bo‘lsa — MediaRecorder bilan yozib, qayta eshitish.
  3. U ham bo‘lmasa — “Aytdim” tugmasi bilan o‘z-o‘zini baholash.

  Hech qachon xato bilan to‘xtab qolmaydi.
- **TTS:** brauzerning `speechSynthesis`, eng yaxshi ru-RU ovozi, matn urg‘u belgisiz yuboriladi. Har bir audio tugmada 1x va sekin (0.7x) tezlik bor. Ovoz topilmasa, tushunarli xabar chiqadi.
- **Apostroflar:** kontentda oddiy `'` yoziladi, build vaqtida o‘zbekcha `o‘ g‘` (U+2018) va tutuq belgisi `’` ga keltiriladi. Javob tekshiruvida barcha apostrof turlari bir xil hisoblanadi.
- **Gap studiyasi:** andoza shabloni + so‘z tanlash (fe’l / ot / sifat sloti) + erkin to‘ldirish. Saqlangan gap “Mening gaplarim” daftariga tushadi va SRS’ga qo‘shiladi.

## Rag‘bat (faqat ijobiy)

- **Streak:** kun hisobiga o‘tishi uchun to‘liq kunlik maqsad shart emas — o‘sha kuni istalgan miqdorda XP yig‘ilsa kifoya (bitta flashcard ham). Har 7 kunlik streak 1 ta muzlatish beradi (maksimum 2). Muzlatish o‘tkazib yuborilgan kunni avtomatik qoplaydi. Streak uzilsa — ayblovsiz, iliq matn.
- **XP:**

  | Harakat | XP |
  |---|---|
  | Yangi so‘z | 4 |
  | Takror (to‘g‘ri / xato) | 2 / 1 |
  | Mashq (to‘g‘ri / urinish) | 3 / 1 |
  | O‘z gapingiz | 10 |
  | Ovoz chiqarib aytish | 6 |
  | Sessiya yakuni | 15 |
  | Sahna | 20 + 2 har to‘g‘ri javobga |
  | Boss | 40 |

  Bonus raundda XP ×2. Daraja: keyingi darajaga `100 + 60·(n−1)` XP; darajalarning o‘zbekcha hazilomuz nomlari bor.
- **Qamrov foizi:** o‘rganilgan so‘zlar foydalilik tartibida Zipf og‘irligi (`1/(rank+8)`) bilan qo‘shiladi, maksimum 75%. Rus tilida so‘z shakllari ko‘p, shuning uchun 1000 so‘z inglizchadagidan kamroq qoplaydi va chegara pastroq olingan. UI’da “taxminan” deb ko‘rsatiladi.
- **Boss quiz:** mavzudan kamida 10 ta so‘z o‘rganilgach ochiladi, o‘tish chegarasi 80%.
- **Ovoz effektlari** standart o‘chiq, **haptika** yoqiq, **eslatma** standart o‘chiq. Eslatma yoqilsa — kuniga ko‘pi bilan bir marta, 9:00–21:00 oralig‘ida, faqat mashq qilinmagan kunlari.
- “Endi siz shularni ayta olasiz” ro‘yxati sessiya oxirida va “Men” sahifasida ko‘rsatiladi.

## Dizayn (foydalanuvchi so‘rovlari bo‘yicha o‘zgartirilgan)

- **Ranglar:**
  - 1-rang — to‘q yashil, fon hamma joyda bir xil: `#0C3A22`.
  - 2-rang — oq: matn va faol tanlovlar.
  - 3-rang — mandarin `#F28C28`: asosiy tugmalar, faol menyu, aksentlar.
- **Kartalar** fondan chuqurroq qarag‘ay yashili `#0A301D` va ingichka och chegara bilan ajraladi. Bu rang foydalanuvchi bilan bir necha bosqichda tanlandi (oq → och yashil → to‘q → biroz ochroq).
- Mavzu ranglari (osmon, olcha, binafsha) faqat kichik belgilarda qoldi. Ular to‘q fonda o‘qilishi uchun `*-soft` / `*-ink` juftlari to‘q variantga moslandi. Barcha matn juftlari WCAG AA kontrastiga ega (Lighthouse a11y 100).
- **Navigatsiya:** spetsifikatsiyadagi planshet “rail” va desktop sidebar o‘rniga foydalanuvchi so‘rovi bilan **yuqori navigatsiya paneli** qilindi. Panel kontent kengligiga (1180px) tekislangan: chapda logotip, o‘rtada bo‘limlar, o‘ngda streak va daraja.
  - Telefonda pastki tab bar.
  - Planshetda yuqori panel ixcham (ikonka ustida yozuv).
  - Desktopda gorizontal panel.
- **Qurilmaga qarab haqiqatan farqli layoutlar:**
  - Desktopda ikki ustun (Bugun sahifasi, Darslar ro‘yxati + tafsilot, Andozalar ro‘yxati + tafsilot), sessiyada yon panel (bo‘limlar progressi va klaviatura yorliqlari).
  - Telefonda bitta ustun va pastki sheet’lar.
- Tungi rejim xuddi shu yashil uslubda, biroz xiraroq.
- Shriftlar: Nunito (matn) va Bricolage Grotesque (sarlavhalar), lokal (Fontsource), offline ishlaydi.
- Barcha bosiladigan elementlar kamida 44px. Audit testi buni 40px chegarasi bilan avtomatik tekshiradi.

## PWA va offline

- `injectManifest` + o‘z `sw.ts`: barcha JS, CSS, shriftlar va kontent precache qilinadi, navigatsiya `index.html` ga.
- Birinchi o‘rnatishda `clients.claim()` — qayta yuklamasdan offline tayyor.
- Yangilanish faqat foydalanuvchi “Yangilash” tugmasini bosganda (`SKIP_WAITING`), sessiya o‘rtasida sahifa o‘zgarib ketmaydi.
- `index.html` ichida statik splash bor: JS yuklanguncha ham ekran bo‘sh turmaydi (FCP).

## Tekshiruv natijalari (oxirgi ishga tushirish)

- `typecheck`, `lint` (0 ogohlantirish), `build`, `content:check` — o‘tdi.
- Vitest: 10 fayl, 88 test.
- Playwright e2e: 8 ta asosiy oqim va 2 ta jonli sinxronlash testi.
- Responsiv audit: 6 o‘lcham × 9 sahifa + sessiya + tungi rejim. Skrinshotlar ko‘zdan kechirilib tuzatildi: mavzu sahifasidagi filtr yorliqlari ustma-ust tushishi, dars nomlarining kesilishi, Studiyada so‘zning lug‘at shaklida ko‘rinishi, ikonadagi qiyshiq pufak.
- Lighthouse (jonli sayt, mobil, sekinlashtirilgan tarmoq, 3 marta): Performance 93–95, Accessibility 100, Best Practices 100, SEO 100. Lokal `vite preview` fayllarni siqmaydi, shuning uchun u yerda Performance 84–89 chiqadi.
- Jonli saytda e2e (sinxronlash va offline bilan): 10/10.
- Kontent to‘liq o‘qib chiqildi: 1000 so‘z misoli, 75 andoza, 40 sahna. Tuzatilganlar:
  - urg‘u: `до́ма` (uyda; `дома́` — uylar), `в сре́ду`, `здоро́вы`, `никому́`, `полчаса́`;
  - “он” haqidagi gapda ayol shakli chiqishi, faqat erkak shaklida qolgan “я” gaplari;
  - studiyadagi bema’ni birikmalar.
