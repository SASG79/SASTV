/* SASTV — طلبات الواجهة للخادم المحلي: مفتاح التلفزيون + ترويسة تمنع المواقع الثانية من إرسال أوامر */
(function () {
  'use strict';
  var key = '';
  try {
    var m = /[#&]k=([0-9a-f]{16,})/.exec(location.hash);
    if (m) { key = m[1]; sessionStorage.setItem('sasKey', key); history.replaceState(null, '', location.pathname + location.search); }
    else key = sessionStorage.getItem('sasKey') || '';
  } catch (e) { }
  // المواقع اللي شهاداتها من Let's Encrypt تمر عبر وسيط التطبيق (/px)، لأن التلفزيونات القديمة
  // (أندرويد ٦ و٧) ما تعرف جذورها، فتفشل صور الخلفية والطقس والإذاعة.
  var PX = /^https:\/\/([a-z0-9-]+\.)*(wikimedia\.org|open-meteo\.com|radiojar\.com|espn\.com|er-api\.com|sastv\.i-qr\.in)(\/|$)/i;
  var useProxy = location.hostname === '127.0.0.1';
  window.px = function (u) { return useProxy && typeof u === 'string' && PX.test(u) ? '/px?u=' + encodeURIComponent(u) : u; };
  var f = window.fetch;
  if (!f) return;
  window.fetch = function (url, opt) {
    var u = typeof url === 'string' ? url : (url && url.url) || '';
    var pu = window.px(u);
    if (pu !== u) return f.call(window, pu, opt);
    if (/^\/(?!\/)/.test(u) || u.indexOf(location.origin + '/') === 0) {
      opt = opt || {};
      var h = {}, src = opt.headers || {};
      for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) h[k] = src[k];
      h['X-SASTV'] = '1';
      if (key) h['X-SAS-Key'] = key;
      var o = {};
      for (var p in opt) if (Object.prototype.hasOwnProperty.call(opt, p)) o[p] = opt[p];
      o.headers = h;
      return f.call(window, url, o);
    }
    return f.apply(window, arguments);
  };
})();
