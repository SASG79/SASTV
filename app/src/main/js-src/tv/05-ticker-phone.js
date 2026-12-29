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
      if (typeof info.gold === 'number' && isFinite(info.gold)) parts.push('<span>🥇 ذهب ٢٤: ' + Math.round(info.gold) + ' • ٢١: ' + Math.round(info.gold * 21 / 24) + ' ر.س/جم</span>');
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

