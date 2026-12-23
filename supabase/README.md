# Supabase (ixtiyoriy sinxronlash)

| Fayl | Vazifasi |
|---|---|
| `migrations/20261223000000_progress_items.sql` | `progress_items` jadvali, LWW himoya trigger'i, RLS (har kim faqat o‘z yozuvlarini ko‘radi) |
| `config.jsonc` | Auth sozlamalari: email + parol, tasdiqlash xatisiz, sayt va qaytish manzillari |

Loyiha: `kundalik-english` (Frankfurt, bepul reja). O‘zgartirish kiritish:

```bash
npx supabase login                         # bir marta
npx supabase link --project-ref ghdtpfuboekbctwpncox
npx supabase migration new <nom>           # yangi migratsiya
SUPABASE_DB_PASSWORD=... npx supabase db push --remote
npx supabase config diff && npx supabase config push
```

Baza paroli faqat lokal `.env.local` faylida (`SUPABASE_DB_PASSWORD`), repoga yozilmaydi.
