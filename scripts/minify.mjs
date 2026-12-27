// يصغّر ملفات الواجهة (JS و CSS و HTML) قبل بناء التطبيق في GitHub Actions.
// الملفات في المستودع تبقى مقروءة، والتصغير على نسخة البناء بس.
// الاستخدام: node scripts/minify.mjs app/src/main/assets/www
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { transform } from 'esbuild';
import { minify as minifyHtml } from 'html-minifier-terser';

const root = process.argv[2] || 'app/src/main/assets/www';
const target = ['chrome49']; // أقدم WebView ندعمه (أندرويد ٥ و٦)
let before = 0, after = 0;

function walk(d) {
  return readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

for (const f of walk(root)) {
  const ext = extname(f);
  if (!['.js', '.css', '.html'].includes(ext)) continue;
  const src = readFileSync(f, 'utf8');
  let out;
  if (ext === '.html') {
    out = await minifyHtml(src, {
      collapseWhitespace: true, conservativeCollapse: true, removeComments: true,
      minifyCSS: true, minifyJS: { ecma: 5, compress: { passes: 1 }, mangle: true },
    });
  } else {
    // بدون تغيير أسماء المتغيرات العامة: الملفات تتشارك window.*
    out = (await transform(src, { loader: ext.slice(1), minify: true, target, charset: 'utf8', legalComments: 'none' })).code;
  }
  before += Buffer.byteLength(src); after += Buffer.byteLength(out);
  writeFileSync(f, out);
  console.log(`${f}: ${(Buffer.byteLength(src) / 1024).toFixed(1)} → ${(Buffer.byteLength(out) / 1024).toFixed(1)} KB`);
}
console.log(`المجموع: ${(before / 1024).toFixed(0)} → ${(after / 1024).toFixed(0)} KB`);
