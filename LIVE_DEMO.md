# رابط تشغيل سَرْد

- **الرابط الفعلي على GitHub Pages:** <https://ahmedalfied.github.io/sard/>
- **المستودع:** <https://github.com/ahmedalfied/sard>
- **التشغيل المحلي:** <http://127.0.0.1:5173/>

اسم الموقع والمستودع هو `sard`، ولذلك يكون رابط GitHub Pages بالشكل:

```text
https://ahmedalfied.github.io/sard/
```

## طريقة النشر

1. أنشئ مستودعًا عامًا باسم `sard` في حساب GitHub باسم `ahmedalfied`.
2. ارفع ملفات المشروع إلى فرع `main`.
3. من **Settings → Pages** اختر **GitHub Actions** كمصدر للنشر.
4. سيعمل الملف `.github/workflows/deploy.yml` تلقائيًا على بناء الموقع ونشره.
5. بعد اكتمال أول عملية نشر سيصبح الرابط أعلاه هو رابط التشغيل المباشر.

## أوامر جاهزة

المستودع المحلي مهيّأ بالفعل على الفرع `main` مع `origin` مضبوطًا. بعد تسجيل الدخول إلى GitHub نفّذ:

```powershell
gh auth login
git push -u origin main
```

إذا لم يكن المستودع موجودًا بعد على GitHub، أنشئه أولًا:

```powershell
gh repo create ahmedalfied/sard --public
gh api --method POST repos/ahmedalfied/sard/pages -f build_type=workflow
git push -u origin main
```

أو استخدم واجهة GitHub: **New repository → sard → Public**، ثم ارفع المشروع، ثم من **Settings → Pages** اختر **GitHub Actions**.

> ملاحظة: الرابط أعلاه هو رابط GitHub Pages الخاص بالمستودع. لا يظهر المحتوى قبل إنشاء المستودع ورفع المشروع وتشغيل النشر.

## ملف التصدير

يوجد أرشيف جاهز للمشاركة أو النسخ الاحتياطي في جذر المشروع:

```text
sard-github-export.zip
```

وهو يحتوي على ملفات المصدر فقط، من دون `node_modules` أو `dist` أو سجل Git.
