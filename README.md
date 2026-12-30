# DressUp

Ob-havoga va boradigan joyga qarab o‘z shkafingizdan kiyim tanlaydigan ilova. Bitta repozitoriyda telefon ilovasi (`src/`, Expo SDK 58) va server (`server/`, Node) turadi. Server ilovaning brauzer nusxasini ham beradi.

## Birinchi marta ishga tushirish

1. **Baza.** [neon.com](https://neon.com) da loyiha oching va ulanish satrini (`postgres://…`) nusxalang.
2. **Server.** [render.com](https://render.com) da New > Blueprint bosib, shu repozitoriyni tanlang. `DATABASE_URL` ga Neon satrini yozing, qolganini bo‘sh qoldirsa ham bo‘ladi. Server manzili `https://….onrender.com` ko‘rinishida chiqadi.
3. **Google orqali kirish.** [Google Cloud Console](https://console.cloud.google.com/auth/clients) da “Web application” turidagi OAuth client oching. Authorized redirect URI: `<server manzili>/api/auth/google/callback`. Chiqqan ikki qiymatni Render’dagi `GOOGLE_CLIENT_ID` va `GOOGLE_CLIENT_SECRET` ga yozing. Hamma kira olishi uchun Audience bo‘limida ilovani “In production” holatiga o‘tkazing. Maxfiylik siyosati: `<server manzili>/privacy`.
4. **AI maslahati (ixtiyoriy, tekin).** [Google AI Studio](https://aistudio.google.com/apikey) da kalit oling va `GEMINI_API_KEY` ga yozing. Bo‘lmasa kiyim qo‘lda yoziladi, to‘plamni qoidalar tanlaydi. Tekin tarifda Google yuborilgan rasm va matndan o‘z mahsulotlari uchun foydalanadi. Google shartlariga ko‘ra ilova 18 yoshdan kattalar uchun bo‘lishi, Yevropa Ittifoqi, Buyuk Britaniya va Shveytsariya foydalanuvchilariga esa faqat pullik tarif berilishi kerak.
   - Pullik Claude’ga o‘tish: `ANTHROPIC_API_KEY` ni yozing va `AI_PROVIDER=claude` qiling. Foydalanuvchilardan rozilik qayta so‘raladi.
5. **3D rasm (ixtiyoriy, tekin).** [Cloudflare](https://dash.cloudflare.com) da Workers AI > Use REST API bo‘limidan hisob ID si va tokenni oling: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`. Tekin limit kuniga 10 000 neuron, bu butun ilova uchun taxminan 50–80 ta rasm. Hisob Free tarifda qolsa, limitdan keyin pul yechilmaydi.
6. **Email kodi (ixtiyoriy).** Brevo’dan `BREVO_API_KEY` va tasdiqlangan `MAIL_FROM`. Bo‘lmasa email bilan ro‘yxatdan o‘tish kodsiz ishlaydi, parolni tiklash esa o‘chiq turadi.

## Telefon ilovasi

1. [expo.dev](https://expo.dev) da hisob oching, `npx eas-cli login` va `npx eas-cli init` bering. Chiqqan loyiha ID sini saqlang.
2. Expo loyihasining Environment variables bo‘limida, `production` muhitiga: `EAS_PROJECT_ID` va `EXPO_PUBLIC_API_URL` (server manzili).
3. GitHub repozitoriysida Settings > Secrets and variables > Actions: secret `EXPO_TOKEN`; variables `EAS_PROJECT_ID` va `API_URL` (server manzili).
4. O‘rnatiladigan Android fayl (APK): `EAS_PROJECT_ID=… npx eas-cli build -p android --profile apk`. Telefonga bir marta o‘rnatiladi.

## `main` ga push qilinganda

- GitHub tekshiruvlarni o‘tkazadi. O‘tsa, Render server va brauzer nusxasini yangilaydi.
- Expo o‘rnatilgan ilovaga yangilanish yuboradi. U ilova keyingi safar ochilganda yuklanadi va undan keyingi ochilishda ko‘rinadi.
- Yangi telefon imkoniyati (native kutubxona, ruxsat, ikonka) qo‘shilsa, `app.json` dagi `version` ni oshirib, APK ni qayta yig‘ish kerak.

## Kompyuterda ishlatish

`.env.example` dan `.env` yarating va to‘ldiring, keyin:

```
npm install
npm run build:web && npm run server   # http://localhost:3000
npx expo start                        # telefonda Expo Go bilan
```

Testlar: `TEST_DATABASE_URL=postgres://… npm test`. Tashqi xizmatlar o‘rniga soxta server ishlatiladi.
