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

