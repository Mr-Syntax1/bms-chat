<!-- مستندات BMS Chat -->
<p align="center">
  <a href="./README.md">English</a> · <a href="./READMEFA.md">فارسی</a>
</p>

<p align="center">
  <img src="docs/assets/bms-hero-fa.svg" alt="BMS Chat — گفت‌وگو، تماس و بازی در یک فضای زنده">
</p>

<h1 align="center">BMS Chat</h1>

<p align="center">
  <strong>پیام‌رسانی بلادرنگ با اولویت فارسی؛ اتاق‌ها، پیام‌های خصوصی، تماس WebRTC، ارسال مستقیم فایل و یک کمپ سه‌بعدی دنج.</strong>
</p>

<p align="center">
  <a href="https://bms-chat.borhan13.workers.dev"><img alt="دموی زنده روی Cloudflare Workers" src="https://img.shields.io/badge/LIVE_DEMO-CLOUDFLARE_WORKERS-0A0C18?style=for-the-badge&logo=cloudflare&logoColor=F5F7FF"></a>
  <a href="#9-راهنمای-نصب"><img alt="شروع سریع" src="https://img.shields.io/badge/QUICK_START-6366F1?style=for-the-badge"></a>
  <a href="#17-مستندات-api"><img alt="مستندات API" src="https://img.shields.io/badge/API_REFERENCE-8B5CF6?style=for-the-badge"></a>
  <a href="./README.md"><img alt="خواندن نسخهٔ انگلیسی" src="https://img.shields.io/badge/READ_IN_ENGLISH-D946EF?style=for-the-badge"></a>
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/REACT_19-20232A?style=flat-square&logo=react&logoColor=61DAFB">
  <img alt="Node.js" src="https://img.shields.io/badge/NODE.JS-339933?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/EXPRESS_4-000000?style=flat-square&logo=express&logoColor=white">
  <img alt="MongoDB" src="https://img.shields.io/badge/MONGODB-47A248?style=flat-square&logo=mongodb&logoColor=white">
  <img alt="Ably" src="https://img.shields.io/badge/ABLY-FF5416?style=flat-square&logoColor=white">
  <img alt="WebRTC" src="https://img.shields.io/badge/WEBRTC-333333?style=flat-square&logoColor=white">
  <img alt="LiveKit" src="https://img.shields.io/badge/LIVEKIT-1FD5B9?style=flat-square&logoColor=white">
  <img alt="Three.js" src="https://img.shields.io/badge/THREE.JS-000000?style=flat-square&logo=threedotjs&logoColor=white">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-5A0FC8?style=flat-square&logo=pwa&logoColor=white">
</p>

<p align="center">
  <sub>مستندات فارسی · React 19 · Express 4 · MongoDB · Ably · WebRTC · صدای اختیاری LiveKit · PWA قابل نصب</sub>
</p>

<p align="center">
  <img src="docs/assets/bms-divider.svg" alt="">
</p>

<details open>
<summary><strong>فهرست مطالب / ۲۶ فصل</strong></summary>

<table>
<tr>
<td width="50%" valign="top" align="right">

<a href="#1-معرفی-پروژه">۰۱. معرفی پروژه</a><br>
<a href="#2-قابلیتهای-اصلی">۰۲. قابلیت‌های اصلی</a><br>
<a href="#3-تصاویر-و-پیشنمایش">۰۳. تصاویر و پیش‌نمایش</a><br>
<a href="#4-نمای-کلی-معماری">۰۴. نمای کلی معماری</a><br>
<a href="#5-پشتهٔ-فناوری">۰۵. پشتهٔ فناوری</a><br>
<a href="#6-ساختار-پروژه">۰۶. ساختار پروژه</a><br>
<a href="#7-نیازمندیهای-سیستم">۰۷. نیازمندی‌های سیستم</a><br>
<a href="#8-پیشنیازها">۰۸. پیش‌نیازها</a><br>
<a href="#9-راهنمای-نصب">۰۹. راهنمای نصب</a><br>
<a href="#10-پیکربندی-متغیرهای-محیطی">۱۰. پیکربندی متغیرهای محیطی</a><br>
<a href="#11-راهاندازی-فرانتاند">۱۱. راه‌اندازی فرانت‌اند</a><br>
<a href="#12-راهاندازی-بکاند">۱۲. راه‌اندازی بک‌اند</a><br>
<a href="#13-راهاندازی-دیتابیس">۱۳. راه‌اندازی دیتابیس</a>

</td>
<td width="50%" valign="top" align="right">

<a href="#14-اجرای-محلی">۱۴. اجرای محلی</a><br>
<a href="#15-ساخت-نسخهٔ-production">۱۵. ساخت نسخهٔ Production</a><br>
<a href="#16-راهنمای-استقرار">۱۶. راهنمای استقرار</a><br>
<a href="#17-مستندات-api">۱۷. مستندات API</a><br>
<a href="#18-معماری-ارتباط-بلادرنگ">۱۸. معماری ارتباط بلادرنگ</a><br>
<a href="#19-احراز-هویت-و-امنیت">۱۹. احراز هویت و امنیت</a><br>
<a href="#20-معماری-webrtc">۲۰. معماری WebRTC</a><br>
<a href="#21-معماری-ماژول-بازی">۲۱. معماری ماژول بازی</a><br>
<a href="#22-پشتیبانی-pwa">۲۲. پشتیبانی PWA</a><br>
<a href="#23-سرویسها-و-یکپارچهسازیهای-خارجی">۲۳. سرویس‌ها و یکپارچه‌سازی‌های خارجی</a><br>
<a href="#24-عیبیابی">۲۴. عیب‌یابی</a><br>
<a href="#25-مشارکت">۲۵. مشارکت</a><br>
<a href="#26-مجوز">۲۶. مجوز</a>

</td>
</tr>
</table>

</details>

## 1. معرفی پروژه

مخزن شامل دو پروژهٔ مستقل npm در `frontend/` و `backend/` است. مرورگر برای عملیات پایدار از HTTP REST و برای تحویل بلادرنگ و سیگنالینگ از کانال‌های Ably استفاده می‌کند. Express کاربران، اتاق‌ها، پیام‌ها و داده‌های مرتبط را در MongoDB ذخیره می‌کند. مرورگرها تماس را مستقیماً با WebRTC مذاکره می‌کنند؛ LiveKit مسیر صوتی جداگانه و اختیاری برای بازی سه‌بعدی است.

