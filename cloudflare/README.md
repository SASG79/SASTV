# Cloudflare Worker لموقع sastv.i-qr.in

نسخة من كود الـ Worker المنشور باسم `sastv`. يجيب ملفات مجلد `website` من فرع main في GitHub ويضيف ترويسات الأمان:

- `Content-Security-Policy`: السكربتات المضمّنة في الصفحة يُسمح لها ببصمة SHA-256 تنحسب لكل صفحة، فأي سكربت محقون ما يشتغل.
- `HSTS`، و `X-Frame-Options`، و `nosniff`، و `Referrer-Policy`، و `Permissions-Policy`، و `COOP`.
- يقبل GET و HEAD بس، ويرد 400 على الروابط المشوّهة، ويحوّل `/en` و `/…/index.html` للرابط الأساسي.
- `content-language` حسب الصفحة (ar أو en)، وصفحة 404 بالعربي والإنجليزي.

التعديل على هذا الملف ما ينشره تلقائياً: لازم يُرفع للـ Worker من لوحة Cloudflare أو بالـ API.
