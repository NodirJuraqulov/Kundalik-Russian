# Kontent (CONTENT)

Barcha kontent original: so‘zlar, misollar, andozalar, sahnalar, faktlar va iboralar shu loyiha uchun yozilgan. Hech bir film yoki serialdan matn ko‘chirilmagan. “Kino” sahnalari film uslubidagi, lekin to‘liq o‘ylab topilgan kundalik suhbatlar.

## Umumiy son

| Tur | Soni | Fayl |
|---|---|---|
| So‘zlar va iboralar | **1000** (20 mavzu × 50) | `src/content/words/*.json` |
| Gap andozalari | **75** | `src/content/data/patterns.json` |
| Darslar | **100** (4 bosqich × 25) | `src/content/data/lessons.json` |
| Kino sahnalari | **40** | `src/content/data/scenes.json` |
| Tez nutq shakllari | **35** ta noyob shakl | sahnalar ichida (`reduced`) |
| Kun iborasi | **60** | `src/content/data/phrases.json` |
| Qiziqarli faktlar | **64** | `src/content/data/facts.json` |

Tekshiruv: `npm run content:check`. U quyidagilarni tekshiradi:

- sxema;
- har mavzuda roppa-rosa 50 so‘z;
- takroriy id va so‘zlar;
- bo‘sh maydonlar;
- misol gapda so‘zning o‘zi borligi;
- darslar va sahnalarning andoza va so‘zlarga havolalari.

## So‘zlar

Har bir yozuvda: inglizcha, o‘zbekcha ma’no, so‘z turkumi, mavzu, daraja (1–4), emoji va **kundalik hayotdan olingan misol gap** (inglizcha + tabiiy o‘zbekcha tarjima).

Mavzular: Asosiy so‘zlar, Tayyor iboralar, Odamlar va oila, Uy-joy, Ovqat va ichimlik, Kundalik ishlar, Vaqt va sana, Xarid va pul, Transport va yo‘l, Ish va ofis, Telefon va kompyuter, His-tuyg‘u va fikr, Sog‘liq, Ob-havo va tabiat, Shahar va joylar, Reja va uchrashuv, Phrasal fe’llar, Tasvirlash, Sayohat, Bo‘sh vaqt va kino.

Tanlash tamoyillari:

- **Foydalilik birinchi.** Har mavzu ichida so‘zlar foydalilik tartibida turadi. Dastlabki darslar eng kerakli fe’l va iboralarni beradi (*want, need, get, take, I’m running late, Fair enough*).
- **Chunk’lar.** Alohida so‘zlar bilan birga tayyor iboralar ham bor (*take a break, set an alarm, on sale, I’ll get back to you*), chunki kundalik nutq aynan shulardan quriladi.
- **B2 darajasidagi, lekin “unutilgan” odam uchun.** Juda boshlang‘ich so‘zlar ham bor, chunki ular tezda “Bilaman” bilan o‘tkazib yuboriladi va qamrov foiziga qo‘shiladi. Idiomatik va kam uchraydigan so‘zlar 3–4-darajada turadi.
- **Tanqidiy ko‘rib chiqish natijasi:**
  - 10 ta kam foydali so‘z (*iron, stretch, trailer, documentary, camping, overtime, retire, vacuum, landlord, heating*) olib tashlandi.
  - Ular o‘rniga lug‘atda alohida bo‘lmagan asosiy fe’llar (*listen, study, write, watch, wait, walk, sit, stand, close, run*) qo‘shildi.
  - 23 ta idiomatik yozuv 4-darajaga o‘tkazildi.

## Gap andozalari (75)

Har bir andozada:

- o‘zbekcha nom va formula (`I'm + sifat`, `Could you + fe'l, please?`);
- qisqa tushuntirish;
- 6 ta misol;
- odatiy xatolar (o‘zbek tilidan kalka: *“I am agree”* → *I agree*);
- mashq uchun topshiriqlar va studiya shablonlari.

Darajalar bo‘yicha: 1-daraja — 26, 2-daraja — 24, 3-daraja — 21, 4-daraja — 4. Studiyada har andozadan o‘z gapingizni tuzib, “Mening gaplarim” daftariga saqlaysiz.

## Darslar (100)

| Bosqich | Darslar | Mazmuni |
|---|---|---|
| 🌱 Boshlang‘ich | 1–25 | Eng kerakli so‘zlar va oddiy gaplar |
| ☕ Kundalik | 26–50 | Ish, uy, do‘kon va yo‘lda erkin |
| 🗣️ Erkin | 51–75 | Fikr, reja va hikoya aytish |
| 🎬 Kino | 76–100 | Tez nutq va filmlardagi suhbatlar |

- Har bir darsda 10 ta yangi so‘z (bir mavzuning navbatdagi “bo‘lagi”) va bitta andoza bor.
- 1–75-darslar 75 ta andozani tartib bilan beradi. 76–100-darslar eng muhim 25 ta andozani takrorlaydi va har biriga bitta kino sahnasi biriktirilgan.
- Darslarning o‘zbekcha nomlari jonli (*“Tong otdi!”, “Chamadonni yig‘ing”, “Bo‘shmisiz?”*).
- Tartib — tavsiya. Istalgan darsni ochish mumkin.

## Kino sahnalari (40)

- 7–9 replikali kundalik suhbatlar.
- Joylari: kafe, aeroport, ofis, klinika, taksi, do‘kon, mehmonxona, telefon, uy va boshqalar.
- Daraja bo‘yicha: 1 — 10 ta, 2 — 21 ta, 3 — 9 ta.
- Har bir sahnada:
  - kalit iboralar (matnda ajratib ko‘rsatiladi va tarjimasi beriladi);
  - **tez nutq shakli** izohi (*gonna = going to*, *lemme = let me*, *whaddaya = what do you*…);
  - tushunish savollari.
- Pleyer bosqichlari: tomosha (1x / 0.7x, tarjima ko‘rsatish), keyin iboralar, keyin savollar.

Tez nutq shakllari (35): *'bout, 'cause, 'em, 'sup, 'til, betcha, c'mon, coulda, couldja, d'you, didja, dunno, gimme, gonna, gotcha, gotta, hafta, hasta, kinda, lemme, lotta, nothin', outta, s'pose, shoulda, sorta, tryna, useta, wanna, whaddaya, whatcha, woulda, wouldja, y'know, ya*.

## Kun iborasi (60) va faktlar (64)

- **Kun iborasi:** har kuni bitta tabiiy ibora (*Take your time, Does that ring a bell?, Fair enough*) misoli va tarjimasi bilan. Sana bo‘yicha aylanadi.
- **“Bilasizmi?” faktlari:** ingliz tili, so‘zlarning kelib chiqishi va madaniy farqlar haqida qisqa, qiziqarli ma’lumotlar (masalan, “OK” so‘zining tarixi, AQSH shtatlarida “soda / pop / coke”).

## Kontent qo‘shish

1. So‘z: tegishli `src/content/words/<mavzu>.json` fayliga yozuv qo‘shing. Mavzuda 50 ta qolishi uchun bittasini olib tashlang.
2. Ko‘p so‘zni birdan qo‘shish uchun: `npm run content:import -- <mavzu> <fayl.txt>` (har qator: `en | uz | pos | level | emoji | exampleEn | exampleUz`).
3. `npm run content:check` → `npm run content:build`.

O‘zbekcha matnda oddiy `'` yozavering: build uni `o‘`, `g‘` va `’` ga o‘zi keltiradi.
