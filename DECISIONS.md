# Qarorlar (DECISIONS)

Spetsifikatsiyada ochiq qolgan joylar bo‘yicha qabul qilingan qarorlar va ularning sababi.

## Loyiha va jarayon

1. **Papka.** Ishchi katalog (`/Users/admin`) bo‘sh emas edi, shuning uchun loyiha alohida `kundalik-ingliz/` papkasida yaratildi va o‘z git repozitoriysiga ega.
2. **Deploy.** Dastlab deploy qilinmagan edi (talab bo‘yicha). Keyin foydalanuvchi so‘rovi bilan Vercel’ga joylandi: https://kundalik-ingliz.vercel.app. Netlify akkaunti bloklangani uchun Vercel tanlandi. Vercel GitHub repoga (`NodirJuraqulov/Kundalik-English`) ulangan: `main`ga push avtomatik production deploy. Sozlamalar `vercel.json` da; Cloudflare uchun `npm run deploy` va `_redirects` ham saqlangan.
3. **Versiyalar.** Vite 8, React 19, TypeScript 5.9 (strict + `noUncheckedIndexedAccess`), Tailwind 4 (CSS tokenlari + `@theme inline`), vite-plugin-pwa 2 (`injectManifest`), Zustand 5, idb 8, React Router 7, Vitest, Playwright.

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
- **Mashq turlari** (11 + 3 yordamchi): flashcard, ko‘p tanlov, tinglab tanlash, yozish, juftlash, so‘z tartibi, bo‘sh joy, UZ→EN (chip), EN→UZ, mini dialog, ovoz chiqarib aytish, shuningdek andoza tanishtiruvi, “o‘z gapingiz” va sahna savoli.
- **Ovoz chiqarib aytish** pog‘onali ishlaydi:
  1. SpeechRecognition bor bo‘lsa — o‘xshashlik foizi bilan baho.
  2. Yo‘q bo‘lsa — MediaRecorder bilan yozib, qayta eshitish.
  3. U ham bo‘lmasa — “Aytdim” tugmasi bilan o‘z-o‘zini baholash.

  Hech qachon xato bilan to‘xtab qolmaydi.
- **TTS:** brauzerning `speechSynthesis`, en-US/en-GB ovozlari. Har bir audio tugmada 1x va sekin (0.7x) tezlik bor. Ovoz topilmasa, tushunarli xabar chiqadi.
- **Apostroflar:** kontentda oddiy `'` yoziladi, build vaqtida o‘zbekcha `o‘ g‘` (U+2018) va tutuq belgisi `’` ga keltiriladi. Javob tekshiruvida barcha apostrof turlari bir xil hisoblanadi, qisqartmalar yoyiladi (`I'm` = `I am`).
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
- **Qamrov foizi:** o‘rganilgan so‘zlar foydalilik tartibida Zipf og‘irligi (`1/(rank+8)`) bilan qo‘shiladi, maksimum 85% (1000 so‘z oilasi og‘zaki nutqning ~80–85% ini qamraydi). UI’da “taxminan” deb ko‘rsatiladi.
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
- Vitest: 9 fayl, 75 test — o‘tdi.
- Playwright e2e: 7/7.
- Responsiv audit: 6 o‘lcham × 9 sahifa + sessiya + tungi rejim, gorizontal siljish yo‘q, tugmalar o‘lchami tekshirilgan. Skrinshotlar `audit/` da ko‘zdan kechirildi va topilgan muammolar tuzatildi:
  - 768px’da gorizontal siljish;
  - kichik “Batafsil” havolasi;
  - kichik switch;
  - oq kartadagi oq sarlavhalar.
- Lighthouse (mobil, sekinlashtirilgan tarmoq): Performance 90–93, Accessibility 100, Best Practices 100, SEO 100.
- **Kontent tanqidiy ko‘rib chiqildi:**
  - 23 ta idiomatik so‘z 4-darajaga o‘tkazildi.
  - Lug‘atda yo‘q bo‘lgan 10 ta asosiy fe’l (*listen, study, write, watch, wait, walk, sit, stand, close, run*) kam ishlatiladigan so‘zlar (*iron, stretch, trailer, documentary, camping, overtime, retire, vacuum, landlord, heating*) o‘rniga dastlabki darslarga qo‘shildi.
  - 3 ta sahnadagi g‘ayritabiiy ibora tuzatildi.
