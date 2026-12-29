const CANONICAL = 'sastv.i-qr.in';
const REPO = 'SASG79/SASTV', BRANCH = 'main', DIR = 'website';
const APK = 'https://github.com/' + REPO + '/releases/latest/download/SASTV.apk';
const TYPES = { woff2: 'font/woff2', html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'application/javascript; charset=utf-8', svg: 'image/svg+xml', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', ico: 'image/x-icon', json: 'application/json', webmanifest: 'application/manifest+json', xml: 'application/xml; charset=utf-8', txt: 'text/plain; charset=utf-8' };
const SOON = '<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>SASTV</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0a1220;color:#f3efe4;font-family:Tahoma,sans-serif;text-align:center"><div><h1 style="color:#e8be5e;letter-spacing:3px">SASTV</h1><p>واجهة عربية لتلفزيونات Android TV و Google TV</p><p style="color:#a3afc6">الموقع قيد التجهيز، ارجع لنا قريباً</p></div></body></html>';
const NOT_FOUND = '<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>404 — SASTV</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0a1220;color:#f3efe4;font-family:Tahoma,sans-serif;text-align:center"><div><h1 style="color:#e8be5e;letter-spacing:3px">404</h1><p>الصفحة غير موجودة — Page not found</p><p><a style="color:#e8be5e" href="/">الرئيسية</a> • <a style="color:#e8be5e" href="/en/">Home</a></p></div></body></html>';

function secure(h) {
  h.set('x-content-type-options', 'nosniff');
  h.set('referrer-policy', 'strict-origin-when-cross-origin');
  h.set('x-frame-options', 'SAMEORIGIN');
  h.set('strict-transport-security', 'max-age=31536000');
  h.set('cross-origin-opener-policy', 'same-origin');
  h.set('permissions-policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
  return h;
}
function b64(buf) { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
// السكربتات المضمّنة في الصفحة يُسمح لها ببصمتها فقط، فأي سكربت يُحقن في الصفحة ما يشتغل
async function csp(html) {
  const hashes = [];
  const re = /<script>([\s\S]*?)<\/script>/g; let m;
  while ((m = re.exec(html))) hashes.push("'sha256-" + b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(m[1]))) + "'");
  return ["default-src 'self'", "script-src 'self' " + hashes.join(' '), "style-src 'self' 'unsafe-inline'", "font-src 'self'", "img-src 'self' data:", "connect-src 'self'", "manifest-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'", 'upgrade-insecure-requests'].join('; ');
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.hostname !== CANONICAL) { url.hostname = CANONICAL; url.protocol = 'https:'; url.port = ''; return Response.redirect(url.toString(), 301); }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: secure(new Headers({ allow: 'GET, HEAD', 'content-type': TYPES.txt })) });
    let path;
    try { path = decodeURIComponent(url.pathname); } catch (e) { return new Response('Bad request', { status: 400, headers: secure(new Headers({ 'content-type': TYPES.txt })) }); }
    if (path.includes('..') || path.includes('\\') || path.includes('\0') || path.length > 200) return new Response('Bad request', { status: 400, headers: secure(new Headers({ 'content-type': TYPES.txt })) });
    const low = path.toLowerCase();
    // موقع تقريبي من عنوان الشبكة (من Cloudflare نفسه، بدون أي خدمة خارجية ولا حفظ) — يستخدمه التطبيق لاختيار المدينة تلقائياً
    if (low === '/geo') {
      const cf = request.cf || {};
      const body = JSON.stringify({ lat: +cf.latitude || null, lng: +cf.longitude || null, city: cf.city || '', region: cf.region || '', country: cf.country || '', tz: cf.timezone || '' });
      return new Response(request.method === 'HEAD' ? null : body, { headers: secure(new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' })) });
    }
    // ملف التطبيق يمر من هنا بدل التحويل لـ GitHub: التلفزيونات القديمة (أندرويد ٦) ما تعرف شهادات GitHub الجديدة، وتعرف شهادة هذا الموقع
    if (low === '/download' || low === '/download/' || low === '/download/sastv.apk' || low === '/sastv.apk') {
      try {
        const r = await fetch(APK, { redirect: 'follow', cf: { cacheTtl: 600, cacheEverything: true } });
        if (!r.ok) return Response.redirect(APK, 302);
        const h = secure(new Headers({ 'content-type': 'application/vnd.android.package-archive', 'content-disposition': 'attachment; filename="SASTV.apk"', 'cache-control': 'public, max-age=600' }));
        const len = r.headers.get('content-length'); if (len) h.set('content-length', len);
        return new Response(request.method === 'HEAD' ? null : r.body, { headers: h });
      } catch (e) { return Response.redirect(APK, 302); }
    }
    if (low === '/en' || low === '/ar') return Response.redirect('https://' + CANONICAL + (low === '/en' ? '/en/' : '/') + url.search, 301);
    if (path.endsWith('/index.html')) return Response.redirect('https://' + CANONICAL + path.slice(0, -10) + url.search, 301);
    if (path.endsWith('/')) path += 'index.html';
    const ext = (path.split('.').pop() || '').toLowerCase();
    const lang = path.startsWith('/en/') ? 'en' : 'ar';
    const src = 'https://raw.githubusercontent.com/' + REPO + '/' + BRANCH + '/' + DIR + path;
    const up = await fetch(src, { cf: { cacheTtlByStatus: { '200-299': 300, '404': 30, '500-599': 0 } } });
    if (!up.ok) {
      if (path === '/index.html') return new Response(SOON, { status: 503, headers: secure(new Headers({ 'content-type': TYPES.html, 'retry-after': '300' })) });
      return new Response(NOT_FOUND, { status: 404, headers: secure(new Headers({ 'content-type': TYPES.html, 'cache-control': 'public, max-age=60' })) });
    }
    const h = secure(new Headers());
    h.set('content-type', TYPES[ext] || 'application/octet-stream');
    h.set('cache-control', ext === 'html' ? 'public, max-age=300' : (ext === 'xml' || ext === 'txt' || ext === 'webmanifest') ? 'public, max-age=3600' : 'public, max-age=604800');
    if (ext === 'html') {
      const html = await up.text();
      h.set('content-language', lang);
      h.set('content-security-policy', await csp(html));
      return new Response(request.method === 'HEAD' ? null : html, { headers: h });
    }
    if (!TYPES[ext]) h.set('content-disposition', 'attachment');
    return new Response(request.method === 'HEAD' ? null : up.body, { headers: h });
  }
};
