// يجمع ملفات الواجهة الصغيرة (app/src/main/js-src/tv/*.js) في ملف واحد js/tv.js بالترتيب.
// الملفات الصغيرة هي اللي نعدّل فيها؛ tv.js يتولّد منها (وهو نفس الكود بالضبط، بدون أي تغيير).
// الاستخدام: node scripts/build-tv.mjs        ← يكتب tv.js
//            node scripts/build-tv.mjs --check ← يتأكد إن tv.js مطابق للملفات الصغيرة
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = 'app/src/main/js-src/tv', out = 'app/src/main/assets/www/js/tv.js';
const parts = readdirSync(dir).filter((f) => f.endsWith('.js')).sort();
const code = parts.map((f) => readFileSync(join(dir, f), 'utf8')).join('');
if (process.argv.includes('--check')) {
  if (readFileSync(out, 'utf8') !== code) { console.error('tv.js مو مطابق لملفات js-src/tv — شغّل: node scripts/build-tv.mjs'); process.exit(1); }
  console.log(`tv.js مطابق (${parts.length} ملفات)`);
} else {
  writeFileSync(out, code);
  console.log(`كتبنا tv.js من ${parts.length} ملفات`);
}
