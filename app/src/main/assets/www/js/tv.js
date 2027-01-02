/* SASTV — منطق واجهة التلفزيون */
(function () {
  'use strict';
  var D = window.SASDATA;
  var VERSION = '4.10.4';
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function pad(n, w) { n = String(n); while (n.length < (w || 2)) n = '0' + n; return n; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ================================================================ الإعدادات
  var DEF = { ramadan: 'auto', suhoor: 45, afterAdhkar: true, matchAlert: true, mtOrder: [], mtHide: [], showCode: false, adhanLen: 'full', adhanVol: 0, homeKeep: true, adhanVoice: 'madinah', ui: 'cinema', accent: 'auto', cards: 'glass', bgScene: 'city', hadith: true, pinned: [], introSound: 'cine', eyeCare: true, textSize: 'normal', glass: 'auto', kiosk: false, kioskApps: [], pin: '', brand: 'SASTV', welcome: true, welcomeMsg: '', autostart: true, phone: true, video: 'full', salawat: 45, kahf: true, theme: 'live', team: '', prices: true, city: 'auto', method: 'umm', asr: 1, adhan: true, remind: true, iqama: true, h24: false,
              screensaver: 10, bgCity: 'auto', bgAnim: true, bgPhotos: true, autoUpdate: true, bgAdhan: true, bgSound: true, reciter: 'afs', reciterName: 'مشاري العفاسي',
              reciterServer: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/' };
  var S = (function () { try { var s = JSON.parse(localStorage.getItem('sastv') || '{}'); for (var k in DEF) if (!(k in s)) s[k] = DEF[k]; return s; } catch (e) { return JSON.parse(JSON.stringify(DEF)); } })();
  // رمز القفل ينحفظ كبصمة SHA-256 بدل الرقم نفسه
  function sha256(str) {
    var K = [], H = [], i, j, w = [], b = unescape(encodeURIComponent(str)), l = b.length * 8;
    function frac(x) { return ((x - Math.floor(x)) * 4294967296) | 0; }
    for (var n = 2, c = 0; c < 64; n++) { for (j = 2; j * j <= n; j++) if (n % j === 0) break; if (j * j > n) { if (c < 8) H[c] = frac(Math.pow(n, 1 / 2)); K[c++] = frac(Math.pow(n, 1 / 3)); } }
    b += '\x80'; while (b.length % 64 !== 56) b += '\x00';
    for (i = 0; i < 8; i++) b += String.fromCharCode(i < 4 ? 0 : (l >>> (8 * (7 - i))) & 255);
    function r(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (i = 0; i < b.length; i += 64) {
      for (j = 0; j < 64; j++) {
        if (j < 16) w[j] = (b.charCodeAt(i + j * 4) << 24) | (b.charCodeAt(i + j * 4 + 1) << 16) | (b.charCodeAt(i + j * 4 + 2) << 8) | b.charCodeAt(i + j * 4 + 3);
        else { var s0 = r(w[j - 15], 7) ^ r(w[j - 15], 18) ^ (w[j - 15] >>> 3), s1 = r(w[j - 2], 17) ^ r(w[j - 2], 19) ^ (w[j - 2] >>> 10); w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0; }
      }
      var a = H[0], bb = H[1], cc = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (j = 0; j < 64; j++) {
        var t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[j] + w[j]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & cc) ^ (bb & cc))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = cc; cc = bb; bb = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0; H[2] = (H[2] + cc) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }
  function pinHash(p) { return 'h1:' + sha256('sastv-pin:' + p); }
  // الواجهة صارت شكلين بس: السينمائية وأبل. الأشكال القديمة تتحول للسينمائية
  if (S.ui !== 'apple' && S.ui !== 'cinema') S.ui = 'cinema';
  if (S.pin && String(S.pin).indexOf('h1:') !== 0) { S.pin = pinHash(String(S.pin)); try { localStorage.setItem('sastv', JSON.stringify(S)); } catch (e) { } }
  function save() { try { localStorage.setItem('sastv', JSON.stringify(S)); } catch (e) { } if (window.pushScheduleSoon) pushScheduleSoon(); if (window.pushBackupSoon) pushBackupSoon(); if (window.pushPrefsSoon) pushPrefsSoon(); applyTheme(); if (window.applyBrand) applyBrand(); }
  // ألوان التمييز (تتعرّف قبل applyTheme لأنه ينادى من البداية)
  // ألوان واضحة ومختلفة عن بعض، تظهر في: التحديد، الصلاة القادمة، الأزرار، اسم الواجهة
  var ACCENTS = ['auto', 'sas', 'najd', 'ula', 'mint', 'khuzama', 'ward', 'nafud'];
  var ACCENT_NAMES = { auto: 'افتراضي حسب الشكل', sas: 'ذهبي', najd: 'أزرق', ula: 'فيروزي', mint: 'أخضر', khuzama: 'بنفسجي', ward: 'وردي', nafud: 'رملي' };
  // ٦ خلفيات جاهزة + «صوري» (حتى ١٠ صور ترفعها من الجوال)
  var SCENES = ['city', 'saudi', 'alula', 'abha', 'redsea', 'empty', 'mine'];
  var SCENE_NAMES = { city: 'مدينتي (الرياض أو جدة)', saudi: 'معالم السعودية (متنوعة)', alula: 'العُلا', abha: 'أبها وعسير', redsea: 'البحر الأحمر', empty: 'الربع الخالي', mine: 'صوري الخاصة' };
  // الخلفيات اللي انشالت تروح لـ«معالم السعودية» لأنها فيها كلها
  if (SCENES.indexOf(S.bgScene) < 0) S.bgScene = 'saudi';
  var CARDS = ['glass', 'pill', 'soft'];
  var CARD_NAMES = { glass: 'ناعمة', pill: 'دائرية', soft: 'حادة' };
  // الألوان والزوايا القديمة تتحول لأقرب خيار جديد
  S.accent = { neon: 'najd', taif: 'najd', ghaima: 'auto', oled: 'auto' }[S.accent] || S.accent;
  if (ACCENTS.indexOf(S.accent) < 0) S.accent = 'auto';
  if (CARDS.indexOf(S.cards) < 0) S.cards = 'glass';
  function applyTheme() {
    document.body.classList.toggle('theme-black', S.theme === 'black');
    ['apple', 'cinema'].forEach(function (u) { document.body.classList.toggle('ui-' + u, (S.ui || 'cinema') === u); });
    // في الشكل السينمائي الحديث تحت أوقات الصلاة، وفي غيره تحت التطبيقات
    var hd = document.getElementById('hadith'), pt = document.getElementById('ptimes'), fa = document.getElementById('favApps');
    if (hd && pt && fa) { var cine = (S.ui || 'cinema') === 'cinema'; if (cine && hd.previousElementSibling !== pt) pt.parentNode.insertBefore(hd, pt.nextSibling); else if (!cine && hd.previousElementSibling !== fa) fa.parentNode.insertBefore(hd, fa.nextSibling); }
    document.body.setAttribute('data-accent', ACCENTS.indexOf(S.accent) >= 0 ? S.accent : 'auto');
    document.body.setAttribute('data-cards', CARDS.indexOf(S.cards) >= 0 ? S.cards : 'glass');
    document.documentElement.classList.toggle('text-large', S.textSize === 'large');
    // تأثير الزجاج يتقفل تلقائياً في الأجهزة الضعيفة (٤ أنوية أو أقل، أو أندرويد قديم)
    var weak = window.WEAK_DEVICE = (navigator.hardwareConcurrency || 2) <= 4 || /Android [4-7]\./.test(navigator.userAgent);
    document.body.classList.toggle('lite', S.glass === 'off' || (S.glass === 'auto' && weak));
    // الجهاز ضعيف: حتى لو اخترت «كاملة» نخلي الصور بحجم أصغر ونوقف تحريك الخلفية (الزجاج والحركات تبقى)
    document.body.classList.toggle('weak', weak);
    // مرة وحدة: لو الجهاز ضعيف والمؤثرات «كاملة» نرجعها «تلقائي» عشان يخف التطبيق (ويقدر المستخدم يرجّعها)
    if (weak && S.glass === 'on' && !S.glassWeakFix) { S.glassWeakFix = true; S.glass = 'auto'; try { localStorage.setItem('sastv', JSON.stringify(S)); } catch (e) { } document.body.classList.add('lite'); setTimeout(function () { toast('خففنا المؤثرات عشان التطبيق يصير أسرع في جهازك (الإعدادات ← الشكل ← المؤثرات)', 8000); }, 4000); }
  }
  applyTheme();
  var usage = (function () { try { return JSON.parse(localStorage.getItem('sastv_usage') || '{}'); } catch (e) { return {}; } })();
  function city() {
    if (S.city === 'custom' && S.customCity && isFinite(S.customCity.lat)) return S.customCity;
    if (S.city === 'auto') return S.autoCity && isFinite(S.autoCity.lat) ? S.autoCity : D.cities[0];
    return D.cities.filter(function (c) { return c.id === S.city; })[0] || D.cities[0];
  }
  // فرق التوقيت لأي مدينة في العالم من اسم منطقتها الزمنية (يحسب التوقيت الصيفي أيضاً)
  function tzOffset(tzName, d) {
    try {
      var p = {};
      new Intl.DateTimeFormat('en-US', { timeZone: tzName, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
        .formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      var asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute);
      return Math.round((asUTC - Math.floor(d.getTime() / 60000) * 60000) / 900000) / 4;
    } catch (e) { return null; }
  }
  function cityTz(c, d) {
    if (c.tzName) { var t = tzOffset(c.tzName, new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)); if (t !== null) return t; }
    return isFinite(c.tz) ? c.tz : 3;
  }
  var WEST = ['jeddah', 'makkah', 'madinah', 'yanbu', 'taif', 'jazan', 'baha', 'abha', 'tabuk'];
  function bgCity() {
    if (S.bgCity !== 'auto') return S.bgCity;
    if (S.city === 'custom' && S.customCity) return S.customCity.lng < 42 ? 'jeddah' : 'riyadh';
    if (S.city === 'auto') return city().lng < 42 ? 'jeddah' : 'riyadh';
    return WEST.indexOf(S.city) >= 0 ? 'jeddah' : 'riyadh';
  }
  function setCustomCity(c) {
    var lat = +c.lat, lng = +c.lng;
    if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return false;
    S.customCity = { id: 'custom:' + lat.toFixed(3) + ',' + lng.toFixed(3), name: String(c.name || 'مدينتي').slice(0, 40), country: String(c.country || '').slice(0, 40),
                     lat: lat, lng: lng, tzName: String(c.tzName || ''), tz: isFinite(+c.tz) ? +c.tz : 3 };
    S.city = 'custom'; save(); refreshTimes();
    toast('📍 المدينة: ' + S.customCity.name + (S.customCity.country ? '، ' + S.customCity.country : ''));
    return true;
  }
  // المدينة تلقائياً: موقع تقريبي من عنوان الشبكة عن طريق موقع SASTV نفسه (ما يُحفظ ولا يُرسل لأي جهة ثانية)
  var GEO = 'https://sastv.i-qr.in/geo', geoBusy = false;
  function km(a, b) { var r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos((a.lat + b.lat) * r / 2), y = (b.lat - a.lat) * r; return Math.sqrt(x * x + y * y) * 6371; }
  // المدينة مختارة يدوياً: نتأكد مرة باليوم إن التلفزيون فعلاً فيها، ولو بعيد عنها ننبّه (عشان الأذان ما يجي بوقت مدينة ثانية)
  function checkCityMismatch() {
    if (S.city === 'auto' || S.city === 'custom' || geoBusy) return;
    var k = 'sastv_geo_warn', day = new Date().toDateString();
    try { if (localStorage.getItem(k) === day) return; localStorage.setItem(k, day); } catch (e) { }
    fetch(window.px ? px(GEO) : GEO, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (g) {
      var here = { lat: +g.lat, lng: +g.lng }, c = city();
      if (!isFinite(here.lat) || !here.lat || km(here, c) < 100) return;
      var near = D.cities.slice().sort(function (a, b) { return km(here, a) - km(here, b); })[0];
      toast('📍 التلفزيون في ' + (near && km(here, near) < 60 ? near.name : (g.city || 'مدينة ثانية')) + '، وأوقات الصلاة على ' + c.name + '. غيّر المدينة لـ«تلقائي» من الإعدادات ← الصلاة والأذان', 15000);
    }).catch(function () { });
  }
  function detectCity(manual) {
    if (S.city !== 'auto') { if (!manual) checkCityMismatch(); return; }
    if (geoBusy) return;
    geoBusy = true;
    var done = function () { geoBusy = false; };
    fetch(window.px ? px(GEO) : GEO, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (g) {
      var lat = +g.lat, lng = +g.lng;
      if (!isFinite(lat) || !isFinite(lng) || (!lat && !lng)) throw 0;
      var here = { lat: lat, lng: lng }, best = null, bd = 1e9;
      D.cities.forEach(function (c) { var d = km(here, c); if (d < bd) { bd = d; best = c; } });
      // مدينة من القائمة قريبة (أقل من ٥٠ كم) نستخدم اسمها العربي وإحداثياتها
      if (best && bd < 50) return { name: best.name, country: '', lat: best.lat, lng: best.lng, tz: best.tz, tzName: g.tz || '' };
      var base = { name: g.city || 'موقعي', country: g.country || '', lat: lat, lng: lng, tz: 3, tzName: g.tz || '' };
      if (!g.city) return base;
      // اسم المدينة بالعربي من نفس خدمة البحث عن المدن
      return fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&language=ar&format=json&name=' + encodeURIComponent(g.city)).then(function (r) { return r.json(); }).then(function (j) {
        var m = (j.results || []).filter(function (x) { return km(here, { lat: x.latitude, lng: x.longitude }) < 60; })[0];
        if (m) { base.name = m.name; base.country = m.country || base.country; }
        return base;
      }).catch(function () { return base; });
    }).then(function (c) {
      done();
      var old = S.autoCity;
      c.id = 'auto'; c.name = String(c.name).slice(0, 40); c.country = String(c.country || '').slice(0, 40);
      if (old && old.name === c.name && km(old, c) < 3) { if (manual) toast('📍 موقعك: ' + c.name); return; }
      S.autoCity = c; save(); refreshTimes();
      if (current === 'settings') renderSettings();
      toast('📍 المدينة تلقائياً: ' + c.name);
    }).catch(function () { done(); if (manual) toast('تعذر تحديد الموقع، اختر مدينتك يدوياً', 6000); });
  }
  setTimeout(detectCity, 4000);
  setInterval(detectCity, 6 * 3600000);
  function method() { return D.methods.filter(function (m) { return m.id === S.method; })[0] || D.methods[0]; }

  // ================================================================ التنقل والتركيز
  var current = 'home', stack = [], focused = null, hooks = {}, lastInput = Date.now(), fromIdle = false;
  var GAME_SCREENS = ['quiz', 'xo', 'memory'];

  var lastFocus = {};
  function show(id, restore) {
    var leaving = current;
    if (focused && $(leaving).contains(focused)) lastFocus[leaving] = focused;
    if (hooks[leaving] && hooks[leaving].leave) hooks[leaving].leave();
    $(leaving).classList.remove('active');
    current = id;
    document.body.setAttribute('data-screen', id);
    $(id).classList.add('active');
    if (hooks[id] && hooks[id].enter) hooks[id].enter();
    var els = focusables();
    var pref = $(id).querySelector('.f[data-first]');
    var prev = restore && lastFocus[id] && $(id).contains(lastFocus[id]) ? lastFocus[id] : null;
    setFocus(prev || pref || els[0] || null);
    publish();
  }
  var unlockUntil = 0;
  function go(id) {
    if (id === current) return;
    // وضع القفل: الإعدادات تحتاج الرمز (ويبقى مفتوح ١٠ دقائق)
    if (id === 'settings' && S.kiosk && S.pin && Date.now() > unlockUntil) {
      askPin('أدخل رمز القفل عشان تفتح الإعدادات', function (p) {
        if (pinOk(p)) { unlockUntil = Date.now() + 10 * 60000; go('settings'); } else toast('🔒 الرمز غلط');
      });
      return;
    }
    stack.push(current); show(id);
  }
  function back() {
    if ($('adhan').classList.contains('show')) { closeAdhan(); return; }
    if (hooks[current] && hooks[current].back && hooks[current].back()) return;
    if (stack.length) show(stack.pop(), true); else if (current !== 'home') show('home', true);
  }

  function visible(e) { return e.offsetParent !== null || getComputedStyle(e).position === 'fixed'; }
  function playerVisible() { return $('player').classList.contains('show') && current !== 'sakina' && GAME_SCREENS.indexOf(current) < 0; }
  function focusables() {
    if ($('adhan').classList.contains('show')) return [].slice.call($('adhan').querySelectorAll('.f'));
    var root = current === 'home' && $('home').classList.contains('drawer') ? $('homeDrawer') : $(current);
    var els = [].slice.call(root.querySelectorAll('.f')).filter(visible);
    if (playerVisible()) els = els.concat([].slice.call($('player').querySelectorAll('.f')));
    return els;
  }
  function setFocus(e) {
    if (focused) focused.classList.remove('focus');
    focused = e;
    if (e) {
      e.classList.add('focus');
      try { e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (x) { e.scrollIntoView(false); }
    }
  }
  function move(dir) {
    var els = focusables();
    if (!els.length) return;
    if (!focused || els.indexOf(focused) < 0) { setFocus(els[0]); return; }
    var r = focused.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var best = null, bestScore = Infinity;
    els.forEach(function (e) {
      if (e === focused) return;
      var q = e.getBoundingClientRect(), ex = q.left + q.width / 2, ey = q.top + q.height / 2;
      var dx = ex - cx, dy = ey - cy, primary, secondary;
      // البعد الجانبي يُحسب بين حواف العنصرين (صفر لو متداخلين)، عشان العناصر العريضة مثل شريط الحديث تنوصل
      var gapX = Math.max(0, q.left - r.right, r.left - q.right), gapY = Math.max(0, q.top - r.bottom, r.top - q.bottom);
      if (dir === 'left') { if (q.right > r.left + 2 && dx > -4) return; primary = -dx; secondary = gapY * 3 + Math.abs(dy) * 0.3; }
      else if (dir === 'right') { if (q.left < r.right - 2 && dx < 4) return; primary = dx; secondary = gapY * 3 + Math.abs(dy) * 0.3; }
      else if (dir === 'up') { if (q.bottom > r.top + 2 && dy > -4) return; primary = -dy; secondary = gapX * 3 + Math.abs(dx) * 0.3; }
      else { if (q.top < r.bottom - 2 && dy < 4) return; primary = dy; secondary = gapX * 3 + Math.abs(dx) * 0.3; }
      var score = primary + secondary;
      if (score < bestScore) { bestScore = score; best = e; }
    });
    if (best) setFocus(best);
  }
  function activate(e) {
    if (!e) return;
    if (e._act) e._act(e);
    else if (e.dataset.go) go(e.dataset.go);
    else if (e.dataset.back) back();
  }

  var KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', NumpadEnter: 'ok', ' ': 'ok',
                 Escape: 'back', Backspace: 'back', GoBack: 'back', BrowserBack: 'back', MediaPlayPause: 'playpause', MediaPlay: 'playpause', MediaPause: 'playpause',
                 MediaTrackNext: 'next', MediaTrackPrevious: 'prev' };
  var CODEMAP = { 38: 'up', 40: 'down', 37: 'left', 39: 'right', 13: 'ok', 23: 'ok', 27: 'back', 8: 'back', 179: 'playpause', 176: 'next', 177: 'prev' };

  function handleKey(k) {
    lastInput = Date.now();
    if (current === 'sakina' && fromIdle) { fromIdle = false; back(); return; }
    if (k === 'back') { back(); return; }
    if (k === 'home') { stack = []; if (current !== 'home') show('home'); return; }
    if (k === 'playpause') { togglePlay(); return; }
    if (k === 'next') { playNext(1); return; }
    if (k === 'prev') { playNext(-1); return; }
    if ($('adhan').classList.contains('show')) { if (k === 'ok') closeAdhan(); return; }
    if (hooks[current] && hooks[current].key && hooks[current].key(k)) return;
    if (k === 'ok') activate(focused); else move(k);
  }
  document.addEventListener('keydown', function (ev) {
    if (welcomeOn) { ev.preventDefault(); hideWelcome(); return; }
    if (current === 'pin' && /^[0-9]$/.test(ev.key)) { ev.preventDefault(); pinPress(ev.key); return; }
    var ae = document.activeElement;
    if (ae && ae.tagName === 'INPUT') {
      if (ev.key === 'Enter' || ev.keyCode === 13) { ev.preventDefault(); ae.blur(); if (ae.id === 'cityQ') runCitySearch(); return; }
      if (ev.key === 'ArrowDown' || ev.keyCode === 40 || ev.key === 'Escape' || ev.keyCode === 27) { ev.preventDefault(); ae.blur(); if (ev.keyCode === 40 || ev.key === 'ArrowDown') move('down'); return; }
      return;
    }
    var k = KEYMAP[ev.key] || CODEMAP[ev.keyCode];
    if (!k) return;
    ev.preventDefault();
    // ضغط مطوّل على تطبيق: نفتح قائمة (تثبيت / حذف) بدل ما نشغّله
    if (k === 'ok' && focused && focused._app && !$('adhan').classList.contains('show')) {
      // التكرار التلقائي للزر يعني إنه ماسكه (أندرويد يبدأ التكرار بعد حوالي نص ثانية)
      if (ev.repeat) { okLong(); return; }
      if (okHold) return;
      var tgt = focused;
      okHold = { el: tgt, t: setTimeout(function () { if (okHold && okHold.el === tgt) { okHold.long = true; openAppMenu(tgt._app); } }, 650) };
      return;
    }
    if (k === 'ok' && ev.repeat) return; // ماسك الزر: ما نكرر الضغط
    handleKey(k);
  });
  var okHold = null;
  function okLong() {
    if (okHold && !okHold.long && okHold.el === focused) { clearTimeout(okHold.t); okHold.long = true; openAppMenu(focused._app); }
  }
  document.addEventListener('keyup', function (ev) {
    var k = KEYMAP[ev.key] || CODEMAP[ev.keyCode];
    if (k !== 'ok' || !okHold) return;
    var h = okHold;
    // ننتظر لحظة: إشارة الضغط المطوّل من أندرويد ممكن توصل بعد رفع الزر
    setTimeout(function () {
      if (okHold !== h) return;
      okHold = null; clearTimeout(h.t);
      if (!h.long && focused === h.el) handleKey('ok');
    }, 120);
  });
  // بالماوس أو اللمس: الضغط المطوّل يفتح نفس القائمة
  document.addEventListener('contextmenu', function (ev) {
    var t = ev.target.closest && ev.target.closest('.app');
    if (t && t._app) { ev.preventDefault(); setFocus(t); openAppMenu(t._app); }
  });
  document.addEventListener('mousemove', function () { document.body.classList.add('mouse'); lastInput = Date.now(); });
  document.addEventListener('click', function (ev) {
    lastInput = Date.now();
    var t = ev.target.closest('.f');
    if (t) { setFocus(t); if (hooks[current] && hooks[current].key && t === focused && hooks[current].key('ok')) return; activate(t); }
  });

  // ================================================================ رسائل قصيرة
  var toastT;
  function toast(msg, ms) { var t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, ms || 3000); }

  // ================================================================ الخادم المحلي (التحكم من الجوال)
  var net = { ok: false, ip: '', url: '' };
  var players = {}; // pid -> {name, score}
  function api(path, body) {
    var opt = body !== undefined ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
    return fetch(path, opt).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  // ربط الجوالات: الرمز داخل رمز QR، فالمسح يربط الجوال مباشرة
  function phoneLink(tab) { return net.url + '#' + (tab ? tab + '&' : '') + (net.code ? 'c=' + net.code : ''); }
  function showPhoneLink() {
    var codeTxt = net.code ? ' • رمز الربط ' + net.code : '';
    // الصفحة الأولى: الرمز مخفي إلا إذا اخترت إظهاره (يطلع دائماً في شاشة الألعاب والإعدادات)
    $('phoneUrl').textContent = net.url + (S.showCode ? codeTxt : '');
    $('urlGames').textContent = net.url + codeTxt;
    renderQR($('qrGames'), phoneLink());
  }
  function loadPairCode() {
    return api('/api/pair/code').then(function (p) { net.code = p.code; net.paired = p.count; showPhoneLink(); if (current === 'settings') renderSettings(); }).catch(function () { });
  }
  var resetAsk = 0;
  function resetPairing() {
    if (Date.now() - resetAsk > 5000) { resetAsk = Date.now(); toast('اضغط مرة ثانية خلال ٥ ثوانٍ لفك ربط كل الجوالات', 5000); return; }
    resetAsk = 0;
    api('/api/pair/reset', {}).then(function () { toast('✓ انفك ربط كل الجوالات، وطلع رمز ربط جديد'); loadPairCode(); }).catch(function () { });
  }
  function initNet() {
    if (location.protocol.indexOf('http') !== 0) { $('phoneUrl').textContent = 'يعمل داخل التلفزيون'; return; }
    api('/api/info').then(function (info) {
      devInfo = info;
      net.ok = true; net.ip = info.ip || location.hostname;
      net.url = 'http://' + net.ip + ':' + (info.port || 8080) + '/p';
      showPhoneLink();
      loadPairCode();
      pollLoop();
      publish();
      loadMedia();
      checkSetup(); loadKiosk();
      pushBackupSoon();
      pushPrefsSoon();
      pushSchedule();
      checkOverlay(); checkHome(); loadInputs();
      setInterval(pushSchedule, 6 * 3600000);
    }).catch(function () { $('phoneUrl').textContent = 'غير متاح'; });
  }
  // تواصل مع المطور: رمز QR يفتح إيميل جاهز فيه الإصدار ونوع الجهاز
  var devInfo = {}, DEV_MAIL = 'info@sasa.sa';
  function renderContact() {
    var dev = devInfo.device || 'غير معروف', andr = devInfo.android || '?';
    // نخلي النص قصير وبالإنجليزي عشان رمز QR يكون أوضح وأسهل في التصوير من بعيد
    var subject = 'SASTV ' + VERSION;
    var body = '\n\n---\nSASTV ' + VERSION + ' | ' + (devInfo.device || '?') + ' | Android ' + andr + ' | ' + S.ui +
      (diagCodes ? '\nDiag: ' + diagCodes : '') + (devInfo.crashes ? '\nCrash x' + devInfo.crashes + ': ' + String(devInfo.lastCrash || '').slice(0, 160) : '');
    renderQR($('contactQr'), 'mailto:' + DEV_MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body));
    $('contactInfo').textContent = 'الإصدار ' + VERSION + ' • ' + dev + ' • أندرويد ' + andr;
  }
  function renderQR(box, text) {
    try { var qr = qrcode(0, 'M'); qr.addData(text); qr.make(); box.innerHTML = qr.createImgTag(6, 2); } catch (e) { box.textContent = ''; }
  }
  var polling = false;
  // سرعة السؤال عن أوامر الجوال تتغير: سريع (ربع ثانية) لما فيه جوال يستخدم الريموت أو لعبة،
  // ومتوسط لما الجوالات هادية، وبطيء لما SASTV بالخلفية. يخفف المعالج والكهرباء على الأجهزة الضعيفة
  var lastPhoneEvent = 0;
  function pollEvents(done) {
    if (polling) { if (done) done(); return; }
    polling = true;
    api('/api/events').then(function (list) {
      polling = false;
      if (list.length) lastPhoneEvent = Date.now();
      list.forEach(function (raw) { try { onEvent(JSON.parse(raw)); } catch (e) { } });
      if (done) done();
    }).catch(function () { polling = false; if (done) done(); });
  }
  function pollLoop() {
    pollEvents(function () {
      var active = Date.now() - lastPhoneEvent < 120000 || GAME_SCREENS.indexOf(current) >= 0;
      setTimeout(pollLoop, inBackground ? 1500 : active ? 250 : 700);
    });
  }
  function onEvent(ev) {
    if (!ev || !ev.type) return;
    // معرّف اللاعب يجي من الجوال: حروف وأرقام بس، وبدون أسماء خاصة بجافاسكربت (__proto__ وغيره)
    var pid = String(ev.pid || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
    if (pid === '__proto__' || pid === 'constructor' || pid === 'prototype') return;
    if (ev.type === 'join') {
      var name = String(ev.name || 'لاعب').slice(0, 16);
      var isNew = !players[pid];
      players[pid] = players[pid] || { name: name, score: 0 };
      players[pid].name = name;
      if (isNew) toast('📱 انضم ' + name);
      if (hooks[current] && hooks[current].players) hooks[current].players();
      publish();
    } else if (ev.type === 'msg' && ev.text) {
      showPhoneMessage(String(ev.from || ''), String(ev.text).slice(0, 200));
    } else if (ev.type === 'draw' && ev.d) {
      drawSegments(ev.d);
    } else if (ev.type === 'drawClear') {
      clearDrawing();
    } else if (ev.type === 'restore' && ev.data && typeof ev.data === 'object') {
      if (!kioskPin(ev.pin)) { if (Date.now() >= pinBlockUntil) toast('🔒 الجهاز مقفل: الاسترجاع يحتاج الرمز'); } else restoreSettings(ev.data, true);
    } else if (ev.type === 'pin' && ev.pkg) {
      var on = togglePin(String(ev.pkg)); toast(on ? '📌 انثبّت في الصفحة الأولى' : 'انشال التثبيت');
    } else if (ev.type === 'paired') {
      toast('📱 انربط جوال جديد بالتلفزيون'); loadPairCode();
    } else if (ev.type === 'media') {
      loadMedia(true);
    } else if (ev.type === 'setCity' && ev.city && !kioskPin(ev.pin)) {
      toast('🔒 الجهاز مقفل: تغيير المدينة يحتاج الرمز');
    } else if (ev.type === 'setCity' && ev.city) {
      setCustomCity(ev.city);
    } else if (ev.type === 'set' && typeof ev.key === 'string') {
      remoteSet(ev.key, ev.value, typeof ev.pin === 'string' ? ev.pin : '');
    } else if (ev.type === 'open' && typeof ev.screen === 'string') {
      if (['home', 'quran', 'adhkar', 'games', 'settings', 'apps', 'sakina', 'about', 'contact', 'diag', 'matches', 'inputs', 'imsak', 'mtpick'].indexOf(ev.screen) >= 0) go(ev.screen);
    } else if (ev.type === 'testAdhan') {
      triggerAdhan(D.prayers[ev.fajr ? 0 : 2], new Date());
    } else if (ev.type === 'stopAudio') {
      try { $('plStop')._act(); } catch (e) { }
      try { var aa = $('adhanAudio'); aa.pause(); } catch (e) { }
      if (current === 'adhan') closeAdhan();
    } else if (ev.type === 'key') {
      handleKey(String(ev.key));
    } else if (ev.type === 'answer' && hooks.quiz.answer) {
      hooks.quiz.answer(pid, ev);
    }
  }
  var pubT = null, extraState = null;
  function publish() {
    if (!net.ok) return;
    clearTimeout(pubT);
    pubT = setTimeout(function () {
      var st = { screen: current, v: Date.now(), players: Object.keys(players).map(function (k) { return { pid: k, name: players[k].name, score: players[k].score }; }) };
      if (current === 'quiz' && extraState) st.quiz = extraState();
      api('/api/state', st).catch(function () { });
    }, 60);
  }

  // ================================================================ الساعة والصلاة
  var today = null, times = null;
  function fmt(d, sec) {
    var h = d.getHours(), m = d.getMinutes(), suf = '';
    if (!S.h24) { suf = h >= 12 ? 'م' : 'ص'; h = h % 12 || 12; }
    return { t: h + ':' + pad(m) + (sec ? ':' + pad(d.getSeconds()) : ''), suf: suf };
  }
  function hijriParts(d) {
    try {
      var f = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
      var m = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric' }).format(d);
      var dd = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric' }).format(d);
      return { text: f.format(d), month: parseInt(m, 10), day: parseInt(dd, 10) };
    } catch (e) { return { text: '', month: 0, day: 0 }; }
  }
  function computeDay(d) {
    var c = city();
    var hj = hijriParts(d);
    var tz = cityTz(c, d);
    var raw = PrayTimes.compute(d, { lat: c.lat, lng: c.lng, tz: tz, method: method(), asrFactor: S.asr, ramadan: hj.month === 9 && method().ishaMin });
    var out = {};
    D.prayers.forEach(function (p) { out[p.key] = PrayTimes.toDate(d, raw[p.key], tz); });
    return out;
  }
  function refreshTimes() { today = null; tick(); if (window.pushScheduleSoon) pushScheduleSoon(); }
  function nextPrayer(now) {
    var list = D.prayers.filter(function (p) { return p.key !== 'sunrise'; });
    for (var i = 0; i < list.length; i++) if (times[list[i].key] > now) return { p: list[i], at: times[list[i].key] };
    var tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return { p: list[0], at: computeDay(tomorrow).fajr };
  }
  var fired = {};
  // ================================================================ نغمة الدخول (ألحان أصلية خاصة بـ SASTV، تتولّد بالكود بدون ملفات صوت)
  // أصوات الأذان المدمجة (تسجيلات برخص مفتوحة من ويكيميديا كومنز، التفاصيل في audio/README.txt)
  var VOICES = ['madinah', 'classic', 'azeez', 'chime'];
  var VOICE_NAMES = { madinah: 'المسجد النبوي', classic: 'أذان كلاسيكي', azeez: 'عاقب عزيز', chime: 'جرس فقط' };
  var VOICE_CREDIT = { madinah: 'تسجيل: ejaz215 • CC BY 3.0', classic: 'تسجيل: Andrewler • CC BY-SA 4.0', azeez: 'بصوت عاقب عزيز • CC0' };
  if (VOICES.indexOf(S.adhanVoice) < 0) S.adhanVoice = 'madinah';
  var INTROS = ['off', 'cine', 'sas', 'soft', 'bell'];
  var INTRO_NAMES = { off: 'بدون', cine: 'سينمائية', sas: 'توقيع SASTV', soft: 'هادئة', bell: 'جرس' };
  var introCtx = null;
  // النغمة السينمائية: تصاعد ← ضربة عميقة ← كورد واسع ينفتح ← لمعة بصدى قاعة
  function playCinematic(ctx) {
    var t0 = ctx.currentTime + 0.06, sr = ctx.sampleRate;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.4;
    var out = ctx.createGain(); out.gain.value = 0.72;
    comp.connect(out); out.connect(ctx.destination);
    // صدى القاعة: استجابة نبضية تتولّد بالكود (ضوضاء تخفت خلال ٣.٥ ثانية)
    var rev = ctx.createConvolver(), len = Math.floor(sr * 3.5), ir = ctx.createBuffer(2, len, sr);
    for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    rev.buffer = ir;
    var wet = ctx.createGain(); wet.gain.value = 0.45; rev.connect(wet); wet.connect(comp);
    function bus(g) { g.connect(comp); g.connect(rev); return g; }
    var noise = ctx.createBuffer(1, sr * 2, sr), nd = noise.getChannelData(0);
    for (var k = 0; k < nd.length; k++) nd[k] = Math.random() * 2 - 1;
    // ١) تصاعد: ضوضاء بفلتر يرتفع + هدير منخفض
    var ns = ctx.createBufferSource(); ns.buffer = noise;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(180, t0); bp.frequency.exponentialRampToValueAtTime(5200, t0 + 1.55);
    var ng = ctx.createGain(); ng.gain.setValueAtTime(0.0001, t0); ng.gain.exponentialRampToValueAtTime(0.35, t0 + 1.5); ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.62);
    ns.connect(bp); bp.connect(ng); bus(ng); ns.start(t0); ns.stop(t0 + 1.7);
    var rum = ctx.createOscillator(), rg = ctx.createGain(); rum.type = 'sine';
    rum.frequency.setValueAtTime(42, t0); rum.frequency.linearRampToValueAtTime(58, t0 + 1.55);
    rg.gain.setValueAtTime(0.0001, t0); rg.gain.exponentialRampToValueAtTime(0.45, t0 + 1.5); rg.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.65);
    rum.connect(rg); rg.connect(comp); rum.start(t0); rum.stop(t0 + 1.7);
    // ٢) الضربة: صوت عميق ينزل + نبضة قصيرة
    var hit = t0 + 1.6;
    var boom = ctx.createOscillator(), bg = ctx.createGain(); boom.type = 'sine';
    boom.frequency.setValueAtTime(95, hit); boom.frequency.exponentialRampToValueAtTime(32, hit + 1.4);
    bg.gain.setValueAtTime(0.0001, hit); bg.gain.exponentialRampToValueAtTime(1.0, hit + 0.02); bg.gain.exponentialRampToValueAtTime(0.0001, hit + 2.6);
    boom.connect(bg); bg.connect(comp); boom.start(hit); boom.stop(hit + 2.7);
    var thump = ctx.createBufferSource(); thump.buffer = noise;
    var lp0 = ctx.createBiquadFilter(); lp0.type = 'lowpass'; lp0.frequency.value = 600;
    var tg = ctx.createGain(); tg.gain.setValueAtTime(0.6, hit); tg.gain.exponentialRampToValueAtTime(0.0001, hit + 0.35);
    thump.connect(lp0); lp0.connect(tg); bus(tg); thump.start(hit); thump.stop(hit + 0.4);
    // ٣) كورد واسع (ري) بفلتر ينفتح تدريجياً
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(260, hit); lp.frequency.exponentialRampToValueAtTime(3200, hit + 1.8); lp.frequency.exponentialRampToValueAtTime(900, hit + 4.4);
    var cg = ctx.createGain(); cg.gain.setValueAtTime(0.0001, hit); cg.gain.exponentialRampToValueAtTime(0.22, hit + 0.5); cg.gain.setValueAtTime(0.22, hit + 2.6); cg.gain.exponentialRampToValueAtTime(0.0001, hit + 4.6);
    lp.connect(cg); bus(cg);
    [73.42, 110, 146.83, 185, 220, 293.66].forEach(function (f) {
      [-7, 7].forEach(function (det) {
        var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
        o.connect(lp); o.start(hit); o.stop(hit + 4.7);
      });
    });
    // ٤) لمعة عالية بصدى
    [[1174.66, 2.15], [1760, 2.35], [2349.3, 2.55]].forEach(function (n) {
      var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = n[0];
      g.gain.setValueAtTime(0.0001, t0 + n[1]); g.gain.exponentialRampToValueAtTime(0.07, t0 + n[1] + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + 2.2);
      o.connect(g); bus(g); o.start(t0 + n[1]); o.stop(t0 + n[1] + 2.3);
    });
  }
  // بعد ما تخلص النغمة نوقف محرك الصوت، عشان ما يبقى مفتوح بالخلفية
  var introSleep = 0;
  function introDone(ms) {
    clearTimeout(introSleep);
    introSleep = setTimeout(function () { try { if (introCtx && introCtx.state === 'running' && introCtx.suspend) introCtx.suspend(); } catch (e) { } }, ms);
  }
  function playIntro(kind) {
    if (!kind || kind === 'off') return;
    if (kind === 'cine') {
      try {
        var AC0 = window.AudioContext || window.webkitAudioContext; if (!AC0) return;
        introCtx = introCtx || new AC0();
        if (introCtx.state === 'suspended' && introCtx.resume) introCtx.resume();
        playCinematic(introCtx); introDone(8000);
      } catch (e) { }
      return;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      var ctx = introCtx = introCtx || new AC();
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      var t0 = ctx.currentTime + 0.06, end = kind === 'bell' ? 3.2 : 4.2;
      introDone((end + 2.5) * 1000);
      var master = ctx.createGain(); master.gain.setValueAtTime(0.0001, t0);
      master.gain.exponentialRampToValueAtTime(0.55, t0 + 0.08); master.gain.setValueAtTime(0.55, t0 + end - 1.2); master.gain.exponentialRampToValueAtTime(0.0001, t0 + end);
      master.connect(ctx.destination);
      // صدى خفيف يعطي إحساس المساحة
      var dl = ctx.createDelay(), fb = ctx.createGain(), wet = ctx.createGain();
      dl.delayTime.value = 0.21; fb.gain.value = 0.32; wet.gain.value = 0.3;
      master.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(ctx.destination);
      setTimeout(function () { try { fb.gain.value = 0; wet.gain.value = 0; } catch (e) { } }, (end + 1.5) * 1000);
      function tone(f, at, dur, type, vol, attack) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + at);
        g.gain.exponentialRampToValueAtTime(vol, t0 + at + (attack || 0.03));
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
        o.connect(g); g.connect(master); o.start(t0 + at); o.stop(t0 + at + dur + 0.05);
      }
      function bell(f, at, dur, vol) { tone(f, at, dur, 'sine', vol); tone(f * 2.76, at, dur * 0.45, 'sine', vol * 0.25); tone(f * 5.4, at, dur * 0.2, 'sine', vol * 0.08); }
      if (kind === 'sas') {
        // انتفاخ هادئ (ري وصول) ثم أربع نغمات صاعدة ولمعة في النهاية
        [146.83, 220, 293.66].forEach(function (f) { tone(f, 0, 3.6, 'sine', 0.09, 0.9); tone(f * 1.003, 0, 3.6, 'triangle', 0.035, 1.1); });
        [587.33, 880, 1318.5, 1479.98].forEach(function (f, i) { bell(f, 0.32 + i * 0.2, 1.7, 0.12); });
        tone(1174.66, 1.25, 2.6, 'sine', 0.06, 0.4); tone(1760, 1.35, 2.4, 'sine', 0.04, 0.5);
      } else if (kind === 'soft') {
        [174.61, 261.63, 329.63, 440].forEach(function (f, i) { tone(f, i * 0.12, 3.8 - i * 0.12, 'sine', 0.08, 1.0); });
        bell(783.99, 1.0, 2.6, 0.07); bell(1046.5, 1.45, 2.2, 0.05);
      } else {
        bell(1046.5, 0, 2.6, 0.13); bell(783.99, 0.34, 2.4, 0.12); bell(1318.5, 0.68, 2.6, 0.12);
      }
    } catch (e) { }
  }

  var UI_NAMES = { cinema: 'السينمائية', apple: 'بأسلوب أبل' };
  // الطقس الكبير (يظهر في واجهة أبل والداكنة)
  window.addEventListener('sas-weather', function (e) {
    var d = e.detail || {}, box = $('wxBig');
    if (!box) return;
    var night = d.phase === 'night', ic = window.wxIcon ? wxIcon(d.w || 'clear', night) : esc(d.icon || '');
    var wi = box.querySelector('.wx-ic'); if (wi.getAttribute('data-k') !== (d.w + night)) { wi.innerHTML = ic; wi.setAttribute('data-k', d.w + night); }
    box.querySelector('.wx-t').textContent = d.temp != null ? d.temp + '°' : '';
    box.querySelector('.wx-d').textContent = d.ar || '';
    document.body.setAttribute('data-wx', d.w || 'clear');
    var hw = $('heroWx'); if (hw) { var ht = [d.temp != null ? d.temp + '°' : '', d.ar, city().name].filter(Boolean).join('  '), hk = d.w + night + ht; if (hw.getAttribute('data-k') !== hk) { hw.innerHTML = ic + esc(ht); hw.setAttribute('data-k', hk); } }
  });
  // راحة العين: من بعد العشاء بنص ساعة لين الفجر، الشاشة تخفت وتدفى
  function applyEyeCare(now) {
    var night = false;
    if (S.eyeCare && times && times.isha && times.fajr) night = now >= new Date(times.isha.getTime() + 30 * 60000) || now < times.fajr;
    document.body.classList.toggle('eye-night', night);
  }
  function tick() {
    var now = new Date();
    if (times && (now.getSeconds() === 0 || !document.body.dataset.eye)) { document.body.dataset.eye = '1'; applyEyeCare(now); }
    var key = now.toDateString() + S.city + S.method + S.asr;
    if (today !== key) {
      today = key; times = computeDay(now);
      var g = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
      var hp = hijriParts(now), tag = '';
      if (hp.day >= 13 && hp.day <= 15) tag = '  •  الأيام البيض ✨';
      else if (now.getDay() === 5) tag = '  •  جمعة مباركة 🌿';
      $('dates').textContent = g + '  •  ' + hp.text + tag;
      $('cityChip').innerHTML = icon('pin') + esc(city().name);
      renderPrayers(now);
    }
    if (window.Scene) Scene.update({ now: now, times: times, bgCity: bgCity(), weatherCity: city(), animate: S.bgAnim && !document.body.classList.contains('lite') && !window.WEAK_DEVICE, photos: S.bgPhotos, scene: S.bgScene === 'mine' ? 'city' : S.bgScene });
    var c = fmt(now, false);
    $('clock').innerHTML = c.t + (c.suf ? '<small>' + c.suf + '</small>' : '');
    $('skClock').textContent = c.t;
    var np = nextPrayer(now), diff = Math.max(0, np.at - now);
    var hh = Math.floor(diff / 3600000), mm = Math.floor(diff / 60000) % 60, ss = Math.floor(diff / 1000) % 60;
    $('nextName').textContent = np.p.name;
    $('nextCount').textContent = pad(hh) + ':' + pad(mm) + ':' + pad(ss);
    $('skNext').textContent = 'أذان ' + np.p.name + ' بعد ' + (hh ? hh + ' ساعة و ' : '') + mm + ' دقيقة';
    if (now.getSeconds() === 0) { renderPrayers(now); updateTileSubs(); }
    ramadanTick(now); afterPrayerTick(now);

    // الأذان والتنبيه
    D.prayers.forEach(function (p) {
      if (!p.adhan) return;
      var at = times[p.key], d = now - at, id = today + p.key;
      if (d >= 0 && d < 90000 && !fired[id] && !inBackground) { fired[id] = 1; triggerAdhan(p, at); }
      if (S.remind && !inBackground && d < 0 && d > -600000 && d <= -540000 && !fired[id + 'r']) { fired[id + 'r'] = 1; toast('🔔 باقي ١٠ دقائق على أذان ' + p.name, 8000); }
    });
    if (iqamaAt) updateIqama(now);

    // شاشة السكينة التلقائية
    if (S.screensaver && current === 'home' && !$('adhan').classList.contains('show') && Date.now() - lastInput > S.screensaver * 60000) {
      fromIdle = true; go('sakina');
    }
  }
  function renderPrayers(now) {
    var box = $('ptimes'); box.innerHTML = '';
    var np = nextPrayer(now);
    D.prayers.forEach(function (p) {
      var f = fmt(times[p.key]);
      var cls = 'pt' + (np.p.key === p.key && np.at === times[p.key] ? ' next' : (times[p.key] < now ? ' past' : ''));
      box.appendChild(el('div', cls, '<span class="n">' + p.name + '</span><span class="t">' + f.t + '</span><span class="n">' + f.suf + '</span>'));
    });
  }

  // ================================================================ الأذان
  var iqamaAt = null, adhanCloseT = null, chimeCtx = null;
  function triggerAdhan(p, at) {
    $('adhanTitle').textContent = 'حان الآن موعد أذان ' + p.name;
    $('adhanSub').textContent = 'حسب التوقيت المحلي لمدينة ' + city().name;
    ramadanAdhanNote(p);
    $('adhan').classList.add('show');
    setFocus($('adhanClose'));
    var a = $('audio'); if (!a.paused) { a.pause(); updatePlayer(); }
    if (S.adhan) { playAdhanSound(p.key === 'fajr'); adhanVolume(true); }
    iqamaAt = S.iqama && p.iqama ? new Date(at.getTime() + p.iqama * 60000) : null;
    $('iqama').textContent = '';
    clearTimeout(adhanCloseT);
    adhanCloseT = setTimeout(closeAdhan, ((p.iqama || 5) + 3) * 60000);
    if (current === 'sakina' && fromIdle) { fromIdle = false; }
  }
  function updateIqama(now) {
    var d = iqamaAt - now;
    if (d > 0) $('iqama').textContent = 'الإقامة بعد ' + Math.floor(d / 60000) + ':' + pad(Math.floor(d / 1000) % 60);
    else { $('iqama').textContent = 'حان وقت الإقامة'; iqamaAt = null; playIqamaSound(); clearTimeout(adhanCloseT); adhanCloseT = setTimeout(closeAdhan, 3 * 60000); }
  }
  // ملفات المستخدم المرفوعة من الجوال
  var media = { bg: [] }, mediaLoaded = false;
  // صورك تُستخدم بس إذا اخترت «صوري الخاصة»
  function syncUserPhotos() {
    if (window.Scene && Scene.setUserPhotos) Scene.setUserPhotos(S.bgScene === 'mine' ? (media.bg || []).map(function (b) { return b.url; }) : []);
  }
  var lastBgCount = -1;
  function loadMedia(announce) {
    if (!net.ok) return;
    api('/api/media/list').then(function (m) {
      media = m || { bg: [] }; mediaLoaded = true;
      var n = (media.bg || []).length;
      // قبل 3.7 كانت الصور المرفوعة تصير الخلفية تلقائياً، فنحافظ على هذا للي عنده صور
      if (lastBgCount < 0 && n && !S.bgMineSet) { S.bgMineSet = true; if (S.bgScene !== 'mine') { S.bgScene = 'mine'; save(); } }
      if (lastBgCount >= 0 && n > lastBgCount && S.bgScene !== 'mine') { S.bgScene = 'mine'; save(); toast('🖼 صارت صورك هي الخلفية'); }
      lastBgCount = n;
      syncUserPhotos();
      applyBrand(); pushBackupSoon();
      if (announce) toast('✓ وصلت ملفاتك من الجوال');
      if (current === 'settings') renderSettings();
      if (current === 'upload') renderUploadStatus();
    }).catch(function () { });
  }
  // رفع صوت التلفزيون وقت الأذان وإرجاعه بعده (الإعداد: رفع الصوت وقت الأذان)
  function adhanVolume(up) { if (!net.ok || !(+S.adhanVol)) return; api('/api/adhan/volume?a=' + (up ? 'raise' : 'restore'), {}).catch(function () { }); }
  function playIqamaSound() {
    if (!S.adhan) return;
    adhanVolume(true);
    var a = $('adhanAudio'); a.onerror = media.iqama ? function () { a.onerror = null; a.src = 'audio/iqama.mp3'; a.play().catch(function () { }); } : null; a.src = media.iqama ? media.iqama.url : 'audio/iqama.mp3';
    var pr = a.play(); if (pr && pr.catch) pr.catch(function () { });
  }
  var shortT = null;
  function fadeOut(a) {
    var v = a.volume, i = setInterval(function () { v -= 0.1; if (v <= 0.05 || a.paused) { clearInterval(i); a.pause(); a.volume = 1; adhanVolume(false); } else a.volume = v; }, 150);
  }
  function playAdhanSound(fajr) {
    var a = $('adhanAudio'), tried = [];
    // الترتيب: أذان رفعته أنت من الجوال، ثم الصوت المختار من الإعدادات، ثم الجرس
    var short = S.adhanLen === 'short';
    var srcs = S.adhanVoice === 'chime' ? [] : ['audio/adhan_' + S.adhanVoice + (short ? '_short' : '') + '.mp3'];
    if (media.adhan) srcs.unshift(media.adhan.url);
    if (fajr && media.adhan_fajr) srcs.unshift(media.adhan_fajr.url);
    // الأذان المختصر لملف رفعته أنت: نوقفه بهدوء بعد ٣٠ ثانية
    clearTimeout(shortT);
    if (short && (media.adhan || (fajr && media.adhan_fajr))) shortT = setTimeout(function () { fadeOut(a); }, 30000);
    var cr = $('adhanCredit'); if (cr) cr.textContent = (media.adhan || S.adhanVoice === 'chime') ? '' : (VOICE_CREDIT[S.adhanVoice] || '');
    function next() {
      var s = srcs.shift();
      if (!s) { chime(); return; }
      a.onerror = next; a.src = s;
      var pr = a.play(); if (pr && pr.catch) pr.catch(function () { });
    }
    next();
  }
  // معاينة ١٢ ثانية لما تغيّر المؤذن من الإعدادات
  var previewT = null;
  function previewAdhan() {
    var a = $('adhanAudio'); clearTimeout(previewT);
    if ($('adhan').classList.contains('show')) return;
    try { a.pause(); } catch (e) { }
    if (S.adhanVoice === 'chime') { chime(); return; }
    a.onerror = null; a.src = 'audio/adhan_' + S.adhanVoice + '.mp3';
    var pr = a.play(); if (pr && pr.catch) pr.catch(function () { });
    previewT = setTimeout(function () { if (!$('adhan').classList.contains('show')) { a.pause(); a.removeAttribute('src'); } }, 12000);
  }
  function chime() {
    try {
      chimeCtx = chimeCtx || new (window.AudioContext || window.webkitAudioContext)();
      var ctx = chimeCtx, t0 = ctx.currentTime;
      [0, 1.6, 3.2].forEach(function (off) {
        [523.25, 659.25, 783.99].forEach(function (f, i) {
          var o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = f;
          g.gain.setValueAtTime(0, t0 + off + i * .18);
          g.gain.linearRampToValueAtTime(.18, t0 + off + i * .18 + .05);
          g.gain.exponentialRampToValueAtTime(.001, t0 + off + i * .18 + 1.4);
          o.connect(g); g.connect(ctx.destination); o.start(t0 + off + i * .18); o.stop(t0 + off + i * .18 + 1.5);
        });
      });
    } catch (e) { }
  }
  function closeAdhan() {
    $('adhan').classList.remove('show');
    var a = $('adhanAudio'); a.pause(); a.removeAttribute('src');
    adhanVolume(false);
    iqamaAt = null; clearTimeout(adhanCloseT);
    setFocus(focusables()[0] || null);
  }
  $('adhanClose')._act = closeAdhan;

  // ================================================================ التطبيقات
  var apps = [];
  var PRIORITY = ['com.google.android.youtube.tv', 'com.netflix.ninja', 'net.mbc.shahid.androidtv', 'net.mbc.shahid', 'com.osn.go', 'com.amazon.amazonvideo.livingroom',
    'com.disney.disneyplus', 'com.google.android.youtube.tvkids', 'com.spotify.tv.android', 'com.anghami', 'com.stc.jawwy', 'com.google.android.play.games', 'com.android.vending'];
  function loadApps() {
    if (location.protocol.indexOf('http') !== 0) { apps = demoApps(); renderApps(); return; }
    api('/api/apps').then(function (list) { apps = list; renderApps(); }).catch(function () { apps = demoApps(); renderApps(); });
  }
  function demoApps() {
    return ['YouTube', 'Netflix', 'شاهد', 'Disney+', 'Prime Video', 'Spotify', 'أنغامي', 'Google Play', 'الإعدادات'].map(function (n, i) { return { pkg: 'demo.' + i, label: n, demo: true }; });
  }
  // وضع القفل: نعرض التطبيقات المسموحة بس
  function shownApps() {
    if (!S.kiosk) return apps;
    return apps.filter(function (a) { return (S.kioskApps || []).indexOf(a.pkg) >= 0; });
  }
  function sortedApps() {
    var pins = S.pinned || [];
    return shownApps().slice().sort(function (a, b) {
      // المثبّتة أول (بترتيب التثبيت)، بعدها الأكثر استخداماً
      var ia = pins.indexOf(a.pkg), ib = pins.indexOf(b.pkg);
      if (ia >= 0 || ib >= 0) return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
      var ua = usage[a.pkg] || 0, ub = usage[b.pkg] || 0;
      if (ua !== ub) return ub - ua;
      var pa = PRIORITY.indexOf(a.pkg), pb = PRIORITY.indexOf(b.pkg);
      pa = pa < 0 ? 99 : pa; pb = pb < 0 ? 99 : pb;
      if (pa !== pb) return pa - pb;
      return a.label.localeCompare(b.label, 'ar');
    });
  }
  function appTile(a) {
    // بطاقة التطبيق: أيقونته المربعة جنب اسمه (نفس الشكل لكل التطبيقات)
    var t = el('div', 'app f app-ic');
    t.innerHTML = '<i class="ai"><b>' + esc(a.label.charAt(0)) + '</b></i><span>' + esc(a.label) + '</span>';
    if (!a.demo) {
      var img = new Image(), ai = t.querySelector('.ai');
      img.onload = function () { ai.style.backgroundImage = 'url("' + img.src + '")'; ai.classList.add('ok'); };
      img.src = '/api/icon?kind=icon&pkg=' + encodeURIComponent(a.pkg);
    }
    if ((S.pinned || []).indexOf(a.pkg) >= 0) { t.classList.add('pinned'); t.appendChild(el('i', 'pin', '📌')); }
    t._act = function () { launchApp(a); };
    if (!a.demo) t._app = a;
    return t;
  }
  function launchApp(a) {
    usage[a.pkg] = (usage[a.pkg] || 0) + 1;
    try { localStorage.setItem('sastv_usage', JSON.stringify(usage)); } catch (e) { }
    if (a.demo) { toast('هذا عرض تجريبي — في التلفزيون يفتح التطبيق مباشرة'); return; }
    api('/api/launch?pkg=' + encodeURIComponent(a.pkg)).then(function (r) { if (!r.ok) toast('تعذر فتح التطبيق'); }).catch(function () { toast('تعذر فتح التطبيق'); });
  }
  // النزول تحت آخر صف في الرئيسية يفتح كل التطبيقات، والطلوع من أول صف (أو زر الرجوع) يقفلها
  function homeDrawerOpen() { return $('home').classList.contains('drawer'); }
  function fillHomeDrawer() {
    var g = $('homeAll'), list = shownApps().slice().sort(function (a, b) { return a.label.localeCompare(b.label, 'ar'); });
    g.innerHTML = '';
    list.forEach(function (a) { g.appendChild(appTile(a)); });
    $('homeAllCount').textContent = list.length + ' تطبيق';
    return list.length;
  }
  function openHomeDrawer() {
    if (!fillHomeDrawer()) return false;
    $('home').classList.add('drawer');
    $('homeAll').scrollTop = 0;
    setFocus($('homeAll').firstChild);
    return true;
  }
  function closeHomeDrawer() {
    if (!homeDrawerOpen()) return false;
    $('home').classList.remove('drawer');
    $('homeAll').innerHTML = '';
    setFocus($('favApps').querySelector('.f') || focusables()[0]);
    return true;
  }
  function renderApps() {
    var fav = $('favApps'); fav.innerHTML = '';
    var pinCount = shownApps().filter(function (a) { return (S.pinned || []).indexOf(a.pkg) >= 0; }).length;
    $('favTitle').textContent = pinCount ? 'تطبيقاتي' : 'الأكثر استخداماً';
    sortedApps().slice(0, Math.max(10, pinCount)).forEach(function (a) { fav.appendChild(appTile(a)); });
    if (S.kiosk && !shownApps().length) fav.appendChild(el('div', 'apps-empty', '🔒 وضع القفل: ما فيه تطبيقات مسموحة. تختارها من الإعدادات ← التطبيقات المسموحة'));
    var all = $('allApps'); all.innerHTML = '';
    shownApps().slice().sort(function (a, b) { return a.label.localeCompare(b.label, 'ar'); }).forEach(function (a) { all.appendChild(appTile(a)); });
    $('appsCount').textContent = S.kiosk ? '🔒 ' + shownApps().length + ' تطبيق مسموح' : apps.length + ' تطبيق مثبّت';
    updateTileSubs();
    // التطبيقات تغيّرت والقائمة الكاملة مفتوحة: نحدّثها ونحافظ على مكان التحديد
    if (homeDrawerOpen() && current === 'home') {
      var at = [].indexOf.call($('homeAll').children, focused);
      if (!fillHomeDrawer()) closeHomeDrawer(); else setFocus($('homeAll').children[Math.min(Math.max(at, 0), $('homeAll').children.length - 1)]);
    }
  }

  // ================================================================ القرآن
  var reciters = D.reciters.slice(), recitersLoaded = false, playing = null;
  var audio = $('audio');
  function loadReciters() {
    if (recitersLoaded) return; recitersLoaded = true;
    fetch('https://mp3quran.net/api/v3/reciters?language=ar&rewaya=1').then(function (r) { return r.json(); }).then(function (j) {
      var seen = {}; reciters.forEach(function (r) { seen[r.server] = 1; });
      (j.reciters || []).forEach(function (r) {
        (r.moshaf || []).some(function (m) {
          if (m.surah_total === 114 && !seen[m.server]) { seen[m.server] = 1; reciters.push({ id: 'm' + r.id + '_' + m.id, name: r.name, server: m.server }); return true; }
          return false;
        });
      });
      if (current === 'quran') renderReciters();
    }).catch(function () { recitersLoaded = false; });
  }
  function renderReciters() {
    var box = $('reciters'); box.innerHTML = '';
    reciters.forEach(function (r) {
      var parts = r.name.replace(/^(الشيخ|محمد)\s+/, '').split(' ');
      var it = el('div', 'it f' + (r.server === S.reciterServer ? ' sel' : ''), '<span class="av">' + esc(parts[0].charAt(0)) + '</span><span class="nm">' + esc(r.name) + '</span>');
      it._act = function () {
        S.reciter = r.id; S.reciterName = r.name; S.reciterServer = r.server; save();
        [].forEach.call(box.children, function (c) { c.classList.remove('sel'); }); it.classList.add('sel');
        $('reciterName').textContent = 'القارئ: ' + r.name;
        toast('القارئ: ' + r.name);
      };
      if (r.server === S.reciterServer) it.setAttribute('data-first', '1');
      box.appendChild(it);
    });
  }
  function renderSurahs() {
    var box = $('surahs'); box.innerHTML = '';
    D.surahs.forEach(function (name, i) {
      var med = D.medinan.indexOf(i + 1) >= 0;
      var s = el('div', 'surah f' + (playing === i + 1 ? ' playing' : ''),
        '<i data-n="' + (i + 1) + '"></i><span class="sn"><b>' + name + '</b><small>' + (med ? 'مدنية' : 'مكية') + ' • ' + D.ayat[i] + ' آية</small></span><span class="eq"><em></em><em></em><em></em></span>');
      s._act = function () { playSurah(i + 1); };
      box.appendChild(s);
    });
  }
  function playSurah(n) {
    playing = n; playingRadio = null;
    audio.src = S.reciterServer + pad(n, 3) + '.mp3';
    var p = audio.play(); if (p && p.catch) p.catch(function () { toast('تعذر التشغيل — تأكد من الاتصال بالإنترنت'); });
    $('player').classList.add('show');
    $('plTitle').textContent = 'سورة ' + D.surahs[n - 1];
    $('plSub').textContent = S.reciterName;
    [].forEach.call($('surahs').children, function (c, i) { c.classList.toggle('playing', i + 1 === n); });
    updatePlayer();
  }
  function playNext(dir) { if (!playing) return; var n = playing + dir; if (n < 1 || n > 114) return; playSurah(n); }
  function togglePlay() { if (!audio.src) return; if (audio.paused) { var p = audio.play(); if (p && p.catch) p.catch(function () { toast('تعذر التشغيل — تأكد من الاتصال بالإنترنت'); }); } else audio.pause(); updatePlayer(); }
  function updatePlayer() {
    document.body.classList.toggle('has-player', $('player').classList.contains('show'));
    if (window.SASDATA && $('subQuran')) setTimeout(updateTileSubs, 0); $('plToggle').textContent = audio.paused ? '▶' : '⏸'; $('skPlay').textContent = (audio.paused ? '▶' : '⏸') + ' تلاوة هادئة'; }
  audio.addEventListener('timeupdate', function () { if (audio.duration && isFinite(audio.duration)) $('plBar').style.width = (audio.currentTime / audio.duration * 100) + '%'; });
  audio.addEventListener('ended', function () { playNext(1); });
  $('adhanAudio').addEventListener('ended', function () { adhanVolume(false); });
  audio.addEventListener('play', updatePlayer); audio.addEventListener('pause', updatePlayer);
  $('plToggle')._act = togglePlay;
  $('plNext')._act = function () { playNext(1); };
  $('plPrev')._act = function () { playNext(-1); };
  $('plStop')._act = function () { audio.pause(); audio.removeAttribute('src'); playing = null; playingRadio = null; if (current === 'quran' && quranTab === 'radios') renderRadios(); $('player').classList.remove('show'); document.body.classList.remove('has-player'); updateTileSubs(); setFocus(focusables()[0]); };

  // الإذاعات المباشرة: القائمة الكاملة من mp3quran.net، وقائمة احتياطية بدون إنترنت للقائمة
  // الإذاعة الرئيسية: إذاعة القرآن الكريم من السعودية (هيئة الإذاعة والتلفزيون)، واحتياطها إذاعة مكة المكرمة
  var MAIN_RADIO = { name: 'إذاعة القرآن الكريم (السعودية)', url: 'https://stream.radiojar.com/0tpy1h0kxtzuv', backup: 'https://stream.radiojar.com/4wqre23fytzuv' };
  var radios = [
    MAIN_RADIO,
    { name: 'إذاعة القرآن الكريم (مكة المكرمة)', url: 'https://stream.radiojar.com/4wqre23fytzuv' },
    { name: 'إذاعة ماهر المعيقلي', url: 'https://qurango.net/radio/maher' },
    { name: 'إذاعة عبدالرحمن السديس', url: 'https://qurango.net/radio/abdulrahman_alsudaes' },
    { name: 'إذاعة سعود الشريم', url: 'https://backup.qurango.net/radio/saud_alshuraim' },
    { name: 'إذاعة مشاري العفاسي', url: 'https://backup.qurango.net/radio/mishary_alafasi' },
    { name: 'إذاعة ياسر الدوسري', url: 'https://backup.qurango.net/radio/yasser_aldosari' },
    { name: 'إذاعة أحمد العجمي', url: 'https://backup.qurango.net/radio/ahmad_alajmy' }
  ], radiosLoaded = false, playingRadio = null, quranTab = 'surahs';
  function loadRadios() {
    if (radiosLoaded) return; radiosLoaded = true;
    fetch('https://mp3quran.net/api/v3/radios?language=ar').then(function (r) { return r.json(); }).then(function (j) {
      var seen = {}; radios.forEach(function (r) { seen[r.url.replace(/^https?:\/\/(backup\.)?/, '')] = 1; });
      (j.radios || []).forEach(function (r) {
        var key = String(r.url || '').replace(/^https?:\/\/(backup\.)?/, '');
        if (r.url && !seen[key]) { seen[key] = 1; radios.push({ name: String(r.name), url: String(r.url) }); }
      });
      if (current === 'quran' && quranTab === 'radios') renderRadios();
    }).catch(function () { radiosLoaded = false; });
  }
  function renderRadios() {
    var box = $('radios'), fi = focused && focused.classList.contains('radio') ? [].indexOf.call(box.children, focused) : -1;
    box.innerHTML = '';
    radios.forEach(function (r) {
      var on = playingRadio && playingRadio.url === r.url;
      var e = el('div', 'radio f' + (on ? ' playing' : ''), '<span class="rv">' + icon(on ? 'speaker' : 'quran') + '</span><span class="rn"><b>' + esc(r.name) + '</b><small>' + (on ? '● على الهواء الحين' : 'بث مباشر على مدار الساعة') + '</small></span>');
      e._act = function () { playRadio(r); };
      box.appendChild(e);
    });
    if (fi >= 0 && box.children[fi]) setFocus(box.children[fi]);
  }
  function playRadio(r, quiet) {
    playing = null; playingRadio = r; radioRetry = 0;
    audio.src = window.px ? px(r.url) : r.url;
    var p = audio.play(); if (p && p.catch) p.catch(function () { if (!r.backup) toast('تعذر تشغيل الإذاعة، تأكد من الاتصال بالإنترنت'); });
    // من زر الواجهة: تشغيل هادئ بدون شريط التشغيل، والزر نفسه يتقلب تشغيل/إيقاف
    if (quiet) $('player').classList.remove('show'); else $('player').classList.add('show');
    $('plTitle').textContent = r.name;
    $('plSub').textContent = '● بث مباشر';
    $('plBar').style.width = '100%';
    [].forEach.call($('surahs').children, function (c) { c.classList.remove('playing'); });
    if (current === 'quran') renderRadios();
    updatePlayer();
  }
  // لو انقطع بث الإذاعة الرئيسية نجرب الرابط الاحتياطي مرة وحدة
  var radioRetry = 0;
  audio.addEventListener('error', function () {
    if (playingRadio && playingRadio.backup && radioRetry === 0) {
      radioRetry = 1; audio.src = window.px ? px(playingRadio.backup) : playingRadio.backup;
      var p = audio.play(); if (p && p.catch) p.catch(function () { toast('تعذر تشغيل الإذاعة، تأكد من الاتصال بالإنترنت'); });
    }
  });
  function updateHeroPlay() {
    var b = $('heroPlay'); if (!b) return;
    var on = playingRadio === MAIN_RADIO && !audio.paused;
    b.textContent = on ? '■ إيقاف الإذاعة' : '▶ إذاعة القرآن الكريم';
    b.classList.toggle('on', on);
    var r = $('brandRadio'); if (r) { r.textContent = on ? '■ إيقاف الإذاعة' : '▶ إذاعة القرآن'; r.classList.toggle('on', on); }
  }
  $('heroPlay')._act = function () {
    if (playingRadio === MAIN_RADIO && !audio.paused) { $('plStop')._act(); }
    else playRadio(MAIN_RADIO, true);
    setTimeout(updateHeroPlay, 300);
  };
  // زر الإذاعة جنب الشعار (شكل أبل)
  $('brandRadio')._act = function () { $('heroPlay')._act(); };
  audio.addEventListener('play', function () { updateHeroPlay(); });
  audio.addEventListener('pause', function () { updateHeroPlay(); });
  function setQuranTab(t) {
    quranTab = t;
    $('tabSurahs').classList.toggle('on', t === 'surahs'); $('tabRadios').classList.toggle('on', t === 'radios');
    $('quranSurahs').hidden = t !== 'surahs'; $('radios').hidden = t !== 'radios';
    if (t === 'radios') { renderRadios(); loadRadios(); }
  }
  $('tabSurahs')._act = function () { setQuranTab('surahs'); };
  $('tabRadios')._act = function () { setQuranTab('radios'); setFocus($('radios').querySelector('.radio')); };
  hooks.quran = {
    enter: function () { $('reciterName').textContent = 'القارئ: ' + S.reciterName; renderReciters(); renderSurahs(); loadReciters(); setQuranTab(quranTab); }
  };

  // ================================================================ شريط المعلومات: الدولار والذهب ومباريات فريقك
  var TEAMS = {
    'Al Hilal': 'الهلال', 'Al Nassr': 'النصر', 'Al Ittihad': 'الاتحاد', 'Al Ahli': 'الأهلي', 'Al Shabab': 'الشباب', 'Al Ettifaq': 'الاتفاق',
    'Al Taawoun': 'التعاون', 'Al Fateh': 'الفتح', 'Al Qadsiah': 'القادسية', 'Al Khaleej': 'الخليج', 'Al Fayha': 'الفيحاء', 'Al Riyadh': 'الرياض',
    'Al Kholood': 'الخلود', 'Al Okhdood': 'الأخدود', 'Damac': 'ضمك', 'Al Hazem': 'الحزم', 'Al Najma': 'النجمة', 'Neom SC': 'نيوم',
    'Al Diriyah': 'الدرعية', 'Al Wehda': 'الوحدة', 'Al Raed': 'الرائد', 'Abha': 'أبها', 'Al Faisaly': 'الفيصلي', 'Al Akhdoud': 'الأخدود'
  };
  var FAV_TEAMS = ['', 'Al Hilal', 'Al Nassr', 'Al Ittihad', 'Al Ahli', 'Al Shabab', 'Al Ettifaq', 'Al Taawoun', 'Al Fateh', 'Al Qadsiah', 'Al Khaleej',
    'Al Fayha', 'Al Riyadh', 'Al Kholood', 'Al Hazem', 'Neom SC', 'Al Faisaly', 'Al Diriyah', 'Abha'];
  function teamAr(n) { return TEAMS[n] || n; }
  if (S.team && FAV_TEAMS.indexOf(S.team) < 0) S.team = '';
  var info = { usd: null, eur: null, gold: null, match: null, at: 0, mAt: 0 };
  try { var ic = JSON.parse(localStorage.getItem('sastv_info') || 'null'); if (ic) info = ic; } catch (e) { }
  function saveInfo() { try { localStorage.setItem('sastv_info', JSON.stringify(info)); } catch (e) { } }
  function ymd(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
  function loadPrices() {
    var fx = fetch('https://open.er-api.com/v6/latest/USD').then(function (r) { return r.json(); });
    var au = fetch('https://api.coinbase.com/v2/prices/PAXG-USD/spot').then(function (r) { return r.json(); });
    au.catch(function () { });
    fx.then(function (j) {
      // أرقام بس: لو رجع الموقع نص أو قيمة غريبة ما نكسر الشريط
      var sar = +(j && j.rates && j.rates.SAR), eur = +(j && j.rates && j.rates.EUR); if (!(sar > 0 && sar < 100)) return;
      info.usd = sar; info.eur = eur > 0 ? sar / eur : null; info.at = Date.now();
      return au.then(function (g) { var oz = +(g.data && g.data.amount); if (oz > 0 && oz < 1e6) info.gold = oz * sar / 31.1035; }).catch(function () { });
    }).then(function () { saveInfo(); renderTicker(); }).catch(function () { });
  }
  // مباريات فريقك من ESPN: آخر نتيجة + المباراة القادمة + النتيجة المباشرة وقت المباراة
  var ESPN = 'https://site.api.espn.com/apis/site/v2/sports/soccer/ksa.1/';
  function espnTeams() {
    try { var c = JSON.parse(localStorage.getItem('sastv_espn_teams') || 'null'); if (c && Date.now() - c.at < 7 * 864e5) return Promise.resolve(c.list); } catch (e) { }
    return fetch(ESPN + 'teams').then(function (r) { return r.json(); }).then(function (j) {
      var list = ((((j.sports || [])[0] || {}).leagues || [])[0] || {}).teams || [];
      list = list.map(function (t) { return { id: t.team.id, name: t.team.displayName, short: t.team.shortDisplayName }; });
      try { localStorage.setItem('sastv_espn_teams', JSON.stringify({ at: Date.now(), list: list })); } catch (e) { }
      return list;
    });
  }
  function scoreOf(x) { var v = x && x.score; return v && typeof v === 'object' ? v.displayValue : v; }
  function toMatch(ev) {
    var c = ev.competitions && ev.competitions[0]; if (!c) return null;
    var st = (c.status || ev.status || {}).type || {};
    return { id: ev.id, at: new Date(ev.date).getTime(), state: st.state, detail: st.shortDetail || '',
      teams: (c.competitors || []).map(function (x) { return { name: x.team && x.team.displayName, home: x.homeAway === 'home', score: scoreOf(x) }; }) };
  }
  function loadMatches() {
    if (!S.team) { info.last = info.next = null; renderTicker(); return; }
    var team = S.team;
    espnTeams().then(function (list) {
      var t = list.filter(function (x) { return x.name === team || x.short === team; })[0];
      if (!t) { info.team = team; info.noData = true; info.last = info.next = null; saveInfo(); renderTicker(); return; }
      var get = function (u) { return fetch(u).then(function (r) { return r.json(); }).then(function (j) { return (j.events || []).map(toMatch).filter(Boolean); }).catch(function () { return []; }); };
      return Promise.all([get(ESPN + 'teams/' + t.id + '/schedule'), get(ESPN + 'teams/' + t.id + '/schedule?fixture=true')]).then(function (r) {
        var now = Date.now(), all = r[0].concat(r[1]);
        var past = all.filter(function (m) { return m.state === 'post'; }).sort(function (a, b) { return b.at - a.at; });
        var next = all.filter(function (m) { return m.state !== 'post' && m.at > now - 3 * 3600000; }).sort(function (a, b) { return a.at - b.at; })[0] || null;
        info.team = team; info.noData = false; info.last = past[0] || null; info.next = next; info.mAt = now;
        // وقت المباراة: نجيب النتيجة المباشرة من جدول اليوم
        if (next && next.at - now < 15 * 60000) {
          var d = new Date(next.at);
          return get(ESPN + 'scoreboard?dates=' + ymd(d)).then(function (today) {
            var m = today.filter(function (x) { return x.id === next.id; })[0];
            if (m) { if (m.state === 'post') { info.last = m; info.next = null; } else info.next = m; }
          });
        }
      }).then(function () { saveInfo(); renderTicker(); });
    }).catch(function () { });
  }
  function matchText(m) {
    var h = m.teams.filter(function (t) { return t.home; })[0] || m.teams[0], a = m.teams.filter(function (t) { return !t.home; })[0] || m.teams[1];
    if (!h || !a) return '';
    var vs = teamAr(h.name) + (m.state === 'pre' ? ' × ' : ' ' + (h.score || 0) + ' - ' + (a.score || 0) + ' ') + teamAr(a.name);
    if (m.state === 'in') return '🔴 مباشر: ' + vs + (m.detail ? ' (' + m.detail + ')' : '');
    if (m.state === 'post') return 'آخر نتيجة: ' + vs;
    var d = new Date(m.at), today = new Date(), days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5);
    var day = days === 0 ? 'اليوم' : days === 1 ? 'بكرة' : ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
    var f = fmt(d); return 'القادمة: ' + vs + ' • ' + day + ' ' + f.t + (f.suf ? ' ' + f.suf : '');
  }
  function renderTicker() {
    var parts = [];
    if (S.team && info.team === S.team) {
      if (info.noData) parts.push('<span>⚽ ' + esc(teamAr(S.team)) + ': ما فيه جدول مباريات متاح له حالياً</span>');
      if (info.next) parts.push('<span>⚽ ' + esc(matchText(info.next)) + '</span>');
      // آخر نتيجة تظهر لين ٣٠ يوم (بعدها غالباً توقف الدوري)
      if (info.last && Date.now() - info.last.at < 30 * 864e5 && !(info.next && info.next.state === 'in')) parts.push('<span>⚽ ' + esc(matchText(info.last)) + '</span>');
    }
    if (S.prices && typeof info.usd === 'number' && isFinite(info.usd)) {
      parts.push('<span>💵 الدولار ' + info.usd.toFixed(2) + (typeof info.eur === 'number' && isFinite(info.eur) ? ' • اليورو ' + info.eur.toFixed(2) : '') + ' ر.س</span>');
      if (typeof info.gold === 'number' && isFinite(info.gold)) parts.push('<span>💰 ذهب ٢٤: ' + Math.round(info.gold) + ' • ٢١: ' + Math.round(info.gold * 21 / 24) + ' ر.س/جم</span>');
    }
    $('ticker').innerHTML = parts.join('');
  }
  var infoT = 0;
  function infoTick() {
    var now = Date.now();
    if (S.prices && now - (info.at || 0) > 3 * 3600000 && now - infoT > 600000) { infoT = now; loadPrices(); }
    var nx = info.next, live = nx && (nx.state === 'in' || (nx.at - now < 15 * 60000 && now - nx.at < 3 * 3600000));
    if (S.team && (info.team !== S.team || now - (info.mAt || 0) > (live ? 60000 : 3 * 3600000))) { info.mAt = now; info.team = S.team; loadMatches(); }
  }
  setInterval(infoTick, 30000); setTimeout(function () { renderTicker(); infoTick(); }, 3000);

  // ================================================================ رسائل ورسم من الجوال (لما ما فيه إذن العرض فوق التطبيقات)
  var msgT = null, drawT = null, drawStrokes = [];
  function showPhoneMessage(from, text) {
    var box = $('phoneMsg');
    box.innerHTML = '<small>💌 ' + esc(from ? 'رسالة من ' + from : 'رسالة من الجوال') + '</small><b>' + esc(text) + '</b>';
    box.classList.add('show');
    clearTimeout(msgT); msgT = setTimeout(function () { box.classList.remove('show'); }, 20000);
  }
  function drawSegments(d) {
    var cv = $('phoneDraw'), ctx = cv.getContext('2d');
    if (cv.width !== innerWidth) { cv.width = innerWidth; cv.height = innerHeight; drawStrokes = []; }
    cv.classList.add('show');
    String(d).split('|').forEach(function (seg) {
      var cont = seg.charAt(0) === '+', parts = (cont ? seg.slice(1) : seg).trim().split(' ');
      if (parts.length < 2) return;
      var st = cont && drawStrokes.length ? drawStrokes[drawStrokes.length - 1] : null;
      if (!st) { st = { c: /^#[0-9a-f]{6}$/i.test(parts[0]) ? parts[0] : '#ffffff', p: [] }; drawStrokes.push(st); }
      parts.slice(1).forEach(function (xy) { var a = xy.split(','), x = +a[0], y = +a[1]; if (x >= 0 && x <= 1 && y >= 0 && y <= 1) st.p.push([x * cv.width, y * cv.height]); });
    });
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = cv.width / 140; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 8;
    drawStrokes.forEach(function (st) {
      if (!st.p.length) return;
      ctx.strokeStyle = st.c; ctx.beginPath(); ctx.moveTo(st.p[0][0], st.p[0][1]);
      st.p.forEach(function (pt) { ctx.lineTo(pt[0], pt[1]); }); ctx.stroke();
    });
    clearTimeout(drawT); drawT = setTimeout(clearDrawing, 15000);
  }
  function clearDrawing() { drawStrokes = []; var cv = $('phoneDraw'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); cv.classList.remove('show'); }

  // الإعدادات اللي يحتاجها الجزء الأصلي (التذكير، صفحة الجوال، الأذان وقت الفيديو)
  var prefsT = null;
  window.pushPrefsSoon = function () {
    if (!net.ok) return;
    clearTimeout(prefsT);
    prefsT = setTimeout(function () { api('/api/prefs', { kiosk: !!S.kiosk, kioskApps: S.kioskApps || [], autostart: S.autostart !== false, phone: !!S.phone, video: S.video, salawat: +S.salawat || 0, kahf: !!S.kahf, adhanVoice: S.adhanVoice, adhanVol: +S.adhanVol || 0, adhanLen: S.adhanLen === 'short' ? 'short' : 'full', homeKeep: S.homeKeep !== false, beta: !!S.beta }).catch(function () { }); }, 800);
  };

  // ================================================================ لوحة التحكم من الجوال: تغيير الإعدادات
  var BOOL = 'bool';
  function remoteOptions() {
    return {
      city: ['auto'].concat(S.customCity ? ['custom'] : []).concat(D.cities.map(function (c) { return c.id; })),
      method: D.methods.map(function (m) { return m.id; }), asr: [1, 2],
      adhan: BOOL, remind: BOOL, iqama: BOOL, h24: BOOL, bgAdhan: BOOL, bgSound: BOOL, kahf: BOOL, prices: BOOL, bgAnim: BOOL, bgPhotos: BOOL, autoUpdate: BOOL,
      video: ['full', 'banner'], salawat: [0, 30, 45, 60, 90], theme: ['live', 'black'], bgCity: ['auto', 'riyadh', 'jeddah'],
      team: FAV_TEAMS, screensaver: [0, 5, 10, 20, 30],
      ui: ['cinema', 'apple'], adhanVoice: VOICES, adhanVol: [0, 30, 50, 70], adhanLen: ['full', 'short'], accent: ACCENTS, cards: CARDS, bgScene: SCENES, hadith: BOOL, showCode: BOOL, ramadan: ['auto', 'on', 'off'], suhoor: [0, 30, 45, 60], afterAdhkar: BOOL, matchAlert: BOOL, introSound: INTROS, eyeCare: BOOL, textSize: ['normal', 'large'], glass: ['auto', 'on', 'off'],
      brand: { text: 20, min: 1 }, welcomeMsg: { text: 80, min: 0 }, welcome: BOOL, autostart: BOOL
    };
  }
  // فحص الرمز مع حماية من التخمين: ٥ محاولات غلط = قفل ٥ دقائق
  var pinFails = 0, pinBlockUntil = 0;
  function pinOk(p) {
    if (!S.pin) return true;
    if (Date.now() < pinBlockUntil) { toast('🔒 محاولات كثيرة، جرّب بعد ' + Math.ceil((pinBlockUntil - Date.now()) / 60000) + ' دقيقة'); return false; }
    if (typeof p === 'string' && p && pinHash(p) === S.pin) { pinFails = 0; return true; }
    if (++pinFails >= 5) { pinFails = 0; pinBlockUntil = Date.now() + 5 * 60000; }
    return false;
  }
  function kioskPin(p) { return !(S.kiosk && S.pin) || pinOk(p); }
  function remoteSet(k, v, pin) {
    if (!kioskPin(pin)) { if (Date.now() >= pinBlockUntil) toast('🔒 الجهاز مقفل: التغيير من الجوال يحتاج الرمز'); return; }
    if (k === 'kiosk') {
      if (typeof v !== 'boolean' || (v && !S.pin)) return;
      S.kiosk = v; save(); renderApps(); if (current === 'settings') renderSettings();
      toast(v ? '🔒 تفعّل وضع القفل' : '🔓 انلغى وضع القفل'); return;
    }
    var o = remoteOptions()[k];
    if (!o) return;
    if (o.text) {
      if (typeof v !== 'string') return;
      v = v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, o.text);
      if (v.length < o.min) return;
    } else if (o === BOOL ? typeof v !== 'boolean' : o.indexOf(v) < 0) return;
    if (S[k] === v) return;
    S[k] = v;
    if (k === 'city' || k === 'method' || k === 'asr') refreshTimes();
    if (k === 'city' && v === 'auto') detectCity(true);
    if (k === 'team' || k === 'prices') { info.last = info.next = null; info.mAt = 0; renderTicker(); infoTick(); }
    if (k === 'bgScene' && S.theme === 'black') S.theme = 'live';
    if (k === 'bgScene') syncUserPhotos();
    if (k === 'showCode') showPhoneLink();
    if (k === 'ui' || k === 'accent' || k === 'cards' || k === 'textSize' || k === 'glass' || k === 'theme' || k === 'bgScene') applyTheme();
    if (k === 'introSound') playIntro(v);
    if (k === 'adhanVoice') previewAdhan();
    if (k === 'hadith') { hadithIdx = -1; showHadith(); }
    save(); tick();
    if (current === 'settings') renderSettings();
    toast('⚙️ تغيّر إعداد من الجوال');
  }
  function remoteLabels() {
    return {
      cities: [{ id: 'auto', name: 'تلقائي حسب الموقع' + (S.autoCity ? ' (' + S.autoCity.name + ')' : '') }].concat(S.customCity ? [{ id: 'custom', name: S.customCity.name + ' (بحث)' }] : []).concat(D.cities.map(function (c) { return { id: c.id, name: c.name }; })),
      methods: D.methods.map(function (m) { return { id: m.id, name: m.name }; }),
      teams: FAV_TEAMS.map(function (t) { return { id: t, name: t ? teamAr(t) : 'بدون' }; }),
      logo: media && media.logo ? media.logo.url : '',
      locked: !!(S.kiosk && S.pin),
      next: (function () { try { return times ? nextPrayer(new Date()).p.name : ''; } catch (e) { return ''; } })(),
      times: D.prayers.map(function (p) { var d = times && times[p.key]; if (!d) return null; var f = fmt(d); return { name: p.name, t: f.t + (f.suf ? ' ' + f.suf : '') }; }).filter(Boolean)
    };
  }

  // ================================================================ النسخة الاحتياطية
  // الرمز ما يطلع في النسخة اللي تقدر الجوالات تقراها
  function publicSettings() { var o = {}; for (var k in S) if (k !== 'pin') o[k] = S[k]; o.hasPin = !!S.pin; return o; }
  var backupT = null;
  window.pushBackupSoon = function () {
    if (!net.ok) return;
    clearTimeout(backupT);
    backupT = setTimeout(function () { api('/api/backup', { app: 'SASTV', version: VERSION, at: Date.now(), settings: publicSettings(), usage: usage, labels: remoteLabels() }).catch(function () { }); }, 1200);
  };
  // مفاتيح ما تنقبل من نسخة احتياطية: الرمز والقفل يتغيرون من التلفزيون نفسه بس
  var NO_RESTORE = { pin: 1, kiosk: 1, kioskApps: 1, customCity: 1, beta: 1 };
  function restoreSettings(b, fromPhone) {
    var src = b.settings || b, n = 0, opts = remoteOptions();
    if (b.app && b.app !== 'SASTV') { toast('الملف مو نسخة SASTV'); return; }
    Object.keys(DEF).forEach(function (k) {
      if (!(k in src) || NO_RESTORE[k]) return;
      var v = src[k], t = typeof DEF[k], o = opts[k];
      if (Array.isArray(DEF[k]) !== Array.isArray(v)) return;
      if (!(t === typeof v || (DEF[k] === '' && typeof v === 'string'))) return;
      if (o && o !== BOOL && !o.text && o.indexOf(v) < 0) return;           // قيمة من القائمة بس
      if (typeof v === 'string') v = v.replace(/[\u0000-\u001f]/g, ' ').slice(0, o && o.text ? o.text : 120);
      if (k === 'reciterServer' && !/^https:\/\/[a-z0-9.-]+\.mp3quran\.net\//.test(v)) return;
      if (Array.isArray(v)) v = v.filter(function (x) { return typeof x === 'string' || typeof x === 'number'; }).slice(0, 50);
      S[k] = v; n++;
    });
    if (src.customCity && isFinite(+src.customCity.lat) && isFinite(+src.customCity.lng)) { setCustomCity(src.customCity); n++; if (src.city !== 'custom') S.city = src.city; }
    if (b.usage && typeof b.usage === 'object') { for (var p in b.usage) if (typeof b.usage[p] === 'number') usage[p] = b.usage[p]; try { localStorage.setItem('sastv_usage', JSON.stringify(usage)); } catch (e) { } }
    save(); refreshTimes(); renderTicker(); tick();
    if (current === 'settings') renderSettings();
    toast('✓ تم استرجاع ' + n + ' إعداد من النسخة الاحتياطية', 6000);
  }

  // ================================================================ رابط موقع SASTV
  var SITE = 'https://sastv.i-qr.in/';
  $('aboutDone')._act = function () { back(); };
  hooks.about = { enter: function () { $('aboutVer').textContent = VERSION; renderQR($('qrAbout'), SITE); } };

  // ================================================================ الرفع من الجوال
  function renderUploadStatus() {
    var names = { adhan: 'الأذان', adhan_fajr: 'أذان الفجر', iqama: 'الإقامة' };
    var parts = Object.keys(names).map(function (k) { return (media[k] ? '✓ ' : '○ ') + names[k]; });
    parts.push(((media.bg || []).length ? '✓ ' : '○ ') + 'صور الخلفية: ' + (media.bg || []).length);
    $('upStatus').innerHTML = parts.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
  }
  $('upDone')._act = function () { back(); };
  hooks.upload = {
    enter: function () {
      if (!net.ok) { $('urlUpload').textContent = 'هذي الميزة تشتغل داخل التلفزيون'; return; }
      $('urlUpload').textContent = net.url + (net.code ? ' • رمز الربط ' + net.code : '');
      renderQR($('qrUpload'), phoneLink('media'));
      renderUploadStatus(); loadMedia();
    }
  };

  // ================================================================ البحث عن مدينة (Open-Meteo)
  var cityResults = [];
  function searchCity(q, cb) {
    q = String(q || '').trim();
    if (q.length < 2) { cb(null, 'اكتب حرفين على الأقل'); return; }
    fetch('https://geocoding-api.open-meteo.com/v1/search?count=10&language=ar&format=json&name=' + encodeURIComponent(q))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var list = (j.results || []).map(function (x) {
          return { name: x.name, country: x.country || '', admin: x.admin1 || '', lat: x.latitude, lng: x.longitude, tzName: x.timezone || '' };
        });
        cb(list, list.length ? '' : 'ما لقينا مدينة بهالاسم، جرّب تكتبها بالإنجليزي');
      })
      .catch(function () { cb(null, 'تعذر البحث، تأكد من الاتصال بالإنترنت'); });
  }
  function runCitySearch() {
    var box = $('cityResults');
    box.innerHTML = '<div class="city-msg">جاري البحث…</div>';
    searchCity($('cityQ').value, function (list, msg) {
      box.innerHTML = '';
      if (msg) box.appendChild(el('div', 'city-msg', esc(msg)));
      cityResults = list || [];
      cityResults.forEach(function (c) {
        var r = el('div', 'city-res f', '<b>' + esc(c.name) + '</b><small>' + esc([c.admin, c.country].filter(Boolean).join('، ')) + '</small>');
        r._act = function () { if (setCustomCity(c)) back(); };
        box.appendChild(r);
      });
      if (cityResults.length) setFocus(box.querySelector('.city-res'));
    });
  }
  $('cityGo')._act = runCitySearch;
  $('cityQ')._act = function (e) { e.focus(); };
  hooks.citysearch = { enter: function () { $('cityResults').innerHTML = '<div class="city-msg">أوقات الصلاة تنضبط تلقائياً حسب موقع المدينة وتوقيتها</div>'; } };

  // ================================================================ الأذكار
  var dk = null;
  hooks.adhkar = {
    enter: function () {
      var box = $('cats'); box.innerHTML = '';
      D.adhkar.forEach(function (c) {
        var ICON = { morning: 'sunrise', evening: 'moon', salah: 'mosque', sleep: 'bed', tasbih: 'beads' };
        var now = adhkarNow();
        var e = el('div', 'cat f' + (c.id === now ? ' now' : ''), (c.id === now ? '<span class="badge">مناسب الآن</span>' : '') + '<span class="ic">' + icon(ICON[c.id]) + '</span><b>' + c.name + '</b><small>' + (c.free ? 'عدّاد حر' : c.items.length + ' ذكر') + '</small>');
        if (c.id === now) e.setAttribute('data-first', '1');
        e._act = function () { dk = { cat: c, i: 0, n: 0 }; go('dhikr'); };
        box.appendChild(e);
      });
    }
  };
  function renderDhikr() {
    var item = dk.cat.items[dk.i];
    $('dhikrTitle').textContent = dk.cat.name;
    $('dhikrPos').textContent = (dk.i + 1) + ' / ' + dk.cat.items.length;
    var t = $('dhikrText');
    t.className = 'dhikr-text f focus' + (item.text.length > 220 ? ' long' : '');
    t.innerHTML = esc(item.text) + (item.note ? '<div class="dhikr-note">' + esc(item.note) + '</div>' : '');
    $('cnum').textContent = dk.n;
    $('cof').textContent = 'من ' + item.count;
    var ratio = Math.min(1, dk.n / item.count);
    $('ring').style.strokeDashoffset = String(295.3 * (1 - ratio));
    $('counter').classList.toggle('done', dk.n >= item.count);
  }
  hooks.dhikr = {
    enter: function () { renderDhikr(); },
    key: function (k) {
      var items = dk.cat.items;
      if (k === 'left' || k === 'right') {
        var ni = dk.i + (k === 'left' ? 1 : -1);  // واجهة عربية: اليسار = التالي
        if (ni >= 0 && ni < items.length) { dk.i = ni; dk.n = 0; renderDhikr(); }
        return true;
      }
      if (k === 'ok') {
        var item = items[dk.i];
        if (dk.n >= item.count && !dk.cat.free) return true;
        dk.n++;
        renderDhikr();
        var c = $('counter'); c.classList.remove('pulse'); void c.offsetWidth; c.classList.add('pulse');
        if (dk.n === item.count && !dk.cat.free) {
          setTimeout(function () {
            if (current !== 'dhikr') return;
            if (dk.i < items.length - 1) { dk.i++; dk.n = 0; renderDhikr(); }
            else { toast('تقبّل الله منا ومنكم ✨', 3000); setTimeout(function () { if (current === 'dhikr') back(); }, 1500); }
          }, 700);
        }
        return true;
      }
      return k === 'up' || k === 'down';
    }
  };

  // ================================================================ السكينة
  var skRaf = null, skPhraseT = null, stars = [];
  hooks.sakina = {
    enter: function () {
      var cv = $('stars');
      if (window.Scene) { cv.style.display = 'none'; $('sakina').classList.add('live'); }
      else (function () { cv.width = innerWidth; cv.height = innerHeight;
      var ctx = cv.getContext('2d');
      stars = []; for (var i = 0; i < 160; i++) stars.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 1.6 + .3, s: Math.random() * .25 + .05, p: Math.random() * 6 });
      var t = 0;
      (function frame() {
        t += .016;
        var g = ctx.createRadialGradient(cv.width * .5, cv.height * 1.1, 50, cv.width * .5, cv.height * .6, cv.width * .8);
        g.addColorStop(0, '#13284a'); g.addColorStop(1, '#050a14');
        ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
        stars.forEach(function (s) {
          s.y -= s.s; if (s.y < 0) { s.y = cv.height; s.x = Math.random() * cv.width; }
          ctx.globalAlpha = .4 + .6 * Math.abs(Math.sin(t + s.p));
          ctx.fillStyle = '#f6e7c1'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
        });
        ctx.globalAlpha = 1;
        skRaf = requestAnimationFrame(frame);
      })();
      })();
      var i2 = Math.floor(Math.random() * D.sakinaPhrases.length);
      var ph = $('skPhrase'); ph.textContent = D.sakinaPhrases[i2]; ph.style.opacity = 1;
      skPhraseT = setInterval(function () {
        ph.style.opacity = 0;
        setTimeout(function () { i2 = (i2 + 1) % D.sakinaPhrases.length; ph.textContent = D.sakinaPhrases[i2]; ph.style.opacity = 1; }, 1300);
      }, 12000);
      updatePlayer();
    },
    leave: function () { cancelAnimationFrame(skRaf); clearInterval(skPhraseT); fromIdle = false; }
  };
  $('skPlay')._act = function () {
    if (audio.src && playing) { togglePlay(); return; }
    var calm = [67, 36, 55, 56, 18, 19];
    playSurah(calm[Math.floor(Math.random() * calm.length)]);
  };

  // ================================================================ الألعاب: المسابقة
  var QTIME = 20000, SHAPES = ['▲', '◆', '●', '■'];
  var qz = { mode: 'quiz', phase: 'lobby', total: 10, cat: 'الكل', order: [], qi: 0, start: 0, answers: {}, results: {} };
  var qzTimer = null;
  function quizQuestion() { return qz.order[qz.qi]; }
  // أنواع الألعاب اللي تشتغل بنظام المسابقة (كل لاعب يجاوب من جواله)
  var MODES = {
    quiz: { title: 'مسابقة العائلة', icon: 'trophy', time: 20000 },
    tf: { title: 'صح أم خطأ', icon: 'check', time: 12000 },
    flags: { title: 'أعلام وعواصم', icon: 'globe', time: 15000 },
    math: { title: 'تحدي الرياضيات', icon: 'calc', time: 15000 },
    proverb: { title: 'أكمل المثل', icon: 'quote', time: 15000 }
  };
  function rnd(n) { return Math.floor(Math.random() * n); }
  function withOptions(q, right, wrong, cat) {
    var o = shuffle([right].concat(wrong.slice(0, 3)));
    return { q: q, o: o, a: o.indexOf(right), cat: cat };
  }
  function buildQuestions(mode, n) {
    var out = [], i;
    if (mode === 'quiz') {
      return shuffle(D.quiz.filter(function (q) { return qz.cat === 'الكل' || q.cat === qz.cat; })).slice(0, n);
    }
    if (mode === 'tf') {
      shuffle(D.quiz.slice()).slice(0, n).forEach(function (q) {
        var truth = Math.random() < .5, shown = truth ? q.o[q.a] : q.o.filter(function (x, k) { return k !== q.a; })[rnd(q.o.length - 1)];
        out.push({ q: q.q + '\nالجواب: ' + shown, o: ['صح ✓', 'خطأ ✗'], a: truth ? 0 : 1, cat: q.cat });
      });
      return out;
    }
    if (mode === 'flags') {
      var F = D.flags;
      shuffle(F.slice()).slice(0, n).forEach(function (f, k) {
        var others = shuffle(F.filter(function (x) { return x !== f; }));
        var type = k % 3;
        if (type === 0) out.push(withOptions('لمن هذا العلم؟  ' + f[0], f[1], others.map(function (x) { return x[1]; }), 'أعلام'));
        else if (type === 1) out.push(withOptions('ما عاصمة ' + f[1] + '؟', f[2], others.filter(function (x) { return x[2] !== f[2]; }).map(function (x) { return x[2]; }), 'عواصم'));
        else out.push(withOptions(f[2] + ' عاصمة أي دولة؟', f[1], others.map(function (x) { return x[1]; }), 'عواصم'));
      });
      return out;
    }
    if (mode === 'math') {
      for (i = 0; i < n; i++) {
        var lvl = Math.min(2, Math.floor(i / Math.max(1, n / 3))), op = rnd(3), a, b, r, txt;
        if (op === 0) { a = 10 + rnd(lvl ? 90 : 40); b = 5 + rnd(lvl ? 90 : 40); r = a + b; txt = a + ' + ' + b; }
        else if (op === 1) { a = 20 + rnd(lvl ? 80 : 40); b = 2 + rnd(a - 2); r = a - b; txt = a + ' − ' + b; }
        else { a = 2 + rnd(lvl > 1 ? 18 : 9); b = 2 + rnd(lvl ? 11 : 8); r = a * b; txt = a + ' × ' + b; }
        var wrong = [], d = [1, 2, 10, -1, -2, -10, 3, 5];
        shuffle(d).forEach(function (x) { var w = r + x; if (w >= 0 && w !== r && wrong.indexOf(w) < 0 && wrong.length < 3) wrong.push(w); });
        var q = withOptions('كم يساوي  \u2066' + txt + '\u2069  ؟', String(r), wrong.map(String), 'رياضيات');
        out.push(q);
      }
      return out;
    }
    if (mode === 'proverb') {
      shuffle(D.proverbs.slice()).slice(0, n).forEach(function (p) { out.push(withOptions(p[0], p[1], p[2], 'أمثال')); });
      return out;
    }
    return out;
  }
  function renderQuiz() {
    var s = $('quiz'); s.innerHTML = '';
    if (qz.phase === 'lobby') {
      var M = MODES[qz.mode];
      s.appendChild(el('div', 'head', '<span class="hic">' + icon(M.icon) + '</span><div><h1>' + M.title + '</h1><span class="sub">كل لاعب ينضم من جواله ويجاوب منه</span></div>'));
      var j = el('div', 'join');
      j.innerHTML = '<div class="qr" id="qrQuiz"></div><div style="flex:1"><div style="font-size:1.2rem;color:var(--muted)">امسح الرمز أو افتح الرابط واكتب اسمك:</div><div class="url">' + esc(net.url || 'متاح عند التشغيل على التلفزيون') + '</div><div class="players" id="qzPlayers" style="margin-top:1rem"></div></div>';
      s.appendChild(j);
      if (net.url) renderQR(j.querySelector('#qrQuiz'), phoneLink());
      var opts = el('div', 'head');
      var cats = ['الكل', 'إسلامية', 'السعودية', 'علوم', 'منوعة'];
      var bCat = el('div', 'btn f', 'الفئة: ' + qz.cat);
      bCat._act = function () { qz.cat = cats[(cats.indexOf(qz.cat) + 1) % cats.length]; bCat.textContent = 'الفئة: ' + qz.cat; };
      var bNum = el('div', 'btn f', 'عدد الأسئلة: ' + qz.total);
      bNum._act = function () { qz.total = qz.total === 5 ? 10 : qz.total === 10 ? 15 : 5; bNum.textContent = 'عدد الأسئلة: ' + qz.total; };
      var bStart = el('div', 'btn f gold', '▶ ابدأ اللعب'); bStart.setAttribute('data-first', '1');
      bStart._act = startQuiz;
      opts.appendChild(bStart); if (qz.mode === 'quiz') opts.appendChild(bCat); opts.appendChild(bNum);
      s.appendChild(opts);
      renderQuizPlayers();
    } else if (qz.phase === 'question' || qz.phase === 'reveal') {
      var q = quizQuestion();
      s.appendChild(el('div', 'quiz-meta', '<span>سؤال ' + (qz.qi + 1) + ' من ' + qz.order.length + ' • ' + q.cat + '</span><div class="timer" id="qzTime">' + Math.ceil(QTIME / 1000) + '</div><span id="qzAnswered"></span>'));
      s.appendChild(el('div', 'quiz-q' + (qz.mode === 'math' || qz.mode === 'flags' ? ' big' : ''), esc(q.q).replace(/\n/g, '<br>')));
      var o = el('div', 'opts' + (q.o.length === 2 ? ' two' : ''));
      q.o.forEach(function (txt, i) {
        var cnt = 0; for (var p in qz.answers) if (qz.answers[p].choice === i) cnt++;
        var cls = 'opt o' + i + (qz.phase === 'reveal' ? (i === q.a ? ' right' : ' dim') : '');
        o.appendChild(el('div', cls, '<span class="sh">' + SHAPES[i] + '</span>' + esc(txt) + (qz.phase === 'reveal' ? '<span class="cnt">' + cnt + '</span>' : '')));
      });
      s.appendChild(o);
      var pl = el('div', 'players'); pl.id = 'qzPlayers'; s.appendChild(pl);
      renderQuizPlayers();
      if (qz.phase === 'reveal') {
        var nb = el('div', 'btn f gold', qz.qi + 1 < qz.order.length ? 'السؤال التالي ◀' : 'النتائج 🏆');
        nb._act = nextQuestion; nb.setAttribute('data-first', '1');
        var w = el('div', 'head'); w.appendChild(nb); s.appendChild(w);
        setFocus(nb);
      }
    } else if (qz.phase === 'end') {
      s.appendChild(el('div', 'head', '<span class="hic">' + icon('trophy') + '</span><div><h1>النتائج النهائية</h1></div>'));
      var b = el('div', 'board');
      leaderboard().forEach(function (p, i) {
        b.appendChild(el('div', 'r' + (i === 0 ? ' first' : ''), '<span>' + (['🏆', '2.', '3.'][i] || (i + 1) + '.') + ' ' + esc(p.name) + '</span><b>' + p.score + '</b>'));
      });
      s.appendChild(b);
      var h = el('div', 'head');
      var again = el('div', 'btn f gold', '↻ العب مرة ثانية'); again._act = function () { qz.phase = 'lobby'; renderQuiz(); setFocus(focusables()[0]); publish(); };
      var out = el('div', 'btn f', 'رجوع للألعاب'); out._act = function () { qz.phase = 'lobby'; back(); };
      h.appendChild(again); h.appendChild(out); s.appendChild(h);
      setFocus(again);
    }
  }
  function leaderboard() { return Object.keys(players).map(function (k) { return { pid: k, name: players[k].name, score: players[k].score }; }).sort(function (a, b) { return b.score - a.score; }); }
  function renderQuizPlayers() {
    var box = $('qzPlayers'); if (!box) return;
    box.innerHTML = '';
    var ids = Object.keys(players);
    if (!ids.length) { box.innerHTML = '<span style="color:var(--muted);font-size:1.1rem">بانتظار اللاعبين…</span>'; return; }
    ids.forEach(function (k) {
      var ans = qz.answers[k], res = qz.results[k];
      var mark = qz.phase === 'question' ? (ans ? ' ✓' : '') : qz.phase === 'reveal' ? (res && res.correct ? ' +' + res.points : ' ✗') : '';
      box.appendChild(el('div', 'player-chip' + (ans && qz.phase === 'question' ? ' ok' : ''), '<span class="dot"></span>' + esc(players[k].name) + (qz.phase !== 'lobby' ? ' • ' + players[k].score : '') + mark));
    });
    var a = $('qzAnswered'); if (a) a.textContent = 'أجاب ' + Object.keys(qz.answers).length + ' من ' + ids.length;
  }
  function startQuiz() {
    if (!Object.keys(players).length) { toast('انضم لاعب واحد على الأقل من جواله'); return; }
    QTIME = MODES[qz.mode].time; qz.gid = (qz.gid || 0) + 1;
    qz.order = buildQuestions(qz.mode, qz.total);
    for (var k in players) players[k].score = 0;
    qz.qi = 0; askQuestion();
  }
  function askQuestion() {
    qz.phase = 'question'; qz.answers = {}; qz.results = {}; qz.start = Date.now();
    renderQuiz(); setFocus(null); publish();
    clearInterval(qzTimer);
    qzTimer = setInterval(function () {
      var left = Math.max(0, QTIME - (Date.now() - qz.start));
      var t = $('qzTime'); if (t) t.textContent = Math.ceil(left / 1000);
      if (left <= 0) reveal();
    }, 200);
  }
  function reveal() {
    if (qz.phase !== 'question') return;
    clearInterval(qzTimer);
    var q = quizQuestion();
    Object.keys(players).forEach(function (k) {
      var a = qz.answers[k];
      if (a && a.choice === q.a) {
        var pts = 500 + Math.round(500 * Math.max(0, QTIME - a.t) / QTIME);
        players[k].score += pts; qz.results[k] = { correct: true, points: pts };
      } else qz.results[k] = { correct: false, points: 0 };
    });
    qz.phase = 'reveal'; renderQuiz(); publish();
  }
  function nextQuestion() {
    if (qz.qi + 1 < qz.order.length) { qz.qi++; askQuestion(); }
    else { qz.phase = 'end'; renderQuiz(); publish(); }
  }
  [].forEach.call(document.querySelectorAll('[data-mode]'), function (t) {
    t._act = function () { qz.mode = t.getAttribute('data-mode'); go('quiz'); };
  });
  $('games').querySelector('[data-go="quiz"]')._act = function () { qz.mode = 'quiz'; go('quiz'); };
  hooks.quiz = {
    enter: function () { qz.phase = 'lobby'; renderQuiz(); extraState = quizState; },
    leave: function () { clearInterval(qzTimer); extraState = null; },
    back: function () { if (qz.phase !== 'lobby') { clearInterval(qzTimer); qz.phase = 'lobby'; renderQuiz(); setFocus(focusables()[0]); publish(); return true; } return false; },
    players: function () { renderQuizPlayers(); },
    answer: function (pid, ev) {
      if (current !== 'quiz' || qz.phase !== 'question' || ev.qi !== qz.qi || qz.answers[pid]) return;
      var c = parseInt(ev.choice, 10); if (!(c >= 0 && c < quizQuestion().o.length)) return;
      if (!players[pid]) players[pid] = { name: 'لاعب', score: 0 };
      qz.answers[pid] = { choice: c, t: Date.now() - qz.start };
      renderQuizPlayers(); publish();
      if (Object.keys(qz.answers).length >= Object.keys(players).length) setTimeout(reveal, 600);
    }
  };
  function quizState() {
    var st = { phase: qz.phase, qi: qz.qi, gid: qz.gid || 0, title: MODES[qz.mode].title, total: qz.order.length };
    if (qz.phase === 'question' || qz.phase === 'reveal') {
      var q = quizQuestion();
      st.q = q.q; st.o = q.o; st.left = Math.max(0, QTIME - (Date.now() - qz.start));
      st.answered = Object.keys(qz.answers);
      if (qz.phase === 'reveal') { st.a = q.a; st.results = qz.results; }
    }
    return st;
  }

  // ================================================================ الألعاب: إكس-أو
  var xo = { b: [], turn: 'X', over: false, mode: 'ai', score: { X: 0, O: 0, D: 0 } };
  var LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  function xoWinner(b) {
    for (var i = 0; i < LINES.length; i++) { var l = LINES[i]; if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return { w: b[l[0]], line: l }; }
    return b.every(function (c) { return c; }) ? { w: 'D' } : null;
  }
  function xoNew() { xo.b = ['', '', '', '', '', '', '', '', '']; xo.turn = 'X'; xo.over = false; renderXO(); }
  function renderXO() {
    var s = $('xo'); s.innerHTML = '';
    s.appendChild(el('div', 'head', '<span class="hic">' + icon('xo') + '</span><div><h1>إكس-أو</h1><span class="sub">' + (xo.mode === 'ai' ? 'أنت ✕ ضد التلفزيون ◯' : 'لاعب ✕ ضد لاعب ◯') + '</span></div>'));
    var wrap = el('div', 'xo-wrap'), grid = el('div', 'xo');
    var res = xoWinner(xo.b);
    xo.b.forEach(function (v, i) {
      var c = el('div', 'cell f' + (v ? ' ' + v.toLowerCase() : '') + (res && res.line && res.line.indexOf(i) >= 0 ? ' win' : ''), v === 'X' ? '✕' : v === 'O' ? '◯' : '');
      c.dataset.i = i;
      c._act = function () { xoPlay(i); };
      grid.appendChild(c);
    });
    var side = el('div', 'side');
    var status = res ? (res.w === 'D' ? 'تعادل 👍' : (res.w === 'X' ? '❌' : '⭕') + ' فاز!') : 'الدور على ' + (xo.turn === 'X' ? '❌' : '⭕');
    side.appendChild(el('div', 'big', status));
    side.appendChild(el('div', 'score', '<div>❌ ' + xo.score.X + '</div><div>⭕ ' + xo.score.O + '</div><div>👍 ' + xo.score.D + '</div>'));
    var bn = el('div', 'btn f gold', '↻ جولة جديدة'); bn._act = xoNew;
    var bm = el('div', 'btn f', 'الوضع: ' + (xo.mode === 'ai' ? 'ضد التلفزيون' : 'لاعبين'));
    bm._act = function () { xo.mode = xo.mode === 'ai' ? '2p' : 'ai'; xo.score = { X: 0, O: 0, D: 0 }; xoNew(); setFocus($('xo').querySelector('.cell')); };
    side.appendChild(bn); side.appendChild(bm);
    wrap.appendChild(grid); wrap.appendChild(side); s.appendChild(wrap);
  }
  function xoPlay(i) {
    if (xo.over || xo.b[i]) return;
    if (xo.mode === 'ai' && xo.turn === 'O') return;
    xoPlace(i);
    if (!xo.over && xo.mode === 'ai') setTimeout(xoAI, 450);
  }
  function xoPlace(i) {
    var fi = focused && focused.dataset ? focused.dataset.i : null;
    xo.b[i] = xo.turn;
    var res = xoWinner(xo.b);
    if (res) { xo.over = true; xo.score[res.w]++; } else xo.turn = xo.turn === 'X' ? 'O' : 'X';
    renderXO();
    var cells = $('xo').querySelectorAll('.cell');
    if (res) setFocus($('xo').querySelector('.btn.gold')); else if (fi != null) setFocus(cells[fi]);
  }
  function xoAI() {
    if (xo.over || current !== 'xo') return;
    var b = xo.b, empty = [];
    b.forEach(function (v, i) { if (!v) empty.push(i); });
    function find(p) { for (var k = 0; k < empty.length; k++) { var t = b.slice(); t[empty[k]] = p; var r = xoWinner(t); if (r && r.w === p) return empty[k]; } return -1; }
    var m = find('O');
    if (m < 0) m = find('X');
    if (m < 0 || Math.random() < .15) {
      if (!b[4] && Math.random() > .2) m = 4;
      else { var corners = [0, 2, 6, 8].filter(function (c) { return !b[c]; }); m = corners.length && Math.random() > .3 ? corners[Math.floor(Math.random() * corners.length)] : empty[Math.floor(Math.random() * empty.length)]; }
    }
    xoPlace(m);
  }
  hooks.xo = { enter: function () { xoNew(); var c = $('xo').querySelectorAll('.cell')[4]; setTimeout(function () { setFocus(c); }, 0); } };

  // ================================================================ الألعاب: الذاكرة
  var mem = { cards: [], open: [], moves: 0, start: 0, lock: false, timer: null };
  var EMOJI = ['🕌', '🌙', '⭐', '📿', '🐪', '🌴', '☕', '🕋'];
  function memNew() {
    mem.cards = shuffle(EMOJI.concat(EMOJI)).map(function (e) { return { e: e, done: false }; });
    mem.open = []; mem.moves = 0; mem.start = 0; mem.lock = false;
    renderMem();
    setFocus($('memory').querySelector('.card'));
  }
  function renderMem() {
    var s = $('memory'); s.innerHTML = '';
    var best = localStorage.getItem('sastv_mem_best');
    s.appendChild(el('div', 'head', '<span class="hic">' + icon('cards') + '</span><div><h1>لعبة الذاكرة</h1><span class="sub">افتح بطاقتين متشابهتين</span></div>'));
    var wrap = el('div', 'xo-wrap'), grid = el('div', 'mem');
    mem.cards.forEach(function (c, i) {
      var d = el('div', 'card f' + (c.done ? ' done' : '') + (mem.open.indexOf(i) >= 0 ? ' open' : ''), '<span class="face">' + c.e + '</span>');
      d.dataset.i = i; d._act = function () { memFlip(i); };
      grid.appendChild(d);
    });
    var side = el('div', 'side');
    side.appendChild(el('div', 'big', 'المحاولات: <span id="memMoves">' + mem.moves + '</span>'));
    side.appendChild(el('div', 'score', '<div>⏱ <span id="memTime">0</span> ث</div><div>🏅 أفضل: ' + (best || '—') + '</div>'));
    var bn = el('div', 'btn f gold', '↻ لعبة جديدة'); bn._act = memNew; side.appendChild(bn);
    wrap.appendChild(grid); wrap.appendChild(side); s.appendChild(wrap);
  }
  function memFlip(i) {
    var c = mem.cards[i];
    if (mem.lock || c.done || mem.open.indexOf(i) >= 0) return;
    if (!mem.start) { mem.start = Date.now(); clearInterval(mem.timer); mem.timer = setInterval(function () { var t = $('memTime'); if (t) t.textContent = Math.floor((Date.now() - mem.start) / 1000); }, 500); }
    mem.open.push(i);
    var cards = $('memory').querySelectorAll('.card');
    cards[i].classList.add('open');
    if (mem.open.length === 2) {
      mem.moves++; $('memMoves').textContent = mem.moves;
      var a = mem.open[0], b = mem.open[1];
      if (mem.cards[a].e === mem.cards[b].e) {
        mem.cards[a].done = mem.cards[b].done = true; mem.open = [];
        cards[a].classList.add('done'); cards[b].classList.add('done');
        if (mem.cards.every(function (x) { return x.done; })) {
          clearInterval(mem.timer);
          var best = parseInt(localStorage.getItem('sastv_mem_best') || '0', 10);
          if (!best || mem.moves < best) { try { localStorage.setItem('sastv_mem_best', mem.moves); } catch (e) { } toast('🎉 رقم قياسي جديد: ' + mem.moves + ' محاولة'); }
          else toast('🎉 أحسنت! أنهيتها في ' + mem.moves + ' محاولة');
          setTimeout(function () { renderMem(); setFocus($('memory').querySelector('.btn.gold')); }, 900);
        }
      } else {
        mem.lock = true;
        setTimeout(function () { cards[a].classList.remove('open'); cards[b].classList.remove('open'); mem.open = []; mem.lock = false; }, 900);
      }
    }
  }
  hooks.memory = { enter: memNew, leave: function () { clearInterval(mem.timer); } };

  // ================================================================ الإعدادات
  function cycle(list, cur, dir) { var i = list.indexOf(cur); return list[(i + dir + list.length) % list.length]; }
  var pv = { w: '', p: '' };
  var SETTINGS = [
    { group: 'الصلاة والأذان', icon: 'pin', label: 'المدينة', get: function () { return (S.city === 'auto' ? 'تلقائي: ' + city().name : city().name) + (cityPending ? ' • OK للتأكيد' : ''); }, ok: cityConfirm, change: function (d) { var before = S.city; var ids = D.cities.map(function (c) { return c.id; }); if (S.customCity) ids.unshift('custom'); ids.unshift('auto'); S.city = cycle(ids, S.city, d); cityChanged(before); refreshTimes(); if (S.city === 'auto') detectCity(true); } },
    { icon: 'compass', label: 'البحث عن أي مدينة في العالم', action: function () { go('citysearch'); } },
    { icon: 'sliders', label: 'طريقة الحساب', get: function () { return method().name; }, change: function (d) { S.method = cycle(D.methods.map(function (m) { return m.id; }), S.method, d); refreshTimes(); } },
    { icon: 'sunhalf', label: 'مذهب العصر', get: function () { return S.asr === 2 ? 'الحنفي' : 'الجمهور'; }, change: function () { S.asr = S.asr === 2 ? 1 : 2; refreshTimes(); } },
    { icon: 'speaker', label: 'تشغيل صوت الأذان', on: function () { return S.adhan; }, change: function () { S.adhan = !S.adhan; } },
    { icon: 'speaker', label: 'رفع الصوت وقت الأذان', get: function () { return +S.adhanVol ? 'لين ' + S.adhanVol + '٪ ثم يرجع' : 'بدون'; }, change: function (d) { S.adhanVol = cycle([0, 30, 50, 70], +S.adhanVol || 0, d); } },
    { icon: 'clock', label: 'مدة الأذان', get: function () { return S.adhanLen === 'short' ? 'مختصر (التكبيرات فقط)' : 'كامل'; }, change: function () { S.adhanLen = S.adhanLen === 'short' ? 'full' : 'short'; } },
    { icon: 'mic', label: 'المؤذن', get: function () { return (media.adhan ? 'ملفك المرفوع' : VOICE_NAMES[S.adhanVoice]) || VOICE_NAMES.madinah; }, change: function (d) { S.adhanVoice = cycle(VOICES, S.adhanVoice || 'madinah', d); previewAdhan(); } },
    { icon: 'bell', label: 'تنبيه قبل الأذان بـ١٠ دقائق', on: function () { return S.remind; }, change: function () { S.remind = !S.remind; } },
    { icon: 'hourglass', label: 'عدّاد الإقامة', on: function () { return S.iqama; }, change: function () { S.iqama = !S.iqama; } },
    { icon: 'tv', label: 'الأذان وأنا في تطبيق ثاني', on: function () { return S.bgAdhan; }, change: function () { S.bgAdhan = !S.bgAdhan; toast(S.bgAdhan ? 'بيطلع الأذان فوق يوتيوب ونتفليكس وغيرها' : 'الأذان بيطلع داخل SASTV بس'); } },
    { icon: 'speaker', label: 'الصوت في التطبيقات الثانية', get: function () { return S.bgSound ? 'مع صوت' : 'بدون صوت (إشعار بس)'; }, change: function () { S.bgSound = !S.bgSound; } },
    { icon: 'mail', label: 'تواصل مع المطور', get: function () { return 'مشكلة أو اقتراح'; }, action: function () { go('contact'); } },
    { icon: 'tv', label: 'SASTV واجهة رئيسية (زر Home)', get: function () { return homeOk === null ? '—' : !homeOk ? 'غير مفعّل، اضغط للتفعيل' : S.homeKeep !== false ? 'مفعّل ✓' : 'موقّف'; }, action: homeAction },
    { icon: 'bell', label: 'الشريط فوق التطبيقات (صلاحية)', get: function () { return overlayOk === null ? '—' : overlayOk ? 'مسموح ✓' : 'غير مسموح، اضغط للسماح'; }, action: overlayAction },
    { icon: 'play', label: 'تجربة الأذان فوق تطبيق ثاني', action: function () { if (!S.bgAdhan) { toast('شغّل «الأذان وأنا في تطبيق ثاني» أول'); return; } testBackgroundAdhan(); } },
    { icon: 'play', label: 'تجربة صوت الأذان', action: function () { if ($('adhanAudio').paused) { playAdhanSound(false); toast('تشغيل تجربة الأذان، واضغط مرة ثانية للإيقاف'); } else { $('adhanAudio').pause(); } } },
    { icon: 'phone', label: 'أصوات الأذان والإقامة من جوالك', get: function () { var n = ['adhan', 'adhan_fajr', 'iqama'].filter(function (k) { return media[k]; }).length; return n ? n + ' مرفوع ✓' : 'الأصوات الافتراضية'; }, action: function () { go('upload'); } },
    { icon: 'mosque', label: 'معاينة شاشة الأذان', action: function () { var p = D.prayers[2]; triggerAdhan(p, new Date()); } },

    { group: 'الخلفية', icon: 'image', label: 'شكل الواجهة', get: function () { return UI_NAMES[S.ui] || UI_NAMES.cinema; }, change: function (d) { S.ui = cycle(['cinema', 'apple'], S.ui || 'cinema', d); applyTheme(); } },
    { icon: 'star', label: 'لون الواجهة', get: function () { return ACCENT_NAMES[S.accent] || ACCENT_NAMES.auto; }, change: function (d) { S.accent = cycle(ACCENTS, S.accent || 'auto', d); applyTheme(); } },
    { icon: 'apps', label: 'زوايا البطاقات', get: function () { return CARD_NAMES[S.cards] || CARD_NAMES.glass; }, change: function (d) { S.cards = cycle(CARDS, S.cards || 'glass', d); applyTheme(); } },
    { icon: 'moon', label: 'راحة العين ليلاً', get: function () { return S.eyeCare ? 'تلقائي بعد العشاء' : 'مقفل'; }, change: function () { S.eyeCare = !S.eyeCare; applyEyeCare(new Date()); } },
    { icon: 'sliders', label: 'حجم الخط', get: function () { return S.textSize === 'large' ? 'كبير' : 'عادي'; }, change: function () { S.textSize = S.textSize === 'large' ? 'normal' : 'large'; applyTheme(); } },
    { icon: 'sparkle', label: 'المؤثرات', get: function () { return ({ auto: 'تلقائي حسب الجهاز', on: 'كاملة', off: 'خفيفة (أسرع)' }[S.glass] || 'تلقائي') + (window.WEAK_DEVICE && S.glass === 'on' ? ' ⚠ تثقّل جهازك' : ''); }, change: function (d) { S.glass = cycle(['auto', 'on', 'off'], S.glass, d); applyTheme(); if (S.glass === 'on' && window.WEAK_DEVICE) toast('جهازك محدود، «كاملة» بتخلي التطبيق أثقل. ننصح بـ«تلقائي»', 6000); } },
    { icon: 'moon2', label: 'نوع الخلفية', get: function () { return S.theme === 'black' ? 'أسود بدون صور' : 'صور حية'; }, change: function () { S.theme = S.theme === 'black' ? 'live' : 'black'; applyTheme(); } },
    { icon: 'info', label: 'موقع SASTV (الشرح والتحديثات)', action: function () { go('about'); } },
    { icon: 'apps', label: 'تثبيت تطبيقات في الصفحة الأولى', get: function () { return (S.pinned || []).length + ' مثبّت'; }, action: function () { go('pinpick'); } },
    { icon: 'quote', label: 'أحاديث مختارة في الصفحة الأولى', on: function () { return S.hadith; }, action: function () { S.hadith = !S.hadith; save(); hadithIdx = -1; showHadith(); renderSettings(); } },
    { icon: 'globe', label: 'صور الخلفية', get: function () { return S.bgScene === 'mine' ? 'صوري الخاصة (' + (media.bg || []).length + ' من 10)' : (SCENE_NAMES[S.bgScene] || SCENE_NAMES.city); }, change: function (d) { S.bgScene = cycle(SCENES, S.bgScene || 'city', d); if (S.theme === 'black') { S.theme = 'live'; applyTheme(); } syncUserPhotos(); if (S.bgScene === 'mine' && !(media.bg || []).length) toast('ما رفعت صور للحين — ارفع حتى ١٠ صور من الجوال (صفحة الرفع)', 7000); tick(); } },
    { icon: 'city', label: 'مدينة الخلفية', get: function () { return { auto: 'تلقائي: ' + (bgCity() === 'jeddah' ? 'جدة' : 'الرياض'), riyadh: 'الرياض', jeddah: 'جدة' }[S.bgCity]; }, change: function (d) { S.bgCity = cycle(['auto', 'riyadh', 'jeddah'], S.bgCity, d); tick(); } },
    { icon: 'image', label: 'صور حقيقية من الإنترنت', on: function () { return S.bgPhotos; }, change: function () { S.bgPhotos = !S.bgPhotos; tick(); } },
    { icon: 'shuffle', label: 'الصورة التالية', action: function () { Scene.nextPhoto(); toast('جاري تغيير الصورة…'); } },
    { icon: 'sparkle', label: 'حركة المطر والغبار والنجوم', on: function () { return S.bgAnim; }, change: function () { S.bgAnim = !S.bgAnim; tick(); } },
    { icon: 'cloud', label: 'معاينة الطقس', get: function () { return pv.w ? Scene.WEATHER[pv.w].ar : 'الطقس الحقيقي'; }, change: function (d) { pv.w = cycle(['', 'clear', 'partly', 'cloudy', 'rain', 'storm', 'dust', 'fog'], pv.w, d); Scene.preview(pv.w, pv.p); } },
    { icon: 'sunrise', label: 'معاينة وقت اليوم', get: function () { return pv.p ? Scene.PHASE[pv.p].label : 'حسب الساعة'; }, change: function (d) { pv.p = cycle(['', 'dawn', 'day', 'sunset', 'night'], pv.p, d); Scene.preview(pv.w, pv.p); } },

    { group: 'وضع القفل', icon: 'lock', label: 'وضع القفل', get: function () { return S.kiosk ? (kioskInfo.owner ? '🔒 مفعّل (قفل كامل)' : '🔒 مفعّل (داخل الواجهة)') : 'مقفول'; }, action: toggleKiosk },
    { icon: 'apps', label: 'التطبيقات المسموحة وهو مقفل', get: function () { return (S.kioskApps || []).length + ' تطبيق'; }, action: function () { go('kioskpick'); } },
    { icon: 'lock', label: 'رمز القفل', get: function () { return S.pin ? '•'.repeat(S.pin.length) + ' (تغيير)' : 'غير محدد'; }, action: function () { setPinFlow(); } },
    { icon: 'info', label: 'القفل الكامل', get: function () { return kioskInfo.owner ? 'متاح • إلغاؤه نهائياً' : 'يحتاج سكربت التجهيز'; }, action: function () {
      if (!kioskInfo.owner) { toast('القفل الكامل يتفعّل من سكربت التجهيز على جهاز بدون حسابات. الشرح في موقع SASTV', 8000); return; }
      askPin('أدخل الرمز عشان تلغي القفل الكامل نهائياً', function (p) {
        if (!pinOk(p)) { toast('🔒 الرمز غلط'); return; }
        api('/api/kiosk/release', {}).then(function (r) { S.kiosk = false; save(); loadKiosk(); toast(r.ok ? 'انلغى القفل الكامل. تقدر الحين تحذف التطبيق أو تعيد ضبط الجهاز' : 'تعذر الإلغاء'); }).catch(function () { });
      });
    } },

    { group: 'الاسم والترحيب', icon: 'star', label: 'اسم الواجهة والشعار', get: function () { return S.brand || 'SASTV'; }, action: function () { toast('غيّر الاسم والشعار ورسالة الترحيب من الجوال ← تبويب الإعدادات', 7000); go('upload'); } },
    { icon: 'sunrise', label: 'شاشة الترحيب عند التشغيل', on: function () { return S.welcome; }, change: function () { S.welcome = !S.welcome; } },
    { icon: 'tv', label: 'فتح الواجهة تلقائياً عند تشغيل التلفزيون', on: function () { return S.autostart !== false; }, change: function () { S.autostart = S.autostart === false; } },
    { icon: 'speaker', label: 'نغمة الدخول', get: function () { return INTRO_NAMES[S.introSound] || INTRO_NAMES.cine; }, change: function (d) { S.introSound = cycle(INTROS, S.introSound || 'cine', d); playIntro(S.introSound); } },
    { icon: 'play', label: 'معاينة شاشة الترحيب', action: function () { showWelcome(); playIntro(S.introSound); } },

    { group: 'التذكير والجوال', icon: 'heart', label: 'سطر «صلّ على النبي ﷺ»', get: function () { return S.salawat ? 'كل ' + S.salawat + ' دقيقة' : 'مقفل'; }, change: function (d) { S.salawat = cycle([0, 30, 45, 60, 90], S.salawat, d); } },
    { icon: 'quran', label: 'تذكير سورة الكهف يوم الجمعة', on: function () { return S.kahf; }, change: function () { S.kahf = !S.kahf; } },
    { icon: 'tv', label: 'الأذان وفيه فيديو شغّال', get: function () { return S.video === 'banner' ? 'تنبيه بدون صوت' : 'أذان كامل'; }, change: function () { S.video = S.video === 'banner' ? 'full' : 'banner'; } },
    { icon: 'phone', label: 'التحكم من الجوال (الريموت والرسائل والرفع)', on: function () { return S.phone; }, change: function () { S.phone = !S.phone; toast(S.phone ? 'صفحة الجوال مفتوحة' : '🔒 صفحة الجوال مقفلة لكل الجوالات'); } },

    { group: 'شريط المعلومات', icon: 'star', label: 'فريقك المفضل', get: function () { return S.team ? teamAr(S.team) : 'بدون'; }, change: function (d) { S.team = cycle(FAV_TEAMS, S.team, d); info.last = info.next = null; info.mAt = 0; renderTicker(); infoTick(); } },
    { icon: 'coin', label: 'أسعار الدولار والذهب', on: function () { return S.prices; }, change: function () { S.prices = !S.prices; renderTicker(); infoTick(); } },

    { group: 'عام', icon: 'save', label: 'نسخة احتياطية للإعدادات', get: function () { return 'من تبويب النسخة في لوحة الجوال'; }, action: function () { go('upload'); toast('افتح صفحة الجوال ← تبويب «نسخة» لحفظ إعداداتك أو استرجاعها', 8000); } },
    { icon: 'clock', label: 'نظام الساعة', get: function () { return S.h24 ? '24 ساعة' : '12 ساعة'; }, change: function () { S.h24 = !S.h24; refreshTimes(); } },
    { icon: 'crescent', label: 'السكينة التلقائية بعد', get: function () { return S.screensaver ? S.screensaver + ' دقيقة' : 'إيقاف'; }, change: function (d) { S.screensaver = cycle([0, 5, 10, 20, 30], S.screensaver, d); } },
    { icon: 'download', label: 'تحديث التطبيق', get: updText, action: updAction },
    { icon: 'sparkle', label: 'تثبيت التحديثات تلقائياً', on: function () { return S.autoUpdate; }, change: function () { S.autoUpdate = !S.autoUpdate; } },
    { icon: 'tv', label: 'إعدادات التلفزيون', action: function () { launchApp({ pkg: 'settings', label: 'الإعدادات', demo: location.protocol.indexOf('http') !== 0 }); } },
    { icon: 'phone', label: 'رابط لوحة الجوال', get: function () { return net.url ? net.url.replace('http://', '') : 'غير متاح'; }, info: true },
    { icon: 'lock', label: 'رمز ربط الجوال', get: function () { return net.code || '—'; }, info: true },
    { icon: 'lock', label: 'إظهار رمز الربط في الصفحة الأولى', on: function () { return !!S.showCode; }, change: function () { S.showCode = !S.showCode; showPhoneLink(); } },
    { icon: 'phone', label: 'الجوالات المرتبطة (اضغط لفك الربط)', get: function () { return net.paired != null ? String(net.paired) : '—'; }, action: function () { resetPairing(); } },
    { icon: 'sliders', label: 'فحص الجهاز', get: function () { return 'الذاكرة والشبكة والأذان'; }, action: function () { go('diag'); } },
    { icon: 'crescent', label: 'وضع رمضان', get: function () { return { auto: 'تلقائي في رمضان', on: 'دائماً', off: 'مطفي' }[S.ramadan || 'auto']; }, change: function (d) { S.ramadan = cycle(['auto', 'on', 'off'], S.ramadan || 'auto', d); } },
    { icon: 'bell', label: 'تنبيه السحور', get: function () { return +S.suhoor ? 'قبل الفجر بـ' + S.suhoor + ' دقيقة' : 'بدون'; }, change: function (d) { S.suhoor = cycle([0, 30, 45, 60], +S.suhoor || 0, d); } },
    { icon: 'calc', label: 'الإمساكية', get: function () { return 'أوقات رمضان كاملة'; }, action: function () { go('imsak'); } },
    { icon: 'mosque', label: 'أذكار بعد الصلاة تلقائياً', on: function () { return S.afterAdhkar !== false; }, change: function () { S.afterAdhkar = S.afterAdhkar === false; toast(S.afterAdhkar ? 'بعد الإقامة بـ١٠ دقائق تطلع أذكار بعد الصلاة (لو SASTV على الشاشة)' : 'انطفت أذكار بعد الصلاة التلقائية'); } },
    { icon: 'bell', label: 'تنبيه مباريات فريقك', on: function () { return S.matchAlert !== false; }, change: function () { S.matchAlert = S.matchAlert === false; } },
    { icon: 'star', label: 'البطولات في المباريات', get: function () { var n = MT_LEAGUES.length - (S.mtHide || []).length; return n + ' من ' + MT_LEAGUES.length; }, action: function () { go('mtpick'); } },
    { icon: 'download', label: 'تحديثات تجريبية', on: function () { return !!S.beta; }, change: function () { S.beta = !S.beta; pushPrefsSoon(); toast(S.beta ? '🔬 بياخذ النسخ التجريبية قبل ما تنشر للكل (لتلفزيونك أنت)' : 'رجع للنسخ المنشورة للكل بس'); setTimeout(function () { api('/api/update/check', {}).catch(function () { }); }, 1500); } },
    { icon: 'info', label: 'الإصدار', get: function () { return 'SASTV ' + VERSION; }, info: true }
  ];
  // الإعدادات مقسّمة لأقسام: قائمة على اليمين، والقسم المختار بس يطلع (أسهل بالريموت)
  var SET_CATS = [
    { id: 'prayer', icon: 'pin', name: 'الصلاة والأذان', items: ['المدينة', 'البحث عن أي مدينة في العالم', 'طريقة الحساب', 'مذهب العصر', 'تشغيل صوت الأذان', 'المؤذن', 'مدة الأذان', 'رفع الصوت وقت الأذان', 'أصوات الأذان والإقامة من جوالك', 'تنبيه قبل الأذان بـ١٠ دقائق', 'عدّاد الإقامة', 'سطر «صلّ على النبي ﷺ»', 'تذكير سورة الكهف يوم الجمعة', 'أذكار بعد الصلاة تلقائياً', 'معاينة شاشة الأذان', 'تجربة صوت الأذان'] },
    { id: 'ramadan', icon: 'crescent', name: 'رمضان', items: ['وضع رمضان', 'تنبيه السحور', 'الإمساكية'] },
    { id: 'overlay', icon: 'bell', name: 'الأذان فوق التطبيقات', items: ['الأذان وأنا في تطبيق ثاني', 'الصوت في التطبيقات الثانية', 'الأذان وفيه فيديو شغّال', 'الشريط فوق التطبيقات (صلاحية)', 'تجربة الأذان فوق تطبيق ثاني'] },
    { id: 'look', icon: 'image', name: 'الشكل والألوان', items: ['شكل الواجهة', 'لون الواجهة', 'زوايا البطاقات', 'حجم الخط', 'راحة العين ليلاً', 'المؤثرات'] },
    { id: 'bg', icon: 'globe', name: 'الخلفية والطقس', items: ['نوع الخلفية', 'صور الخلفية', 'مدينة الخلفية', 'صور حقيقية من الإنترنت', 'الصورة التالية', 'حركة المطر والغبار والنجوم', 'معاينة الطقس', 'معاينة وقت اليوم'] },
    { id: 'brand', icon: 'star', name: 'الصفحة الأولى والترحيب', items: ['اسم الواجهة والشعار', 'أحاديث مختارة في الصفحة الأولى', 'تثبيت تطبيقات في الصفحة الأولى', 'فريقك المفضل', 'تنبيه مباريات فريقك', 'البطولات في المباريات', 'أسعار الدولار والذهب', 'نظام الساعة', 'شاشة الترحيب عند التشغيل', 'نغمة الدخول', 'معاينة شاشة الترحيب'] },
    { id: 'phone', icon: 'phone', name: 'الجوال والتحكم', items: ['التحكم من الجوال (الريموت والرسائل والرفع)', 'رابط لوحة الجوال', 'رمز ربط الجوال', 'إظهار رمز الربط في الصفحة الأولى', 'الجوالات المرتبطة (اضغط لفك الربط)'] },
    { id: 'lock', icon: 'lock', name: 'القفل والأمان', items: ['وضع القفل', 'التطبيقات المسموحة وهو مقفل', 'رمز القفل', 'القفل الكامل'] },
    { id: 'general', icon: 'tv', name: 'التلفزيون', items: ['SASTV واجهة رئيسية (زر Home)', 'فتح الواجهة تلقائياً عند تشغيل التلفزيون', 'السكينة التلقائية بعد', 'إعدادات التلفزيون'] },
    { id: 'support', icon: 'sliders', name: 'الجهاز والدعم', items: ['فحص الجهاز', 'تحديث التطبيق', 'تثبيت التحديثات تلقائياً', 'تحديثات تجريبية', 'نسخة احتياطية للإعدادات', 'موقع SASTV (الشرح والتحديثات)', 'تواصل مع المطور', 'الإصدار'] }
  ];
  var setCat = 'prayer';
  function setIndex(label) { for (var i = 0; i < SETTINGS.length; i++) if (SETTINGS[i].label === label) return i; return -1; }
  function renderSettings() {
    var box = $('setList'), fi = focused && focused.dataset ? focused.dataset.i : null, fc = focused && focused.dataset ? focused.dataset.cat : null;
    box.innerHTML = '';
    var nav = el('div', 'set-nav'), panel = el('div', 'set-panel');
    box.appendChild(nav); box.appendChild(panel);
    // أي إعداد ما انحط في قسم يروح لـ «عام» عشان ما يضيع
    var placed = {};
    SET_CATS.forEach(function (c) { c.items.forEach(function (l) { placed[l] = 1; }); });
    SET_CATS.forEach(function (c) {
      var n = el('div', 'set-tab f' + (c.id === setCat ? ' on' : ''), '<span class="si">' + icon(c.icon) + '</span><b>' + c.name + '</b>');
      n.dataset.cat = c.id;
      n._act = function () { openSetCat(c.id, true); };
      nav.appendChild(n);
    });
    var cat = SET_CATS.filter(function (c) { return c.id === setCat; })[0] || SET_CATS[0];
    var labels = cat.items.slice();
    if (cat.id === 'general') SETTINGS.forEach(function (s) { if (!placed[s.label]) labels.push(s.label); });
    panel.appendChild(el('div', 'set-title', '<span>' + cat.name + '</span><small>◀ ▶ تغيير القيمة • OK تشغيل • رجوع للأقسام</small>'));
    labels.forEach(function (l) {
      var i = setIndex(l); if (i < 0) return;
      var s = SETTINGS[i], val;
      if (s.on) val = '<span class="sw' + (s.on() ? ' on' : '') + '"><i></i></span>';
      else if (s.action && s.get) val = '<span class="v info">' + esc(s.get()) + '</span>';
      else if (s.action) val = '<span class="go">' + icon('back') + '</span>';
      else if (s.info) val = '<span class="v info">' + esc(s.get()) + '</span>';
      else val = '<span class="v"><em>‹</em>' + esc(s.get()) + '<em>›</em></span>';
      var row = el('div', 'set f' + (s.info ? ' info' : ''), '<span class="si">' + icon(s.icon) + '</span><span class="sl">' + s.label + '</span>' + val);
      row.dataset.i = i;
      row._act = function () { if (s.ok) s.ok(); else if (s.action) s.action(); else if (s.change) { s.change(1); save(); renderSettings(); } };
      panel.appendChild(row);
    });
    if (current === 'settings') {
      if (fi != null && box.querySelector('[data-i="' + fi + '"]')) setFocus(box.querySelector('[data-i="' + fi + '"]'));
      else if (fc) setFocus(box.querySelector('[data-cat="' + fc + '"]'));
    }
    updateTileSubs();
  }
  function openSetCat(id, enter) {
    setCat = id; renderSettings();
    var first = $('setList').querySelector('.set-panel .set.f:not(.info)') || $('setList').querySelector('.set-panel .set.f');
    setFocus(enter && first ? first : $('setList').querySelector('[data-cat="' + id + '"]'));
  }
  hooks.settings = {
    enter: function () { checkOverlay(); checkHome(); renderSettings(); loadKiosk(); var t = $('setList').querySelector('[data-cat="' + setCat + '"]'); if (t) setFocus(t); },
    back: function () {
      // من داخل القسم: الرجوع يرجّعك لقائمة الأقسام، ومن القائمة يطلع من الإعدادات
      if (focused && focused.dataset && focused.dataset.i != null) { setFocus($('setList').querySelector('[data-cat="' + setCat + '"]')); return true; }
      return false;
    },
    key: function (k) {
      var onTab = focused && focused.dataset && focused.dataset.cat;
      if (onTab) {
        if (k === 'up' || k === 'down') {
          var tabs = [].slice.call($('setList').querySelectorAll('.set-tab')), ix = tabs.indexOf(focused) + (k === 'down' ? 1 : -1);
          if (ix >= 0 && ix < tabs.length) { setCat = tabs[ix].dataset.cat; renderSettings(); setFocus($('setList').querySelector('[data-cat="' + setCat + '"]')); }
          return true;
        }
        if (k === 'left' || k === 'ok') { openSetCat(focused.dataset.cat, true); return true; }
        return true;
      }
      if ((k === 'left' || k === 'right') && focused && focused.dataset.i != null) {
        var s = SETTINGS[focused.dataset.i];
        if (s.change) { s.change(k === 'left' ? 1 : -1); save(); renderSettings(); }
        else if (k === 'right') setFocus($('setList').querySelector('[data-cat="' + setCat + '"]'));
        return true;
      }
      return false;
    }
  };

  // ================================================================ الأذان في الخلفية (أندرويد)
  var inBackground = false, overlayOk = null, schedT = null;
  function pushSchedule() {
    if (!net.ok) return;
    var items = [], now = new Date(), c = city();
    for (var i = 0; i < (S.bgAdhan ? 30 : 0); i++) {
      var day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      var t = computeDay(day);
      // تنبيه السحور في رمضان (يطلع فوق التطبيقات)
      if (+S.suhoor && ramadanActive(day)) { var sat = t.fajr.getTime() - S.suhoor * 60000; if (sat > now.getTime()) items.push({ at: sat, kind: 'remind', key: 'suhoor', name: 'السحور', city: c.name, title: '🌙 وقت السحور', sub: 'باقي ' + S.suhoor + ' دقيقة على أذان الفجر' }); }
      D.prayers.forEach(function (p) {
        if (!p.adhan) return;
        var at = t[p.key].getTime();
        if (at > now.getTime()) items.push({ at: at, kind: 'adhan', key: p.key, name: p.name, city: c.name });
        if (S.remind && at - 600000 > now.getTime()) items.push({ at: at - 600000, kind: 'remind', key: p.key, name: p.name, city: c.name });
        if (S.iqama && p.iqama && at + p.iqama * 60000 > now.getTime()) items.push({ at: at + p.iqama * 60000, kind: 'iqama', key: p.key, name: p.name, city: c.name });
      });
    }
    api('/api/schedule', { items: items, sound: !!S.bgSound }).catch(function () { });
  }
  window.pushScheduleSoon = function () { clearTimeout(schedT); schedT = setTimeout(pushSchedule, 1500); };
  function checkOverlay() {
    if (!net.ok) return;
    api('/api/overlay').then(function (r) { var ch = overlayOk !== r.granted; overlayOk = r.granted; if (ch && current === 'settings') renderSettings(); }).catch(function () { });
  }
  // SASTV واجهة رئيسية: خدمة صغيرة في «إمكانية الوصول» ترجّع SASTV بعد زر Home
  var homeOk = null;
  function checkHome() {
    if (!net.ok) return;
    api('/api/home').then(function (r) { var ch = homeOk !== r.enabled; homeOk = r.enabled; if (ch && current === 'settings') renderSettings(); }).catch(function () { });
  }
  function homeAction() {
    if (!net.ok) { toast('هذي الميزة تشتغل داخل التلفزيون'); return; }
    if (homeOk) { S.homeKeep = !S.homeKeep; save(); pushPrefsSoon(); renderSettings(); toast(S.homeKeep ? '🏠 SASTV هو الواجهة الرئيسية' : 'زر Home يرجع لواجهة التلفزيون الأصلية'); return; }
    S.homeKeep = true; save(); pushPrefsSoon();
    api('/api/home/request').then(function () {
      toast('من القائمة اختر «SASTV واجهة رئيسية» وفعّلها، ثم ارجع', 12000);
    }).catch(function () { });
  }
  function overlayAction() {
    if (!net.ok) { toast('هذي الميزة تشتغل داخل التلفزيون'); return; }
    if (overlayOk) { toast('مسموح ✓ الأذان يطلع فوق أي تطبيق'); return; }
    api('/api/overlay/request').then(function (r) {
      if (!r.opened) toast('جهازك ما يعرض هذا الإعداد. شوف طريقة السماح في موقع SASTV ← التثبيت', 9000);
    }).catch(function () { });
  }
  function testBackgroundAdhan() {
    if (!net.ok) { toast('هذي الميزة تشتغل داخل التلفزيون'); return; }
    api('/api/adhan/test?city=' + encodeURIComponent(city().name)).catch(function () { });
    toast('بعد ١٠ ثواني يطلع الأذان. افتح يوتيوب أو أي تطبيق الحين وشوفه فوقه', 9000);
  }

  // ================================================================ التحديثات من GitHub
  var upd = { state: 'idle' }, updNotified = '', updAutoStarted = '';
  function updText() {
    var v = VERSION;
    switch (upd.state) {
      case 'checking': return 'جاري الفحص…';
      case 'available': return 'متوفر ' + upd.latest + ' — اضغط للتثبيت';
      case 'downloading': return 'جاري التنزيل ' + (upd.progress || 0) + '%';
      case 'ready': return 'جاهز، وافق على نافذة التثبيت';
      case 'needs_permission': return 'اسمح لـ SASTV بتثبيت التطبيقات، ثم اضغط مرة ثانية';
      case 'error': return 'تعذر الفحص — اضغط للمحاولة';
      case 'latest': return 'عندك أحدث إصدار (' + v + ')';
      default: return net.ok ? 'اضغط للفحص' : 'يعمل داخل التلفزيون';
    }
  }
  function updAction() {
    if (!net.ok) { toast('التحديث يعمل داخل التلفزيون فقط'); return; }
    if (upd.state === 'available' || upd.state === 'needs_permission' || upd.state === 'ready') { api('/api/update/install').catch(function () { }); toast(upd.state === 'ready' ? 'افتح نافذة التثبيت واختر «تثبيت»' : 'جاري تنزيل التحديث ' + (upd.latest || '') + '…'); }
    else { api('/api/update/check').catch(function () { }); toast('جاري البحث عن تحديث…'); }
    upd.state = upd.state === 'available' ? 'downloading' : 'checking';
    if (current === 'settings') renderSettings();
  }
  var updReadyNag = 0, updReopened = '', updReadySince = 0;
  function pollUpdate() {
    if (!net.ok) return;
    api('/api/update').then(function (u) {
      var changed = u.state !== upd.state || u.progress !== upd.progress;
      upd = u;
      if (u.state === 'available' && u.latest) {
        if (S.autoUpdate && updAutoStarted !== u.latest) {
          updAutoStarted = u.latest;
          toast('⬇ يتوفر تحديث ' + u.latest + '، جاري التنزيل…', 6000);
          api('/api/update/install').catch(function () { });
        } else if (!S.autoUpdate && updNotified !== u.latest) {
          updNotified = u.latest;
          toast('✨ يتوفر تحديث ' + u.latest + ' — من الإعدادات ← تحديث التطبيق', 9000);
        }
      }
      // نافذة التثبيت انقفلت قبل الموافقة: نذكّر كل ٣ ساعات، ونفتحها مرة وحدة تلقائياً لما يرجع للرئيسية
      if (u.state !== 'ready') updReadySince = 0; else if (!updReadySince) updReadySince = Date.now();
      if (u.state === 'ready' && u.latest && S.autoUpdate && current === 'home' && !document.hidden && Date.now() - updReadySince > 10 * 60000 && Date.now() - updReadyNag > 3 * 3600000) {
        updReadyNag = Date.now();
        if (updReopened !== u.latest) { updReopened = u.latest; api('/api/update/install').catch(function () { }); }
        toast('📦 التحديث ' + u.latest + ' نازل وجاهز — اختر «تثبيت» في النافذة، أو من الإعدادات ← الجهاز والدعم ← تحديث التطبيق', 10000);
      }
      if (changed && current === 'settings') renderSettings();
    }).catch(function () { });
  }
  setInterval(function () {
    if (upd.state === 'downloading' || upd.state === 'checking' || current === 'settings') pollUpdate();
  }, 2000);
  setInterval(pollUpdate, 60000);
  setTimeout(pollUpdate, 25000);

  // ================================================================ العناوين الفرعية في الرئيسية
  function adhkarNow() {
    if (!times) return 'tasbih';
    var n = new Date();
    if (n >= times.fajr && n < times.dhuhr) return 'morning';
    if (n >= times.asr && n < times.isha) return 'evening';
    if (n >= times.isha || n < times.fajr) return 'sleep';
    return 'salah';
  }
  function updateTileSubs() {
    var a = { morning: 'حان وقت أذكار الصباح', evening: 'حان وقت أذكار المساء', sleep: 'أذكار النوم والمسبحة', salah: 'أذكار بعد الصلاة' }[adhkarNow()];
    $('subAdhkar').textContent = a;
    $('subQuran').textContent = playingRadio && !audio.paused ? '● ' + playingRadio.name : playing && !audio.paused ? '▶ يُتلى الآن: سورة ' + D.surahs[playing - 1] : 'القارئ: ' + S.reciterName;
    $('subApps').textContent = S.kiosk ? '🔒 ' + shownApps().length + ' مسموح' : apps.length ? apps.length + ' تطبيق' : 'كل تطبيقاتك';
    $('subSettings').textContent = city().name + ' • ' + method().name;
  }

  // ================================================================ الدخول للشاشات
  hooks.home = {
    enter: function () { lastInput = Date.now(); updateTileSubs(); if (homeDrawerOpen()) { $('home').classList.remove('drawer'); $('homeAll').innerHTML = ''; } },
    key: function (k) {
      var f = focused;
      if (k === 'down' && !homeDrawerOpen()) { move('down'); if (focused === f) openHomeDrawer(); return true; }
      if (k === 'up' && homeDrawerOpen()) { move('up'); if (focused === f) closeHomeDrawer(); return true; }
      return false;
    },
    back: function () { return closeHomeDrawer(); }
  };
  hooks.apps = { enter: function () { } };

  // واجهة يستدعيها تطبيق أندرويد
  window.SAS = {
    back: function () { handleKey('back'); },
    // ذاكرة التلفزيون قليلة: نفضّي الذاكرة المؤقتة اللي ممكن نجيبها من جديد
    lowMemory: function () { try { localStorage.removeItem('sastv_hdet'); } catch (e) { } },
    // زر Home وهو داخل SASTV: يرجع للصفحة الأولى
    home: function () { if ($('adhan').classList.contains('show')) return; if (current !== 'home') go('home'); },
    onResume: function () { loadApps(); lastInput = Date.now(); checkOverlay(); checkHome(); loadInputs(); },
    setBackground: function (b) { inBackground = !!b; },
    onNativeIqama: function () { },
    checkSetup: function () { checkSetup(); },
    onNativeAdhan: function (key, isAdhan, background) {
      var id = today + key + (isAdhan ? '' : 'r');
      if (fired[id]) return;
      fired[id] = 1;
      var p = D.prayers.filter(function (x) { return x.key === key; })[0];
      if (key === 'suhoor' && !background) { toast('🌙 وقت السحور: باقي ' + (+S.suhoor || 0) + ' دقيقة على أذان الفجر', 15000); return; }
      if (background) { if (isAdhan && !audio.paused) { audio.pause(); updatePlayer(); } return; }
      if (!p) return;
      if (isAdhan) triggerAdhan(p, new Date()); else if (S.remind) toast('🔔 باقي ١٠ دقائق على أذان ' + p.name, 8000);
    },
    key: handleKey,
    okLong: okLong
  };

  // ================================================================ وضع القفل ورمزه
  var kioskInfo = { owner: false, on: false };
  function loadKiosk() { if (!net.ok) return; api('/api/kiosk').then(function (k) { kioskInfo = k || kioskInfo; if (current === 'settings') renderSettings(); }).catch(function () { }); }
  var pinCb = null, pinVal = '';
  function askPin(title, cb) {
    pinCb = cb; pinVal = '';
    $('pinTitle').textContent = title;
    go('pin');
  }
  function renderPin() {
    var d = ''; for (var i = 0; i < 4; i++) d += '<i class="' + (i < pinVal.length ? 'on' : '') + '"></i>';
    if (pinVal.length > 4) d += '<i class="on"></i>'.repeat(pinVal.length - 4);
    $('pinDots').innerHTML = d;
  }
  function pinPress(k) {
    if (k === 'del') pinVal = pinVal.slice(0, -1);
    else if (k === 'ok') {
      if (pinVal.length < 4) { toast('الرمز ٤ أرقام على الأقل'); return; }
      var cb = pinCb, v = pinVal; pinCb = null; pinVal = '';
      back(); if (cb) cb(v); return;
    } else if (pinVal.length < 8) pinVal += k;
    renderPin();
  }
  (function () {
    var pad = $('pinPad');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].forEach(function (k, i) {
      var b = el('div', 'pin-key f' + (k === 'ok' ? ' gold' : ''), k === 'del' ? '⌫' : k === 'ok' ? '✓' : k);
      if (i === 4) b.setAttribute('data-first', '1');
      b._act = function () { pinPress(k); };
      pad.appendChild(b);
    });
  })();
  hooks.pin = { enter: function () { renderPin(); }, back: function () { pinCb = null; pinVal = ''; return false; } };
  function setPinFlow(then) {
    askPin('اختر رمز قفل جديد (٤ إلى ٨ أرقام)', function (p1) {
      setTimeout(function () {
        askPin('أعد كتابة الرمز للتأكيد', function (p2) {
          if (p1 !== p2) { toast('الرمزين مختلفين، جرّب مرة ثانية'); return; }
          S.pin = pinHash(p1); save(); toast('✓ تم حفظ رمز القفل'); if (current === 'settings') renderSettings();
          if (then) then();
        });
      }, 50);
    });
  }
  function toggleKiosk() {
    if (S.kiosk) { S.kiosk = false; save(); renderApps(); renderSettings(); toast('🔓 انلغى وضع القفل'); return; }
    var enable = function () {
      if (!(S.kioskApps || []).length) toast('اختر التطبيقات المسموحة من «التطبيقات المسموحة وهو مقفل»', 7000);
      S.kiosk = true; unlockUntil = Date.now() + 10 * 60000; save(); renderApps(); renderSettings();
      toast(kioskInfo.owner ? '🔒 تفعّل القفل الكامل' : '🔒 تفعّل القفل داخل الواجهة');
    };
    if (!S.pin) setPinFlow(enable); else enable();
  }
  function renderKioskPick() {
    var box = $('kioskList'); box.innerHTML = '';
    var list = apps.filter(function (a) { return !a.demo; }).slice().sort(function (a, b) { return a.label.localeCompare(b.label, 'ar'); });
    if (!list.length) { box.innerHTML = '<p class="muted">ما فيه تطبيقات (هذي الشاشة تشتغل داخل التلفزيون).</p>'; return; }
    list.forEach(function (a, i) {
      var on = (S.kioskApps || []).indexOf(a.pkg) >= 0;
      var r = el('div', 'kiosk-app f' + (on ? ' on' : ''), '<img src="/api/icon?pkg=' + encodeURIComponent(a.pkg) + '" alt=""><b>' + esc(a.label) + '</b><span class="ck">' + (on ? '✓ مسموح' : 'ممنوع') + '</span>');
      if (!i) r.setAttribute('data-first', '1');
      r._act = function () {
        var arr = (S.kioskApps || []).slice(), at = arr.indexOf(a.pkg);
        if (at >= 0) arr.splice(at, 1); else arr.push(a.pkg);
        S.kioskApps = arr; save(); renderApps();
        r.classList.toggle('on', at < 0); r.querySelector('.ck').textContent = at < 0 ? '✓ مسموح' : 'ممنوع';
      };
      box.appendChild(r);
    });
  }
  hooks.kioskpick = { enter: renderKioskPick };

  // ================================================================ تثبيت تطبيقات في الصفحة الأولى
  function togglePin(pkg) {
    var arr = (S.pinned || []).slice(), at = arr.indexOf(pkg);
    if (at >= 0) arr.splice(at, 1); else if (arr.length < 20) arr.push(pkg);
    S.pinned = arr; save(); renderApps();
    return at < 0;
  }
  function renderPinPick() {
    var box = $('pinList'); box.innerHTML = '';
    var list = apps.filter(function (a) { return !a.demo; }).slice().sort(function (a, b) { return a.label.localeCompare(b.label, 'ar'); });
    if (!list.length) { box.innerHTML = '<p class="muted">ما فيه تطبيقات (هذي الشاشة تشتغل داخل التلفزيون).</p>'; return; }
    list.forEach(function (a, i) {
      var on = (S.pinned || []).indexOf(a.pkg) >= 0;
      var r = el('div', 'kiosk-app f' + (on ? ' on' : ''), '<img src="/api/icon?pkg=' + encodeURIComponent(a.pkg) + '" alt=""><b>' + esc(a.label) + '</b><span class="ck">' + (on ? '📌 مثبّت' : 'تثبيت') + '</span>');
      if (!i) r.setAttribute('data-first', '1');
      r._act = function () { var now = togglePin(a.pkg); r.classList.toggle('on', now); r.querySelector('.ck').textContent = now ? '📌 مثبّت' : 'تثبيت'; };
      box.appendChild(r);
    });
  }
  hooks.pinpick = { enter: renderPinPick };
  hooks.contact = { enter: renderContact };

  // ================================================================ مداخل التلفزيون (HDMI والقنوات)
  var tvInputs = [];
  var INPUT_IC = { hdmi: 'hdmi', tuner: 'antenna', av: 'hdmi', component: 'hdmi', pc: 'hdmi', other: 'hdmi' };
  function inputName(x) { return x.type === 'tuner' && /tuner|dtv|atv|^tv$/i.test(x.name) ? 'القنوات' : x.name; }
  function loadInputs() {
    if (!net.ok) return;
    api('/api/inputs').then(function (l) {
      tvInputs = Array.isArray(l) ? l : [];
      var t = $('tileInputs'); if (t) t.hidden = !tvInputs.length;
      var c = tvInputs.filter(function (x) { return x.connected; }).length;
      if ($('subInputs')) $('subInputs').textContent = tvInputs.length ? c + ' متصل من ' + tvInputs.length : '';
      if (current === 'inputs') renderInputs();
    }).catch(function () { });
  }
  function openInput(x) {
    api('/api/inputs/open?id=' + encodeURIComponent(x.id), {}).then(function (r) {
      if (!r || !r.ok) toast(S.kiosk ? 'المداخل مقفلة في وضع القفل' : 'ما قدرت أفتح هذا المدخل');
    }).catch(function () { toast('ما قدرت أفتح هذا المدخل'); });
  }
  function renderInputs() {
    var box = $('inputList'); box.innerHTML = '';
    if (!tvInputs.length) { box.innerHTML = '<p class="muted">ما لقيت مداخل في هذا الجهاز (أجهزة Android TV Box ما فيها مداخل غالباً).</p>'; return; }
    // المتصل أول
    tvInputs.slice().sort(function (a, b) { return (b.connected ? 1 : 0) - (a.connected ? 1 : 0); }).forEach(function (x, i) {
      var r = el('div', 'input-card f' + (x.connected ? '' : ' off'), '<span class="ic" data-icon="' + INPUT_IC[x.type] + '"></span><b>' + esc(inputName(x)) + '</b><small>' + (x.connected ? 'متصل' : 'غير متصل') + '</small>');
      if (!i) r.setAttribute('data-first', '1');
      r._act = function () { openInput(x); };
      box.appendChild(r);
    });
    if (window.fillIcons) fillIcons(box);
  }
  hooks.inputs = { enter: function () { renderInputs(); loadInputs(); } };

  // ================================================================ قائمة التطبيق (ضغط مطوّل)
  var menuApp = null;
  function openAppMenu(a) {
    if (!a || a.demo) return;
    menuApp = a;
    if (current === 'appmenu') renderAppMenu(); else go('appmenu');
  }
  function renderAppMenu() {
    var a = menuApp; if (!a) return;
    var ic = $('amIcon'); ic.style.visibility = ''; ic.onerror = function () { ic.style.visibility = 'hidden'; };
    ic.src = '/api/icon?pkg=' + encodeURIComponent(a.pkg);
    $('amName').textContent = a.label;
    var box = $('amList'); box.innerHTML = '';
    function item(cls, ic, txt, fn, first) {
      var b = el('div', 'am-btn f ' + cls, '<span class="am-ic">' + ic + '</span><b>' + txt + '</b>');
      if (first) b.setAttribute('data-first', '1');
      b._act = fn; box.appendChild(b);
    }
    var pinned = (S.pinned || []).indexOf(a.pkg) >= 0;
    item('', '▶', 'تشغيل التطبيق', function () { back(); launchApp(a); });
    item('', '📌', pinned ? 'إزالة من الصفحة الأولى' : 'تثبيت في الصفحة الأولى', function () {
      var now = togglePin(a.pkg); back();
      toast(now ? '📌 انثبّت «' + a.label + '» في الصفحة الأولى' : 'انشال «' + a.label + '» من الصفحة الأولى');
    }, true);
    if (!S.kiosk) item('danger', '🗑', 'حذف التطبيق من التلفزيون', function () {
      api('/api/uninstall?pkg=' + encodeURIComponent(a.pkg), {}).then(function (r) {
        back();
        toast(r.ok ? 'أكّد الحذف من النافذة اللي طلعت بالريموت' : 'هذا التطبيق ما ينحذف (تطبيق نظام)');
      }).catch(function () { back(); toast('تعذر فتح نافذة الحذف'); });
    });
    item('', '✕', 'إلغاء', function () { back(); });
  }
  hooks.appmenu = { enter: renderAppMenu };

  // ================================================================ فحص الجهاز (الإعدادات ← الجهاز والدعم)
  // كل فحص له كود ثابت (SAS-xxx) عشان لو تواصل المستخدم مع المطور يعرف المشكلة بسرعة
  var diagLast = null, diagBusy = false, diagCodes = '';
  function diagMb(n) { n = +n || 0; if (n < 1) return 'أقل من ١ ميقا'; return n >= 1024 ? (n / 1024).toFixed(1) + ' جيجا' : Math.round(n) + ' ميقا'; }
  function diagFps() {
    // سلاسة العرض: كم إطار يرسم المتصفح في ثانية وحدة
    return new Promise(function (res) {
      var raf = window.requestAnimationFrame; if (!raf) { res(-1); return; }
      var n = 0, t0 = 0;
      function step(t) { if (!t0) t0 = t; n++; if (t - t0 < 1000) raf(step); else res(Math.round(n * 1000 / (t - t0))); }
      raf(step);
      setTimeout(function () { res(n || -1); }, 2500);
    });
  }
  function diagNet() {
    var t0 = Date.now();
    return fetch('https://sastv.i-qr.in/geo', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return { ok: true, ms: Date.now() - t0 }; })
      .catch(function () { return { ok: false, ms: Date.now() - t0 }; });
  }
  function diagTimeout(p, ms, fb) { return Promise.race([p, new Promise(function (res) { setTimeout(function () { res(fb); }, ms); })]); }
  function runDiag() {
    if (diagBusy) return;
    diagBusy = true;
    $('diagSum').className = 'diag-sum busy'; $('diagSum').textContent = 'جاري الفحص…';
    var t0 = Date.now();
    var srv = api('/api/diag').then(function (j) { j.ms = Date.now() - t0; return j; }).catch(function () { return null; });
    var clk = api('/api/clock').catch(function () { return null; });
    var upd = api('/api/update').catch(function () { return null; });
    Promise.all([diagTimeout(srv, 6000, null), diagTimeout(clk, 8000, null), diagTimeout(upd, 4000, null), diagTimeout(diagNet(), 9000, { ok: false, ms: 9000 }), diagFps()]).then(function (r) {
      diagBusy = false;
      diagLast = buildDiag(r[0], r[1], r[2], r[3], r[4]);
      renderDiag();
    });
  }
  function buildDiag(d, clk, upd, netr, fps) {
    var rows = [], now = Date.now();
    function add(code, title, st, val, tip, act) { rows.push({ code: code, title: title, st: st, val: val, tip: tip || '', act: act }); }
    // الخادم المحلي أول، لأن باقي الفحوصات تعتمد عليه
    if (!d) {
      add('SAS-L01', 'الخادم الداخلي', 'err', 'ما يرد', 'أعد تشغيل التطبيق. لو تكررت، أعد تشغيل التلفزيون.');
    } else {
      add('SAS-L01', 'الخادم الداخلي', d.ms > 1500 ? 'warn' : 'ok', 'يرد خلال ' + d.ms + ' مللي ثانية' + (d.serverActive > 20 ? ' • مشغول' : ''), d.ms > 1500 ? 'الجهاز مشغول. سكّر التطبيقات اللي بالخلفية.' : '');
      // الذاكرة
      var lowNear = d.memAvail <= d.memThreshold * 1.3;
      add('SAS-M01', 'ذاكرة الجهاز المتاحة', d.memLow || lowNear ? 'err' : d.memAvail < 300 ? 'warn' : 'ok',
        diagMb(d.memAvail) + ' من ' + (d.memTotal > 0 ? diagMb(d.memTotal) : '؟'),
        d.memLow || d.memAvail < 300 ? 'الذاكرة قليلة: سكّر التطبيقات اللي بالخلفية، وخلّ «المؤثرات» على «خفيفة».' : '');
      if (d.appPss > 0) add('SAS-M02', 'ذاكرة SASTV', d.appPss > 350 ? 'warn' : 'ok', diagMb(d.appPss), d.appPss > 350 ? 'اضغط «تنظيف الذاكرة المؤقتة» تحت.' : '');
      // المعالج والمؤثرات
      var weak = !!window.WEAK_DEVICE;
      add('SAS-C01', 'المعالج', weak && S.glass === 'on' ? 'warn' : 'ok', d.cores + ' أنوية' + (weak ? ' (جهاز اقتصادي)' : ''),
        weak && S.glass === 'on' ? 'المؤثرات «كاملة» تثقّل هذا الجهاز. خلّها «تلقائي».' : '', weak && S.glass === 'on' ? function () { S.glass = 'auto'; save(); applyTheme(); toast('المؤثرات صارت «تلقائي»'); runDiag(); } : null);
      // التخزين
      add('SAS-S01', 'مساحة التخزين', d.storageFree < 50 ? 'err' : d.storageFree < 200 ? 'warn' : 'ok', diagMb(d.storageFree) + ' فاضية' + (d.mediaMb ? ' • ملفاتك المرفوعة ' + diagMb(d.mediaMb) : ''),
        d.storageFree < 200 ? 'المساحة قليلة: التحديثات ممكن تفشل. احذف تطبيقات ما تستخدمها.' : '');
      // الشبكة
      add('SAS-N01', 'الاتصال بالشبكة', d.netUp ? 'ok' : 'err', d.netUp ? (d.netType === 'ETHERNET' ? 'سلك' : d.netType === 'WIFI' ? 'واي فاي' : d.netType || 'متصل') : 'غير متصل',
        d.netUp ? '' : 'تأكد من الواي فاي في إعدادات التلفزيون. أوقات الصلاة والأذان تشتغل بدون إنترنت.');
    }
    add('SAS-N02', 'الإنترنت', netr.ok ? (netr.ms > 3000 ? 'warn' : 'ok') : 'err', netr.ok ? 'يرد خلال ' + netr.ms + ' مللي ثانية' : 'ما فيه وصول',
      netr.ok ? (netr.ms > 3000 ? 'الإنترنت بطيء: الصور والقرآن ممكن تتأخر.' : '') : 'القرآن والطقس والصور تحتاج إنترنت. الأذان يشتغل عادي.');
    // ساعة الجهاز
    if (clk && typeof clk.skew === 'number' && clk.skew !== 0) {
      var sk = Math.abs(clk.skew) / 1000;
      add('SAS-T01', 'ساعة التلفزيون', sk > 120 ? 'err' : sk > 30 ? 'warn' : 'ok', sk < 5 ? 'مضبوطة' : (clk.skew > 0 ? 'متقدمة ' : 'متأخرة ') + Math.round(sk / 60) + ' دقيقة',
        sk > 30 ? 'الأذان يعتمد على ساعة الجهاز: فعّل «التاريخ والوقت التلقائي» في إعدادات التلفزيون.' : '');
    } else add('SAS-T01', 'ساعة التلفزيون', 'ok', clk ? 'مضبوطة' : 'ما قدرنا نقارنها (يحتاج إنترنت)', '');
    // الأذان
    if (d) {
      var days = d.schedLast ? Math.floor((d.schedLast - now) / 864e5) : -1;
      add('SAS-A01', 'جدول الأذان', !d.schedCount ? 'err' : days < 3 ? 'warn' : 'ok',
        d.schedCount ? 'الأذان القادم ' + fmt(new Date(d.schedNext)).t + (fmt(new Date(d.schedNext)).suf ? ' ' + fmt(new Date(d.schedNext)).suf : '') + ' • جاهز لـ ' + Math.max(0, days) + ' يوم' : 'فاضي',
        !d.schedCount ? 'اضغط «إصلاح» عشان نرسل جدول الأذان من جديد.' : '', !d.schedCount || days < 3 ? function () { pushSchedule(); toast('أرسلنا جدول الأذان'); setTimeout(runDiag, 1500); } : null);
      add('SAS-A02', 'منبّه الأذان الدقيق', d.exactAlarms ? 'ok' : 'warn', d.exactAlarms ? 'مسموح' : 'غير مسموح', d.exactAlarms ? '' : 'الأذان ممكن يتأخر حتى ٣٠ ثانية. اسمح لـ SASTV بـ «المنبّهات والتذكيرات» من إعدادات التطبيقات.');
      if (S.bgAdhan) add('SAS-A03', 'الأذان فوق التطبيقات', d.overlay ? 'ok' : 'warn', d.overlay ? 'مسموح' : 'غير مسموح',
        d.overlay ? '' : 'بدون الصلاحية ما يطلع شريط الأذان وأنت على يوتيوب.', d.overlay ? null : function () { api('/api/overlay/request').catch(function () { }); });
      add('SAS-H01', 'زر Home يفتح SASTV', d.homeKeeper ? 'ok' : 'info', d.homeKeeper ? 'مفعّل' : 'غير مفعّل', d.homeKeeper ? '' : 'اختياري: من «SASTV واجهة رئيسية (زر Home)» في قسم «التلفزيون».');
      // متصفح النظام
      var wvMajor = parseInt(d.webview, 10) || 0;
      add('SAS-W01', 'متصفح النظام (WebView)', wvMajor && wvMajor < 70 ? 'warn' : 'ok', d.webview ? 'الإصدار ' + wvMajor : 'غير معروف',
        wvMajor && wvMajor < 70 ? 'قديم: حدّث «Android System WebView» من Google Play عشان الواجهة تصير أسرع وأثبت.' : '');
      // الاستقرار
      add('SAS-R01', 'الأعطال المسجّلة', !d.crashes ? 'ok' : d.crashes > 3 ? 'err' : 'warn', d.crashes ? d.crashes + (d.lastCrashAt ? ' • آخرها ' + new Date(d.lastCrashAt).getDate() + '/' + (new Date(d.lastCrashAt).getMonth() + 1) : '') : 'ما فيه',
        d.crashes ? 'التطبيق رجع اشتغل لحاله. لو تكررت، أرسل التقرير للمطور. اضغط OK لتصفير العدّاد.' : '',
        d.crashes ? function () { api('/api/diag/crash/reset', {}).then(function () { toast('تصفّر سجل الأعطال'); runDiag(); }).catch(function () { }); } : null);
      if (d.safeMode) add('SAS-R02', 'وضع الأمان', 'err', 'مفعّل', 'الواجهة تعطّلت أكثر من مرة. حدّث التطبيق.');
    }
    // الواجهة نفسها
    var pm = window.performance && performance.memory;
    if (pm && pm.jsHeapSizeLimit) {
      var pct = Math.round(pm.usedJSHeapSize / pm.jsHeapSizeLimit * 100);
      add('SAS-M03', 'ذاكرة الواجهة', pct > 70 ? 'warn' : 'ok', diagMb(pm.usedJSHeapSize / 1048576) + ' (' + pct + '٪)', pct > 70 ? 'اضغط «تنظيف الذاكرة المؤقتة».' : '');
    }
    if (fps > 0) add('SAS-C02', 'سلاسة العرض', fps < 12 ? 'err' : fps < 24 ? 'warn' : 'ok', fps + ' إطار بالثانية',
      fps < 24 ? 'الحركة ثقيلة على هذا الجهاز: خلّ «المؤثرات» على «خفيفة».' : '', fps < 24 && S.glass !== 'off' ? function () { S.glass = 'off'; save(); applyTheme(); toast('المؤثرات صارت «خفيفة»'); runDiag(); } : null);
    var store = 0; try { for (var k in localStorage) if (Object.prototype.hasOwnProperty.call(localStorage, k)) store += (localStorage.getItem(k) || '').length; } catch (e) { }
    add('SAS-S02', 'بيانات الواجهة المحفوظة', store > 3e6 ? 'warn' : 'ok', diagMb(store * 2 / 1048576), store > 3e6 ? 'اضغط «تنظيف الذاكرة المؤقتة».' : '');
    if (upd && upd.state === 'error')
      add('SAS-U02', 'فحص التحديثات', 'warn', 'ما قدر يوصل لـ GitHub', 'تأكد من الإنترنت وساعة الجهاز، وجرّب بعد شوي. التفاصيل: ' + String(upd.error || '').slice(0, 80));
    else if (upd && upd.latest && upd.current && upd.latest !== upd.current && upd.state !== 'latest')
      add('SAS-U01', 'تحديث التطبيق', 'warn', 'متوفر ' + upd.latest, 'اضغط OK للتحديث.', function () { go('settings'); });
    else add('SAS-U01', 'تحديث التطبيق', 'ok', 'آخر إصدار (' + VERSION + ')', '');
    if (d) add('SAS-P01', 'الجوالات المرتبطة', 'info', d.paired ? d.paired + ' جوال' : 'ما فيه', '');
    if (d) add('SAS-D01', 'الجهاز', 'info', (d.device || '؟') + ' • أندرويد ' + (d.android || '?') + ' • شغّال من ' + (d.uptimeH >= 24 ? Math.floor(d.uptimeH / 24) + ' يوم' : d.uptimeH + ' ساعة'), '');
    return { rows: rows, at: now };
  }
  var DIAG_ORDER = { err: 0, warn: 1, info: 2, ok: 3 };
  function renderDiag() {
    var box = $('diagList'); if (!box) return;
    box.innerHTML = '';
    if (!diagLast) return;
    var rows = diagLast.rows.slice().sort(function (a, b) { return DIAG_ORDER[a.st] - DIAG_ORDER[b.st]; });
    var nErr = rows.filter(function (r) { return r.st === 'err'; }).length, nWarn = rows.filter(function (r) { return r.st === 'warn'; }).length;
    diagCodes = rows.filter(function (r) { return r.st === 'err' || r.st === 'warn'; }).map(function (r) { return r.code; }).join(',');
    var sum = $('diagSum');
    sum.className = 'diag-sum ' + (nErr ? 'err' : nWarn ? 'warn' : 'ok');
    sum.textContent = nErr ? '⛔ فيه ' + nErr + ' مشكلة تحتاج انتباه' + (nWarn ? ' و' + nWarn + ' ملاحظة' : '') : nWarn ? '⚠ كل شي يشتغل، وفيه ' + nWarn + ' ملاحظة' : '✓ كل شي سليم';
    var MARK = { ok: '✓', warn: '!', err: '✕', info: 'i' };
    rows.forEach(function (r, i) {
      var row = el('div', 'diag-row f st-' + r.st + (r.act ? ' act' : ''),
        '<span class="dot">' + MARK[r.st] + '</span><div class="dt"><b>' + esc(r.title) + '</b><span>' + esc(r.val) + '</span>' + (r.tip ? '<small>' + esc(r.tip) + '</small>' : '') + '</div><code>' + r.code + '</code>' + (r.act ? '<em>إصلاح ◀</em>' : ''));
      row._act = r.act || function () { };
      box.appendChild(row);
    });
  }
  function diagClean() {
    // نمسح النسخ المؤقتة بس (الأحاديث والطقس والأسعار)، الإعدادات تبقى
    try {
      var ks = []; for (var i = 0; i < localStorage.length; i++) ks.push(localStorage.key(i));
      ks.forEach(function (k) { if (/^sastv_(hpool|hdet|espn_teams|ph2_)/.test(k)) localStorage.removeItem(k); });
    } catch (e) { }
    try { if (SAS.lowMemory) SAS.lowMemory(); } catch (e) { }
    api('/api/diag/clean', {}).then(function (r) { toast('✨ تنظّفت الذاكرة المؤقتة' + (r && r.freedMb ? ' (' + r.freedMb + ' ميقا)' : '')); })
      .catch(function () { toast('✨ تنظّفت ذاكرة الواجهة'); });
    setTimeout(runDiag, 1500);
  }
  function setupDiag() {
    var b1 = $('diagRun'), b2 = $('diagClean'), b3 = $('diagSend');
    if (b1 && !b1._act) {
      b1._act = runDiag; b2._act = diagClean; b3._act = function () { go('contact'); };
    }
  }
  hooks.diag = { enter: function () { setupDiag(); if (!diagLast || Date.now() - diagLast.at > 30000) runDiag(); else renderDiag(); } };
  // ================================================================ مباريات اليوم (أهم الدوريات والمنتخبات)
  // المصدر: جدول ESPN المفتوح (بدون حساب). الناقل يطلع بس للبطولات اللي نعرف ناقلها في السعودية والمنطقة
  var MT_BASE = 'https://site.api.espn.com/apis/site/v2/sports/soccer/';
  var MT_LEAGUES = [
    { id: 'ksa.1', n: 'دوري روشن السعودي', tv: 'ثمانية' },
    { id: 'afc.champions', n: 'دوري أبطال آسيا للنخبة' },
    { id: 'afc.cup', n: 'دوري أبطال آسيا ٢' },
    { id: 'fifa.world', n: 'كأس العالم', intl: 1 },
    { id: 'fifa.worldq.afc', n: 'تصفيات كأس العالم - آسيا', intl: 1 },
    { id: 'afc.asian.cup', n: 'كأس آسيا', intl: 1 },
    { id: 'fifa.friendly', n: 'مباريات ودية دولية', intl: 1 },
    { id: 'uefa.champions', n: 'دوري أبطال أوروبا', tv: 'beIN SPORTS' },
    { id: 'eng.1', n: 'الدوري الإنجليزي', tv: 'beIN SPORTS' },
    { id: 'esp.1', n: 'الدوري الإسباني', tv: 'beIN SPORTS' },
    { id: 'ita.1', n: 'الدوري الإيطالي' },
    { id: 'ger.1', n: 'الدوري الألماني' },
    { id: 'fra.1', n: 'الدوري الفرنسي', tv: 'beIN SPORTS' },
    { id: 'uefa.europa', n: 'الدوري الأوروبي', tv: 'beIN SPORTS' },
    { id: 'uefa.europa.conf', n: 'دوري المؤتمر الأوروبي', tv: 'beIN SPORTS' },
    { id: 'eng.fa', n: 'كأس الاتحاد الإنجليزي' },
    { id: 'eng.league_cup', n: 'كأس الرابطة الإنجليزية' },
    { id: 'esp.copa_del_rey', n: 'كأس ملك إسبانيا' },
    { id: 'esp.super_cup', n: 'كأس السوبر الإسباني' },
    { id: 'fifa.cwc', n: 'كأس العالم للأندية', intl: 1 },
    { id: 'uefa.nations', n: 'دوري الأمم الأوروبية', intl: 1 },
    { id: 'caf.nations', n: 'كأس أمم أفريقيا', intl: 1 }
  ];
  // أسماء الفرق والمنتخبات بالعربي (اللي ما لها اسم هنا تطلع بالإنجليزي)
  var MT_AR = {
    // إنجلترا
    'Arsenal': 'آرسنال', 'Aston Villa': 'أستون فيلا', 'AFC Bournemouth': 'بورنموث', 'Brentford': 'برينتفورد', 'Brighton & Hove Albion': 'برايتون', 'Chelsea': 'تشيلسي',
    'Coventry City': 'كوفنتري', 'Crystal Palace': 'كريستال بالاس', 'Everton': 'إيفرتون', 'Fulham': 'فولهام', 'Hull City': 'هال سيتي', 'Ipswich Town': 'إبسويتش',
    'Leeds United': 'ليدز يونايتد', 'Liverpool': 'ليفربول', 'Manchester City': 'مانشستر سيتي', 'Manchester United': 'مانشستر يونايتد', 'Newcastle United': 'نيوكاسل',
    'Nottingham Forest': 'نوتنغهام فورست', 'Sunderland': 'سندرلاند', 'Tottenham Hotspur': 'توتنهام', 'West Ham United': 'وست هام', 'Wolverhampton Wanderers': 'وولفرهامبتون',
    'Burnley': 'بيرنلي', 'Leicester City': 'ليستر سيتي', 'Southampton': 'ساوثهامبتون',
    // إسبانيا
    'Alavés': 'ألافيس', 'Athletic Club': 'أتلتيك بلباو', 'Atlético Madrid': 'أتلتيكو مدريد', 'Barcelona': 'برشلونة', 'Celta Vigo': 'سيلتا فيغو', 'Deportivo': 'ديبورتيفو',
    'Elche': 'إلتشي', 'Espanyol': 'إسبانيول', 'Getafe': 'خيتافي', 'Levante': 'ليفانتي', 'Málaga': 'مالقا', 'Osasuna': 'أوساسونا', 'Racing Santander': 'راسينغ سانتاندير',
    'Rayo Vallecano': 'رايو فاليكانو', 'Real Betis': 'ريال بيتيس', 'Real Madrid': 'ريال مدريد', 'Real Sociedad': 'ريال سوسيداد', 'Sevilla': 'إشبيلية', 'Valencia': 'فالنسيا',
    'Villarreal': 'فياريال', 'Girona': 'جيرونا', 'Mallorca': 'مايوركا', 'Real Oviedo': 'ريال أوفييدو',
    // إيطاليا
    'AC Milan': 'ميلان', 'AS Roma': 'روما', 'Atalanta': 'أتالانتا', 'Bologna': 'بولونيا', 'Cagliari': 'كالياري', 'Como': 'كومو', 'Fiorentina': 'فيورنتينا', 'Frosinone': 'فروزينوني',
    'Genoa': 'جنوى', 'Internazionale': 'إنتر ميلان', 'Juventus': 'يوفنتوس', 'Lazio': 'لاتسيو', 'Lecce': 'ليتشي', 'Monza': 'مونزا', 'Napoli': 'نابولي', 'Parma': 'بارما',
    'Sassuolo': 'ساسولو', 'Torino': 'تورينو', 'Udinese': 'أودينيزي', 'Venezia': 'فينيسيا',
    // ألمانيا
    '1. FC Union Berlin': 'يونيون برلين', 'Bayer Leverkusen': 'باير ليفركوزن', 'Bayern Munich': 'بايرن ميونخ', 'Borussia Dortmund': 'بوروسيا دورتموند',
    'Borussia Mönchengladbach': 'مونشنغلادباخ', 'Eintracht Frankfurt': 'آينتراخت فرانكفورت', 'FC Augsburg': 'أوغسبورغ', 'FC Cologne': 'كولن', 'Hamburg SV': 'هامبورغ',
    'Mainz': 'ماينز', 'RB Leipzig': 'لايبزيغ', 'SC Freiburg': 'فرايبورغ', 'Schalke 04': 'شالكه', 'TSG Hoffenheim': 'هوفنهايم', 'VfB Stuttgart': 'شتوتغارت', 'Werder Bremen': 'فيردر بريمن',
    'VfL Wolfsburg': 'فولفسبورغ',
    // فرنسا
    'AS Monaco': 'موناكو', 'Lens': 'لانس', 'Lille': 'ليل', 'Lyon': 'ليون', 'Marseille': 'مارسيليا', 'Nice': 'نيس', 'Paris Saint-Germain': 'باريس سان جيرمان',
    'Paris FC': 'باريس إف سي', 'Stade Rennais': 'رين', 'Strasbourg': 'ستراسبورغ', 'Toulouse': 'تولوز', 'Brest': 'بريست', 'Nantes': 'نانت',
    // أندية أخرى معروفة
    'Benfica': 'بنفيكا', 'Porto': 'بورتو', 'Sporting CP': 'سبورتينغ لشبونة', 'Ajax': 'أياكس', 'PSV Eindhoven': 'آيندهوفن', 'Feyenoord': 'فينورد', 'Celtic': 'سلتيك',
    'Galatasaray': 'غلطة سراي', 'Fenerbahce': 'فنربخشة', 'Al Ain': 'العين', 'Al Sadd': 'السد', 'Al Duhail': 'الدحيل', 'Al Wasl': 'الوصل', 'Shabab Al Ahli': 'شباب الأهلي',
    'Al Gharafa': 'الغرافة', 'Al Rayyan': 'الريان', 'Al Sharjah': 'الشارقة', 'Persepolis': 'برسبوليس', 'Esteghlal': 'استقلال طهران', 'Al Ahly': 'الأهلي المصري', 'Zamalek': 'الزمالك',
    // المنتخبات
    'Saudi Arabia': 'السعودية', 'Qatar': 'قطر', 'United Arab Emirates': 'الإمارات', 'Kuwait': 'الكويت', 'Bahrain': 'البحرين', 'Oman': 'عُمان', 'Yemen': 'اليمن', 'Iraq': 'العراق',
    'Jordan': 'الأردن', 'Syria': 'سوريا', 'Lebanon': 'لبنان', 'Palestine': 'فلسطين', 'Egypt': 'مصر', 'Morocco': 'المغرب', 'Algeria': 'الجزائر', 'Tunisia': 'تونس', 'Libya': 'ليبيا',
    'Sudan': 'السودان', 'Mauritania': 'موريتانيا', 'Iran': 'إيران', 'Japan': 'اليابان', 'South Korea': 'كوريا الجنوبية', 'North Korea': 'كوريا الشمالية', 'China': 'الصين',
    'Australia': 'أستراليا', 'Uzbekistan': 'أوزبكستان', 'India': 'الهند', 'Indonesia': 'إندونيسيا', 'Thailand': 'تايلاند', 'Vietnam': 'فيتنام', 'Malaysia': 'ماليزيا',
    'Kyrgyz Republic': 'قيرغيزستان', 'Tajikistan': 'طاجيكستان', 'Turkmenistan': 'تركمانستان', 'Afghanistan': 'أفغانستان', 'Pakistan': 'باكستان', 'Bangladesh': 'بنغلاديش',
    'Singapore': 'سنغافورة', 'Philippines': 'الفلبين', 'Hong Kong': 'هونغ كونغ', 'Maldives': 'المالديف', 'Nepal': 'نيبال', 'Myanmar': 'ميانمار',
    'Argentina': 'الأرجنتين', 'Brazil': 'البرازيل', 'Uruguay': 'الأوروغواي', 'Colombia': 'كولومبيا', 'Ecuador': 'الإكوادور', 'Paraguay': 'باراغواي', 'Chile': 'تشيلي', 'Peru': 'بيرو',
    'Mexico': 'المكسيك', 'United States': 'الولايات المتحدة', 'Canada': 'كندا', 'Panama': 'بنما', 'Haiti': 'هايتي', 'Curaçao': 'كوراساو', 'Costa Rica': 'كوستاريكا',
    'England': 'إنجلترا', 'France': 'فرنسا', 'Germany': 'ألمانيا', 'Spain': 'إسبانيا', 'Italy': 'إيطاليا', 'Portugal': 'البرتغال', 'Netherlands': 'هولندا', 'Belgium': 'بلجيكا',
    'Croatia': 'كرواتيا', 'Switzerland': 'سويسرا', 'Austria': 'النمسا', 'Norway': 'النرويج', 'Sweden': 'السويد', 'Denmark': 'الدنمارك', 'Scotland': 'اسكتلندا', 'Wales': 'ويلز',
    'Poland': 'بولندا', 'Czechia': 'التشيك', 'Türkiye': 'تركيا', 'Turkey': 'تركيا', 'Bosnia-Herzegovina': 'البوسنة والهرسك', 'Serbia': 'صربيا', 'Ukraine': 'أوكرانيا', 'Greece': 'اليونان',
    'Senegal': 'السنغال', 'Ghana': 'غانا', 'Ivory Coast': 'ساحل العاج', 'Nigeria': 'نيجيريا', 'Cameroon': 'الكاميرون', 'South Africa': 'جنوب أفريقيا', 'Cape Verde': 'الرأس الأخضر',
    'Congo DR': 'الكونغو الديمقراطية', 'Mali': 'مالي', 'New Zealand': 'نيوزيلندا'
  };
  // البطولات المختارة بترتيبك (من الإعدادات ← البطولات في المباريات)
  function mtLeaguesOn() { return mtOrder().filter(function (id) { return !mtHidden(id); }).map(function (id) { return MT_LEAGUES.filter(function (l) { return l.id === id; })[0]; }).filter(Boolean); }
  function mtName(n) { return (typeof TEAMS !== 'undefined' && TEAMS[n]) || MT_AR[n] || n || '؟'; }
  var mt = { day: 0, cache: {}, busy: false, timer: null };
  function mtDate(off) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + off); return d; }
  function mtYmd(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
  function mtSameDay(t, d) { var x = new Date(t); return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth() && x.getDate() === d.getDate(); }
  function mtParse(ev, lg) {
    var c = ev && ev.competitions && ev.competitions[0]; if (!c || !c.competitors || c.competitors.length < 2) return null;
    var st = (c.status || ev.status || {}), ty = st.type || {};
    var h = c.competitors.filter(function (x) { return x.homeAway === 'home'; })[0] || c.competitors[0];
    var a = c.competitors.filter(function (x) { return x !== h; })[0];
    var at = new Date(ev.date).getTime(); if (!isFinite(at)) return null;
    function sc(x) { var v = x && x.score; v = v && typeof v === 'object' ? v.displayValue : v; return v == null ? '' : String(v).slice(0, 3); }
    return {
      id: String(ev.id), lg: lg, at: at, state: ty.state === 'in' || ty.state === 'post' ? ty.state : 'pre',
      clock: String(st.displayClock || '').slice(0, 8), desc: String(ty.name || ''),
      h: { n: mtName(h.team && h.team.displayName), s: sc(h) }, a: { n: mtName(a.team && a.team.displayName), s: sc(a) }
    };
  }
  // مهلة لكل طلب، وأربعة طلبات بالمرة عشان ما نثقّل التلفزيون
  function mtGet(url) {
    return Promise.race([
      fetch(url).then(function (r) { if (!r.ok) throw 0; return r.json(); }),
      new Promise(function (res, rej) { setTimeout(function () { rej(0); }, 12000); })
    ]);
  }
  function mtPool(jobs, n) {
    var out = [], i = 0;
    return new Promise(function (done) {
      var running = 0;
      function next() {
        if (i >= jobs.length && !running) { done(out); return; }
        while (running < n && i < jobs.length) {
          (function (job) { running++; job().then(function (r) { out = out.concat(r); }, function () { }).then(function () { running--; next(); }); })(jobs[i++]);
        }
      }
      next();
    });
  }
  function mtLoad(off, force) {
    var d = mtDate(off), key = mtYmd(d), c = mt.cache[key], now = Date.now();
    var live = c && c.list.some(function (m) { return m.state === 'in' || (m.state === 'pre' && m.at < now + 5 * 60000 && m.at > now - 3 * 3600000); });
    var maxAge = off < 0 ? 6 * 3600000 : live ? 60000 : 10 * 60000;
    if (c && !force && now - c.at < maxAge) return Promise.resolve(c);
    if (mt.busy) return Promise.resolve(c || null);
    mt.busy = true;
    var prev = mtYmd(mtDate(off - 1)), jobs = [];
    mtLeaguesOn().forEach(function (lg) {
      var days = lg.intl ? [prev, key] : [key];
      days.forEach(function (ds) {
        jobs.push(function () {
          return mtGet(MT_BASE + lg.id + '/scoreboard?dates=' + ds).then(function (j) {
            return (j && j.events || []).map(function (ev) { return mtParse(ev, lg); }).filter(function (m) { return m && mtSameDay(m.at, d); });
          });
        });
      });
    });
    return mtPool(jobs, 4).then(function (list) {
      mt.busy = false;
      var seen = {}; list = list.filter(function (m) { if (seen[m.id]) return false; seen[m.id] = 1; return true; });
      var res = { at: Date.now(), list: list, ok: true };
      // لو كل الطلبات فشلت نخلي النسخة القديمة
      if (!list.length && c && c.list.length) res = c;
      mt.cache[key] = res;
      // نخلي ٤ أيام بس بالذاكرة
      var ks = Object.keys(mt.cache).sort(); while (ks.length > 4) delete mt.cache[ks.shift()];
      return res;
    });
  }
  var MT_DAYS = { '-1': 'أمس', '0': 'اليوم', '1': 'بكرة' };
  function mtDayName(off) {
    if (MT_DAYS[off] !== undefined) return MT_DAYS[off];
    var d = mtDate(off); return ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
  }
  function mtTime(m) {
    if (m.state === 'in') return { t: m.desc === 'STATUS_HALFTIME' ? 'استراحة' : (m.clock || 'مباشر'), cls: 'live' };
    if (m.state === 'post') return { t: /POSTPONED|CANCELED|ABANDONED/.test(m.desc) ? (/POSTPONED/.test(m.desc) ? 'تأجلت' : 'ألغيت') : 'انتهت', cls: 'done' };
    if (/POSTPONED/.test(m.desc)) return { t: 'تأجلت', cls: 'done' };
    var f = fmt(new Date(m.at)); return { t: f.t + (f.suf ? ' ' + f.suf : ''), cls: '' };
  }
  function renderMatches(res) {
    var box = $('mtList'); if (!box) return;
    $('mtDay').textContent = mtDayName(mt.day);
    $('mtPrev').classList.toggle('off', mt.day <= -1);
    $('mtNext').classList.toggle('off', mt.day >= 6);
    box.innerHTML = '';
    if (!res) { box.innerHTML = '<p class="muted mt-msg">جاري تحميل المباريات…</p>'; return; }
    if (!res.list.length) { box.innerHTML = '<p class="muted mt-msg">' + (res.ok ? 'ما فيه مباريات ' + esc(mtDayName(mt.day)) + ' في البطولات المهمة.' : 'تعذر تحميل المباريات، تأكد من الإنترنت.') + '</p>'; return; }
    var fav = S.team ? mtName(S.team) : '';
    mtLeaguesOn().forEach(function (lg) {
      var ms = res.list.filter(function (m) { return m.lg.id === lg.id; });
      if (!ms.length) return;
      // المباشرة أول، بعدها حسب الوقت
      ms.sort(function (x, y) { var o = { 'in': 0, pre: 1, post: 2 }; return (o[x.state] - o[y.state]) || (x.at - y.at); });
      var g = el('div', 'mt-group', '<div class="mt-head"><b>' + esc(lg.n) + '</b>' + (lg.tv ? '<span class="mt-tv">📺 ' + esc(lg.tv) + '</span>' : '') + '</div>');
      ms.forEach(function (m) {
        var tm = mtTime(m), mine = fav && (m.h.n === fav || m.a.n === fav);
        var score = m.state === 'pre' ? '<i class="vs">×</i>' : '<i class="sc"><b>' + esc(m.h.s) + '</b><u>-</u><b>' + esc(m.a.s) + '</b></i>';
        var r = el('div', 'mt-row f' + (mine ? ' mine' : '') + (tm.cls ? ' ' + tm.cls : ''),
          '<span class="tm">' + esc(tm.t) + '</span><span class="tn h">' + esc(m.h.n) + '</span>' + score + '<span class="tn a">' + esc(m.a.n) + '</span>');
        r._act = function () { };
        g.appendChild(r);
      });
      box.appendChild(g);
    });
    box.appendChild(el('p', 'mt-note', 'الأوقات بتوقيت جهازك' + ' • الناقل المذكور هو صاحب حقوق البطولة في المنطقة، وممكن يختلف لبعض المباريات'));
  }
  function mtShow(force) {
    var off = mt.day, key = mtYmd(mtDate(off));
    renderMatches(mt.cache[key] || null);
    mtLoad(off, force).then(function (res) { if (current === 'matches' && mt.day === off && res) renderMatches(res); });
  }
  function mtStep(d) {
    var n = Math.max(-1, Math.min(6, mt.day + d)); if (n === mt.day) return;
    mt.day = n; mtShow(false);
  }
  hooks.matches = {
    enter: function () {
      var p = $('mtPrev'), n = $('mtNext');
      p._act = function () { mtStep(-1); }; n._act = function () { mtStep(1); };
      var pk = $('mtPick'); if (pk) pk._act = function () { go('mtpick'); };
      mtShow(false);
      clearInterval(mt.timer);
      // تحديث النتائج كل دقيقة والشاشة مفتوحة
      mt.timer = setInterval(function () { if (current !== 'matches') { clearInterval(mt.timer); return; } mtShow(false); }, 60000);
    }
  };
  // ================================================================ رمضان
  // يشتغل تلقائياً في شهر رمضان (تقويم أم القرى)، أو دائماً/أبداً من الإعدادات
  var ramDay = '', ramOn = false;
  function ramadanActive(now) {
    var k = now.toDateString();
    if (k !== ramDay) { ramDay = k; ramOn = hijriParts(now).month === 9; }
    return S.ramadan === 'on' || (S.ramadan !== 'off' && ramOn);
  }
  function hm(ms) { var h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return (h ? h + ':' + pad(m) : m) + ':' + pad(s); }
  function tStr(d) { var f = fmt(d); return f.t + (f.suf ? ' ' + f.suf : ''); }
  var IMSAK_MIN = 10;
  function ramadanTick(now) {
    var line = $('ramLine'), btn = $('heroImsak');
    var on = times && ramadanActive(now);
    if (line) line.hidden = !on;
    if (btn) btn.hidden = !on;
    document.body.classList.toggle('ramadan', !!on);
    if (!on) return;
    var mag = times.maghrib, fajr = times.fajr, txt;
    if (now < fajr - IMSAK_MIN * 60000) txt = '🌙 الإمساك بعد ' + hm(fajr - IMSAK_MIN * 60000 - now) + ' (' + tStr(new Date(fajr - IMSAK_MIN * 60000)) + ')';
    else if (now < mag) txt = '🌙 الإفطار بعد ' + hm(mag - now) + ' (' + tStr(mag) + ')';
    else {
      // بعد المغرب: إمساك بكرة
      var tm = computeDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
      var im = new Date(tm.fajr - IMSAK_MIN * 60000);
      txt = '🌙 الإمساك بعد ' + hm(im - now) + ' (' + tStr(im) + ')';
    }
    if (line.textContent !== txt) line.textContent = txt;
    // تنبيه السحور داخل الواجهة (والتنبيه فوق التطبيقات يجي من منبّه النظام)
    var sm = +S.suhoor || 0;
    if (sm && !inBackground) {
      var at = fajr - sm * 60000, id = today + 'suhoorr';
      if (now - at >= 0 && now - at < 60000 && !fired[id]) { fired[id] = 1; toast('🌙 وقت السحور: باقي ' + sm + ' دقيقة على أذان الفجر', 15000); }
    }
  }
  // دعاء الإفطار على شاشة أذان المغرب في رمضان
  function ramadanAdhanNote(p) {
    var n = $('adhanDua'); if (!n) return;
    var show = p && p.key === 'maghrib' && ramadanActive(new Date());
    n.hidden = !show;
    if (show) n.textContent = '«ذهب الظمأ، وابتلّت العروق، وثبت الأجر إن شاء الله» — رواه أبو داود';
  }
  // الإمساكية: أيام رمضان كاملة (الحالي أو الجاي)
  function ramadanDays() {
    // أول يوم رمضان: الحالي لو إحنا فيه، وإلا الجاي
    var d0 = new Date(), start = null; d0.setHours(12, 0, 0, 0);
    for (var i = -30; i < 400 && !start; i++) {
      var d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i, 12), h = hijriParts(d);
      if (h.month === 9 && h.day === 1 && d.getTime() + 30 * 864e5 >= d0.getTime()) start = d;
    }
    if (!start) return [];
    var out = [];
    for (var j = 0; j < 30; j++) {
      var day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + j, 12), hh = hijriParts(day);
      if (hh.month !== 9) break;
      out.push({ date: day, hday: hh.day, t: computeDay(day) });
    }
    return out;
  }
  function renderImsak() {
    var box = $('imsakList'); if (!box) return;
    var days = ramadanDays(), today0 = new Date().toDateString();
    box.innerHTML = '';
    if (!days.length) { box.innerHTML = '<p class="muted">ما قدرنا نحسب الإمساكية في هذا الجهاز.</p>'; return; }
    $('imsakSub').textContent = 'رمضان ' + (hijriParts(days[0].date).text.replace(/^\S+\s+/, '').replace(/^رمضان\s*/, '')) + ' • ' + city().name;
    var head = el('div', 'im-row im-head', '<span>اليوم</span><span>التاريخ</span><span>الإمساك</span><span>الفجر</span><span>الظهر</span><span>العصر</span><span>المغرب</span><span>العشاء</span>');
    box.appendChild(head);
    var WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    days.forEach(function (x, i) {
      var t = x.t, isToday = x.date.toDateString() === today0;
      var r = el('div', 'im-row f' + (isToday ? ' today' : ''),
        '<span><b>' + x.hday + '</b> ' + WD[x.date.getDay()] + '</span><span>' + x.date.getDate() + '/' + (x.date.getMonth() + 1) + '</span>' +
        '<span class="imk">' + fmt(new Date(t.fajr - IMSAK_MIN * 60000)).t + '</span><span>' + fmt(t.fajr).t + '</span><span>' + fmt(t.dhuhr).t + '</span><span>' + fmt(t.asr).t + '</span><span class="mg">' + fmt(t.maghrib).t + '</span><span>' + fmt(t.isha).t + '</span>');
      if (isToday || (!i && !box.querySelector('[data-first]'))) r.setAttribute('data-first', '1');
      r._act = function () { };
      box.appendChild(r);
    });
    var tr = box.querySelector('.today'); if (tr) { var f = box.querySelector('[data-first]'); if (f && f !== tr) f.removeAttribute('data-first'); tr.setAttribute('data-first', '1'); }
  }
  hooks.imsak = { enter: renderImsak };

  // ================================================================ أذكار بعد الصلاة تلقائياً
  // بعد الإقامة بـ١٠ دقائق، وبس لو SASTV على الشاشة وما أحد يستخدم شي ثاني
  function afterPrayerTick(now) {
    if (S.afterAdhkar === false || inBackground || !times) return;
    if (['home', 'sakina'].indexOf(current) < 0 || $('adhan').classList.contains('show')) return;
    D.prayers.forEach(function (p) {
      if (!p.adhan || !p.iqama) return;
      var at = times[p.key].getTime() + (p.iqama + 10) * 60000, id = today + p.key + 'ap';
      if (now - at >= 0 && now - at < 120000 && !fired[id]) {
        fired[id] = 1;
        var cat = D.adhkar.filter(function (c) { return c.id === 'salah'; })[0];
        if (!cat) return;
        dk = { cat: cat, i: 0, n: 0 };
        go('dhikr');
        toast('🕌 أذكار بعد صلاة ' + p.name + ' (تقدر توقفها من الإعدادات)', 6000);
      }
    });
  }

  // ================================================================ تنبيه مباريات فريقك
  var mAlerted = {};
  try { mAlerted = JSON.parse(localStorage.getItem('sastv_malert') || '{}') || {}; } catch (e) { mAlerted = {}; }
  function matchNotify(text) {
    if (!inBackground) { toast(text, 12000); return; }
    api('/api/message', { from: '⚽ SASTV', text: text }).catch(function () { });
  }
  function matchAlertTick() {
    if (S.matchAlert === false || !S.team || info.team !== S.team) return;
    var now = Date.now(), nx = info.next, ls = info.last, ch = false;
    if (nx && nx.state === 'pre' && nx.at - now > 0 && nx.at - now <= 15 * 60000 && !mAlerted['s' + nx.id]) {
      mAlerted['s' + nx.id] = now; ch = true;
      matchNotify('⚽ مباراة ' + teamAr(S.team) + ' بعد ' + Math.max(1, Math.round((nx.at - now) / 60000)) + ' دقيقة: ' + matchText(nx).replace(/^القادمة:\s*/, ''));
    }
    if (ls && ls.state === 'post' && mAlerted['s' + ls.id] && !mAlerted['e' + ls.id] && now - ls.at < 5 * 3600000) {
      mAlerted['e' + ls.id] = now; ch = true;
      matchNotify('⚽ انتهت المباراة: ' + matchText(ls).replace(/^آخر نتيجة:\s*/, ''));
    }
    if (ch) {
      // ننظف القديم (أكثر من أسبوعين)
      for (var k in mAlerted) if (Object.prototype.hasOwnProperty.call(mAlerted, k) && now - mAlerted[k] > 14 * 864e5) delete mAlerted[k];
      try { localStorage.setItem('sastv_malert', JSON.stringify(mAlerted)); } catch (e) { }
    }
  }
  setInterval(matchAlertTick, 30000);

  // ================================================================ حماية المدينة من التغيير بالغلط
  var cityPending = null;
  function cityChanged(prev) {
    if (!cityPending) cityPending = { prev: prev };
    clearTimeout(cityPending.t);
    cityPending.t = setTimeout(function () {
      if (!cityPending) return;
      var prev = cityPending.prev; cityPending = null;
      if (prev != null && S.city !== prev) { S.city = prev; refreshTimes(); save(); if (current === 'settings') renderSettings(); toast('↩ رجعت المدينة: ' + city().name + ' (ما تأكد التغيير)', 6000); }
    }, 30000);
    toast('⚠ المدينة: ' + city().name + ' — اضغط OK للتأكيد، أو ترجع بعد ٣٠ ثانية', 8000);
  }
  function cityConfirm() {
    if (!cityPending) { toast('غيّر المدينة بـ ◀ ▶، أو ابحث عن أي مدينة من البند اللي تحته'); return; }
    clearTimeout(cityPending.t); cityPending = null;
    toast('✓ تم: المدينة ' + city().name);
    if (current === 'settings') renderSettings();
  }

  // ================================================================ اختيار وترتيب البطولات
  function mtOrder() {
    var ids = MT_LEAGUES.map(function (l) { return l.id; });
    var ord = (S.mtOrder || []).filter(function (id) { return ids.indexOf(id) >= 0; });
    ids.forEach(function (id) { if (ord.indexOf(id) < 0) ord.push(id); });
    return ord;
  }
  function mtHidden(id) { return (S.mtHide || []).indexOf(id) >= 0; }
  function renderMtPick(focusId) {
    var box = $('mtPickList'); if (!box) return;
    box.innerHTML = '';
    var ord = mtOrder();
    ord.forEach(function (id, i) {
      var lg = MT_LEAGUES.filter(function (l) { return l.id === id; })[0]; if (!lg) return;
      var on = !mtHidden(id);
      var row = el('div', 'mp-row');
      var t = el('div', 'mp-t f' + (on ? ' on' : ''), '<span class="sw' + (on ? ' on' : '') + '"><i></i></span><b>' + esc(lg.n) + '</b>' + (lg.tv ? '<small>' + esc(lg.tv) + '</small>' : ''));
      t.dataset.id = id;
      if (i === 0) t.setAttribute('data-first', '1');
      t._act = function () {
        var h = (S.mtHide || []).slice(), k = h.indexOf(id);
        if (k >= 0) h.splice(k, 1); else h.push(id);
        S.mtHide = h; save(); mt.cache = {}; renderMtPick(id);
      };
      var up = el('div', 'mp-up f' + (i ? '' : ' off'), '▲ لفوق');
      up.dataset.up = id;
      up._act = function () {
        var o = mtOrder(), k = o.indexOf(id); if (k <= 0) return;
        o.splice(k, 1); o.splice(k - 1, 0, id); S.mtOrder = o; save(); renderMtPick('up:' + id);
      };
      row.appendChild(t); row.appendChild(up);
      box.appendChild(row);
    });
    if (focusId) {
      var f = focusId.indexOf('up:') === 0 ? box.querySelector('[data-up="' + focusId.slice(3) + '"]') : box.querySelector('[data-id="' + focusId + '"]');
      if (f) setFocus(f);
    }
  }
  hooks.mtpick = { enter: function () { renderMtPick(); } };
  // ================================================================ أحاديث مختارة في الصفحة الأولى
  var HADITH = [
    ['إنما الأعمال بالنيات', 'متفق عليه'],
    ['الكلمة الطيبة صدقة', 'متفق عليه'],
    ['من كان يؤمن بالله واليوم الآخر فليقل خيرًا أو ليصمت', 'متفق عليه'],
    ['لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه', 'متفق عليه'],
    ['تبسّمك في وجه أخيك لك صدقة', 'رواه الترمذي'],
    ['الدين النصيحة', 'رواه مسلم'],
    ['المسلم من سلم المسلمون من لسانه ويده', 'متفق عليه'],
    ['خيركم من تعلّم القرآن وعلّمه', 'رواه البخاري'],
    ['أحب الأعمال إلى الله أدومها وإن قلّ', 'متفق عليه'],
    ['من دلّ على خير فله مثل أجر فاعله', 'رواه مسلم'],
    ['اتق الله حيثما كنت، وأتبع السيئة الحسنة تمحها، وخالق الناس بخلق حسن', 'رواه الترمذي'],
    ['ليس الشديد بالصُّرَعة، إنما الشديد الذي يملك نفسه عند الغضب', 'متفق عليه'],
    ['خيركم خيركم لأهله', 'رواه الترمذي'],
    ['من لا يَرحم لا يُرحم', 'متفق عليه'],
    ['الطُّهور شطر الإيمان', 'رواه مسلم'],
    ['يسّروا ولا تعسّروا، وبشّروا ولا تنفّروا', 'متفق عليه'],
    ['من سلك طريقًا يلتمس فيه علمًا سهّل الله له به طريقًا إلى الجنة', 'رواه مسلم'],
    ['كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن: سبحان الله وبحمده، سبحان الله العظيم', 'متفق عليه'],
    ['احرص على ما ينفعك، واستعن بالله ولا تعجز', 'رواه مسلم'],
    ['إن الله رفيق يحب الرفق في الأمر كله', 'متفق عليه'],
    ['لا تحقرنّ من المعروف شيئًا، ولو أن تلقى أخاك بوجه طلق', 'رواه مسلم'],
    ['من سرّه أن يُبسط له في رزقه، أو يُنسأ له في أثره، فليصل رحمه', 'متفق عليه'],
    ['ما نقصت صدقة من مال', 'رواه مسلم'],
    ['إن الله لا ينظر إلى صوركم وأموالكم، ولكن ينظر إلى قلوبكم وأعمالكم', 'رواه مسلم'],
    ['الدعاء هو العبادة', 'رواه أبو داود والترمذي'],
    ['أقرب ما يكون العبد من ربه وهو ساجد، فأكثروا الدعاء', 'رواه مسلم'],
    ['إن من أحبكم إليّ أحسنكم أخلاقًا', 'رواه البخاري'],
    ['لا تغضب', 'رواه البخاري'],
    ['إن الله كتب الإحسان على كل شيء', 'رواه مسلم'],
    ['من صلّى البردين دخل الجنة', 'متفق عليه']
  ];
  // الأحاديث من «موسوعة الأحاديث النبوية» HadeethEnc.com (أحاديث صحيحة مع الشرح).
  // نحفظ مجموعة منها في الجهاز وتتجدد كل أسبوع، والقائمة الثابتة فوق احتياط لو ما فيه إنترنت.
  // الفضائل والأخلاق والآداب فقط (تصنيفات الموسوعة): الأخلاق الحميدة، فضائل الأعمال، بر الوالدين،
  // فضائل الذكر، آداب الكلام، أعمال القلوب. ونستبعد أي عنوان فيه كلمات ما تناسب شاشة العائلة
  var HE = 'https://hadeethenc.com/api/v1/', HE_CATS = ['282', '277', '273', '278', '287', '280'];
  var H_SKIP = /(النساء|نساء|المرأة|الحيض|الزنا|زنى|القتل|يقتل|قتال|النار|جهنم|عذاب|لعن|الكفر|كافر|المنافق|الخمر|الدم|الموت|القبر|يهود|نصار|مشرك)/;
  var hPool = [], hDet = {}, hCur = null;
  try { var hp = JSON.parse(localStorage.getItem('sastv_hpool2') || 'null'); if (hp && hp.items && hp.items.length) hPool = hp.items; } catch (e) { }
  try { hDet = JSON.parse(localStorage.getItem('sastv_hdet') || '{}') || {}; } catch (e) { hDet = {}; }
  // الراوي لكل حديث نحفظه دائماً (صغير)، فبعد أول دورة ما نطلب شي من الموسوعة إلا لما تفتح الشرح
  var hAttr = {}; try { hAttr = JSON.parse(localStorage.getItem('sastv_hattr') || '{}') || {}; } catch (e) { hAttr = {}; }
  function heJson(path) { return fetch(HE + path).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function hClean(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
  function refreshHadithPool() {
    var hp = null; try { hp = JSON.parse(localStorage.getItem('sastv_hpool2') || 'null'); } catch (e) { }
    if (hp && hp.items && hp.items.length >= 30 && Date.now() - hp.t < 7 * 864e5) return;
    var got = [], seen = {};
    function take(j) {
      (j && j.data || []).forEach(function (h) {
        var t = hClean(h.title);
        if (h.id && !seen[h.id] && t.length >= 12 && t.length <= 75 && !H_SKIP.test(t)) { seen[h.id] = 1; got.push({ id: String(h.id), t: t }); }
      });
      return j && j.meta ? +j.meta.last_page || 1 : 1;
    }
    var jobs = HE_CATS.map(function (c) {
      return heJson('hadeeths/list/?language=ar&category_id=' + c + '&page=1&per_page=50').then(function (j) {
        var last = take(j), more = [];
        for (var i = 0; i < 1 && last > 1; i++) more.push(heJson('hadeeths/list/?language=ar&category_id=' + c + '&per_page=50&page=' + (2 + Math.floor(Math.random() * (last - 1)))).then(take).catch(function () { }));
        return Promise.all(more);
      }).catch(function () { });
    });
    Promise.all(jobs).then(function () {
      if (got.length < 30) return;
      hPool = got;
      try { localStorage.setItem('sastv_hpool2', JSON.stringify({ t: Date.now(), items: got })); } catch (e) { }
      hadithIdx = -1; showHadith();
    });
  }
  function hadithDetail(id) {
    if (hDet[id]) return Promise.resolve(hDet[id]);
    return heJson('hadeeths/one/?language=ar&id=' + encodeURIComponent(id)).then(function (j) {
      var d = { h: hClean(j.hadeeth), a: hClean(j.attribution), g: hClean(j.grade), e: String(j.explanation || '').trim(), n: (j.hints || []).map(hClean).filter(Boolean).slice(0, 8), r: String(j.reference || '').trim() };
      hDet[id] = d;
      var ks = Object.keys(hDet); if (ks.length > 30) delete hDet[ks[0]];
      try { localStorage.setItem('sastv_hdet', JSON.stringify(hDet)); } catch (e) { }
      if (d.a && hAttr[id] !== d.a) { hAttr[id] = d.a; try { localStorage.setItem('sastv_hattr', JSON.stringify(hAttr)); } catch (e) { } }
      return d;
    });
  }
  var hadithIdx = -1, hadithT = 0;
  function showHadith() {
    var box = $('hadith'); if (!box) return;
    clearTimeout(hadithT);
    box.hidden = !S.hadith;
    if (!S.hadith) return;
    // في الصفحة الأولى نعرض القصيرة بس عشان ما تدفع صف التطبيقات لتحت
    var shortP = hPool.filter(function (h) { return h.t.length <= 75; });
    var list = shortP.length >= 20 ? shortP : HADITH;
    // يبدأ من حديث مختلف كل يوم، ويتغير كل ٥ دقائق
    if (hadithIdx < 0) { var d = new Date(); hadithIdx = (Math.floor(d.getTime() / 864e5) * 37) % list.length; }
    else hadithIdx = (hadithIdx + 1) % list.length;
    var h = list[hadithIdx];
    hCur = h.id ? { id: h.id, t: h.t } : { id: null, t: h[0], a: h[1] };
    box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
    $('hadithText').textContent = '«' + hCur.t + '»';
    var cur = hCur;
    if (cur.id) {
      var known = hAttr[cur.id] || (hDet[cur.id] && hDet[cur.id].a);
      $('hadithSrc').textContent = 'حديث شريف' + (known ? ' • ' + known : '');
      if (!known) hadithDetail(cur.id).then(function (dd) { if (hCur === cur && dd.a) $('hadithSrc').textContent = 'حديث شريف • ' + dd.a; }).catch(function () { });
    } else $('hadithSrc').textContent = 'حديث شريف • ' + cur.a;
    // ما نغيّر الحديث والتلفزيون في الخلفية (يوتيوب شغّال مثلاً)، فما نطلب شي ما أحد يشوفه
    hadithT = setTimeout(function next() { if (document.hidden) { hadithT = setTimeout(next, 60000); return; } showHadith(); }, 5 * 60000);
  }
  // شاشة الحديث: النص كامل، والراوي، والدرجة، والشرح المبسّط، والفوائد
  function openHadith() { if (hCur) go('hadithx'); }
  function renderHadithX() {
    var c = hCur; if (!c) return;
    $('hxText').textContent = '«' + c.t + '»';
    $('hxMeta').textContent = c.a || '';
    $('hxExp').textContent = c.id ? 'جاري تحميل الشرح…' : 'الشرح متوفر للأحاديث من موسوعة الأحاديث النبوية، ويحتاج اتصال بالإنترنت أول مرة.';
    $('hxHints').innerHTML = ''; $('hxHintsT').hidden = true;
    $('hxBody').scrollTop = 0;
    if (!c.id) return;
    hadithDetail(c.id).then(function (d) {
      if (hCur !== c || current !== 'hadithx') return;
      if (d.h) $('hxText').textContent = d.h;
      $('hxMeta').textContent = [d.a, d.g ? 'درجته: ' + d.g : ''].filter(Boolean).join(' • ');
      $('hxExp').textContent = d.e || 'ما فيه شرح لهذا الحديث.';
      if (d.n.length) { $('hxHintsT').hidden = false; d.n.forEach(function (t) { $('hxHints').appendChild(el('li', '', esc(t))); }); }
    }).catch(function () { if (hCur === c) $('hxExp').textContent = 'تعذر تحميل الشرح. تأكد من اتصال التلفزيون بالإنترنت.'; });
  }
  hooks.hadithx = {
    enter: renderHadithX,
    key: function (k) {
      var b = $('hxBody');
      if (k === 'down') { b.scrollTop += b.clientHeight * 0.6; return true; }
      if (k === 'up') { b.scrollTop -= b.clientHeight * 0.6; return true; }
      return false;
    }
  };
  $('hxNext')._act = function () { showHadith(); renderHadithX(); };
  $('hadith')._act = openHadith;
  setTimeout(refreshHadithPool, 15000);
  setInterval(refreshHadithPool, 12 * 3600000);

  // ================================================================ فحص ساعة التلفزيون
  // لو الساعة غلط، الأذان والعدّاد يطلعون غلط: نقارنها بوقت الإنترنت وننبّه
  var clockSkew = 0;
  function checkClock() {
    api('/api/clock').then(function (r) {
      if (typeof r.skew !== 'number') return;
      clockSkew = r.skew;
      var m = Math.round(Math.abs(r.skew) / 60000), w = $('clockWarn');
      if (m >= 2) {
        w.textContent = '⚠️ ساعة التلفزيون ' + (r.skew > 0 ? 'متأخرة' : 'متقدمة') + ' ' + m + ' دقيقة، فأوقات الأذان بتطلع غلط. اضبطها من إعدادات التلفزيون ← التاريخ والوقت ← تلقائي';
        w.hidden = false;
      } else w.hidden = true;
    }).catch(function () { });
  }

  // إعدادات أولية من سكربت التجهيز
  function applySetup(o) {
    var src = (o && o.settings) || o, n = 0;
    if (!src || typeof src !== 'object') return;
    Object.keys(DEF).forEach(function (k) {
      if (!(k in src) || k === 'customCity') return;
      var v = src[k];
      if (k === 'kioskApps') { if (Array.isArray(v)) { S.kioskApps = v.filter(function (p) { return typeof p === 'string' && /^[A-Za-z0-9_.]{3,120}$/.test(p); }).slice(0, 40); n++; } return; }
      if (k === 'pin') { if (typeof v === 'string' && /^[0-9]{4,8}$/.test(v)) { S.pin = pinHash(v); n++; } return; }
      if (typeof v === typeof DEF[k] && !Array.isArray(v)) { S[k] = typeof v === 'string' ? v.slice(0, 120) : v; n++; }
    });
    if (S.kiosk && !S.pin) S.kiosk = false;
    save(); refreshTimes(); renderApps(); tick();
    toast('✓ تم تجهيز الجهاز (' + n + ' إعداد)', 6000);
  }
  function checkSetup() { if (!net.ok) return; api('/api/setup').then(function (o) { if (o) applySetup(o); }).catch(function () { }); }

  // ================================================================ الاسم والشعار وشاشة الترحيب
  function brandName() { return (S.brand || 'SASTV').trim() || 'SASTV'; }
  window.applyBrand = function () {
    var mine = !!(media && media.logo), logo = mine ? media.logo.url : 'logo.svg';
    // نتذكر إن عندك شعار خاص، عشان المرة الجاية ما يطلع شعار SASTV قبله
    var b = document.querySelector('#home .brand');
    if (b) b.querySelector('b').textContent = brandName();
    document.title = brandName();
    // قبل ما نعرف الملفات المرفوعة: لو عندك شعار خاص ننتظره بدل ما نطلع شعار SASTV
    if (!mediaLoaded) { if (document.documentElement.classList.contains('mylogo')) return; }
    else {
      try { if (mine) localStorage.setItem('sastv_mylogo', '1'); else localStorage.removeItem('sastv_mylogo'); } catch (e) { }
      if (!mine) document.documentElement.classList.remove('mylogo');
    }
    function show(img) {
      if (!img) return;
      img.onload = function () { img.classList.add('ready'); };
      img.onerror = function () { img.onerror = null; img.src = 'logo.svg'; img.classList.add('ready'); };
      if (img.getAttribute('src') !== logo) img.src = logo; else img.classList.add('ready');
    }
    if (b) show(b.querySelector('img'));
    show($('wLogo'));
    document.title = brandName();
  };
  var welcomeOn = false, welcomeT = null;
  function showWelcome() {
    var h = new Date().getHours();
    $('wName').textContent = brandName();
    $('wGreet').textContent = h < 12 ? 'صباح الخير ☀️' : h < 18 ? 'مساء الخير 🌤️' : 'مساء الخير 🌙';
    $('wMsg').textContent = (S.welcomeMsg || '').trim() || 'حيّاكم الله في بيتكم';
    var info = [];
    try { info.push(hijriParts(new Date()).text); var n = nextPrayer(new Date()); var f = fmt(n.at); info.push('الصلاة القادمة: ' + n.p.name + ' ' + f.t + (f.suf ? ' ' + f.suf : '')); } catch (e) { }
    $('wInfo').textContent = info.join('  •  ');
    $('welcome').classList.add('show'); welcomeOn = true;
    clearTimeout(welcomeT); welcomeT = setTimeout(hideWelcome, 7000);
  }
  function hideWelcome() { welcomeOn = false; clearTimeout(welcomeT); $('welcome').classList.remove('show', 'instant'); }
  $('welcome').addEventListener('click', hideWelcome);

  // ================================================================ البداية
  document.body.setAttribute('data-screen', 'home');
  fillIcons();
  if (window.Scene) Scene.init($('wxChip'));
  tick();
  updateTileSubs(); setInterval(tick, 1000);
  loadApps(); initNet();
  setFocus($('tiles').children[0]);
  applyBrand();
  // لو ما قدرنا نعرف الشعار خلال ٨ ثوانٍ (مشكلة اتصال) نطلع اللي عندنا بدل مكان فاضي
  setTimeout(function () { if (!mediaLoaded) { document.documentElement.classList.remove('mylogo'); applyBrand(); } }, 8000);
  showHadith();
  setTimeout(checkClock, 8000); setInterval(checkClock, 3 * 3600000);
  if (S.welcome) showWelcome(); else hideWelcome();
  setTimeout(function () { playIntro(S.introSound || 'cine'); }, 600);
  // الواجهة اشتغلت لين هنا بدون أخطاء: نبلّغ التلفزيون عشان ما يفتح وضع الأمان
  setTimeout(function () { if ($('ptimes').children.length) api('/api/ready', {}).catch(function () { }); }, 4000);
})();
