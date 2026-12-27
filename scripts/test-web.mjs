// فحوصات الواجهة: تتأكد إن كل ملفات JavaScript سليمة قبل البناء
// الاستخدام: node scripts/test-web.mjs app/src/main/assets/www
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const root = process.argv[2] || 'app/src/main/assets/www';
let fails = 0;
const ok = (cond, msg) => { if (cond) console.log('✓ ' + msg); else { console.error('✗ ' + msg); fails++; } };

for (const f of readdirSync(join(root, 'js')).filter((n) => n.endsWith('.js'))) {
  try { new vm.Script(readFileSync(join(root, 'js', f), 'utf8'), { filename: f }); ok(true, 'js/' + f); }
  catch (e) { ok(false, 'js/' + f + ': ' + e.message); }
}
for (const f of ['index.html', 'phone.html', 'safe.html']) {
  const html = readFileSync(join(root, f), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  try { scripts.forEach((s) => new vm.Script(s)); ok(true, f + ' (' + scripts.length + ' سكربت)'); }
  catch (e) { ok(false, f + ': ' + e.message); }
}

const tv = readFileSync(join(root, 'js/tv.js'), 'utf8');
const sha = new Function(tv.match(/function sha256[\s\S]*?\n  }\n/)[0] + 'return sha256;')();
for (const t of ['', 'abc', 'sastv-pin:2580', 'عربي'.repeat(40)]) {
  ok(sha(t) === createHash('sha256').update(t).digest('hex'), 'sha256 «' + t.slice(0, 12) + '»');
}
ok(/X-SAS-Key/.test(readFileSync(join(root, 'js/net.js'), 'utf8')), 'الواجهة ترسل مفتاح التلفزيون');
ok(/X-SASTV/.test(readFileSync(join(root, 'phone.html'), 'utf8')), 'لوحة الجوال ترسل ترويسة الحماية');
ok(/\/api\/pair/.test(readFileSync(join(root, 'phone.html'), 'utf8')), 'لوحة الجوال فيها الربط');
ok(!/innerHTML\s*=\s*html\b/.test(readFileSync(join(root, 'js/scene.js'), 'utf8')), 'scene.js ما يحط HTML خارجي');

if (fails) { console.error(fails + ' فحص فشل'); process.exit(1); }
console.log('كل الفحوصات نجحت');
