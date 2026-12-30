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
  <a href="#6-استقرار-نسخهٔ-تولیدی-خودتان"><img alt="استقرار نسخهٔ تولیدی اختصاصی" src="https://img.shields.io/badge/DEPLOY_YOUR_OWN-6366F1?style=for-the-badge"></a>
  <a href="#7-اجرای-محلی"><img alt="اجرای محلی" src="https://img.shields.io/badge/RUN_LOCALLY-8B5CF6?style=for-the-badge"></a>
  <a href="#18-مستندات-api"><img alt="مستندات API" src="https://img.shields.io/badge/API_REFERENCE-8B5CF6?style=for-the-badge"></a>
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
<summary><strong>فهرست مطالب / ۲۷ فصل</strong></summary>

<table>
<tr>
<td width="50%" valign="top" align="right">

<a href="#1-معرفی-پروژه">۰۱. معرفی پروژه</a><br>
<a href="#2-قابلیتهای-اصلی">۰۲. قابلیت‌های اصلی</a><br>
<a href="#3-تصاویر-و-پیشنمایش">۰۳. تصاویر و پیش‌نمایش</a><br>
<a href="#4-نمای-کلی-معماری">۰۴. نمای کلی معماری</a><br>
<a href="#5-پشتهٔ-فناوری">۰۵. پشتهٔ فناوری</a><br>
<a href="#6-استقرار-نسخهٔ-تولیدی-خودتان">۰۶. استقرار نسخهٔ تولیدی خودتان</a><br>
<a href="#7-اجرای-محلی">۰۷. اجرای محلی</a><br>
<a href="#8-ساختار-پروژه">۰۸. ساختار پروژه</a><br>
<a href="#9-نیازمندیهای-سیستم">۰۹. نیازمندی‌های سیستم</a><br>
<a href="#10-پیشنیازها">۱۰. پیش‌نیازها</a><br>
<a href="#11-راهنمای-نصب">۱۱. راهنمای نصب</a><br>
<a href="#12-پیکربندی-متغیرهای-محیطی">۱۲. پیکربندی متغیرهای محیطی</a><br>
<a href="#13-راهاندازی-فرانتاند">۱۳. راه‌اندازی فرانت‌اند</a>

</td>
<td width="50%" valign="top" align="right">

<a href="#14-راهاندازی-بکاند">۱۴. راه‌اندازی بک‌اند</a><br>
<a href="#15-راهاندازی-دیتابیس">۱۵. راه‌اندازی دیتابیس</a><br>
<a href="#16-ساخت-نسخهٔ-production">۱۶. ساخت نسخهٔ Production</a><br>
<a href="#17-عملیات-و-نکات-میزبانی">۱۷. عملیات و نکات میزبانی</a><br>
<a href="#18-مستندات-api">۱۸. مستندات API</a><br>
<a href="#19-معماری-ارتباط-بلادرنگ">۱۹. معماری ارتباط بلادرنگ</a><br>
<a href="#20-احراز-هویت-و-امنیت">۲۰. احراز هویت و امنیت</a><br>
<a href="#21-معماری-webrtc">۲۱. معماری WebRTC</a><br>
<a href="#22-معماری-ماژول-بازی">۲۲. معماری ماژول بازی</a><br>
<a href="#23-پشتیبانی-pwa">۲۳. پشتیبانی PWA</a><br>
<a href="#24-سرویسها-و-یکپارچهسازیهای-خارجی">۲۴. سرویس‌ها و یکپارچه‌سازی‌های خارجی</a><br>
<a href="#25-عیبیابی">۲۵. عیب‌یابی</a><br>
<a href="#26-مشارکت">۲۶. مشارکت</a><br>
<a href="#27-مجوز">۲۷. مجوز</a>

</td>
</tr>
</table>

</details>

## 1. معرفی پروژه

مخزن شامل دو پروژهٔ مستقل npm در `frontend/` و `backend/` است. مرورگر برای عملیات پایدار از HTTP REST و برای تحویل بلادرنگ و سیگنالینگ از کانال‌های Ably استفاده می‌کند. Express کاربران، اتاق‌ها، پیام‌ها و داده‌های مرتبط را در MongoDB ذخیره می‌کند. مرورگرها تماس را مستقیماً با WebRTC مذاکره می‌کنند؛ LiveKit مسیر صوتی جداگانه و اختیاری برای بازی سه‌بعدی است.

> [!NOTE]
> پیاده‌سازی فعال از **Socket.IO** استفاده نمی‌کند. توضیحات معماری Socket.IO و دستورهای قدیمی مستندات قبلی با کد فعلی هم‌خوان نبودند.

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
> نمایش زیر از سه تصویر واقعی BMS Chat استفاده می‌کند: چت اتاق، تماس گروهی و کمپ دنج جنگل. بنر پهن، اثر هنری واقعی و از پیش موجود خود برنامه است.

<p align="center">
  <img src="frontend/public/NeonPurpleBMSCosmicWelcomeBanner.webp" alt="اثر هنری رسمی خوش‌آمدگویی BMS Chat از دارایی‌های عمومی برنامه">
</p>

<p align="center">
  <sub>اثر هنری رسمی از <code>frontend/public</code> — یک دارایی برند است، نه اسکرین‌شات محصول.</sub>
</p>

<p align="center">
  <img src="docs/assets/preview-placeholder-fa.svg" alt="تصاویر واقعی محصول BMS Chat: چت اتاق، تماس گروهی و کمپ">
</p>

<p align="center">
  <sub>تصاویر واقعی: چت اتاق، تماس گروهی و کمپ دنج جنگل در BMS Chat.</sub>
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

وابستگی/سرور/کلاینت فعال Socket.IO وجود ندارد. فرانت‌اند برای رفتارهای تأییدشده از `react-hook-form`، `yup`، `sileo` و `emoji-picker-react` نیز استفاده می‌کند.

## 6. استقرار نسخهٔ تولیدی خودتان

می‌خواهید BMS Chat را متعلق به خودتان کنید؟ می‌توانید با حساب‌های میزبانی، دیتابیس، ذخیره‌سازی و سرویس‌های بلادرنگ خودتان یک نسخهٔ کاملاً مستقل راه‌اندازی کنید. این فصل راهنمای Production است: هر سرویس چه کاری انجام می‌دهد، اعتبارنامه‌ها را از کجا بگیرید، در کدام متغیر محیطی قرار دهید و چطور فرانت‌اند و بک‌اند را منتشر کنید.

> [!IMPORTANT]
> از حساب‌ها، اعتبارنامه‌ها، دامنه‌ها، Bucket، دیتابیس و برنامهٔ Ably **خودتان** استفاده کنید. از استقرار، API key، دیتابیس، فضای ذخیره‌سازی یا دامنهٔ توسعه‌دهندهٔ اصلی استفاده نکنید. مسیر زیر بر پایهٔ معماری واقعی Cloudflare Worker + Suga + Tigris در همین مخزن است.

### زیرساخت پیشنهادی Production

