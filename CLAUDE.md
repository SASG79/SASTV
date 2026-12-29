# تعليمات Claude لهذا المستودع

- لا تضف أي سطر `Co-Authored-By: Claude ...` ولا `Claude-Session: ...` ولا أي رابط claude.ai في رسائل الـ commits أو أوصاف الـ PR أو ملاحظات الإصدارات.
- رسالة الـ commit تكون عن التغيير نفسه فقط.
- كود واجهة التلفزيون الرئيسي يتعدّل في `app/src/main/js-src/tv/*.js`، وبعدها شغّل `node scripts/build-tv.mjs` عشان يتولّد `assets/www/js/tv.js` (لا تعدّل tv.js مباشرة).