> [!NOTE]
> پیاده‌سازی فعال از **Socket.IO** استفاده نمی‌کند. توضیحات معماری Socket.IO و دستورهای قدیمی مستندات قبلی با کد فعلی هم‌خوان نبودند. همچنین فایل مجوزی در ریشهٔ مخزن وجود ندارد؛ بخش [مجوز](#26-مجوز) را ببینید.

تجربهٔ محصول با اولویت فارسی و RTL طراحی شده است، اما لایهٔ فنی آن وابسته به زبان نیست: فرانت‌اند، API، لایهٔ بلادرنگ و ماژول بازی همگی سرویس‌های مدرن JavaScript هستند.

## 2. قابلیت‌های اصلی

<table>
<tr>
<td width="50%" valign="top" align="right">
  <img src="docs/assets/icon-realtime.svg" width="54" alt="آیکون پیام‌رسانی بلادرنگ">
  <br>
  <strong>اتاق‌ها و DM بلادرنگ</strong><br>
  <sub>اتاق‌های عمومی و خصوصی، لینک دعوت، مدیریت اعضا و اتاق‌های پیام مستقیم با نام قطعی.</sub>
</td>
<td width="50%" valign="top" align="right">
  <img src="docs/assets/icon-presence.svg" width="54" alt="آیکون حضور و تایپ">
  <br>
  <strong>حضور، تایپ و وضعیت خواندن</strong><br>
  <sub>پیام‌های پایدار هنگام ورود به اتاق، Presence و تایپ زنده، ویرایش/حذف، واکنش‌ها و رکوردهای اعلان خوانده‌نشده.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top" align="right">
  <img src="docs/assets/icon-calls.svg" width="54" alt="آیکون تماس صوتی، تصویری و اشتراک صفحه">
  <br>
  <strong>صدا، تصویر و اشتراک صفحه</strong><br>
  <sub>تماس ۱:۱ و گروهی با WebRTC مرورگر؛ اشتراک صفحه برای تماس ۱:۱ پیاده‌سازی شده است.</sub>
</td>
<td width="50%" valign="top" align="right">
  <img src="docs/assets/icon-files.svg" width="54" alt="آیکون ارسال مستقیم فایل">
  <br>
  <strong>ارسال مستقیم فایل</strong><br>
  <sub>URLهای کوتاه‌عمر و امضاشدهٔ PUT اجازه می‌دهند مرورگر مستقیماً در Object Storage سازگار با S3 آپلود کند.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top" align="right">
  <img src="docs/assets/icon-push.svg" width="54" alt="آیکون اعلان‌ها">
  <br>
  <strong>اعلان‌هایی که می‌رسند</strong><br>
  <sub>اعلان‌های پایدار خوانده‌نشده در برنامه و Web Push اختیاری مرورگر با VAPID.</sub>
</td>
<td width="50%" valign="top" align="right">
  <img src="docs/assets/icon-game.svg" width="54" alt="آیکون بازی سه‌بعدی کمپ">
  <br>
  <strong>کمپ دنج جنگل</strong><br>
  <sub>کمپ Three.js با بارگذاری تنبل، همگام‌سازی بازیکنان، مأموریت‌ها، ماهیگیری، آشپزی، ذخیرهٔ چیدمان و صدای مکانی اختیاری LiveKit.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top" align="right">
  <img src="docs/assets/icon-pwa.svg" width="54" alt="آیکون PWA قابل نصب">
  <br>
  <strong>PWA قابل نصب</strong><br>
  <sub>manifest، Service Worker مبتنی بر Workbox، ثبت به‌روزرسانی خودکار و صفحهٔ آفلاین.</sub>
</td>
<td width="50%" valign="top" align="right">
  <img src="docs/assets/icon-auth.svg" width="54" alt="آیکون احراز هویت JWT">
  <br>
  <strong>نشست‌های JWT و حساب کاربری</strong><br>
  <sub>ثبت‌نام، ورود، پروفایل، تنظیمات، تغییر رمز و عملیات حساب با bcrypt و JWT.</sub>
</td>
</tr>
</table>

<p align="center">
  <sub>هر کارت بالا به پیاده‌سازی تأییدشده در فرانت‌اند یا بک‌اند متصل است. وابستگی، کلاینت یا سرور فعال Socket.IO وجود ندارد.</sub>
</p>

## 3. تصاویر و پیش‌نمایش

> [!NOTE]
> هیچ اسکرین‌شات واقعی از برنامه در این مخزن ثبت نشده است. قاب زیر یک placeholder صریح است و تصویر ساختگی محصول نیست. بنر پهن، اثر هنری واقعی و از پیش موجود خود برنامه است.

<p align="center">
  <img src="frontend/public/NeonPurpleBMSCosmicWelcomeBanner.webp" alt="اثر هنری رسمی خوش‌آمدگویی BMS Chat از دارایی‌های عمومی برنامه">
</p>

<p align="center">
  <sub>اثر هنری رسمی از <code>frontend/public</code> — یک دارایی برند است، نه اسکرین‌شات محصول.</sub>
</p>

<p align="center">
  <img src="docs/assets/preview-placeholder-fa.svg" alt="فضای رزروشده برای اسکرین‌شات‌های واقعی BMS Chat">
</p>

<p align="center">
  <sub>پیشنهاد ثبت: چت اتاق، پیام خصوصی، تماس فعال و کمپ سه‌بعدی. پس از گرفتن تصاویر واقعی، placeholder را جایگزین کنید.</sub>
</p>

## 4. نمای کلی معماری

<p align="center">
  <a href="docs/assets/bms-architecture.svg"><img src="docs/assets/bms-architecture.svg" alt="نقشهٔ معماری تأییدشدهٔ BMS Chat"></a>
</p>

برچسب‌های نقشهٔ معماری برای حفظ دقت فنی به انگلیسی نگه داشته شده‌اند. نمودارهای زیر همان مسیرهای واقعی را با متن فارسی/فنی نشان می‌دهند.

بک‌اند Production می‌تواند `frontend/dist` را به‌صورت برنامهٔ تک‌صفحه‌ای سرو کند. تنظیمات جداگانه‌ای نیز برای rewriteهای Vercel و پراکسی Cloudflare Worker در مخزن وجود دارد. پیکربندی Docker یا Compose وجود ندارد.

```mermaid
flowchart LR
  B[مرورگر: React + Vite + PWA]
  API[Express REST API]
  DB[(MongoDB / Mongoose)]
  Ably[Ably Pub/Sub]
  Obj[(ذخیره‌سازی سازگار با S3)]
  Peers[مرورگرهای همتا: WebRTC]
  LK[سرور / ابر LiveKit]
  TURN[سرویس‌های اعتبارنامه TURN]
  Push[سرویس‌های Push مرورگر]

  B -->|HTTP: احراز هویت، اتاق، پیام، تماس، Push| API
  API --> DB
  B <-->|کانال‌ها و حضور Ably| Ably
  API <-->|توکن و انتشار رویداد| Ably
  B -->|درخواست URL امضا؛ PUT مستقیم| Obj
  API -->|URL آپلود امضاشده| B
  B <-->|صوت/تصویر و کانال دادهٔ بازی| Peers
  B -->|درخواست پیکربندی ICE| API
  API --> TURN
  B -->|درخواست توکن صدای بازی| API
  API --> LK
  B <-->|رسانه/دادهٔ صوت LiveKit| LK
  API -->|Web Push| Push
```

### ارتباط فرانت‌اند و بک‌اند

```mermaid
sequenceDiagram
  participant UI as رابط React
  participant API as Express API
  participant DB as MongoDB
  participant RT as Ably
  participant Store as ذخیره‌سازی فایل
  UI->>API: درخواست REST (کوکی و/یا Bearer JWT)
  API->>DB: خواندن/نوشتن دادهٔ پایدار
  DB-->>API: نتیجه
  API-->>UI: پاسخ JSON
  UI->>RT: اتصال با اعتبارنامهٔ Ably صادرشده از سرور
  API->>RT: انتشار رویداد پیام ذخیره‌شده
  RT-->>UI: رویداد بلادرنگ پیام، حضور یا اعلان
  UI->>API: درخواست URL آپلود
  API-->>UI: URL امضاشدهٔ PUT
  UI->>Store: انتقال مستقیم بایت‌های فایل
```

## 5. پشتهٔ فناوری

<table>
<tr>
<td width="22%" valign="top" align="right"><strong>رابط کاربری</strong></td>
<td valign="top" align="right">
  <img alt="React 19" src="https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB">
  <img alt="React Router 7" src="https://img.shields.io/badge/React_Router_7-CA4245?style=flat-square&logo=reactrouter&logoColor=white">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite_8-646CFF?style=flat-square&logo=vite&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white">
  <img alt="Zustand" src="https://img.shields.io/badge/Zustand-2D2D2D?style=flat-square">
</td>
</tr>
<tr>
<td valign="top" align="right"><strong>API و داده</strong></td>
<td valign="top" align="right">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js_ESM-339933?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="Express 4" src="https://img.shields.io/badge/Express_4-000000?style=flat-square&logo=express&logoColor=white">
  <img alt="Mongoose 9" src="https://img.shields.io/badge/Mongoose_9-880000?style=flat-square">
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white">
  <img alt="JWT" src="https://img.shields.io/badge/JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white">
  <img alt="bcrypt" src="https://img.shields.io/badge/bcryptjs-5A4FCF?style=flat-square">
</td>
</tr>
<tr>
<td valign="top" align="right"><strong>بلادرنگ و رسانه</strong></td>
<td valign="top" align="right">
  <img alt="Ably" src="https://img.shields.io/badge/Ably_Pub/Sub-FF5416?style=flat-square">
  <img alt="WebRTC" src="https://img.shields.io/badge/WebRTC-333333?style=flat-square">
  <img alt="LiveKit" src="https://img.shields.io/badge/LiveKit-1FD5B9?style=flat-square">
  <img alt="Web Push" src="https://img.shields.io/badge/Web_Push-4A148C?style=flat-square">
  <img alt="VAPID" src="https://img.shields.io/badge/VAPID-6D28D9?style=flat-square">
</td>
</tr>
<tr>
<td valign="top" align="right"><strong>ذخیره‌سازی</strong></td>
<td valign="top" align="right">
  <img alt="AWS SDK v3" src="https://img.shields.io/badge/AWS_SDK_v3-FF9900?style=flat-square&logo=amazonaws&logoColor=white">
  <img alt="Presigned PUT" src="https://img.shields.io/badge/S3_Presigned_PUT-569A31?style=flat-square&logo=amazons3&logoColor=white">
</td>
</tr>
<tr>
<td valign="top" align="right"><strong>سه‌بعدی / بازی</strong></td>
<td valign="top" align="right">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white">
  <img alt="React Three Fiber" src="https://img.shields.io/badge/React_Three_Fiber-000000?style=flat-square&logo=react&logoColor=61DAFB">
  <img alt="Drei" src="https://img.shields.io/badge/Drei-000000?style=flat-square">
  <img alt="Postprocessing" src="https://img.shields.io/badge/Postprocessing-24243E?style=flat-square">
</td>
</tr>
<tr>
<td valign="top" align="right"><strong>Build و PWA</strong></td>
<td valign="top" align="right">
  <img alt="vite-plugin-pwa" src="https://img.shields.io/badge/vite--plugin--pwa-5A0FC8?style=flat-square&logo=pwa&logoColor=white">
  <img alt="Workbox" src="https://img.shields.io/badge/Workbox-FF6D00?style=flat-square">
  <img alt="ESLint" src="https://img.shields.io/badge/ESLint-4B32C3?style=flat-square&logo=eslint&logoColor=white">
  <img alt="nodemon" src="https://img.shields.io/badge/nodemon-76D04B?style=flat-square&logo=nodemon&logoColor=white">
</td>
</tr>
</table>

`@upstash/blob` در فهرست وابستگی‌های بک‌اند است، اما در Runtime بررسی‌شده استفاده نمی‌شود. وابستگی/سرور/کلاینت فعال Socket.IO وجود ندارد. فرانت‌اند برای رفتارهای تأییدشده از `react-hook-form`، `yup`، `sileo` و `emoji-picker-react` نیز استفاده می‌کند.

## 6. ساختار پروژه

```text
.
├── README.md
├── READMEFA.md
├── docs/
│   └── assets/                 # custom SVG documentation artwork
├── frontend/
│   ├── .env.example            # may be excluded locally by the package ignore rules
│   ├── package.json
│   ├── vite.config.js
│   ├── public/                 # PWA assets, service worker, 3D and audio assets
│   └── src/
│       ├── App.jsx             # route and session lifecycle
│       ├── components/         # authentication, chat, call and notification UI
│       ├── hooks/              # chat and WebRTC hooks
│       ├── lib/                # API/realtime, push and ICE helpers
│       ├── pages/              # profile, settings, invite and offline pages
│       ├── stores/             # notification state
│       └── game/               # 3D campsite and game networking
├── backend/
│   ├── .env.example            # may be excluded locally by the package ignore rules
│   ├── package.json
│   └── src/
│       ├── server.js           # middleware, routes, startup and SPA serving
│       ├── config/             # MongoDB, Ably and object storage clients
│       ├── middleware/         # rate limits
│       ├── models/             # Mongoose schemas
│       ├── routes/             # auth and /api endpoints
│       ├── services/           # push and room helpers
│       └── utils/              # JWT, CORS, migration and shared helpers
├── worker/                     # Cloudflare Worker API proxy
└── wrangler.jsonc
```

> [!IMPORTANT]
> هر دو فایل `.gitignore` پکیج‌ها در وضعیت فعلی فایل‌های محیطی را نادیده می‌گیرند (`backend/.env*` و `frontend/.env.*`). اگر مخزن منتشرشده را Clone کردید و فایل‌های `.env.example` را ندیدید، فایل‌های محیطی محلی را از جدول‌های [بخش ۱۰](#10-پیکربندی-متغیرهای-محیطی) بسازید؛ اطلاعات واقعی را commit نکنید. دارایی‌های مستندات فقط منبع طراحی برای GitHub هستند و توسط برنامه بارگذاری نمی‌شوند.

## 7. نیازمندی‌های سیستم

- Node.js نسخهٔ **20.19+ یا 22.12+** (الزام Vite 8) و npm.
- یک نمونهٔ MongoDB محلی یا میزبانی‌شده.
- دسترسی شبکه به Ably برای قابلیت‌های بلادرنگ.
- مرورگر جدید سازگار با WebRTC. برای کوکی امن، دسترسی دوربین/میکروفون و APIهای Push در استقرار HTTPS لازم است.

## 8. پیش‌نیازها

برای چت محلی پایه، MongoDB، یک `JWT_SECRET` خصوصی و کلید API سرویس Ably را پیکربندی کنید. آپلود فایل به Object Storage نیاز دارد. اعتبارنامه‌های LiveKit و VAPID و TURN مبتنی بر Hugging Face، یکپارچه‌سازی‌های اختیاری هستند. بخش [پیکربندی متغیرهای محیطی](#10-پیکربندی-متغیرهای-محیطی) را ببینید.

### لینک‌های تأییدشدهٔ رسمی

- MongoDB Atlas: [ثبت‌نام Atlas](https://www.mongodb.com/cloud/atlas/register)، [مستندات Connection String](https://www.mongodb.com/docs/manual/reference/connection-string/).
- Ably: [مستندات رسمی احراز هویت توکنی](https://ably.com/docs/auth/token). نشانی داشبورد/ثبت‌نام: [Registration / Dashboard URL — To be added].
- LiveKit: [داشبورد LiveKit Cloud](https://cloud.livekit.io/)، [مستندات توکن و مجوزها](https://docs.livekit.io/frontends/reference/tokens-grants/).
- Hugging Face: [تنظیمات Access Token](https://huggingface.co/settings/tokens).
- endpointهای FastRTC برای اعتبارنامهٔ TURN در `backend/src/routes/turnCredentials.js` تعریف شده‌اند و با `HF_TOKEN` به‌صورت سمت سرور فراخوانی می‌شوند؛ لینک ثبت‌نام عمومی نیستند.
- Web Push: [مستندات web-push و تولید کلید VAPID](https://github.com/web-push-libs/web-push#command-line).
- رفتار متغیرهای Vite: [متغیرهای محیطی و modeها](https://vite.dev/guide/env-and-mode).
- مراجع استقرار: [ثبت‌نام Vercel](https://vercel.com/signup) و [مستندات آن](https://vercel.com/docs)، [داشبورد Cloudflare Workers](https://dash.cloudflare.com/?to=/:account/workers-and-pages/templates) و [مستندات آن](https://developers.cloudflare.com/workers/).

## 9. راهنمای نصب

هر پروژه را از پوشهٔ خودش اجرا کنید. در Windows PowerShell، macOS و Linux دستورهای `cd` و npm یکسان هستند (برای بک‌اند و فرانت‌اند دو ترمینال باز کنید):

```bash
git clone <repository-url>
cd <repository-directory>
cd backend
npm ci
```

سپس با کپی `backend/.env.example`، فایل `backend/.env` را بسازید و اعتبارنامه‌های لازم را وارد کنید. در ترمینال دوم:

```bash
cd <repository-directory>/frontend
npm ci
```

در صورت نیاز به تغییر پیش‌فرض‌ها، `frontend/.env` را از `frontend/.env.example` بسازید. فایل‌های محیطی تنظیمات محلی هستند؛ فایل `.env` دارای مقادیر واقعی را commit نکنید.

## 10. پیکربندی متغیرهای محیطی

قالب‌ها را کپی کنید و فایل‌های محلی موجود را بازنویسی نکنید:

```text
backend/.env.example  -> backend/.env
frontend/.env.example -> frontend/.env
```

قالب‌ها همهٔ متغیرهای Runtime تأییدشده در کد فرانت‌اند و بک‌اند را دارند. مقادیر `VITE_` در کد تحویلی به مرورگر کامپایل می‌شوند و عمومی هستند. هرگز کلید خصوصی، اطلاعات دیتابیس، راز JWT، کلید API ابری Ably یا کلید خصوصی VAPID را در متغیرهای فرانت‌اند قرار ندهید. متغیرهایی که فقط Cloudflare Worker جداگانه استفاده می‌کند، تنظیم استقرار (`BACKEND_ORIGIN` در `wrangler.jsonc`) است و جزو تنظیمات `.env` فرانت‌اند/بک‌اند نیست. `import.meta.env.DEV` پرچم modeای است که Vite فراهم می‌کند و متغیر قابل تنظیم توسط توسعه‌دهنده نیست.

### متغیرهای بک‌اند

| متغیر | الزام | هدف و روش تنظیم |
|---|---|---|
| `MONGODB_URI` | الزامی | رشتهٔ اتصال MongoDB. از `mongodb://127.0.0.1:27017/bms-chat` محلی استفاده کنید یا در Atlas یک deployment بسازید و رشتهٔ اتصال Node.js را بردارید. |
| `JWT_SECRET` | الزامی | کلید خصوصی امضا/اعتبارسنجی JWT برنامه. مقدار یکتا و تصادفی با آنتروپی بالا بسازید؛ از نمونه استفاده نکنید. |
| `PORT` | اختیاری (پیش‌فرض `3000`) | پورت گوش‌دادن Express. |
| `CORS_ORIGIN` | اختیاری | originهای اضافی مجاز مرورگر، جداشده با کاما؛ بر `CORS_ORIGINS` و `FRONTEND_URL` اولویت دارد. |
| `CORS_ORIGINS` | اختیاری | فهرست جایگزین originهای اضافی، جداشده با کاما. |
| `FRONTEND_URL` | اختیاری | آخرین متغیر جایگزین برای تنظیم origin. originهای پیش‌فرض همچنان مجازند. |
| `ABLY_API_KEY` | برای عملکرد بلادرنگ برنامه الزامی | کلید API سمت سرور Ably برای صدور توکن، انتشار و بررسی حضور. یک برنامه/کلید Ably بسازید؛ توضیح لینک ثبت‌نام در بالا. هرگز به مرورگر ندهید. |
| `S3_BUCKET_NAME` | برای آپلود فایل الزامی | نام Bucket/Container در سرویس سازگار با S3. |
| `S3_ACCESS_KEY` | برای آپلود فایل الزامی | کلید دسترسی Object Storage؛ از ارائه‌دهنده دریافت کنید. |
| `S3_SECRET_KEY` | برای آپلود فایل الزامی | راز ذخیره‌سازی؛ از ارائه‌دهنده دریافت و خصوصی نگه دارید. |
| `S3_ENDPOINT` | برای آپلود فایل الزامی | Endpoint سازگار با S3، مانند URL ارائه‌دهنده. CORS و دسترسی URL عمومی را جداگانه تنظیم کنید. نشانی داشبورد ارائه‌دهنده: [Registration / Dashboard URL — To be added]. |
| `S3_REGION` | برای آپلود فایل الزامی | Region مورد قبول سرویس S3 انتخاب‌شده. |
| `VAPID_PUBLIC_KEY` | اختیاری؛ همراه کلید خصوصی Web Push را فعال می‌کند | با ابزار خط فرمان `web-push` تولید کنید. همین کلید عمومی را در `VITE_VAPID_PUBLIC_KEY` فرانت‌اند هم قرار دهید. |
| `VAPID_PRIVATE_KEY` | اختیاری؛ جفت کلید عمومی | کلید امضای خصوصی VAPID که همراه کلید عمومی تولید می‌شود. فقط در بک‌اند. |
| `VAPID_SUBJECT` | اختیاری | URI تماس VAPID (`mailto:` یا HTTPS)؛ پیش‌فرض `mailto:admin@example.com` است. در Production از نشانی تماس واقعی استفاده کنید. |
| `LIVEKIT_API_KEY` | اختیاری؛ برای صدای بازی همراه secret لازم است | کلید API از پروژهٔ LiveKit. |
| `LIVEKIT_API_SECRET` | اختیاری؛ برای صدای بازی همراه key لازم است | Secret پروژهٔ LiveKit؛ فقط بک‌اند. |
| `LIVEKIT_URL` | برای برنامه اختیاری؛ برای اتصال صوتی مرورگر لازم است | URL وب‌سوکت LiveKit (معمولاً `wss://...`) از پروژه. |
| `HF_TOKEN` | اختیاری | Access Token سرویس Hugging Face برای درخواست اعتبارنامهٔ FastRTC TURN توسط بک‌اند. بدون آن یا هنگام خطای سرویس بالادستی، API فقط Google STUN برمی‌گرداند. |

### متغیرهای فرانت‌اند

| متغیر | الزام | هدف و روش تنظیم |
|---|---|---|
| `VITE_API_URL` | در توسعه محلی اختیاری (پیش‌فرض `http://localhost:3000`)؛ برای بک‌اند جداگانه تنظیم شود | نشانی پایهٔ مطلق Express برای کلاینت‌های API فرانت‌اند. پیش از Build تنظیم کنید. |
| `VITE_VAPID_PUBLIC_KEY` | اختیاری؛ برای اشتراک مرورگر در Push لازم است | بخش عمومی همان جفت کلید VAPID بک‌اند. عمومی‌بودن آن عمدی است؛ بخش خصوصی را هرگز در متغیر Vite قرار ندهید. |

تنظیم محلی `VITE_SOCKET_URL` توسط کد فعلی فرانت‌اند استفاده نمی‌شود و عمداً در قالب نیست. Vite متغیرهای دارای پیشوند را در کد کلاینت قابل دسترسی می‌کند؛ [مستندات محیطی Vite](https://vite.dev/guide/env-and-mode) را ببینید.

### ساخت اعتبارنامه‌های سرویس‌های خارجی

1. **MongoDB:** در [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) حساب/Deployment بسازید، کاربر دیتابیس و دسترسی شبکهٔ بک‌اند را تنظیم کنید و رشتهٔ اتصال Node.js را از روند اتصال Deployment در `MONGODB_URI` بگذارید. برای توسعهٔ کاملاً محلی، MongoDB را محلی اجرا کنید. دسترسی و محدودیت‌های Free Tier متغیر است؛ [قیمت‌گذاری فعلی](https://www.mongodb.com/pricing) را بررسی کنید.
2. **Ably:** یک برنامهٔ Ably بسازید، API key را از داشبورد کپی و در `ABLY_API_KEY` قرار دهید. برنامه از طریق API خود اعتبارنامهٔ کوتاه‌عمر می‌گیرد. نشانی داشبورد Ably: [Registration / Dashboard URL — To be added]. کلید API را به کد مرورگر/Vite ندهید. دربارهٔ سهمیهٔ رایگان ادعایی نمی‌شود؛ جزئیات طرح جاری ارائه‌دهنده را بررسی کنید.
3. **ذخیره‌سازی سازگار با S3:** ارائه‌دهنده‌ای با API سازگار S3 انتخاب کنید، Bucket و اعتبارنامهٔ حداقل‌دسترسی بسازید و Endpoint، Region، Bucket و کلیدها را به پنج متغیر `S3_*` نگاشت کنید. CORS باکت را برای `PUT` مرورگر از origin فرانت‌اند تنظیم کنید و دسترسی URL عمومی را مطابق طراحی ذخیره‌سازی فراهم کنید. مخزن لینک ثبت‌نام/داشبورد ارائه‌دهنده را مشخص نمی‌کند؛ از [Registration / Dashboard URL — To be added] استفاده کنید.
4. **LiveKit (صدای بازی اختیاری):** در [LiveKit Cloud](https://cloud.livekit.io/) پروژه بسازید، API key و secret را در `LIVEKIT_API_KEY` و `LIVEKIT_API_SECRET` بگذارید و WebSocket URL را در `LIVEKIT_URL` تنظیم کنید. نبودن کلیدها صدور توکن را غیرفعال می‌کند؛ بازی بدون صدای LiveKit هم قابل اجراست. [قیمت‌گذاری جاری](https://livekit.com/pricing) را ببینید؛ سهمیه‌ای فرض نشده است.
5. **Web Push (اختیاری):** با `npx web-push generate-vapid-keys --json` یک جفت VAPID به‌صورت محلی تولید کنید؛ مقادیر عمومی/خصوصی را در متغیرهای بک‌اند بگذارید و فقط کلید عمومی را در `VITE_VAPID_PUBLIC_KEY` قرار دهید. برای `VAPID_SUBJECT` از نشانی تماس واقعی `mailto:` یا HTTPS استفاده کنید. این روند به حساب جداگانه‌ای متعلق به BMS نیاز ندارد. Web Push به اجازهٔ مرورگر، Service Worker فعال و origin امن در استقرار نیاز دارد (مرورگرها localhost را در توسعه محیط امن محسوب می‌کنند).
6. **اعتبارنامهٔ TURN (بهبود اختیاری):** `HF_TOKEN` یک Hugging Face access token است که در [تنظیمات Token](https://huggingface.co/settings/tokens) ساخته می‌شود. بک‌اند از endpointهای FastRTC تعریف‌شده در سورس برای اعتبارنامهٔ موقت استفاده می‌کند. بدون آن فقط Google STUN برمی‌گردد. این مخزن دسترس‌پذیری/سهمیهٔ endpointهای خارجی را تضمین نمی‌کند.

یکپارچه‌سازی ارسال ایمیل یا پیکربندی ایمیل وجود ندارد. Endpoint مربوط به S3 در تنظیمات استقرار برای تعیین نشانی ثبت‌نام ارائه‌دهنده کافی نیست؛ سرویس S3-compatible خود را انتخاب و پیکربندی کنید.

## 11. راه‌اندازی فرانت‌اند

```bash
cd frontend
npm ci
npm run dev
```

Vite روی `http://localhost:5001` اجرا می‌شود و مسیرهای `/auth`، `/upload` و `/api` را به `VITE_API_URL` (پیش‌فرض `http://localhost:3000`) پراکسی می‌کند. بسیاری از helperهای API از URL مطلق `VITE_API_URL` استفاده می‌کنند؛ بنابراین هنگام میزبانی جداگانهٔ فرانت‌اند و بک‌اند آن را درست تنظیم کنید. دستور `npm run lint`، ESLint را اجرا می‌کند؛ اسکریپت تست فرانت‌اند وجود ندارد.

## 12. راه‌اندازی بک‌اند

```bash
cd backend
npm ci
npm run dev
```

بک‌اند پیش از گوش‌دادن به MongoDB وصل می‌شود، تلاش می‌کند مهاجرت قدیمی اعضای اتاق را اجرا کند (خطای آن مانع شروع نیست) و روی `0.0.0.0:<PORT>` گوش می‌دهد (پیش‌فرض `3000`). دستور `npm start` همان سرور را بدون nodemon اجرا می‌کند. اسکریپت تست بک‌اند placeholder است و با خطا خارج می‌شود.

## 13. راه‌اندازی دیتابیس

MongoDB الزامی است. از MongoDB محلی یا Atlas استفاده و `MONGODB_URI` را تنظیم کنید. مدل‌های Mongoose از collectionهای `User`، `Room`، `Message`، `Notification`، `PushSubscription`، `GroupCall` و `CampPlacement` استفاده/ایجاد می‌کنند. هنگام شروع، مهاجرت اعضای قدیمی اتاق اجرا می‌شود.

```mermaid
erDiagram
  USER ||--o{ ROOM_MEMBER : joins
  USER ||--o{ MESSAGE : sends
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ PUSH_SUBSCRIPTION : registers
  USER ||--o{ GROUP_CALL_PARTICIPANT : participates
  USER ||--o{ CAMP_PLACEMENT : updates
  ROOM ||--o{ ROOM_MEMBER : contains
  ROOM_NAME ||--o{ MESSAGE : identifies
  ROOM_NAME ||--o{ GROUP_CALL : identifies
  ROOM_KEY ||--o| CAMP_PLACEMENT : identifies
```

`ROOM_MEMBER`، `GROUP_CALL_PARTICIPANT`، `ROOM_NAME` و `ROOM_KEY` در نمودار به داده‌های توکار، ارجاع‌ها یا کلیدهای رشته‌ای اشاره دارند و مدل مستقل Mongoose نیستند. پیام‌ها و تماس‌ها اتاق را با رشته مشخص می‌کنند، نه ارجاع به سند `Room`. این موارد قید رابطه‌ای آبشاری نیستند.

## 14. اجرای محلی

1. MongoDB محلی را اجرا کنید یا URI مربوط به Atlas را آماده کنید.
2. `backend/.env.example` را به `backend/.env` کپی کنید؛ `MONGODB_URI`، یک `JWT_SECRET` یکتا و `ABLY_API_KEY` را برای عملکرد بلادرنگ تنظیم کنید. برای آزمایش آپلود، ذخیره‌سازی را نیز پیکربندی کنید.
3. در ترمینال بک‌اند، `cd backend && npm ci && npm run dev` را اجرا کنید.
4. در ترمینال دوم، `cd frontend && npm ci && npm run dev` را اجرا کنید.
5. `http://localhost:5001` را باز کنید.

فرانت‌اند در چند عملیات، مستقیماً URL مطلق بک‌اند را صدا می‌زند. اگر مسیر از Proxy عبور نمی‌کند، `VITE_API_URL=http://localhost:3000` را تنظیم کنید و origin فرانت‌اند را در CORS بک‌اند داشته باشید (فهرست پیش‌فرض `localhost:5001` را مجاز می‌کند). کوکی‌ها همیشه با `Secure` و `SameSite=None` تنظیم می‌شوند؛ رفتار مرورگر روی HTTP محلی ممکن است متفاوت باشد. توکن Bearer برگشتی نیز در API استفاده می‌شود.

در `frontend/` اسکریپت ترکیبی `npm start` وجود دارد، اما برای مشاهدهٔ بهتر لاگ‌ها دو ترمینال توصیه می‌شود. اسکریپت `start` ریشه فرمان‌هایی را فراخوانی می‌کند که در package ریشه تعریف نشده‌اند و دستور پشتیبانی‌شده‌ای نیست.

## 15. ساخت نسخهٔ Production

```bash
cd frontend
npm ci
npm run build
```

این دستور `frontend/dist` را می‌سازد. برای استفاده از Express به‌عنوان سرور یکپارچهٔ وب/API، ابتدا فرانت‌اند را بسازید و سپس بک‌اند را اجرا کنید:

```bash
cd backend
npm ci
npm start
```

سرور preview ویت روی پورت `5000` است (`npm run preview`) و ابزار پیش‌نمایش است، نه سرور Production. `npm run lint` را از `frontend/` اجرا کنید. مجموعه تست خودکار پیکربندی نشده است.

## 16. راهنمای استقرار

- Runtime سازگار با Node.js و Vite 8، دسترسی به MongoDB و محل امن برای تنظیمات/Secretها فراهم کنید.
- فرانت‌اند را با `VITE_API_URL` و `VITE_VAPID_PUBLIC_KEY` مختص استقرار Build کنید. مقادیر Vite در زمان Build در دسترس کلاینت قرار می‌گیرند.
- بک‌اند Express را با `MONGODB_URI`، `JWT_SECRET`، `ABLY_API_KEY` و اعتبارنامه‌های قابلیت‌های فعال مستقر کنید. `CORS_ORIGIN` را برای origin واقعی مرورگر تنظیم و HTTPS را فعال کنید.
- اگر Express، SPA را سرو می‌کند، `frontend/dist` را در مسیر نسبی مورد انتظار قرار دهید تا مسیر سرو SPA بک‌اند resolve شود.
- `frontend/vercel.json` مسیرهای API را به origin بک‌اند hard-coded بازنویسی می‌کند. `wrangler.jsonc` assetهای Build‌شده را سرو و `BACKEND_ORIGIN` را برای Cloudflare Worker تنظیم می‌کند. پیش از استقرار Fork این مقصدها را بازبینی کنید؛ این تنظیم‌ها با `.env.example` کنترل نمی‌شوند.
- Policy دسترسی، CORS و رفتار URL عمومی Bucket را تنظیم کنید. اعتبارنامه‌ها را فقط در مخزن Secret سمت سرور نگه دارید.
- در استقرار چندنمونه‌ای توجه کنید برخی وضعیت‌های تماس، تخصیص کاراکتر بازی، cacheها و rate limitها در حافظهٔ همان Process هستند. Ably/MongoDB این Mapهای حافظه‌ای را میان نمونه‌ها مشترک نمی‌کنند.

دموی تأییدشده روی [bms-chat.borhan13.workers.dev](https://bms-chat.borhan13.workers.dev) سرو می‌شود. فایل Dockerfile، Compose یا Pipeline مربوط به CI وجود ندارد. `npm start` ریشه معتبر نیست، چون به اسکریپت‌های تعریف‌نشده ارجاع دارد.

## 17. مستندات API

تمام مسیرها در `backend/src/server.js` mount شده‌اند. مسیرهای محافظت‌شده معمولاً کوکی `token` یا `Authorization: Bearer <JWT>` را می‌پذیرند، مگر آن‌که خلافش ذکر شده باشد. این جدول فهرست endpointها است، نه مشخصات کامل OpenAPI.

| مسیر پایه | گروه endpointهای پیاده‌سازی‌شده |
|---|---|
| `/auth` | `POST /register`، `/login`، `/logout`، `/change-password`، `/logout-all`؛ `GET /me`، `/profile`، `/profile/:username`، `/call-token`؛ `PATCH /profile`، `/settings`؛ `DELETE /account` |
| `/api/rooms` | `GET /search`، `/list`، `/info`، `/:name/info`، `/:name/members` و اطلاعات دعوت؛ `POST /create`، `/:name/join`، `/join`، `/leave`، `/delete`، `/:name/invite-link`، `/:name/revoke-invite`، `/:name/invite-user`، `/:name/remove-member`، `/join/:inviteCode`، `/open-dm`؛ `PUT /:name/description` |
| `/api/messages` | `POST /send`، `/edit`، `/delete`، `/react`، `/system`، `/mark-read`، `/:roomId/read` |
| `/api/notifications` | `GET /`، `POST /mark-read` |
| `/api/calls` | `POST /signal`، `/group/start`، `/group/join`، `/group/heartbeat`، `/group/leave`، `/game/claim-character`، `/game/release-character`؛ `GET /group/active`، `/game/campsites` |
| `/api/ably` | `POST /auth` |
| `/api/livekit` | `POST /token`؛ `GET /room-name`، `/health` |
| `/api/turn-credentials` | `GET /` |
| `/api/push` | `GET /public-key`، `/status`؛ `POST /subscribe`، `/unsubscribe`، `/test` |
| `/api/placements` | `GET /:roomName`، `PUT /:roomName`، `DELETE /:roomName` |
| `/upload` | `POST /presign` |

تاریخچهٔ پیام از عملیات ورود به اتاق و بازکردن DM برمی‌گردد؛ endpoint جداگانهٔ GET برای تاریخچه در این بک‌اند وجود ندارد. مسیر امضای آپلود middleware احراز هویت ندارد. برای جزئیات payload و پاسخ، سورس بک‌اند را بررسی کنید.

## 18. معماری ارتباط بلادرنگ

<p align="center">
  <img src="docs/assets/icon-dm.svg" width="58" alt="آیکون گفت‌وگوی خصوصی">
</p>

Ably گذرگاه رویدادهای بلادرنگ است، نه Socket.IO. پس از احراز هویت، کلاینت اعتبارنامهٔ Ably را از `POST /api/ably/auth` می‌گیرد. فرانت‌اند به کانال‌های اتاق/DM و اعلان کاربر Subscribe می‌شود و از Presence استفاده می‌کند. ارسال پیام از REST انجام می‌شود؛ بک‌اند پیام را در MongoDB ذخیره، رویداد `new-message` را منتشر و برای اعضای اتاق رکورد اعلان ایجاد می‌کند. رابط خوش‌بینانهٔ فرستنده با پاسخ REST هماهنگ می‌شود. ویرایش، حذف و واکنش نیز در صورت پیاده‌سازی ذخیره و از طریق Ably منتشر می‌شوند.

```mermaid
sequenceDiagram
  participant Sender as مرورگر فرستنده
  participant API as Express API
  participant DB as MongoDB
  participant Ably
  participant Recipient as مرورگر گیرنده
  Sender->>API: POST /api/messages/send
  API->>DB: ایجاد Message
  API->>Ably: انتشار new-message در کانال اتاق
  API->>DB: ایجاد رکوردهای Notification
  API->>Ably: انتشار اعلان برای کاربر
  API-->>Sender: JSON پیام ذخیره‌شده
  Ably-->>Recipient: پیام / اعلان بلادرنگ
  Recipient->>API: GET /api/notifications (در صورت نیاز)
```

دریافت اتاق/پیام از REST است، نه درخواست تاریخچه روی WebSocket. Push مرورگر مسیر اختیاری جداگانه‌ای است که از Subscriptionهای ذخیره‌شده و Web Push استفاده می‌کند.

## 19. احراز هویت و امنیت

<p align="center">
  <img src="docs/assets/icon-auth.svg" width="58" alt="آیکون احراز هویت JWT">
</p>

```mermaid
sequenceDiagram
  participant Browser as مرورگر
  participant API as Express /auth
  participant DB as MongoDB
  Browser->>API: POST /auth/login (اطلاعات ورود)
  API->>DB: یافتن کاربر و بررسی Hash رمز
  API->>API: امضای JWT هفت‌روزه
  API-->>Browser: کوکی httpOnly و JSON شامل user/token
  Browser->>API: درخواست با کوکی و/یا Bearer token
  API->>DB: اعتبارسنجی کاربر/نشست در مسیرهای auth
  API-->>Browser: منبع محافظت‌شده
```

ثبت‌نام و ورود رمز عبور را با bcrypt Hash می‌کنند. Payload توکن JWT شامل شناسهٔ کاربر و username است و پس از هفت روز منقضی می‌شود. کوکی‌های احراز هویت `httpOnly`، `Secure`، `SameSite=None`، مسیر `/` و عمر هفت‌روزه دارند؛ کلاینت API همچنین می‌تواند توکن پاسخ را در Bearer بفرستد. فرانت‌اند نشست را با `GET /auth/me` بازیابی می‌کند.

> [!WARNING]
> نکته‌های امنیتی مهم برای اپراتورها: رفتار middleware احراز هویت در همهٔ فایل‌های Route یکسان نیست؛ برخی مسیرها JWT را رمزنگارانه بررسی می‌کنند، اما بررسی دیتابیس/ابطال توکن middleware مسیر auth را ندارند. مسیر توکن Ably در وضعیت فعلی مجوز wildcard برای تمام کانال‌ها صادر می‌کند. در برخی endpointهای پیام/تماس، بررسی مجوز محدودتر یا ناسازگار با عضویت اتاق است؛ endpoint امضای آپلود نیز احراز هویت ندارد. این موارد محدودیت پیاده‌سازی هستند و تضمین امنیتی محسوب نمی‌شوند. پیش از عرضه به کاربران نامطمئن، کد را بازبینی و سخت‌سازی کنید.

از HTTPS، اعتبارنامهٔ ذخیره‌سازی با حداقل مجوز و JWT secret یکتا استفاده کنید و هر اعتبارنامه‌ای را که احتمال افشایش وجود دارد تعویض کنید. Express محدودیت نرخ سراسری/API و محدودیت‌های اختصاصی مسیر دارد. شمارنده‌ها در حافظهٔ همان Process هستند و بین Replicaها به اشتراک گذاشته نمی‌شوند. CORS originهای پیش‌فرض و تنظیم‌شده را مجاز می‌کند؛ CORS را جایگزین احراز هویت یا مجوزدهی تلقی نکنید.

## 20. معماری WebRTC

```mermaid
sequenceDiagram
  participant A as مرورگر تماس‌گیرنده
  participant API as API سیگنالینگ Express
  participant Ably
  participant B as مرورگر پاسخ‌گو
  A->>API: POST /api/calls/signal (دعوت)
  API->>Ably: اعلان incoming-call
  B->>API: ادامهٔ جریان سیگنالینگ / پاسخ
  A->>Ably: SDP offer و ICE candidateها
  Ably-->>B: رویداد offer و ICE
  B->>Ably: SDP answer و ICE candidateها
  Ably-->>A: رویداد answer و ICE
  A->>B: رسانهٔ مستقیم همتا با RTCPeerConnection
  B->>A: رسانهٔ مستقیم همتا با RTCPeerConnection
```

بک‌اند دعوت‌ها را هماهنگ می‌کند و سیگنالینگ را از طریق Ably Relay می‌کند؛ صدا/تصویر از Express عبور نمی‌کند و همتا‌به‌همتاست. پیاده‌سازی ۱:۱ شامل ترک‌های صدا/تصویر، mute/deafen و اشتراک صفحه است. تماس گروهی از WebRTC peer mesh استفاده می‌کند و وضعیت تماس/شرکت‌کنندگان را با REST نگه می‌دارد؛ تماس گروهی LiveKit SFU نیست. فرانت‌اند پیکربندی ICE را از `/api/turn-credentials` می‌گیرد؛ اگر TURN در دسترس نباشد فقط STUN برمی‌گردد و ممکن است برخی ترکیب‌های NAT/Firewall مانع اتصال شوند. تماس به اجازهٔ مرورگر نیاز دارد و خارج از localhost معمولاً HTTPS لازم است.

## 21. معماری ماژول بازی

<p align="center">
  <a href="docs/assets/bms-campfire-fa.svg"><img src="docs/assets/bms-campfire-fa.svg" alt="تصویرسازی کمپ دنج جنگل در دنیای سه‌بعدی BMS Chat"></a>
</p>

بازی یک محیط کمپ Three.js/React Three Fiber است که به‌صورت lazy در رابط چت بارگذاری می‌شود. ماژول شامل صحنه، جهان، دارایی‌ها، کنترل بازیکن محلی، مأموریت‌ها و فعالیت‌ها (از جمله ماهیگیری/آشپزی)، رابط چیدمان و ذخیره‌سازی و Hook/Storeهای ویژهٔ بازی است.

موقعیت بازیکنان و فعالیت‌ها با Presence/رویدادهای Ably همگام می‌شود؛ در صورت امکان، کانال دادهٔ مستقیم WebRTC برای همگام‌سازی peer mesh هم ایجاد می‌شود. Routeهای REST بک‌اند کاراکتر را claim/release می‌کنند، شمارش کمپ را برمی‌گردانند و چیدمان اتاق را ذخیره می‌کنند. بخشی از هماهنگی تماس/claim کاراکتر در حافظهٔ Process نگه‌داری می‌شود. وضعیت دکور با Ably همگام و از طریق `/api/placements` ذخیره می‌شود. صدای مکانی مسیر جداگانه‌ای دارد: فرانت‌اند از `/api/livekit/token` توکن می‌گیرد، سپس به اتاق LiveKit می‌پیوندد و metadata مکانی را می‌فرستد تا صدا بر اساس فاصله تنظیم شود. صدای LiveKit اختیاری است؛ تجربهٔ سه‌بعدی بدون آن نیز در دسترس طراحی شده است.

```mermaid
flowchart LR
  Chat[رابط چت] --> Overlay[GameOverlay بارگذاری تنبل]
  Overlay --> Canvas[GameCanvas / React Three Fiber]
  Canvas --> Assets[مانیفست دارایی، مدل‌های GLB و صداها]
  Overlay --> Local[کنترل بازیکن، مأموریت، فعالیت و تنظیمات]
  Local <-->|رویدادهای حضور و فعالیت| Ably[کانال‌های Ably]
  Local <-->|کانال دادهٔ موقعیت در صورت امکان| Peer[مرورگرهای دیگر / WebRTC mesh]
  Overlay -->|REST کاراکتر و چیدمان| API[Express API]
  API --> DB[(MongoDB: چیدمان و دادهٔ بازی)]
  Overlay -->|توکن صدا| API
  Overlay <-->|صدای مکانی| LiveKit[LiveKit]
```

مانیفست دارایی‌های بازی و اسکریپت‌های بهینه‌سازی در `frontend/src/game/` و `frontend/scripts/` قرار دارند. تصویر سه‌بعدی بالا اثر هنری مستندات است، نه اسکرین‌شات بازی.

## 22. پشتیبانی PWA

`vite-plugin-pwa`، manifest و Service Worker مبتنی بر Workbox را با ثبت به‌روزرسانی خودکار تولید می‌کند. manifest زبان فارسی و جهت RTL، حالت standalone، آیکون‌ها و رنگ برنامه را مشخص می‌کند. تنظیمات، `public/push-sw.js` را برای پردازش Push به Service Worker تولیدشده وارد می‌کند، فایل‌های بزرگ بازی/Draco را از precache کنار می‌گذارد و سقف ۱۰ MiB برای هر فایل precache دارد. در پیکربندی فعلی Vite، گزینه‌های PWA در حالت توسعه نیز فعال‌اند. Push علاوه بر این به تنظیم VAPID، اجازهٔ مرورگر و context امن پشتیبانی‌شده نیاز دارد.

## 23. سرویس‌ها و یکپارچه‌سازی‌های خارجی

| سرویس | نقش | الزامی؟ | اعتبارنامه/منبع |
|---|---|---|---|
| MongoDB (محلی یا Atlas) | دادهٔ پایدار برنامه | بله | `MONGODB_URI`؛ رشتهٔ Atlas یا URI محلی |
| Ably | Pub/Sub و Presence بلادرنگ | برای قابلیت بلادرنگ لازم است | `ABLY_API_KEY` فقط سمت سرور |
| ذخیره‌سازی سازگار با S3 | آپلود فایل | فقط برای آپلود | پنج تنظیم `S3_*` |
| LiveKit | صدای مکانی اختیاری بازی | خیر | سه تنظیم `LIVEKIT_*` |
| Hugging Face و endpointهای FastRTC تعریف‌شده | دریافت اختیاری اعتبارنامهٔ موقت TURN | خیر؛ STUN جایگزین دارد | `HF_TOKEN` |
| Web Push/VAPID | تحویل Push مرورگر | اختیاری | جفت VAPID تولیدشدهٔ محلی؛ کلید عمومی در Vite نیز قرار می‌گیرد |
| Cloudflare Workers | مقصد میزبانی/پراکسی تأییدشده | خیر | `wrangler.jsonc`؛ مدیریت داشبورد/Secret خارجی است |
| Vercel | تنظیم rewrite اختیاری فرانت‌اند موجود در مخزن | خیر | `frontend/vercel.json` موجود؛ مقصد بک‌اند آن hard-coded است |

لینک‌های میزبانی تأییدشده: [ثبت‌نام Vercel](https://vercel.com/signup)، [داشبورد Cloudflare Workers](https://dash.cloudflare.com/?to=/:account/workers-and-pages/templates). یکپارچه‌سازی ایمیل وجود ندارد. `@upstash/blob` وابستگی اعلام‌شده اما استفاده‌نشده است، نه سرویس خارجی فعال. پروژه یکپارچه‌سازی کاربردی Redis ندارد. محدودیت/قیمت سرویس‌ها ممکن است تغییر کند؛ به‌جای اتکا به سهمیهٔ تأییدنشده، لینک‌های ارائه‌دهنده را بررسی کنید.

## 24. عیب‌یابی

- **بک‌اند پیش از گوش‌دادن خارج می‌شود:** `MONGODB_URI`، دسترسی دیتابیس و دسترسی شبکهٔ Atlas را بررسی کنید؛ شروع سرور به اتصال موفق وابسته است.
- **بلادرنگ/چت متصل نیست:** `ABLY_API_KEY` بک‌اند و دسترسی فرانت‌اند به `VITE_API_URL` و `/api/ably/auth` را بررسی کنید.
- **کوکی ورود ذخیره نمی‌شود:** کوکی‌ها همیشه `Secure` و `SameSite=None` هستند؛ سیاست مرورگر و رفتار جایگزین Bearer token را بررسی کنید. Production باید HTTPS و CORS دارای credentials درست داشته باشد.
- **درخواست API به میزبان اشتباه می‌رود:** helperهای مستقیم از `VITE_API_URL` زمان Build استفاده می‌کنند. پیش از `npm run build` آن را تنظیم کنید؛ rewriteهای Vercel/Worker درخواست مطلق به میزبان دیگر را تغییر نمی‌دهند.
- **آپلود ناموفق است:** هر پنج تنظیم `S3_*`، CORS برای PUT مرورگر، اعتبارنامه، endpoint/region، policy باکت و دسترسی URL عمومی را بررسی کنید.
- **تماس در شبکه‌های محدود شکست می‌خورد:** مجوز دوربین/میکروفون، HTTPS، دسترسی سرویس TURN و NAT/Firewall را بررسی کنید. STUN تنها برای همهٔ شبکه‌ها کافی نیست.
- **صدای بازی در دسترس نیست:** هر سه تنظیم `LIVEKIT_*` و `/api/livekit/health` را بررسی کنید؛ عملکرد اصلی بازی به صدای LiveKit وابسته نیست.
- **Push در دسترس نیست:** تطابق کلید عمومی/خصوصی VAPID، کلید عمومی فرانت‌اند، HTTPS، مجوز و ثبت Service Worker را بررسی کنید.
- **خطای Engine در Vite/Node:** از Node.js 20.19+ یا 22.12+ مطابق نیاز Vite 8 استفاده کنید.
- **`npm start` ریشه شکست می‌خورد:** اسکریپت‌ها را از `frontend/` و `backend/` اجرا کنید؛ اسکریپت ریشه به فرمان‌های تعریف‌نشده اشاره می‌کند.

## 25. مشارکت

1. مخزن را Fork و یک شاخهٔ متمرکز ایجاد کنید.
2. وابستگی‌های فرانت‌اند و بک‌اند را در پوشه‌های جداگانه نصب کنید.
3. Secretها را commit نکنید و فایل‌های محلی `.env` نامرتبط را تغییر ندهید.
4. برای تغییرات فرانت‌اند، `npm run lint` را از `frontend/` و پیش از ارسال `npm run build` را اجرا کنید. بک‌اند در حال حاضر تست خودکار ندارد.
5. رفتار تغییرکرده، تغییرات پیکربندی و بررسی‌های انجام‌شده را در Pull Request توضیح دهید.

برای اثر هنری مستندات، SVGهای `docs/assets/` را ویرایش کنید. پالت مشترک در `docs/assets/design-tokens.css` ثبت شده است؛ این فایل فقط مرجع طراحی است و GitHub آن را بارگذاری نمی‌کند. به READMEها `<style>` یا JavaScript اضافه نکنید، چون GitHub آن‌ها را حذف یا نادیده می‌گیرد.

## 26. مجوز

در زمان این بررسی فایل `LICENSE` در ریشه وجود نداشت. manifest بک‌اند `ISC` را اعلام می‌کند، اما این به‌تنهایی مجوز کل مخزن را مشخص نمی‌کند. پیش از درنظرگرفتن مخزن به‌عنوان پروژهٔ دارای مجوز برای بازتوزیع، مجوز موردنظر پروژه را تأیید و فایل رسمی مجوز ریشه را اضافه کنید.

<p align="center">
  <img src="docs/assets/bms-divider.svg" alt="">
</p>

<p align="center">
  <img src="docs/assets/bms-logo-mark.svg" width="54" alt="نشان مستندات BMS Chat">
</p>

<p align="center">
  <strong>BMS Chat</strong> · دنیای بلادرنگ با اولویت فارسی<br>
  <sub>React 19 · Express 4 · MongoDB · Ably · WebRTC · LiveKit (اختیاری) · PWA</sub>
</p>

<p align="center">
  <a href="#1-معرفی-پروژه">بازگشت به بالا</a> ·
  <a href="./README.md">نسخهٔ انگلیسی</a> ·
  <a href="https://bms-chat.borhan13.workers.dev">دموی زنده</a>
</p>
