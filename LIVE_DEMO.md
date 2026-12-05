# رابط تشغيل سَرْد

- **الرابط الفعلي على GitHub Pages:** <https://ahmedalfied.github.io/sard/>
- **المستودع:** <https://github.com/ahmedalfied/sard>
- **التشغيل المحلي:** <http://127.0.0.1:5173/>

اسم الموقع والمستودع هو `sard`، والحساب المستخدم على GitHub هو `ahmedalfied`، ولذلك يكون رابط GitHub Pages بالشكل:

```text
https://ahmedalfied.github.io/sard/
```

## حالة النشر

تم إنشاء المستودع العام ورفع المشروع وتفعيل GitHub Pages بنجاح. الموقع منشور الآن على الرابط أعلاه، وأول عملية نشر اكتملت بنجاح.

## إعادة النشر

كل تعديل يُرفع إلى فرع `main` يعيد بناء الموقع ونشره تلقائيًا:

```powershell
git add .
git commit -m "وصف التعديل"
git push
```

يتولى الملف `.github/workflows/deploy.yml` تثبيت الحزم، وبناء الموقع، ونشر مجلد `dist` إلى GitHub Pages.

## أوامر مفيدة

```powershell
gh run list --repo ahmedalfied/sard
gh run watch --repo ahmedalfied/sard
```

أو تابع عمليات النشر من:

```text
https://github.com/ahmedalfied/sard/actions
```

## ملف التصدير

يوجد أرشيف جاهز للمشاركة أو النسخ الاحتياطي في جذر المشروع:

```text
sard-github-export.zip
```

وهو يحتوي على ملفات المصدر فقط، من دون `node_modules` أو `dist` أو سجل Git.
