# MyAI Pet

Virtual pet simulator: Expo (SDK 58) · React Native · TypeScript · Expo Router · Supabase.

## Ishga tushirish (guest rejimi, kalit kerak emas)
Node.js 22 yoki yangiroq (juft versiya) kerak.

```bash
npm run setup     # paketlarni o'rnatadi; `expo install` SDK ga mos versiyalarni tanlaydi
npm run typecheck
npm test
npm start         # Expo Go (SDK 58) yoki development build bilan oching
```
Expo Go SDK 58 ni qo'llamasa: `npx expo run:android` yoki `npx expo run:ios`.
`npx expo-doctor@latest` mos kelmagan paketlarni ko'rsatadi.

## Supabase (akkaunt, bulutli saqlash, AI chat)
1. Supabase loyihasini yarating, `cp .env.example .env` va URL + anon key ni yozing.
2. ```bash
   npx supabase init            # supabase/config.toml yo'q bo'lsa
   npx supabase link --project-ref <ref>
   npx supabase db push
   npx supabase functions deploy chat
   npx supabase functions deploy delete-account
   ```
3. Haqiqiy AI uchun: `npx supabase secrets set ANTHROPIC_API_KEY=... AI_MODEL=claude-haiku-5-5`
4. `.env` o'zgargach `npx expo start -c`.

## AI rejimlari
| Holat | Natija |
|---|---|
| Supabase yo'q, mehmon, Cloud AI o'chiq yoki serverda kalit yo'q | **DEMO MODE** yozuvi bilan deterministik javoblar |
| Kirilgan va sozlangan | Edge Function orqali AI |
| So'rov muvaffaqiyatsiz | Xato va "Try again"; soxta javob berilmaydi |

## Tuzilma
`app/` ekranlar · `components/` · `features/` o'yin va AI mantig'i · `hooks/` · `services/` · `lib/` · `constants/` · `assets/` · `types/` · `supabase/` · `tests/`

## Xavfsizlik
- Barcha jadvallarda RLS; mijoz o'z qatorlarini faqat o'qiydi (suhbatni o'chira oladi, display_name ni yangilaydi).
- Yozuvlar `sync_game_state` orqali: egalik, qiymat chegaralari, inventar narxi/darajasi, tanga va XP o'sish limiti tekshiriladi.
- Chat limiti serverda: daqiqasiga 8, kuniga 150. AI kaliti faqat server secret.

## Cheklovlar
- **3D model yo'q.** Pet 2.5D (native view + Reanimated). Qo'shish tartibi: `assets/3d/README.md`.
- O'yin local-first: server snapshotni chegaralar bo'yicha tekshiradi, lekin har bir harakatni qayta hisoblamaydi. Reyting yoki pullik valyuta qo'shilsa, harakatlarni serverga ko'chiring.
- Ikki qurilmada ziddiyat bo'lsa bulutdagi nusxa ustun; sinxronlanmagan lokal o'zgarishlar yo'qoladi.
- Juda katta mehmon progressi (3000+ tanga yoki 15000+ XP) birinchi yuklashda rad etiladi.
- O'zbekcha tarjima qisman: asosiy tugma va sarlavhalar. Qolgan matn va demo javoblar inglizcha.
- Email tasdiqlash havolasi uchun deep link sozlanmagan: tasdiqlab, ilovada qayta kiring. Parolni tiklash yo'q.
- Eslatma: kuniga bitta lokal bildirishnoma; real qurilmada tekshiring.
- App ikonkasi va native splash rasmi qo'shilmagan.
- Katalog o'zgarsa `shop_items` / `achievements` uchun yangi migratsiya yozing.

## Tekshirilgan / tekshirilmagan
Tekshirilgan: 17 ta mantiq testi; SQL migratsiyalar va RLS vaqtinchalik PostgreSQL da (auth sxemasi stub); asosiy oqimlar brauzerda, native paketlar o'rniga soxta (stand-in) modullar bilan.
Tekshirilmagan: haqiqiy Expo build va qurilma, `tsc` to'liq loyiha bo'yicha, Supabase serveri, Edge Function lar, haqiqiy AI so'rovi, animatsiya, tovush, bildirishnoma.
