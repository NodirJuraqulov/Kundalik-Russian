# Kontent (CONTENT)

Hamma matn shu loyiha uchun yozilgan: so‘zlar, misollar, andozalar, sahnalar, faktlar va iboralar. Hech bir filmdan matn ko‘chirilmagan.

Grammatik ma’lumot (urg‘u, jins, kelishik, tuslanish, aspekt juftlari) [OpenRussian](https://openrussian.org) lug‘ati asosida to‘ldirilgan. Litsenziya: **CC BY-SA 4.0**. `src/content/words/*.json` fayllaridagi shu ma’lumotlar o‘sha litsenziya shartlari bilan tarqatiladi.

## Umumiy son

| Tur | Soni | Fayl |
|---|---|---|
| So‘zlar va iboralar | **1000** (20 mavzu × 50) | `src/content/words/*.json` |
| Gap andozalari | **75** | `src/content/data/patterns.json` |
| Darslar | **100** (4 bosqich × 25) | `src/content/data/lessons.json` |
| Kino sahnalari | **40** | `src/content/data/scenes.json` |
| Og‘zaki nutq shakllari | **80** | sahnalar ichida (`reduced`) |
| Kun iborasi | **60** | `src/content/data/phrases.json` |
| Qiziqarli faktlar | **64** | `src/content/data/facts.json` |

## Yozish qoidalari

- **Urg‘u:** unlidan keyin U+0301. Bir bo‘g‘inli so‘zga va `ё` ga qo‘yilmaydi.
- **Jins:** `{был|была́}` — chapda erkak, o‘ngda ayol, ichida bo‘sh joy yo‘q. O‘quvchi o‘zi haqida gapiradigan gaplarda ishlatiladi.
- **O‘zbekcha matn:** oddiy `'` yozavering, build uni `o‘`, `g‘`, `’` ga keltiradi.

## So‘zlar

Har bir yozuvda: ruscha (urg‘u bilan), o‘zbekcha ma’no, turkum, daraja 1–4, emoji, misol va tarjima. Qo‘shimcha:

| Turkum | Maydonlar |
|---|---|
| Ot | `gender` (m, f, n, pl), `cases` (gen, dat, acc, ins, pre), notekis `plural` / `genitive`, `place` (в / на), `indeclinable` |
| Fe’l | `aspect` (ipf, pf, both), `pair`, `forms` (я, ты, они) |
| Sifat | `adj` (ayol, o‘rta, ko‘plik) |
| Umumiy | `also` (misoldagi noodatiy shakl), `accept` (qo‘shimcha to‘g‘ri javob), `use` (studiyada qaysi bo‘sh joyga mos), `note` |

Mavzular: Asosiy so‘zlar, Tayyor iboralar, Odamlar va oila, Uy-joy, Ovqat, Kundalik ishlar, Vaqt, Xarid, Transport, Ish, Telefon va internet, His-tuyg‘u, Sog‘liq, Ob-havo, Shahar, Reja, Harakat fe’llari, Tasvirlash, Sayohat, Bo‘sh vaqt. Har mavzuda so‘zlar foydalilik tartibida.

## Gap andozalari

Har birida: o‘zbekcha nom va formula, qisqa tushuntirish, 6 misol, o‘zbek tilidan ko‘chadigan 3 ta odatiy xato (*Я нужно* → *Мне нужно*), 2 topshiriq va studiya shablonlari.

Shablon kodlari: `{x}`, `{x:gen|dat|acc|ins|pre}`, `{x:ipf|pf}`, `{x:f|n|pl}`, `{agr:нужен|нужна|нужно|нужны}`, `{vna}`; `…` — erkin matn.

## Darslar

Har darsda 10 yangi so‘z va bitta andoza. 1–75-darslar 75 andozani tartib bilan beradi, 76–100-darslar eng muhim 25 tasini kino sahnasi bilan takrorlaydi.

## Kino sahnalari

7–9 replikali kundalik suhbatlar: Toshkent, Samarqand va Rossiya shaharlari. Har birida kalit iboralar, og‘zaki shakllar izohi va 3 ta savol. Ko‘cha so‘zlarida ular qayerda o‘rinli, qayerda qo‘pol ekani yozilgan.

## Kontent qo‘shish

1. Bitta so‘z: `src/content/words/<mavzu>.json` ga yozing. Mavzuda 50 ta qolishi kerak.
2. Ko‘p so‘z: `npm run content:import -- <mavzu> <fayl.txt>`. Har qator: `ru | uz | pos | level | emoji | exampleRu | exampleUz | grammatika | izoh`. Urg‘uni `'` bilan yozsa bo‘ladi: `молоко'`.
3. `npm run content:check`, keyin `npm run content:build`.

`content:check` sonlar, sxema, takrorlar, bo‘sh maydonlar, misolda so‘z borligi, urg‘u va jins belgilari, ot jinsi, fe’l aspekti, shablon kodlari hamda dars va sahna havolalarini tekshiradi.