| مؤلفه | ارائه‌دهندهٔ پیشنهادی | نقش |
|---|---|---|
| میزبانی فرانت‌اند | [Cloudflare](https://www.cloudflare.com/) | سرو اپلیکیشن React و اجرای پراکسی API در Worker |
| میزبانی بک‌اند | [Suga](https://dashboard.suga.app/) | اجرای API مبتنی بر Node.js / Express |
| زیرساخت بلادرنگ | [Ably](https://ably.com/) | کانال‌ها، Presence، اعلان‌ها و سیگنالینگ |
| دیتابیس | [MongoDB Atlas](https://cloud.mongodb.com/) | ذخیرهٔ کاربران، اتاق‌ها، پیام‌ها، تماس‌ها و چیدمان |
| ذخیره‌سازی اشیا | [Tigris](https://www.tigrisdata.com/) | Bucket خصوصی سازگار با S3 با آپلود/دانلود امضاشده |
| اعتبارنامهٔ TURN | [Hugging Face](https://huggingface.co/) | Access Token برای یکپارچه‌سازی FastRTC |

ارائه‌دهندگان دیگر هم ممکن است کار کنند، اما این مسیر با تنظیمات استقرار واقعی مخزن هم‌خوان است. بک‌اند وابستگی Socket.IO ندارد؛ Ably لایهٔ بلادرنگ است.

### معماری Production

```mermaid
flowchart TB
  Browser[مرورگر]
  CF[Cloudflare Worker<br/>فرانت‌اند ثابت + پراکسی API]
  Suga[Suga<br/>Express REST API]
  Mongo[(MongoDB Atlas)]
  Ably[Ably Pub/Sub]
  Tigris[(Tigris Object Storage)]
  HF[حساب Hugging Face<br/>HF_TOKEN]
  FastRTC[FastRTC credential endpoints]
  TURN[TURN / STUN برگشتی در ICE]
  Peer[مرورگرهای همتا]
  LK[LiveKit اختیاری]

  Browser -->|HTTPS app| CF
  CF -->|سرو assetهای فرانت‌اند| Browser
  CF -->|پراکسی /api، /auth، /upload| Suga
  Suga -->|Mongoose| Mongo
  Suga <-->|توکن + انتشار| Ably
  Browser <-->|کانال‌ها + Presence| Ably
  Suga -.->|امضای PUT/GET مرورگر| Tigris
  Browser -->|PUT/GET مستقیم و امضاشده| Tigris
  HF -.->|توکن در Suga| Suga
  Suga -->|Bearer HF_TOKEN| FastRTC
  FastRTC -->|ICE موقت| Suga
  Suga -->|/api/turn-credentials| Browser
  Browser <-->|WebRTC media + data| Peer
  Browser <-->|رله در صورت وجود اعتبارنامه| TURN
  Suga -->|توکن صدای اختیاری| LK
  Browser <-->|صدای مکانی اختیاری| LK
```

مرورگر به origin کلادفلر متصل می‌شود. Worker فایل‌های `frontend/dist` را سرو می‌کند و مسیرهای `/api/*`، `/auth/*` و `/upload/*` را به Suga می‌فرستد. رسانه در WebRTC همتا‌به‌همتا می‌ماند؛ LiveKit فقط مسیر اختیاری صدای بازی است.

### 6.1 Cloudflare — میزبانی فرانت‌اند

**چه می‌کند:** Cloudflare اپلیکیشن ساخته‌شدهٔ React را میزبانی می‌کند و Worker آن درخواست‌های API، احراز هویت و آپلود را به Suga پراکسی می‌کند.

**چرا لازم است:** مخزن شامل `wrangler.jsonc`، `worker/index.js` و پوشهٔ assetهای `frontend/dist` است. این استقرار **Cloudflare Workers با Static Assets** است، نه Cloudflare Pages. قاعدهٔ `run_worker_first` مسیرهای `/api/*`، `/auth/*` و `/upload/*` را به پراکسی بک‌اند می‌فرستد.

1. در [cloudflare.com](https://www.cloudflare.com/) حساب بسازید.
2. در **Workers & Pages** یک Worker بسازید یا Fork خودتان را با Git به آن وصل کنید. Git Integration کلادفلر از **Workers Builds** استفاده می‌کند.
3. این تنظیمات Build را وارد کنید:

| تنظیم | مقدار |
|---|---|
| Root directory | ریشهٔ مخزن؛ همان پوشه‌ای که `wrangler.jsonc` دارد |
| Build command | `cd frontend && npm ci && npm run build` |
| Output / assets directory | `frontend/dist`؛ مطابق `assets.directory` در `wrangler.jsonc` |
| Deploy command | `npx wrangler deploy` |
| Production branch | شاخهٔ دلخواه، معمولاً `main` |

4. نام Worker در داشبورد باید با `name` در `wrangler.jsonc` یکسان باشد. در Fork خودتان `name` را به نام Worker خودتان تغییر دهید.
5. متغیرهای Build فرانت‌اند را در **Settings > Build > Build variables and secrets** تنظیم کنید:
   - `VITE_API_URL` — origin نهایی و عمومی Cloudflare، مثل `https://chat.example.com` یا آدرس تولیدشدهٔ `https://<worker-name>.<account>.workers.dev` (بدون اسلش انتهایی). این مقدار باعث می‌شود درخواست‌های API از همان origin و Worker Proxy عبور کنند.
   - `VITE_VAPID_PUBLIC_KEY` — اختیاری؛ فقط برای Web Push.
6. متغیر Runtime مربوط به Worker را با نام `BACKEND_ORIGIN` روی آدرس عمومی Suga تنظیم کنید. محل آن `vars` در `wrangler.jsonc` یا **Settings > Variables and Secrets** در Worker است. این مقدار Vite نیست.

> [!IMPORTANT]
> در استقرار پیشنهادی Worker، مقدار `VITE_API_URL` باید **origin کلادفلر** باشد، نه آدرس Suga. مرورگر به Cloudflare وصل می‌شود و Worker با `BACKEND_ORIGIN` به Suga می‌رسد. مقدار `VITE_API_URL` را فقط در صورتی روی Suga بگذارید که عمداً Worker Proxy را دور بزنید و دسترسی مستقیم cross-origin را تنظیم کنید.

7. Worker را Deploy کنید. اگر آدرس `workers.dev` پیش از اولین Deploy مشخص نیست، یک بار Deploy کنید، origin نهایی را بردارید، `VITE_API_URL` را روی آن تنظیم کنید و دوباره Deploy کنید.
8. در صورت نیاز، در **Domains & Routes** دامنهٔ اختصاصی اضافه کنید. Cloudflare گواهی HTTPS را برای Worker و دامنهٔ متصل فراهم می‌کند.
9. در محیط Build کلادفلر از نسخه‌ای سازگار با Vite 8 استفاده کنید: **20.19+ یا 22.12+**. برای هم‌خوانی با Runtime بک‌اند، Node 22 توصیه می‌شود. اگر تصویر Build کلادفلر تنظیم نسخهٔ Node دارد، همان را انتخاب کنید.

> [!NOTE]
> تنظیمات rewrite فایل `frontend/vercel.json` برای Cloudflare استفاده نمی‌شوند. آن فایل گزینهٔ جداگانهٔ Vercel است. Cloudflare از `worker/index.js` و `wrangler.jsonc` استفاده می‌کند.

### 6.2 Suga — میزبانی بک‌اند

**چه می‌کند:** Suga بک‌اند Express را اجرا می‌کند، به MongoDB وصل می‌شود، توکن Ably صادر می‌کند، آپلود S3 را امضا می‌کند، تماس‌ها را هماهنگ می‌کند، در صورت وجود تنظیمات توکن LiveKit می‌دهد و API را سرو می‌کند.

**چرا لازم است:** Worker کلادفلر فقط فرانت‌اند و پراکسی مسیرها را انجام می‌دهد. منطق پایدار برنامه در `backend/` اجرا می‌شود.

1. در [dashboard.suga.app](https://dashboard.suga.app/) حساب بسازید.
2. یک سرویس/اپلیکیشن Node.js بسازید و Fork خودتان را وصل کنید یا از روش استقرار پشتیبانی‌شدهٔ Suga استفاده کنید. رابط داشبورد Suga در این محیط قابل بررسی نبود؛ ممکن است برچسب فیلدها متفاوت باشد. مقادیر تأییدشدهٔ زیر را به فیلدهای متناظر نگاشت کنید.
3. تنظیمات تأییدشدهٔ مخزن:

| تنظیم | مقدار |
|---|---|
| Root / working directory | `backend` |
| Install command | `npm ci` |
| Build command | خالی بگذارید؛ بک‌اند مرحلهٔ Build ندارد |
| Start command | `npm start` (اجرای `node src/server.js`) |
| Node version | Node 22 الزامی/توصیه‌شده؛ `@ably/pubsub-server` نیازمند `node >=22` است |
| Listening address | `0.0.0.0` (در `backend/src/server.js` تنظیم شده) |

> [!IMPORTANT]
> بررسی کنید Runtime انتخاب‌شده در Suga از Node 22 پشتیبانی می‌کند. اگر انتخاب نسخه متفاوت است، از Runtime سازگار با Node 22 یا مسیر استقرار مناسب استفاده کنید؛ Node قدیمی‌تر ممکن است به دلیل الزام Engine در SDK مربوط به Ably شکست بخورد.

4. اگر Suga پورت را تزریق می‌کند، `PORT` را خودکار بپذیرید. در نبود `PORT`، بک‌اند روی `3000` گوش می‌دهد. بک‌اند را از ریشهٔ مخزن اجرا نکنید؛ `npm start` ریشه معتبر نیست.
5. متغیرهای محیطی بک‌اند را در بخش Environment/Secrets سرویس Suga وارد کنید. حداقل: `MONGODB_URI`، `JWT_SECRET`، `ABLY_API_KEY` و در صورت فعال بودن آپلود، پنج متغیر `TIGRIS_*`.
6. `CORS_ORIGIN` را روی origin دقیق فرانت‌اند Cloudflare تنظیم کنید، مثلاً `https://chat.example.com`. اگر هم دامنهٔ اختصاصی و هم `workers.dev` فعال است، هر دو را با کاما جدا کنید. `CORS_ORIGINS` و `FRONTEND_URL` جایگزین‌های fallback هستند. به originهای پیش‌فرض داخلی اتکا نکنید؛ آن‌ها متعلق به استقرار اصلی هستند.
7. Deploy کنید و URL عمومی Suga را بردارید. همان origin امن (HTTPS) را در `BACKEND_ORIGIN` کلادفلر قرار دهید.
8. لاگ‌های شروع باید اتصال موفق MongoDB و گوش‌دادن روی پورت را نشان دهند. بک‌اند endpoint سلامت عمومی ندارد؛ `/api/livekit/health` فقط وضعیت LiveKit را برمی‌گرداند.

### 6.3 Ably — زیرساخت بلادرنگ

**چه می‌کند:** Ably رویدادهای اتاق/DM، Presence، وضعیت تایپ، اعلان‌ها، سیگنالینگ تماس و همگام‌سازی بازی را می‌رساند. API key به فرانت‌اند داده نمی‌شود.

**چرا لازم است:** پیاده‌سازی فعال از Ably به‌جای Socket.IO استفاده می‌کند. بدون Ably، چت بلادرنگ، تماس‌ها و همگام‌سازی بازی کار نمی‌کنند.

1. در [ably.com](https://ably.com/) حساب بسازید.
2. در حساب خودتان یک برنامهٔ Ably بسازید.
3. کلید API برنامه را بسازید یا کپی کنید.
4. `ABLY_API_KEY` را در Suga تنظیم کنید. این مقدار فقط سمت سرور می‌ماند.
5. فرانت‌اند با `POST /api/ably/auth` احراز هویت می‌کند. این مسیر به JWT برنامه نیاز دارد و یک Token Request کوتاه‌عمر با `clientId` برابر شناسهٔ کاربر و capability محدود به اتاق‌ها، DMها، اعلان‌ها، تماس‌ها و کانال‌های بازی همان کاربر برمی‌گرداند. SDK مرورگر با آن متصل می‌شود؛ API key در کد کلاینت قرار نمی‌گیرد.
6. هنگام تست، فعالیت اتصال/پیام را در داشبورد Ably حساب خودتان بررسی کنید.

> [!WARNING]
> `ABLY_API_KEY` خصوصی است و هرگز نباید در متغیر `VITE_` یا Build فرانت‌اند قرار بگیرد. بک‌اند توکن‌های Ably را فقط برای کانال‌های همان کاربر صادر می‌کند و دسترسی wildcard به همهٔ کانال‌ها اعطا نمی‌شود.

### 6.4 MongoDB Atlas — دیتابیس

**چه می‌کند:** MongoDB کاربران، اتاق‌ها، پیام‌ها، اعلان‌ها، اشتراک‌های Push، تماس‌های گروهی و چیدمان کمپ را ذخیره می‌کند.

**چرا لازم است:** بک‌اند پیش از گوش‌دادن به MongoDB وصل می‌شود و در صورت شکست، فرآیند خارج می‌شود.

1. در [cloud.mongodb.com](https://cloud.mongodb.com/) حساب بسازید.
2. Cluster و دیتابیس اختصاصی خودتان را بسازید. نام دیتابیس می‌تواند `bms-chat` باشد.
3. یک کاربر دیتابیس با رمز قوی بسازید.
4. دسترسی شبکه را طوری تنظیم کنید که Suga بتواند به Atlas وصل شود. اگر Suga IP خروجی ثابت ارائه می‌دهد، فقط همان‌ها را مجاز کنید. وجود قابلیت egress ثابت در Suga باید در داشبورد آن به‌صورت دستی بررسی شود؛ بدون دلیل، دیتابیس را برای همهٔ آدرس‌ها باز نگذارید.
5. رشتهٔ اتصال Node.js را از Atlas کپی کنید، نام کاربر/رمز خودتان را جایگزین کنید و نام دیتابیس را اضافه کنید:
   ```text
   mongodb+srv://<user>:<password>@<cluster>/bms-chat?retryWrites=true&w=majority
   ```
6. `MONGODB_URI` را در Suga روی رشتهٔ اتصال خودتان تنظیم کنید. از دیتابیس اصلی BMS Chat استفاده نکنید.
7. بک‌اند را Restart/Redeploy کنید و موفقیت اتصال را بررسی کنید. Mongoose collectionها را ایجاد/استفاده می‌کند و در شروع، مهاجرت قدیمی اعضای اتاق را نیز اجرا می‌کند.

### 6.5 Tigris — ذخیره‌سازی اشیا

**چه می‌کند:** Tigris فضای خصوصی و سازگار با S3 برای فایل‌های چت، پیام‌های صوتی، کاور ویدیو و آواتارهای پردازش‌شده فراهم می‌کند. بک‌اند URLهای کوتاه‌عمر PUT/GET را امضا می‌کند و Bucket خصوصی می‌ماند.

**چرا لازم است:** جریان آپلود به Bucket و اعتبارنامهٔ سالم با دسترسی ReadWrite وابسته است. بدون آن چت متنی کار می‌کند ولی ارسال فایل شکست می‌خورد.

1. در [Tigris](https://console.storage.dev) حساب بسازید و یک Bucket خصوصی (مثلاً `bms-chat-storage`) ایجاد کنید.
2. یک Access key در کنسول Tigris بسازید و به همان Bucket دسترسی **ReadWrite** بدهید. کلیدها فقط سمت سرور نگه داشته شوند.
3. این متغیرها را در Suga تنظیم کنید:
   ```text
   TIGRIS_ENDPOINT=https://t3.storage.dev
   TIGRIS_REGION=auto
   TIGRIS_BUCKET=<your-bucket>
   TIGRIS_ACCESS_KEY_ID=<tid_...>
   TIGRIS_SECRET_ACCESS_KEY=<tsec_...>
   ```
   بک‌اند این نام‌ها را صریحاً به کلاینت AWS SDK v3 نگاشت می‌کند و مطابق مستندات [سازگاری S3 تیگریس](https://www.tigrisdata.com/docs/sdks/s3/) از آدرس‌دهی virtual-hosted (`forcePathStyle: false`) استفاده می‌کند.
4. CORS باکت را طوری تنظیم کنید که مرورگر از origin فرانت‌اند Cloudflare بتواند درخواست‌های امضاشدهٔ `PUT`/`GET`/`HEAD` (شامل هدرهای `Content-Type`، `Content-Length` و `Range`) بفرستد. Bucket خصوصی بماند.
5. URL فایل‌های جدید به شکل `${TIGRIS_ENDPOINT}/${TIGRIS_BUCKET}/${key}` ذخیره می‌شود؛ اما مستقیماً واکشی نمی‌شود و فرانت‌اند پس از احراز هویت از طریق `POST /upload/download-url` لینک امضاشدهٔ کوتاه‌عمر می‌گیرد.
6. با `cd backend && npm run storage:verify` اتصال را بررسی کنید، سپس در نسخهٔ Deploy‌شده یک فایل کوچک آپلود و نمایش/دانلود آن را تأیید کنید.

> [!NOTE]
> مسیر presign آپلود به JWT برنامه و عضویت در اتاق مقصد نیاز دارد. بک‌اند همچنین allowlist نوع فایل، سقف حجم هر نوع، سهمیهٔ ساعتی/روزانهٔ هر کاربر، کلید تصادفی ذخیره‌سازی و هدرهای امضاشدهٔ `Content-Type`/`Content-Length` را اعمال می‌کند. CORS باکت برای آپلود/دانلود مستقیم مرورگر الزامی است.
>
> **ذخیره‌سازی فقط Tigris:** Tigris تنها ارائه‌دهندهٔ ذخیره‌سازی شیء در زمان اجراست. شیءهای قدیمی DBByte باید پیش از فعال‌سازی این بک‌اند با همان key به Tigris کپی شوند و ارجاع‌های MongoDB (URLها) پس از تأیید وجود شیء در Tigris به URLهای متعارف Tigris تغییر کنند. اسکریپت مهاجرت، بررسی، ترتیب Deploy و بازگشت در [docs/STORAGE_MIGRATION_TIGRIS.md](docs/STORAGE_MIGRATION_TIGRIS.md) آمده است. تا تأیید مهاجرت، شیءهای منبع قدیمی را حذف نکنید. بک‌اند در زمان اجرا هیچ اعتبارنامه یا fallback برای ارائه‌دهنده‌های قدیمی نمی‌خواند.

### 6.6 Hugging Face — یکپارچه‌سازی TURN

**چه می‌کند:** بک‌اند می‌تواند با `HF_TOKEN` به endpointهای FastRTC تعریف‌شده در سورس احراز هویت کند. آن endpointها اعتبارنامهٔ موقت ICE برمی‌گردانند که اتصال WebRTC را در NAT/Firewallهای سخت‌گیرانه بهتر می‌کند.

**چرا لازم است:** اعتبارنامهٔ TURN اختیاری است ولی قابلیت اطمینان تماس را بیشتر می‌کند. TURN با STUN فرق دارد: STUN به کشف آدرس عمومی کمک می‌کند، اما رلهٔ TURN در صورت شکست اتصال مستقیم می‌تواند رسانه را عبور دهد.

1. در [huggingface.co](https://huggingface.co/) حساب بسازید.
2. در [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) یک Access Token بسازید. مگر این‌که endpoint مجوز دیگری بخواهد، توکن خواندن کافی است.
3. `HF_TOKEN` را در Suga تنظیم کنید. فقط سمت سرور استفاده می‌شود و به مرورگر برنمی‌گردد.
4. کد بک‌اند اکنون endpointهای `turn.fastrtc.org` و `fastrtc-turn-service.hf.space` را با `Authorization: Bearer <HF_TOKEN>` صدا می‌زند. Hugging Face لایهٔ حساب/توکن این یکپارچه‌سازی است و لزوماً هاست مستقیم رلهٔ TURN نیست. آرایهٔ `iceServers` برگشتی، تنظیم واقعی رله را مشخص می‌کند.
5. اگر `HF_TOKEN` نباشد یا درخواست بالادستی شکست بخورد، `/api/turn-credentials` فقط STUN گوگل برمی‌گرداند:
   ```text
   stun:stun.l.google.com:19302
   ```
   تماس‌ها در بسیاری از شبکه‌ها کار می‌کنند ولی ممکن است در NAT محدود شکست بخورند.
6. با توکن معتبر بررسی کنید `/api/turn-credentials` ورودی‌های TURN برگرداند. در زمان بررسی، یکی از میزبان‌های بالادستی گواهی TLS منقضی داشت؛ دسترس‌پذیری و گواهی بالادستی خارج از این مخزن است و رفتار fallback به STUN حفظ می‌شود.

### 6.7 ترتیب استقرار Production

1. **MongoDB Atlas:** Cluster، کاربر دیتابیس، قانون شبکه و `MONGODB_URI` را بسازید.
2. **Ably:** برنامه و `ABLY_API_KEY` را بسازید.
3. **Tigris:** Bucket خصوصی بسازید، به Access key دسترسی ReadWrite همان Bucket بدهید، CORS را تنظیم کنید و در صورت مهاجرت دادهٔ موجود، اسکریپت یک‌بارهٔ مهاجرت را با `npm run migrate:dbbyte -- --verify-db` در `backend/` اجرا کنید ([docs/STORAGE_MIGRATION_TIGRIS.md](docs/STORAGE_MIGRATION_TIGRIS.md)). اعتبارنامه‌های منبع قدیمی فقط ورودی موقت همان Job مهاجرت‌اند و در محیط اجرای Production قرار نمی‌گیرند.
4. **Hugging Face:** در صورت نیاز `HF_TOKEN` برای TURN بسازید.
5. **Suga backend:** `backend/` را Deploy و متغیرهای محیطی را تنظیم کنید.
6. **URL عمومی Suga:** origin HTTPS بک‌اند را بردارید.
7. **Cloudflare runtime:** `BACKEND_ORIGIN` را در `wrangler.jsonc` یا Variables and Secrets روی آدرس Suga بگذارید.
8. **Cloudflare build:** `VITE_API_URL` را روی origin نهایی فرانت‌اند Cloudflare (همان Worker Proxy) تنظیم و Worker را Build/Deploy کنید.
9. **CORS:** `CORS_ORIGIN` در Suga را روی همان origin کلادفلر تنظیم کنید.
10. **HTTPS، دامنه و کوکی:** دامنهٔ اختصاصی را وصل کنید، HTTPS را فعال و رفتار کوکی امن را بررسی کنید.
11. **بررسی:** ثبت‌نام/ورود، ارسال پیام، آپلود فایل، رویداد بلادرنگ، تماس و در صورت نیاز Push/LiveKit/بازی را تست کنید.

اگر origin نهایی Cloudflare پیش از اولین Deploy مشخص نیست، یک بار Deploy کنید، آدرس `workers.dev` را بردارید یا دامنهٔ اختصاصی را وصل کنید، `VITE_API_URL` را به‌روزرسانی و دوباره Deploy کنید. اگر بعداً origin فرانت‌اند تغییر کند، هم `VITE_API_URL` و هم `CORS_ORIGIN` را به‌روزرسانی کنید.

### 6.8 چک‌لیست متغیرهای محیطی Production

**بک‌اند در Suga**

| متغیر | الزامی؟ | محل/توضیح |
|---|---|---|
| `MONGODB_URI` | الزامی | رشتهٔ اتصال MongoDB Atlas خودتان |
| `JWT_SECRET` | الزامی | راز امضای خصوصی و یکتا |
| `COOKIE_SAMESITE` | اختیاری | `none` (پیش‌فرض cross-origin)، `lax` یا `strict` |
| `ABLY_API_KEY` | الزامی | کلید برنامهٔ Ably؛ فقط سمت سرور |
| `PORT` | اختیاری | پورت تزریقی Suga؛ پیش‌فرض `3000` |
| `CORS_ORIGIN` | عملاً الزامی | origin دقیق فرانت‌اند Cloudflare؛ در صورت نیاز جداشده با کاما |
| `CORS_ORIGINS` / `FRONTEND_URL` | اختیاری | تنظیمات origin جایگزین |
| `TIGRIS_ENDPOINT` | برای آپلود الزامی | `https://t3.storage.dev` |
| `TIGRIS_REGION` | برای آپلود الزامی | `auto` |
| `TIGRIS_BUCKET` | برای آپلود الزامی | نام Bucket خصوصی Tigris |
| `TIGRIS_ACCESS_KEY_ID` | برای آپلود الزامی | Access key تیگریس (`tid_...`)؛ فقط بک‌اند |
| `TIGRIS_SECRET_ACCESS_KEY` | برای آپلود الزامی | Secret key تیگریس (`tsec_...`)؛ فقط بک‌اند |
| متغیرهای موقت Job مهاجرت (منبع قدیمی `DBBYTE_*`) | فقط Job مهاجرت | هرگز در محیط اجرای Production تنظیم نمی‌شوند؛ فقط برای اجرای یک‌بارهٔ اسکریپت مهاجرت و پس از تأیید حذف می‌شوند |
| `VAPID_PUBLIC_KEY` | اختیاری | برای Web Push همراه کلید خصوصی |
| `VAPID_PRIVATE_KEY` | اختیاری | کلید خصوصی VAPID؛ هرگز افشا نشود |
| `VAPID_SUBJECT` | اختیاری | نشانی `mailto:` یا HTTPS |
| `LIVEKIT_API_KEY` | اختیاری | صدای بازی LiveKit |
| `LIVEKIT_API_SECRET` | اختیاری | Secret مربوط به LiveKit |
| `LIVEKIT_URL` | اختیاری | URL وب‌سوکت LiveKit |
| `HF_TOKEN` | اختیاری | دسترسی به اعتبارنامهٔ TURN در FastRTC |

**فرانت‌اند در Cloudflare**

| متغیر | محدوده | الزامی؟ | توضیح |
|---|---|---|---|
| `VITE_API_URL` | Build-time | در Production الزامی | origin نهایی Cloudflare؛ درخواست‌ها از Worker Proxy عبور می‌کنند |
| `VITE_VAPID_PUBLIC_KEY` | Build-time | اختیاری | فقط کلید عمومی VAPID |
| `BACKEND_ORIGIN` | Worker runtime | الزامی | origin عمومی Suga برای `worker/index.js` |

**قواعد امنیتی**

- هرگز اعتبارنامهٔ خصوصی را در متغیر `VITE_*` قرار ندهید؛ Vite آن را در JavaScript مرورگر کامپایل می‌کند.
- فایل `.env` دارای مقدار واقعی را Commit نکنید. `.env.example` فقط قالب است.
- Secretهای Production را در تنظیمات محیطی Suga/Cloudflare نگه دارید.
- JWT secret، کلید Ably، اعتبارنامهٔ MongoDB، کلیدهای Tigris، کلیدهای VAPID و توکن Hugging Face خودتان را بسازید.
- استقرار، دیتابیس، Bucket و دامنهٔ توسعه‌دهندهٔ اصلی را در نسخهٔ خودتان به کار نبرید.

### 6.9 بررسی نسخهٔ Production

- URL کلادفلر را با HTTPS باز کنید و بارگذاری فرانت‌اند را بررسی کنید.
- کاربر جدید بسازید و وارد شوید؛ کوکی و بازیابی نشست با `/auth/me` را بررسی کنید.
- پیام اتاق و DM بفرستید و رسیدن رویدادهای بلادرنگ را ببینید.
- فایل آپلود کنید؛ موفقیت `PUT` امضاشدهٔ Tigris و نمایش/دانلود `publicUrl` پس از امضا را بررسی کنید.
- تماس WebRTC ۱:۱ و در صورت نیاز تماس گروهی را تست کنید و اتصال TURN/STUN را بررسی کنید.
- در صورت نیاز Web Push، کمپ سه‌بعدی و صدای LiveKit را تست کنید.
- اگر خطای CORS یا کوکی دیدید، `CORS_ORIGIN` را با origin دقیق Cloudflare مقایسه و فعال بودن HTTPS را تأیید کنید.
- endpoint سلامت عمومی وجود ندارد. لاگ‌های Suga را برای `MongoDB connected` و `Server listening on port ...` بررسی کنید؛ `/api/livekit/health` فقط وضعیت LiveKit را نشان می‌دهد.

## 7. اجرای محلی

**Production Deployment** یعنی نسخهٔ عمومی با Cloudflare، Suga، Atlas، Tigris و Ably. **توسعهٔ محلی** یعنی اجرای دو پروژهٔ npm روی کامپیوتر خودتان برای تست. برای توسعهٔ محلی به دامنهٔ Production نیاز ندارید، ولی برای رفتار بلادرنگ به MongoDB و حساب Ably نیاز دارید.

### 7.1 پیش‌نیازها

- Node.js نسخهٔ **22** توصیه می‌شود. Vite 8 حداقل 20.19+/22.12+ می‌خواهد و `@ably/pubsub-server` مقدار `node >=22` را اعلام می‌کند.
- npm و Git.
- MongoDB محلی یا Atlas.
- کلید API سرویس Ably برای قابلیت‌های بلادرنگ.
- اختیاری: اعتبارنامهٔ Tigris برای آپلود، کلیدهای VAPID برای Push، LiveKit برای صدای بازی و `HF_TOKEN` برای TURN.

### 7.2 Clone و نصب

```bash
git clone <repository-url>
cd <repository-directory>
```

بک‌اند:

```bash
cd backend
npm ci
```

فرانت‌اند در ترمینال دوم:

```bash
cd <repository-directory>/frontend
npm ci
```

### 7.3 ساخت فایل‌های محیطی محلی

فایل `backend/.env` را از قالب ردیابی‌شدهٔ `backend/.env.example` بسازید و مقادیر لازم را وارد کنید. فایل نهایی `.env` همچنان توسط Git نادیده گرفته می‌شود و نباید Commit شود.

حداقل تنظیمات محلی بک‌اند:

```text
MONGODB_URI=mongodb://127.0.0.1:27017/bms-chat
JWT_SECRET=<your-own-local-secret>
ABLY_API_KEY=<your-own-ably-key>
```

اگر می‌خواهید آپلود فایل را تست کنید، مقادیر `TIGRIS_*` را اضافه کنید. یکپارچه‌سازی‌های اختیاری از `VAPID_*`، `LIVEKIT_*` و `HF_TOKEN` استفاده می‌کنند.

`frontend/.env` را فقط در صورت نیاز به تغییر پیش‌فرض‌ها بسازید:

```text
VITE_API_URL=http://localhost:3000
VITE_VAPID_PUBLIC_KEY=
```

مقادیر `VITE_` عمومی‌اند و در بستهٔ مرورگر کامپایل می‌شوند. هرگز کلید خصوصی را در آن‌ها نگذارید.

### 7.4 تنظیم MongoDB

اگر MongoDB روی سیستم شما اجرا می‌شود از `mongodb://127.0.0.1:27017/bms-chat` استفاده کنید، یا URI اختصاصی Atlas خودتان را بگذارید. بک‌اند در صورت شکست اتصال خارج می‌شود؛ پیش از اجرا `MONGODB_URI` را بررسی کنید.

### 7.5 اجرای بک‌اند و فرانت‌اند

ترمینال بک‌اند:

```bash
cd backend
npm run dev
```

این دستور `nodemon -q src/server.js` را اجرا می‌کند و پیش از گوش‌دادن روی `0.0.0.0:3000` به MongoDB وصل می‌شود. برای اجرای بدون watch از `npm start` استفاده کنید.

ترمینال فرانت‌اند:

```bash
cd frontend
npm run dev
```

Vite روی `http://localhost:5001` گوش می‌دهد و مسیرهای `/api`، `/auth` و `/upload` را به `VITE_API_URL` (پیش‌فرض `http://localhost:3000`) پراکسی می‌کند. بسیاری از helperهای API نیز از `VITE_API_URL` مطلق استفاده می‌کنند؛ در توسعهٔ بدون Worker کلادفلر، آن را روی آدرس بک‌اند نگه دارید.

### 7.6 اجرای هم‌زمان

در `frontend/` این اسکریپت وجود دارد:

```bash
npm start
```

این دستور با `concurrently` بک‌اند و Vite را اجرا می‌کند. برای دیباگ، دو ترمینال بهتر است. `npm start` ریشه به اسکریپت‌های تعریف‌نشده اشاره می‌کند و دستور پشتیبانی‌شده نیست.

### 7.7 تست محلی

- `http://localhost:5001` را باز کنید.
- ثبت‌نام/ورود، ساخت یا ورود به اتاق، ارسال پیام و بازکردن DM را تست کنید.
- رسیدن رویدادهای بلادرنگ Ably را بررسی کنید.
- اگر `TIGRIS_*` تنظیم شده، فایل آپلود کنید.
- تماس ۱:۱ را تست کنید؛ مجوز رسانهٔ مرورگر و secure context لازم است.
- در `frontend/` دستورهای `npm run lint` و `npm run build` را اجرا کنید. مجموعه تست خودکار وجود ندارد.
- کوکی‌ها همیشه `Secure` هستند؛ مقدار `SameSite` با `COOKIE_SAMESITE` قابل تنظیم است (پیش‌فرض `none` برای cross-origin؛ برای same-site از `lax` استفاده کنید). رفتار کوکی روی HTTP محلی ممکن است متفاوت باشد و کلاینت از Bearer token هم پشتیبانی می‌کند.

## 8. ساختار پروژه

```text
.
├── README.md
├── READMEFA.md
├── LICENSE
├── docs/
│   └── assets/                 # custom SVG documentation artwork
├── frontend/
│   ├── .env.example            # tracked environment template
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
│   ├── .env.example            # tracked environment template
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
> فایل‌های `.env.example` ردیابی‌شده، قالب‌های امن هستند. فایل‌های نهایی `.env` همچنان توسط Git نادیده گرفته می‌شوند؛ اطلاعات واقعی را هرگز commit نکنید. دارایی‌های مستندات فقط منبع طراحی برای GitHub هستند و توسط برنامه بارگذاری نمی‌شوند.

## 9. نیازمندی‌های سیستم

- Node.js نسخهٔ **22** توصیه می‌شود. Vite 8 به **20.19+ یا 22.12+** نیاز دارد و وابستگی بک‌اند `@ably/pubsub-server` مقدار **Node >=22** را اعلام می‌کند.
- یک نمونهٔ MongoDB محلی یا میزبانی‌شده.
- دسترسی شبکه به Ably برای قابلیت‌های بلادرنگ.
- مرورگر جدید سازگار با WebRTC. برای کوکی امن، دسترسی دوربین/میکروفون و APIهای Push در استقرار HTTPS لازم است.

## 10. پیش‌نیازها

برای چت محلی پایه، MongoDB، یک `JWT_SECRET` خصوصی و کلید API سرویس Ably را پیکربندی کنید. آپلود فایل به Object Storage نیاز دارد. اعتبارنامه‌های LiveKit و VAPID و TURN مبتنی بر Hugging Face، یکپارچه‌سازی‌های اختیاری هستند. بخش [پیکربندی متغیرهای محیطی](#12-پیکربندی-متغیرهای-محیطی) را ببینید.

### لینک‌های تأییدشدهٔ رسمی

- MongoDB Atlas: [ثبت‌نام Atlas](https://www.mongodb.com/cloud/atlas/register)، [مستندات Connection String](https://www.mongodb.com/docs/manual/reference/connection-string/).
- Ably: [ساخت حساب/برنامه](https://ably.com/)، [مستندات رسمی احراز هویت توکنی](https://ably.com/docs/auth/token).
- Tigris: [کنسول](https://console.storage.dev)، [مستندات](https://www.tigrisdata.com/docs/)، [سازگاری S3](https://www.tigrisdata.com/docs/sdks/s3/). Endpoint، Region، Bucket و CORS را در کنسول خودتان بررسی کنید.
- LiveKit: [داشبورد LiveKit Cloud](https://cloud.livekit.io/)، [مستندات توکن و مجوزها](https://docs.livekit.io/frontends/reference/tokens-grants/).
- Hugging Face: [تنظیمات Access Token](https://huggingface.co/settings/tokens).
- endpointهای FastRTC برای اعتبارنامهٔ TURN در `backend/src/routes/turnCredentials.js` تعریف شده‌اند و با `HF_TOKEN` به‌صورت سمت سرور فراخوانی می‌شوند؛ لینک ثبت‌نام عمومی نیستند.
- Web Push: [مستندات web-push و تولید کلید VAPID](https://github.com/web-push-libs/web-push#command-line).
- رفتار متغیرهای Vite: [متغیرهای محیطی و modeها](https://vite.dev/guide/env-and-mode).
- مراجع استقرار: [ثبت‌نام Vercel](https://vercel.com/signup) و [مستندات آن](https://vercel.com/docs)، [داشبورد Cloudflare Workers](https://dash.cloudflare.com/?to=/:account/workers-and-pages/templates) و [مستندات آن](https://developers.cloudflare.com/workers/).

## 11. راهنمای نصب

برای جریان کامل محلی، [فصل ۷](#7-اجرای-محلی) را ببینید. این بخش مرجع فشردهٔ نصب است. هر پروژه را از پوشهٔ خودش اجرا کنید. در Windows PowerShell، macOS و Linux دستورهای `cd` و npm یکسان هستند (برای بک‌اند و فرانت‌اند دو ترمینال باز کنید):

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

## 12. پیکربندی متغیرهای محیطی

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
| `COOKIE_SAMESITE` | اختیاری (پیش‌فرض `none`) | سیاست SameSite کوکی: `none` (cross-origin)، `lax` یا `strict` (same-site). |
| `PORT` | اختیاری (پیش‌فرض `3000`) | پورت گوش‌دادن Express. |
| `CORS_ORIGIN` | اختیاری | originهای اضافی مجاز مرورگر، جداشده با کاما؛ بر `CORS_ORIGINS` و `FRONTEND_URL` اولویت دارد. |
| `CORS_ORIGINS` | اختیاری | فهرست جایگزین originهای اضافی، جداشده با کاما. |
| `FRONTEND_URL` | اختیاری | آخرین متغیر جایگزین برای تنظیم origin. originهای پیش‌فرض همچنان مجازند. |
| `ABLY_API_KEY` | برای عملکرد بلادرنگ برنامه الزامی | کلید API سمت سرور Ably برای صدور توکن، انتشار و بررسی حضور. در [Ably](https://ably.com/) برنامه/کلید بسازید. هرگز به مرورگر ندهید. |
| `TIGRIS_ENDPOINT` | برای آپلود فایل الزامی | Endpoint سازگار با S3 تیگریس (`https://t3.storage.dev`)؛ بک‌اند از آن به‌عنوان endpoint کلاینت S3 استفاده می‌کند. |
| `TIGRIS_REGION` | برای آپلود فایل الزامی | Region امضای تیگریس؛ `auto` بماند. |
| `TIGRIS_BUCKET` | برای آپلود فایل الزامی | نام Bucket خصوصی تیگریس. |
| `TIGRIS_ACCESS_KEY_ID` | برای آپلود فایل الزامی | Access key تیگریس (`tid_...`)؛ فقط بک‌اند. |
| `TIGRIS_SECRET_ACCESS_KEY` | برای آپلود فایل الزامی | Secret key تیگریس (`tsec_...`)؛ فقط بک‌اند. |
| متغیرهای موقت Job مهاجرت (منبع قدیمی `DBBYTE_*`) | فقط Job مهاجرت | فقط به اسکریپت یک‌بارهٔ مهاجرت خارج از زمان اجرای Production داده می‌شوند و پس از تأیید حذف می‌شوند. بک‌اند آن‌ها را نمی‌خواند. |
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
| `VITE_API_URL` | در توسعه محلی اختیاری (پیش‌فرض `http://localhost:3000`)؛ در Production الزامی | نشانی پایهٔ API فرانت‌اند. برای فراخوانی مستقیم Suga از آدرس بک‌اند و برای Worker Proxy از origin عمومی Cloudflare استفاده کنید. پیش از Build تنظیم کنید. |
| `VITE_VAPID_PUBLIC_KEY` | اختیاری؛ برای اشتراک مرورگر در Push لازم است | بخش عمومی همان جفت کلید VAPID بک‌اند. عمومی‌بودن آن عمدی است؛ بخش خصوصی را هرگز در متغیر Vite قرار ندهید. |

تنظیم محلی `VITE_SOCKET_URL` توسط کد فعلی فرانت‌اند استفاده نمی‌شود و عمداً در قالب نیست. Vite متغیرهای دارای پیشوند را در کد کلاینت قابل دسترسی می‌کند؛ [مستندات محیطی Vite](https://vite.dev/guide/env-and-mode) را ببینید.

### ساخت اعتبارنامه‌های سرویس‌های خارجی

1. **MongoDB:** در [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) حساب/Deployment بسازید، کاربر دیتابیس و دسترسی شبکهٔ بک‌اند را تنظیم کنید و رشتهٔ اتصال Node.js را از روند اتصال Deployment در `MONGODB_URI` بگذارید. برای توسعهٔ کاملاً محلی، MongoDB را محلی اجرا کنید. دسترسی و محدودیت‌های Free Tier متغیر است؛ [قیمت‌گذاری فعلی](https://www.mongodb.com/pricing) را بررسی کنید.
2. **Ably:** در [Ably](https://ably.com/) حساب/برنامه بسازید، API key را از داشبورد کپی و در `ABLY_API_KEY` قرار دهید. برنامه از طریق API خود اعتبارنامهٔ کوتاه‌عمر می‌گیرد. کلید API را به کد مرورگر/Vite ندهید. دربارهٔ سهمیهٔ رایگان ادعایی نمی‌شود؛ جزئیات طرح جاری ارائه‌دهنده را بررسی کنید.
3. **Tigris:** [کنسول Tigris](https://console.storage.dev) را باز کنید، Bucket خصوصی و Access key با دسترسی **ReadWrite** همان Bucket بسازید و Endpoint، Region، Bucket و کلیدها را به پنج متغیر `TIGRIS_*` نگاشت کنید. CORS باکت را برای درخواست‌های امضاشدهٔ `PUT`/`GET`/`HEAD` مرورگر از origin فرانت‌اند تنظیم کنید. فایل‌های جدید خصوصی‌اند و بک‌اند پس از احراز هویت URL امضاشدهٔ کوتاه‌عمر می‌دهد. اگر شیءهای قدیمی دارید، مهاجرت یک‌باره و بازنویسی ارجاع‌های MongoDB را مطابق [docs/STORAGE_MIGRATION_TIGRIS.md](docs/STORAGE_MIGRATION_TIGRIS.md) پیش از تغییر بک‌اند اجرا کنید. Tigris تنها ارائه‌دهندهٔ ذخیره‌سازی در زمان اجراست.
4. **LiveKit (صدای بازی اختیاری):** در [LiveKit Cloud](https://cloud.livekit.io/) پروژه بسازید، API key و secret را در `LIVEKIT_API_KEY` و `LIVEKIT_API_SECRET` بگذارید و WebSocket URL را در `LIVEKIT_URL` تنظیم کنید. نبودن کلیدها صدور توکن را غیرفعال می‌کند؛ بازی بدون صدای LiveKit هم قابل اجراست. [قیمت‌گذاری جاری](https://livekit.com/pricing) را ببینید؛ سهمیه‌ای فرض نشده است.
5. **Web Push (اختیاری):** با `npx web-push generate-vapid-keys --json` یک جفت VAPID به‌صورت محلی تولید کنید؛ مقادیر عمومی/خصوصی را در متغیرهای بک‌اند بگذارید و فقط کلید عمومی را در `VITE_VAPID_PUBLIC_KEY` قرار دهید. برای `VAPID_SUBJECT` از نشانی تماس واقعی `mailto:` یا HTTPS استفاده کنید. این روند به حساب جداگانه‌ای متعلق به BMS نیاز ندارد. Web Push به اجازهٔ مرورگر، Service Worker فعال و origin امن در استقرار نیاز دارد (مرورگرها localhost را در توسعه محیط امن محسوب می‌کنند).
6. **اعتبارنامهٔ TURN (بهبود اختیاری):** `HF_TOKEN` یک Hugging Face access token است که در [تنظیمات Token](https://huggingface.co/settings/tokens) ساخته می‌شود. بک‌اند از endpointهای FastRTC تعریف‌شده در سورس برای اعتبارنامهٔ موقت استفاده می‌کند. بدون آن فقط Google STUN برمی‌گردد. این مخزن دسترس‌پذیری/سهمیهٔ endpointهای خارجی را تضمین نمی‌کند.

یکپارچه‌سازی ارسال ایمیل یا پیکربندی ایمیل وجود ندارد. برای مسیر Production، Bucket و اعتبارنامهٔ [Tigris](https://www.tigrisdata.com/) خودتان را مطابق [فصل ۶](#6-استقرار-نسخهٔ-تولیدی-خودتان) استفاده کنید.

## 13. راه‌اندازی فرانت‌اند

```bash
cd frontend
npm ci
npm run dev
```

Vite روی `http://localhost:5001` اجرا می‌شود و مسیرهای `/auth`، `/upload` و `/api` را به `VITE_API_URL` (پیش‌فرض `http://localhost:3000`) پراکسی می‌کند. بسیاری از helperهای API از URL مطلق `VITE_API_URL` استفاده می‌کنند؛ بنابراین هنگام میزبانی جداگانهٔ فرانت‌اند و بک‌اند آن را درست تنظیم کنید. برای مسیر Production پیشنهادی Cloudflare + Suga، [فصل ۶](#6-استقرار-نسخهٔ-تولیدی-خودتان) را دنبال کنید و `VITE_API_URL` را روی origin کلادفلر بگذارید تا درخواست‌ها از Worker Proxy عبور کنند. دستور `npm run lint`، ESLint را اجرا می‌کند؛ اسکریپت تست فرانت‌اند وجود ندارد.

## 14. راه‌اندازی بک‌اند

```bash
cd backend
npm ci
npm run dev
```

بک‌اند پیش از گوش‌دادن به MongoDB وصل می‌شود، تلاش می‌کند مهاجرت قدیمی اعضای اتاق را اجرا کند (خطای آن مانع شروع نیست) و روی `0.0.0.0:<PORT>` گوش می‌دهد (پیش‌فرض `3000`). دستور `npm start` همان سرور را بدون nodemon اجرا می‌کند. اسکریپت تست بک‌اند placeholder است و با خطا خارج می‌شود.

## 15. راه‌اندازی دیتابیس

MongoDB الزامی است. از MongoDB محلی یا Atlas استفاده و `MONGODB_URI` را تنظیم کنید. مدل‌های Mongoose از collectionهای `User`، `Room`، `Message`، `Notification`، `PushSubscription`، `GroupCall`، `CampPlacement` و `Upload` استفاده/ایجاد می‌کنند. هنگام شروع، مهاجرت اعضای قدیمی اتاق اجرا می‌شود.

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

## 16. ساخت نسخهٔ Production

```bash
cd frontend
npm ci
npm run build
```

این دستور `frontend/dist` را می‌سازد. مسیر پیشنهادی استقرار با میزبان‌های جداگانه در [فصل ۶](#6-استقرار-نسخهٔ-تولیدی-خودتان) توضیح داده شده است. به‌عنوان جایگزین، برای استفاده از Express به‌عنوان سرور یکپارچهٔ وب/API، ابتدا فرانت‌اند را بسازید و سپس بک‌اند را اجرا کنید:

```bash
cd backend
npm ci
npm start
```

سرور preview ویت روی پورت `5000` است (`npm run preview`) و ابزار پیش‌نمایش است، نه سرور Production. `npm run lint` را از `frontend/` اجرا کنید. مجموعه تست خودکار پیکربندی نشده است.

## 17. عملیات و نکات میزبانی

این فصل یادداشت‌های عملیاتی را حفظ می‌کند که مکمل راهنمای کامل [فصل ۶](#6-استقرار-نسخهٔ-تولیدی-خودتان) هستند. برای استقرار اولیه از فصل ۶ استفاده کنید؛ این یادداشت‌ها برای موارد لبه‌ای Build/میزبانی هستند.

- Runtime مبتنی بر Node.js 22 و سازگار با Vite 8، دسترسی به MongoDB و محل امن برای تنظیمات/Secretها فراهم کنید.
- فرانت‌اند را با `VITE_API_URL` و `VITE_VAPID_PUBLIC_KEY` مختص استقرار Build کنید. مقادیر Vite در زمان Build در دسترس کلاینت قرار می‌گیرند.
- بک‌اند Express را با `MONGODB_URI`، `JWT_SECRET`، `ABLY_API_KEY` و اعتبارنامه‌های قابلیت‌های فعال مستقر کنید. `CORS_ORIGIN` را برای origin واقعی مرورگر تنظیم و HTTPS را فعال کنید.
- اگر Express، SPA را سرو می‌کند، `frontend/dist` را در مسیر نسبی مورد انتظار قرار دهید تا مسیر سرو SPA بک‌اند resolve شود.
- `frontend/vercel.json` مسیرهای API را به origin بک‌اند hard-coded بازنویسی می‌کند. `wrangler.jsonc` assetهای Build‌شده را سرو و `BACKEND_ORIGIN` را برای Cloudflare Worker تنظیم می‌کند. پیش از استقرار Fork این مقصدها را بازبینی کنید؛ این تنظیم‌ها با `.env.example` کنترل نمی‌شوند.
- Policy دسترسی، CORS و رفتار URL عمومی Bucket را تنظیم کنید. اعتبارنامه‌ها را فقط در مخزن Secret سمت سرور نگه دارید.
- در استقرار چندنمونه‌ای توجه کنید برخی وضعیت‌های تماس، تخصیص کاراکتر بازی، cacheها و rate limitها در حافظهٔ همان Process هستند. Ably/MongoDB این Mapهای حافظه‌ای را میان نمونه‌ها مشترک نمی‌کنند.

دموی تأییدشده روی [bms-chat.borhan13.workers.dev](https://bms-chat.borhan13.workers.dev) سرو می‌شود. فایل Dockerfile، Compose یا Pipeline مربوط به CI وجود ندارد. `npm start` ریشه معتبر نیست، چون به اسکریپت‌های تعریف‌نشده ارجاع دارد.

## 18. مستندات API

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
| `/upload` | `POST /presign`، `/complete` |

تاریخچهٔ پیام از عملیات ورود به اتاق و بازکردن DM برمی‌گردد؛ endpoint جداگانهٔ GET برای تاریخچه در این بک‌اند وجود ندارد. مسیر امضای آپلود به احراز هویت، عضویت اتاق و اعتبارسنجی فایل نیاز دارد؛ پس از PUT موفق، `/upload/complete` را صدا بزنید. برای جزئیات payload و پاسخ، سورس بک‌اند را بررسی کنید.

## 19. معماری ارتباط بلادرنگ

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

## 20. احراز هویت و امنیت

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

ثبت‌نام و ورود رمز عبور را با bcrypt Hash می‌کنند. Payload توکن JWT شامل شناسهٔ کاربر، username و یک `jti` یکتاست و پس از هفت روز منقضی می‌شود. کوکی‌های احراز هویت `httpOnly`، `Secure`، `SameSite` قابل تنظیم با `COOKIE_SAMESITE` (پیش‌فرض `none` برای cross-origin)، مسیر `/` و عمر هفت‌روزه دارند؛ کلاینت API همچنین می‌تواند توکن پاسخ را در Bearer بفرستد. فرانت‌اند نشست را با `GET /auth/me` بازیابی می‌کند.

> [!NOTE]
> احراز هویت در `backend/src/middleware/auth.js` یکدست شده است. مسیرهای محافظت‌شده JWT، وجود کاربر، ابطال نشست (`tokensValidAfter`) و در صورت نیاز عضویت/نقش اتاق، دسترسی به پیام یا شرکت‌کنندهٔ تماس گروهی را بررسی می‌کنند. توکن‌های Ably فقط برای کانال‌های همان کاربر صادر می‌شوند. مسیر امضای آپلود به احراز هویت و بررسی عضویت اتاق، نوع MIME، حجم و سهمیهٔ کاربر نیاز دارد. توکن صدای LiveKit نیز عضویت در اتاق مقصد را الزامی می‌داند.

از HTTPS، اعتبارنامهٔ ذخیره‌سازی با حداقل مجوز و JWT secret یکتا استفاده کنید و هر اعتبارنامه‌ای را که احتمال افشایش وجود دارد تعویض کنید. Express محدودیت نرخ سراسری/API و محدودیت‌های اختصاصی مسیر دارد. شمارنده‌ها در حافظهٔ همان Process هستند و بین Replicaها به اشتراک گذاشته نمی‌شوند. CORS originهای پیش‌فرض و تنظیم‌شده را مجاز می‌کند؛ CORS را جایگزین احراز هویت یا مجوزدهی تلقی نکنید.

## 21. معماری WebRTC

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

## 22. معماری ماژول بازی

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

## 23. پشتیبانی PWA

`vite-plugin-pwa`، manifest و Service Worker مبتنی بر Workbox را با ثبت به‌روزرسانی خودکار تولید می‌کند. manifest زبان فارسی و جهت RTL، حالت standalone، آیکون‌ها و رنگ برنامه را مشخص می‌کند. تنظیمات، `public/push-sw.js` را برای پردازش Push به Service Worker تولیدشده وارد می‌کند، فایل‌های بزرگ بازی/Draco را از precache کنار می‌گذارد و سقف ۱۰ MiB برای هر فایل precache دارد. در پیکربندی فعلی Vite، گزینه‌های PWA در حالت توسعه نیز فعال‌اند. Push علاوه بر این به تنظیم VAPID، اجازهٔ مرورگر و context امن پشتیبانی‌شده نیاز دارد.

## 24. سرویس‌ها و یکپارچه‌سازی‌های خارجی

| سرویس | نقش | الزامی؟ | اعتبارنامه/منبع |
|---|---|---|---|
| MongoDB (محلی یا Atlas) | دادهٔ پایدار برنامه | بله | `MONGODB_URI`؛ رشتهٔ Atlas یا URI محلی |
| Ably | Pub/Sub و Presence بلادرنگ | برای قابلیت بلادرنگ لازم است | `ABLY_API_KEY` فقط سمت سرور |
| Tigris | آپلود فایل | فقط برای آپلود | پنج تنظیم `TIGRIS_*`؛ [کنسول Tigris](https://console.storage.dev) |
| LiveKit | صدای مکانی اختیاری بازی | خیر | سه تنظیم `LIVEKIT_*` |
| Hugging Face و endpointهای FastRTC تعریف‌شده | دریافت اختیاری اعتبارنامهٔ موقت TURN | خیر؛ STUN جایگزین دارد | `HF_TOKEN` |
| Web Push/VAPID | تحویل Push مرورگر | اختیاری | جفت VAPID تولیدشدهٔ محلی؛ کلید عمومی در Vite نیز قرار می‌گیرد |
| Cloudflare Workers | میزبانی پیشنهادی فرانت‌اند + پراکسی API | مسیر Production پیشنهادی | [Cloudflare](https://www.cloudflare.com/)؛ `wrangler.jsonc` |
| Suga | میزبانی پیشنهادی بک‌اند | مسیر Production پیشنهادی | [داشبورد Suga](https://dashboard.suga.app/)؛ متغیرهای محیطی بک‌اند |
| Vercel | تنظیم rewrite اختیاری فرانت‌اند موجود در مخزن | خیر | `frontend/vercel.json` موجود؛ مقصد بک‌اند آن hard-coded است |

لینک‌های میزبانی: [داشبورد Suga](https://dashboard.suga.app/)، [داشبورد Cloudflare Workers](https://dash.cloudflare.com/?to=/:account/workers-and-pages/templates)، [کنسول Tigris](https://console.storage.dev)، [ثبت‌نام Vercel](https://vercel.com/signup). یکپارچه‌سازی ایمیل وجود ندارد. پروژه یکپارچه‌سازی کاربردی Redis ندارد و وابستگی ذخیره‌سازی استفاده‌نشده حذف شده است. محدودیت/قیمت سرویس‌ها ممکن است تغییر کند؛ به‌جای اتکا به سهمیهٔ تأییدنشده، لینک‌های ارائه‌دهنده را بررسی کنید.

## 25. عیب‌یابی

- **بک‌اند پیش از گوش‌دادن خارج می‌شود:** `MONGODB_URI`، دسترسی دیتابیس و دسترسی شبکهٔ Atlas را بررسی کنید؛ شروع سرور به اتصال موفق وابسته است.
- **بلادرنگ/چت متصل نیست:** `ABLY_API_KEY` بک‌اند و دسترسی فرانت‌اند به `VITE_API_URL` و `/api/ably/auth` را بررسی کنید.
- **کوکی ورود ذخیره نمی‌شود:** کوکی‌ها همیشه `Secure` هستند و `SameSite` برای cross-origin پیش‌فرض `none` است؛ برای same-site از `lax` استفاده کنید. سیاست مرورگر و رفتار جایگزین Bearer token را بررسی کنید. Production باید HTTPS و CORS دارای credentials درست داشته باشد.
- **درخواست API به میزبان اشتباه می‌رود:** helperهای مستقیم از `VITE_API_URL` زمان Build استفاده می‌کنند. پیش از `npm run build` آن را تنظیم کنید؛ rewriteهای Vercel/Worker درخواست مطلق به میزبان دیگر را تغییر نمی‌دهند.
- **آپلود ناموفق است:** هر پنج تنظیم `TIGRIS_*`، دسترسی ReadWrite کلید روی Bucket، CORS باکت برای `PUT`/`GET`/`HEAD` مرورگر، endpoint/region و مهاجرت شیءهای قدیمی در صورت 404 بودن فایل‌های قدیمی را بررسی کنید. برای تست تشخیصی `cd backend && npm run storage:verify` را اجرا کنید.
- **تماس در شبکه‌های محدود شکست می‌خورد:** مجوز دوربین/میکروفون، HTTPS، دسترسی سرویس TURN و NAT/Firewall را بررسی کنید. STUN تنها برای همهٔ شبکه‌ها کافی نیست.
- **صدای بازی در دسترس نیست:** هر سه تنظیم `LIVEKIT_*` و `/api/livekit/health` را بررسی کنید؛ عملکرد اصلی بازی به صدای LiveKit وابسته نیست.
- **Push در دسترس نیست:** تطابق کلید عمومی/خصوصی VAPID، کلید عمومی فرانت‌اند، HTTPS، مجوز و ثبت Service Worker را بررسی کنید.
- **خطای Engine در Vite/Node:** از Node.js 20.19+ یا 22.12+ مطابق نیاز Vite 8 استفاده کنید.
- **`npm start` ریشه شکست می‌خورد:** اسکریپت‌ها را از `frontend/` و `backend/` اجرا کنید؛ اسکریپت ریشه به فرمان‌های تعریف‌نشده اشاره می‌کند.

## 26. مشارکت

1. مخزن را Fork و یک شاخهٔ متمرکز ایجاد کنید.
2. وابستگی‌های فرانت‌اند و بک‌اند را در پوشه‌های جداگانه نصب کنید.
3. Secretها را commit نکنید و فایل‌های محلی `.env` نامرتبط را تغییر ندهید.
4. برای تغییرات فرانت‌اند، `npm run lint` را از `frontend/` و پیش از ارسال `npm run build` را اجرا کنید. بک‌اند در حال حاضر تست خودکار ندارد.
5. رفتار تغییرکرده، تغییرات پیکربندی و بررسی‌های انجام‌شده را در Pull Request توضیح دهید.

برای اثر هنری مستندات، SVGهای `docs/assets/` را ویرایش کنید. پالت مشترک در `docs/assets/design-tokens.css` ثبت شده است؛ این فایل فقط مرجع طراحی است و GitHub آن را بارگذاری نمی‌کند. به READMEها `<style>` یا JavaScript اضافه نکنید، چون GitHub آن‌ها را حذف یا نادیده می‌گیرد.

## 27. مجوز

BMS Chat تحت مجوز **MIT** منتشر شده است. متن کامل در [LICENSE](./LICENSE) قرار دارد.

حق نشر (c) 2026 Green. Rose.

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
