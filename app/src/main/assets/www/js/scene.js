/* SASTV — خلفية حيّة: أفق الرياض أو جدة، تتغير حسب وقت اليوم والطقس الحقيقي */
(function () {
  'use strict';
  var W = 1920, H = 1080;

  // ---------------------------------------------------------------- ألوان
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(a, b, t) { var x = hex(a), y = hex(b); return '#' + [0, 1, 2].map(function (i) { var v = Math.round(x[i] + (y[i] - x[i]) * t); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }

  var PHASE = {
    night:  { top: '#050a18', bottom: '#14264a', city: '#04070f', glow: '#ffcf7a', lit: .55, label: 'ليل' },
    dawn:   { top: '#1d2a5c', bottom: '#f2a26a', city: '#171629', glow: '#ffcf7a', lit: .25, label: 'فجر' },
    day:    { top: '#2f86e0', bottom: '#cfe9ff', city: '#2a3a56', glow: '#9fc6ee', lit: 0,   label: 'نهار' },
    sunset: { top: '#262d6b', bottom: '#ff8a4a', city: '#1b1324', glow: '#ffcf7a', lit: .3,  label: 'غروب' }
  };
  var WEATHER = {
    clear:  { ar: 'صافي',       icon: { day: '☀️', night: '🌙' }, gray: 0,   clouds: 0,  rain: 0,  dust: 0,  fog: 0 },
    partly: { ar: 'غائم جزئياً', icon: { day: '⛅', night: '☁️' }, gray: .1,  clouds: 5,  rain: 0,  dust: 0,  fog: 0 },
    cloudy: { ar: 'غائم',       icon: { day: '☁️', night: '☁️' }, gray: .5,  clouds: 12, rain: 0,  dust: 0,  fog: 0 },
    rain:   { ar: 'ممطر',       icon: { day: '🌧️', night: '🌧️' }, gray: .65, clouds: 14, rain: 1,  dust: 0,  fog: 0 },
    storm:  { ar: 'عاصفة رعدية', icon: { day: '⛈️', night: '⛈️' }, gray: .8,  clouds: 16, rain: 1.6, dust: 0, fog: 0, lightning: 1 },
    dust:   { ar: 'غبار',       icon: { day: '🌫️', night: '🌫️' }, gray: .35, clouds: 0,  rain: 0,  dust: 1,  fog: 0 },
    fog:    { ar: 'ضباب',       icon: { day: '🌫️', night: '🌫️' }, gray: .45, clouds: 0,  rain: 0,  dust: 0,  fog: 1 }
  };

  // ---------------------------------------------------------------- أفق المدن (رسم أصلي)
  function rnd(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }

  function windows(x, y, w, h, r, cols, rows) {
    var s = '', cw = w / cols, rh = h / rows;
    for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) {
      if (r() < .45) s += '<rect class="win" x="' + (x + i * cw + cw * .25).toFixed(1) + '" y="' + (y + j * rh + rh * .3).toFixed(1) + '" width="' + (cw * .5).toFixed(1) + '" height="' + (rh * .4).toFixed(1) + '"/>';
    }
    return s;
  }
  function towers(list, r, base) {
    base = base || 1080;
    return list.map(function (t) {
      var x = t[0], w = t[1], h = t[2], top = base - h;
      var cap = t[3] === 'a' ? '<path d="M' + (x + w / 2) + ' ' + (top - 40) + 'v40" stroke-width="3" class="line"/>' :
                t[3] === 'p' ? '<path d="M' + x + ' ' + top + 'L' + (x + w / 2) + ' ' + (top - w * .5) + 'L' + (x + w) + ' ' + top + 'Z"/>' : '';
      return '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '"/>' + cap + windows(x, top + 10, w, h - 30, r, Math.max(2, Math.round(w / 14)), Math.max(3, Math.round(h / 22)));
    }).join('');
  }
  function palm(x, s) {
    var y = 1080, t = y - 120 * s;
    var leaves = [-70, -35, 0, 35, 70, 110, -110].map(function (a) {
      var rad = (a - 90) * Math.PI / 180, ex = x + Math.cos(rad) * 60 * s, ey = t + Math.sin(rad) * 40 * s + 22 * s;
      return '<path d="M' + x + ' ' + t + 'Q' + ((x + ex) / 2) + ' ' + (t - 30 * s) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1) + '" stroke-width="' + (9 * s) + '" fill="none" class="leaf"/>';
    }).join('');
    return '<path d="M' + (x - 5 * s) + ' ' + y + 'Q' + (x + 8 * s) + ' ' + (y - 60 * s) + ' ' + x + ' ' + t + 'l4 0Q' + (x + 14 * s) + ' ' + (y - 60 * s) + ' ' + (x + 5 * s) + ' ' + y + 'Z"/>' + leaves;
  }

  function riyadh() {
    var r = rnd(7);
    var back = towers([[40, 70, 230], [130, 55, 300, 'a'], [200, 90, 260], [320, 60, 340, 'p'], [395, 80, 280], [700, 70, 330, 'a'], [790, 95, 260], [905, 60, 380], [980, 85, 300, 'p'],
      [1080, 70, 250], [1420, 80, 300], [1520, 60, 360, 'a'], [1600, 90, 270], [1710, 70, 320, 'p'], [1800, 100, 240]], r);
    // برج المملكة: جسم يضيق للأعلى مع فتحة القوس والجسر
    var kingdom = '<path fill-rule="evenodd" d="M1215 1080L1238 420C1250 300 1282 230 1300 214C1318 230 1350 300 1362 420L1385 1080Z' +
      'M1262 430C1268 330 1288 268 1300 258C1312 268 1332 330 1338 430Z"/><rect x="1258" y="414" width="84" height="12"/>' +
      windows(1240, 470, 120, 580, r, 6, 26);
    // برج الفيصلية: هرمي مع الكرة الذهبية والقمة المدببة
    var faisaliah = '<path d="M520 1080L592 470L608 470L680 1080Z"/><path d="M540 1080L600 560L660 1080" fill="none" stroke-width="5" class="line"/>' +
      '<path d="M600 360L600 470" stroke-width="5" class="line"/><circle cx="600" cy="468" r="26" class="globe"/>' + windows(560, 640, 80, 420, r, 4, 18);
    var front = '<path d="M0 1080V1000h120v-30h90v30h160v-40h120v40h300v-25h140v25h260v-35h150v35h200v-20h180v20h200V1080Z"/>' +
      palm(110, 1) + palm(460, .8) + palm(1050, 1.1) + palm(1480, .9) + palm(1860, 1);
    return { back: back, main: kingdom + faisaliah, front: front, sea: false, name: 'الرياض' };
  }

  function jeddah() {
    var r = rnd(11);
    var back = towers([[60, 80, 300], [150, 60, 380, 'a'], [220, 95, 330], [330, 70, 420, 'p'], [410, 85, 300], [520, 60, 360],
      [1000, 75, 340, 'a'], [1085, 95, 280], [1190, 65, 400], [1265, 80, 320, 'p'], [1600, 70, 360], [1680, 95, 300, 'a'], [1785, 70, 410], [1860, 60, 280]], r, 960);
    // البيوت التاريخية في البلد: رواشين خشبية
    var balad = '';
    [[600, 110, 190], [715, 90, 240], [810, 120, 170], [935, 80, 210]].forEach(function (b) {
      var x = b[0], w = b[1], h = b[2], top = 960 - h;
      balad += '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '"/><rect x="' + (x - 4) + '" y="' + (top - 8) + '" width="' + (w + 8) + '" height="10"/>';
      for (var j = 0; j < Math.floor(h / 55); j++) balad += '<rect class="roshan" x="' + (x + w * .2) + '" y="' + (top + 18 + j * 55) + '" width="' + (w * .6) + '" height="34" rx="3"/>';
    });
    // مسجد الرحمة على الماء
    var mosque = '<path d="M380 960v-50h120v50Z"/><path d="M400 912a40 40 0 0 1 80 0Z"/><rect x="514" y="830" width="12" height="130"/><path d="M512 832l8-22l8 22Z"/>';
    var corniche = '<rect x="0" y="956" width="1920" height="8"/>' + [120, 300, 560, 900, 1150, 1380, 1560, 1760].map(function (x) { return '<rect x="' + x + '" y="900" width="4" height="56"/><circle cx="' + (x + 2) + '" cy="900" r="6" class="lamp"/>'; }).join('');
    return { back: back, main: balad + mosque + corniche, front: palm(260, .9) + palm(1500, 1) + palm(1880, .8), sea: true, name: 'جدة' };
  }

  // ---------------------------------------------------------------- الحالة
  var root, sky, sun, svg, cvBack, cvFront, shade, photo, chip, credit;
  var st = { city: '', phase: '', weather: 'clear', temp: null, isDay: true, preview: null, animate: true, photoKey: '' };
  var particles = { stars: [], clouds: [], drops: [], dust: [] };
  var lastFetch = 0, lightningT = 0, raf = null, lastFrame = 0, paused = false;

  function build() {
    root = document.createElement('div'); root.id = 'scene';
    root.innerHTML = '<div class="sc-sky"></div><div class="sc-photo"></div><div class="sc-sun"></div><canvas class="sc-back"></canvas>' +
      '<svg class="sc-city" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMax slice"></svg><canvas class="sc-front"></canvas><div class="sc-shade"></div>';
    credit = document.createElement('div'); credit.className = 'sc-credit'; document.body.appendChild(credit);
    document.body.insertBefore(root, document.body.firstChild);
    sky = root.querySelector('.sc-sky'); photo = root.querySelector('.sc-photo'); sun = root.querySelector('.sc-sun');
    svg = root.querySelector('.sc-city'); cvBack = root.querySelector('.sc-back'); cvFront = root.querySelector('.sc-front'); shade = root.querySelector('.sc-shade');
    // نرسم القماش بنصف الدقة لتخفيف الحمل على أجهزة التلفزيون
    [cvBack, cvFront].forEach(function (c) { c.width = W / 2; c.height = H / 2; });
    var r = rnd(3);
    for (var i = 0; i < 140; i++) particles.stars.push({ x: r() * W / 2, y: r() * H * .32, s: r() * 1.2 + .3, p: r() * 6 });
    for (var k = 0; k < 18; k++) particles.clouds.push({ x: r() * W / 2, y: 20 + r() * 170, w: 90 + r() * 160, v: .05 + r() * .12 });
    for (var d = 0; d < 260; d++) particles.drops.push({ x: r() * W / 2, y: r() * H / 2, v: 7 + r() * 6 });
    for (var g = 0; g < 160; g++) particles.dust.push({ x: r() * W / 2, y: r() * H / 2, v: .6 + r() * 1.6, s: r() * 1.8 + .4 });
  }

  function setCity(id) {
    if (st.city === id) return;
    st.city = id;
    var c = id === 'jeddah' ? jeddah() : riyadh();
    svg.innerHTML = (c.sea ? '<rect class="sea" x="0" y="960" width="1920" height="120"/><g class="fountain"><path d="M1440 960C1436 700 1432 420 1446 170C1460 420 1456 700 1452 960Z"/></g>' : '') +
      '<g class="back">' + c.back + '</g><g class="main">' + c.main + '</g><g class="front">' + c.front + '</g>';
    st.photoKey = '';
  }

  function phaseFor(now, t) {
    if (!t) return 'day';
    var m = now.getTime(), sr = t.sunrise.getTime(), mg = t.maghrib.getTime(), fj = t.fajr.getTime();
    if (m >= fj && m < sr + 25 * 60000) return 'dawn';
    if (m >= sr + 25 * 60000 && m < mg - 40 * 60000) return 'day';
    if (m >= mg - 40 * 60000 && m < mg + 25 * 60000) return 'sunset';
    return 'night';
  }

  function paint() {
    var P = PHASE[st.phase], Wt = WEATHER[st.weather];
    var grayTop = st.phase === 'day' ? '#7b8798' : '#1a1f2b', grayBot = st.phase === 'day' ? '#b9c2cd' : '#2c3342';
    var top = mix(P.top, grayTop, Wt.gray), bot = mix(P.bottom, grayBot, Wt.gray);
    if (Wt.dust) { top = mix(top, st.phase === 'night' ? '#3a2a18' : '#b98a4e', .7); bot = mix(bot, st.phase === 'night' ? '#5a4020' : '#e0b878', .75); }
    if (Wt.fog) { top = mix(top, st.phase === 'night' ? '#2a3040' : '#c9d0d8', .6); bot = mix(bot, st.phase === 'night' ? '#3a4050' : '#e6eaee', .7); }
    sky.style.background = 'linear-gradient(180deg,' + top + ' 0%,' + bot + ' 78%)';
    var city = mix(P.city, bot, Wt.dust ? .45 : Wt.fog ? .5 : .08);
    svg.style.setProperty('--city', city);
    svg.style.setProperty('--city2', mix(city, bot, .28));
    svg.style.setProperty('--glow', P.glow);
    svg.style.setProperty('--lit', String(Wt.fog || Wt.dust ? P.lit * .6 : P.lit));
    svg.style.setProperty('--sea', mix(bot, '#06223a', .55));
    root.setAttribute('data-phase', st.phase);
    root.setAttribute('data-weather', st.weather);
    photo.style.filter = { clear: '', partly: 'saturate(.9)', cloudy: 'saturate(.55) brightness(.85)', rain: 'saturate(.45) brightness(.68) contrast(.95)', storm: 'saturate(.4) brightness(.55)', dust: 'sepia(.65) saturate(1.25) hue-rotate(-8deg) brightness(.9) contrast(.85)', fog: 'contrast(.65) brightness(1.08) saturate(.6)' }[st.weather] || '';
    shade.style.background = st.phase === 'day' && !Wt.gray
      ? 'linear-gradient(180deg,rgba(6,12,26,.55) 0%,rgba(6,12,26,.2) 35%,rgba(6,12,26,.35) 70%,rgba(6,12,26,.8) 100%)'
      : 'linear-gradient(180deg,rgba(4,8,18,.45) 0%,rgba(4,8,18,.15) 35%,rgba(4,8,18,.3) 70%,rgba(4,8,18,.8) 100%)';
    loadPhoto(true);
  }

  // ---------------------------------------------------------------- الصور الحقيقية
  // ١) صورك داخل التطبيق: bg/riyadh-night-rain.webp ← bg/riyadh-night.webp ← bg/riyadh.webp
  // ٢) صور حقيقية عشوائية من ويكيميديا كومنز (رخص حرة فقط، مع اسم المصوّر)
  // ٣) إذا ما فيه إنترنت: رسم المدينة
  var QUERIES = {
    riyadh: { day: ['Riyadh skyline', 'Kingdom Centre Riyadh', 'Al Faisaliah Tower', 'King Abdullah Financial District'],
              night: ['Riyadh at night', 'Riyadh night skyline', 'Kingdom Centre night'],
              sunset: ['Riyadh sunset', 'Riyadh skyline dusk'], dawn: ['Riyadh sunrise', 'Riyadh skyline dusk'] },
    jeddah: { day: ['Jeddah corniche', 'Jeddah skyline', 'King Fahd Fountain Jeddah', 'Al-Balad Jeddah'],
              night: ['Jeddah at night', 'Jeddah corniche night', 'King Fahd Fountain night'],
              sunset: ['Jeddah sunset', 'Jeddah corniche sunset'], dawn: ['Jeddah sunrise', 'Jeddah sunset'] }
  };
  var FREE = /^(cc0|public domain|pd|cc[ -]by(-sa)?[ -]?\d|cc by(-sa)? \d|attribution)/i;
  var BAD = /(map|logo|flag|diagram|chart|plan|coat of arms|seal|svg|stamp|banknote|poster)/i;
  var onlinePhotos = true, photoTimer = 0, PHOTO_EVERY = 20 * 60000, userPhotos = [], userIdx = -1, bgScene = 'city';

  // الخلفيات الثابتة: صور مختارة بالاسم من ويكيميديا كومنز (رخص حرة، مع اسم المصوّر)، تُعرض بالترتيب وتتبدل كل ٢٠ دقيقة
  var FIXED = {
    jeddah: [
      { f: "Hassan Anani Mosque, Jeddah Corniche.jpg", by: "Tahir mq", lic: "CC BY-SA 4.0" },
      { f: "Jeddah Corniche (6573472311).jpg", by: "Sammy Six", lic: "CC BY 2.0" },
      { f: "Jeddah Corniche 16.jpg", by: "Tahir mq", lic: "CC BY-SA 4.0" },
      { f: "Jeddah Corniche 22.jpg", by: "Tahir mq", lic: "CC BY-SA 4.0" },
      { f: "Jeddah Corniche 24.jpg", by: "Tahir mq", lic: "CC BY-SA 4.0" }
    ],
    alula: [
      { f: "Mada'in Saleh 2017.jpg", by: "Ahmad AlHasanat", lic: "CC BY-SA 4.0" },
      { f: "قصر الفريد.jpg", by: "Saudi Press Agency (SPA)", lic: "CC BY-SA 4.0" },
      { f: "AlUla Hot Air Balloon (2023).jpg", by: "Saudi Press Agency (SPA)", lic: "CC BY-SA 4.0" },
      { f: "AlUla; A Blend of History, Landscape, and Nature (2025)-2.jpg", by: "Saudi Press Agency (SPA)", lic: "CC BY-SA 4.0" },
      { f: "Landscape at Shaden Resort, al-Ula, Saudi Arabia.jpg", by: "Richard Mortel", lic: "CC BY 2.0" }
    ],
    abha: [
      { f: "رجال ألمع1.jpg", by: "Heritage Commission", lic: "CC BY-SA 4.0" },
      { f: "Rijal Almaa, Aseer, Saudi Arabia (2020).jpg", by: "Saudi Press Agency (SPA)", lic: "CC BY-SA 4.0" },
      { f: "Al Sowda Hill top 06.jpg", by: "Irshadpp", lic: "CC BY-SA 4.0" },
      { f: "Al Sowda Hill top 04.jpg", by: "Irshadpp", lic: "CC BY-SA 4.0" },
      { f: "رجال ألمع2.jpg", by: "Heritage Commission", lic: "CC BY-SA 4.0" }
    ],
    redsea: [
      { f: "Empty Coast in Farasan Island.jpg", by: "Abdalrahman Mohrat", lic: "CC BY 2.0" },
      { f: "Farasan Island 3.jpg", by: "Bandar Yuosef", lic: "CC BY 2.0" },
      { f: "Red Sea at Farasan Island, Jazan Region, Saudi Arabia.jpg", by: "Richard Mortel", lic: "CC BY 2.0" },
      { f: "Flamingos in Farasan Island, Saudi Arabia (2025).jpg", by: "Saudi Press Agency (SPA)", lic: "CC BY-SA 4.0" },
      { f: "Red Sea’s Northern Harrat Beach in Umluj, Saudi Arabia (2025).jpg", by: "Saudi Press Agency (SPA)", lic: "CC BY-SA 4.0" }
    ],
    empty: [
      { f: "Saudi Arabia Empty Quarter Nov. 2021 (68).jpg", by: "Richard Mortel", lic: "CC BY 2.0" },
      { f: "Saudi Arabia Empty Quarter Nov. 2021 (20).jpg", by: "Richard Mortel", lic: "CC BY 2.0" },
      { f: "Saudi Arabia Empty Quarter Nov. 2021 (44).jpg", by: "Richard Mortel", lic: "CC BY 2.0" },
      { f: "In the Empty Quarter east of Najran, Saudi Arabia (26).jpg", by: "Richard Mortel", lic: "CC BY 2.0" },
      { f: "In the Empty Quarter east of Najran, Saudi Arabia (13).jpg", by: "Richard Mortel", lic: "CC BY 2.0" }
    ],
    saudi: [
      { f: "Al hada hill way.JPG", by: "Sajith Erattupetta", lic: "CC BY 4.0" },
      { f: "Alqarah Mountain amd trees.jpg", by: "Ahmady4321", lic: "CC BY-SA 4.0" },
      { f: "Diriyah Gate (2021).jpg", by: "Saudi press Agency (SPA)", lic: "CC BY-SA 4.0" },
      { f: "Deraya.jpg", by: "Stourism", lic: "CC BY-SA 4.0" },
      { f: "Saudi Arabia (6374669841).jpg", by: "Sammy Six", lic: "CC BY 2.0" }
    ]
  };
  var FIXED_NAMES = { jeddah: 'جدة', alula: 'العُلا', abha: 'أبها وعسير', redsea: 'البحر الأحمر', empty: 'الربع الخالي', saudi: 'معالم السعودية' };
  // «معالم السعودية»: صورها + أول صورتين من كل خلفية ثانية
  function fixedList(id) {
    if (id !== 'saudi') return (FIXED[id] || []).map(function (p) { return { p: p, place: FIXED_NAMES[id] }; });
    var out = FIXED.saudi.map(function (p) { return { p: p, place: FIXED_NAMES.saudi }; });
    ['alula', 'abha', 'redsea', 'empty', 'jeddah'].forEach(function (k) { FIXED[k].slice(0, 2).forEach(function (p) { out.push({ p: p, place: FIXED_NAMES[k] }); }); });
    return out;
  }
  function fixedUrl(f) {
    return 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f.replace(/ /g, '_')) + '?width=' + (document.body.classList.contains('lite') || document.body.classList.contains('weak') ? 1280 : 1920);
  }
  // الترتيب محفوظ: كل مرة نعرض الصورة اللي بعدها
  function nextFixed(id) {
    var list = fixedList(id); if (!list.length) return null;
    var k = 'sastv_fix_' + id, i = 0;
    try { i = (parseInt(localStorage.getItem(k), 10) + 1) || 0; } catch (e) { }
    i = i % list.length;
    try { localStorage.setItem(k, String(i)); } catch (e) { }
    return list[i];
  }
  function showFixed(id) {
    var it = nextFixed(id); if (!it) return false;
    var src = fixedUrl(it.p.f); src = window.px ? px(src) : src;
    var im = new Image();
    im.onload = function () { photo.classList.remove('baked'); showPhoto(src, '📍 ' + it.place + ' • 📷 ' + it.p.by + ' • ' + it.p.lic + ' • Wikimedia Commons'); };
    im.src = src;
    return true;
  }

  // DOMParser ينتج مستند خامل: الصور والسكربتات اللي داخل نص ويكيميديا ما تشتغل
  function strip(html) { var t = ''; try { t = new DOMParser().parseFromString(String(html || ''), 'text/html').body.textContent || ''; } catch (e) { t = String(html || '').replace(/<[^>]*>/g, ''); } return t.replace(/\s+/g, ' ').trim().slice(0, 60); }
  function cacheGet(k) { try { var c = JSON.parse(localStorage.getItem('sastv_ph2_' + k) || 'null'); return c && Date.now() - c.at < 7 * 864e5 ? c.list : null; } catch (e) { return null; } }
  function cacheSet(k, list) { try { localStorage.setItem('sastv_ph2_' + k, JSON.stringify({ at: Date.now(), list: list })); } catch (e) { } }

  function searchCommons(q) {
    var url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=50' +
      '&gsrsearch=' + encodeURIComponent(q + ' filetype:bitmap') +
      '&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=' + (document.body.classList.contains('lite') || document.body.classList.contains('weak') ? 1280 : 1920) + '&iiextmetadatafilter=LicenseShortName|Artist|Categories';
    return fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      var out = [], pages = (j.query && j.query.pages) || {};
      Object.keys(pages).forEach(function (id) {
        var pg = pages[id], ii = pg.imageinfo && pg.imageinfo[0];
        if (!ii || ii.mime !== 'image/jpeg' || ii.width < 1600 || ii.width < ii.height * 1.3 || BAD.test(pg.title)) return;
        var md = ii.extmetadata || {}, lic = md.LicenseShortName ? md.LicenseShortName.value : '';
        if (!FREE.test(lic)) return;
        out.push({ src: ii.thumburl || ii.url, artist: strip(md.Artist && md.Artist.value) || 'Wikimedia Commons', lic: lic, page: ii.descriptionurl });
      });
      return out;
    });
  }
  function photoPool(city, phase) {
    var key = city + '_' + phase, cached = cacheGet(key);
    if (cached) return Promise.resolve(cached);
    var qs = QUERIES[city][phase];
    return Promise.all(qs.map(function (q) { return searchCommons(q).catch(function () { return []; }); })).then(function (lists) {
      var seen = {}, all = [];
      lists.forEach(function (l) { l.forEach(function (p) { if (!seen[p.src]) { seen[p.src] = 1; all.push(p); } }); });
      if (all.length) cacheSet(key, all);
      return all;
    });
  }
  function showPhoto(src, cr) {
    var im = new Image();
    src = window.px ? px(src) : src; // نفس الرابط للتحميل والعرض (عبر الوسيط في التلفزيونات القديمة)
    im.onload = function () {
      photo.style.backgroundImage = 'url("' + src + '")';
      root.classList.add('has-photo');
      credit.textContent = cr || '';
    };
    im.onerror = function () { if (!cr) return; photoTimer = Date.now() - PHOTO_EVERY + 60000; if (!root.classList.contains('has-photo')) useDrawing(); }; // نجرب صورة ثانية بعد دقيقة
    im.src = src;
  }
  function useDrawing() { photo.style.backgroundImage = ''; root.classList.remove('has-photo'); credit.textContent = ''; }

  function loadPhoto(force) {
    var key = bgScene === 'city' ? st.city + st.phase + st.weather : 'lm' + bgScene + st.phase;
    var due = force || st.photoKey !== key || (onlinePhotos && Date.now() - photoTimer > PHOTO_EVERY);
    if (!due) return;
    st.photoKey = key; photoTimer = Date.now();
    // صور المستخدم المرفوعة من الجوال لها الأولوية، تتبدل كل ٢٠ دقيقة ويُطبق عليها لون الطقس
    if (userPhotos.length) {
      userIdx = (userIdx + 1) % userPhotos.length;
      photo.classList.remove('baked');
      showPhoto(userPhotos[userIdx], '');
      return;
    }
    // الخلفيات الجاهزة: صور ثابتة بالترتيب
    if (bgScene !== 'city' && FIXED[bgScene]) { if (!onlinePhotos || !showFixed(bgScene)) useDrawing(); return; }
    // صور الطقس (غبار، مطر) تُستخدم في الفجر والنهار والغروب، والعاصفة تستخدم صورة المطر
    var ws = st.weather === 'storm' ? ['storm', 'rain'] : [st.weather], list = [];
    ws.forEach(function (w) {
      if (w === 'clear' || w === 'partly') return;
      list.push({ src: 'bg/' + st.city + '-' + st.phase + '-' + w + '.webp', baked: true });
      if (st.phase !== 'night') list.push({ src: 'bg/' + st.city + '-day-' + w + '.webp', baked: true });
    });
    list.push({ src: 'bg/' + st.city + '-' + st.phase + '.webp' }, { src: 'bg/' + st.city + '.webp' });
    (function tryLocal() {
      var item = list.shift();
      if (!item) return online();
      var src = item.src, im = new Image();
      im.onload = function () { if (st.photoKey === key) { photo.classList.toggle('baked', !!item.baked); showPhoto(src, ''); } };
      im.onerror = tryLocal;
      im.src = window.px ? px(src) : src;
    })();
    function online() {
      if (!onlinePhotos) return useDrawing();
      // جدة: صور ثابتة مختارة بدل البحث العشوائي
      if (st.city === 'jeddah' && showFixed('jeddah')) return;
      photoPool(st.city, st.phase).then(function (pool) {
        if (st.photoKey !== key) return;
        if (!pool.length) return useDrawing();
        var p = pool[Math.floor(Math.random() * pool.length)];
        photo.classList.remove('baked');
        showPhoto(p.src, '📷 ' + p.artist + ' • ' + p.lic + ' • Wikimedia Commons');
      }).catch(useDrawing);
    }
  }

  function placeSun(now, t) {
    var isNight = st.phase === 'night';
    var from, to;
    if (!t) { sun.style.display = 'none'; return; }
    if (!isNight) { from = t.sunrise.getTime() - 20 * 60000; to = t.maghrib.getTime() + 10 * 60000; }
    else {
      from = t.maghrib.getTime(); to = t.fajr.getTime() + 24 * 3600000;
      if (now.getTime() < t.fajr.getTime()) from -= 24 * 3600000, to -= 24 * 3600000;
    }
    var f = Math.max(0, Math.min(1, (now.getTime() - from) / (to - from)));
    var x = 90 - f * 80, y = 62 - Math.sin(f * Math.PI) * 52; // الشرق يمين الشاشة
    sun.style.display = WEATHER[st.weather].gray > .45 || root.classList.contains('has-photo') ? 'none' : 'block';
    sun.className = 'sc-sun ' + (isNight ? 'moon' : st.phase);
    sun.style.left = x + '%'; sun.style.top = y + '%';
  }

  // ---------------------------------------------------------------- الحركة
  var drawnStatic = false;
  function frame(ts) {
    raf = requestAnimationFrame(frame);
    if (paused) return;
    if (!st.animate) { if (drawnStatic) return; drawnStatic = true; }
    else if (ts - lastFrame < 40) return; // حوالي ٢٥ إطار بالثانية
    lastFrame = ts;
    var Wt = WEATHER[st.weather], b = cvBack.getContext('2d'), f = cvFront.getContext('2d'), w = W / 2, h = H / 2, t = ts / 1000;
    b.clearRect(0, 0, w, h); f.clearRect(0, 0, w, h);
    if (st.phase === 'night' && Wt.gray < .5 && !Wt.dust && !Wt.fog) {
      particles.stars.forEach(function (s) { b.globalAlpha = .3 + .7 * Math.abs(Math.sin(t * .8 + s.p)); b.fillStyle = '#fff4d6'; b.fillRect(s.x, s.y, s.s, s.s); });
      b.globalAlpha = 1;
    }
    var nc = Wt.clouds;
    if (nc) {
      var dark = st.phase === 'day' ? (Wt.gray > .5 ? '150,160,175' : '255,255,255') : (st.phase === 'night' ? '40,48,66' : '120,90,110');
      for (var i = 0; i < nc && i < particles.clouds.length; i++) {
        var c = particles.clouds[i]; c.x += c.v * (Wt.rain ? 2.2 : 1); if (c.x - c.w > w) c.x = -c.w;
        var g = b.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.w);
        g.addColorStop(0, 'rgba(' + dark + ',' + (Wt.gray > .5 ? .55 : .4) + ')'); g.addColorStop(1, 'rgba(' + dark + ',0)');
        b.fillStyle = g; b.beginPath(); b.ellipse(c.x, c.y, c.w, c.w * .32, 0, 0, 6.283); b.fill();
      }
    }
    if (Wt.rain) {
      f.strokeStyle = st.phase === 'day' ? 'rgba(220,230,245,.45)' : 'rgba(170,190,220,.4)'; f.lineWidth = 1; f.beginPath();
      var n = Math.round(160 * Wt.rain);
      for (var k = 0; k < n && k < particles.drops.length; k++) {
        var d = particles.drops[k]; d.y += d.v; d.x -= d.v * .18; if (d.y > h) { d.y = -10; d.x = Math.random() * (w + 60); }
        f.moveTo(d.x, d.y); f.lineTo(d.x + 2.5, d.y - 12);
      }
      f.stroke();
    }
    if (Wt.lightning && ts > lightningT) {
      lightningT = ts + 5000 + Math.random() * 9000;
      root.classList.add('flash'); setTimeout(function () { root.classList.remove('flash'); }, 180);
    }
    if (Wt.dust) {
      f.fillStyle = st.phase === 'night' ? 'rgba(150,110,60,.5)' : 'rgba(210,160,90,.55)';
      particles.dust.forEach(function (p) { p.x -= p.v; p.y += Math.sin(t + p.x * .02) * .3; if (p.x < -4) { p.x = w + 4; p.y = Math.random() * h; } f.fillRect(p.x, p.y, p.s, p.s); });
    }
  }

  // ---------------------------------------------------------------- الطقس (Open-Meteo مجاني وبدون مفتاح)
  function codeToWeather(code) {
    if (code === 0) return 'clear';
    if (code === 1 || code === 2) return 'partly';
    if (code === 3) return 'cloudy';
    if (code === 45 || code === 48) return 'fog';
    if (code >= 95) return 'storm';
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
    if (code >= 71 && code <= 77) return 'cloudy';
    return 'clear';
  }
  function fetchWeather(c) {
    lastFetch = Date.now();
    var q = '?latitude=' + c.lat + '&longitude=' + c.lng;
    var wx = fetch('https://api.open-meteo.com/v1/forecast' + q + '&current=temperature_2m,weather_code,is_day&timezone=auto').then(function (r) { return r.json(); });
    var aq = fetch('https://air-quality-api.open-meteo.com/v1/air-quality' + q + '&current=dust').then(function (r) { return r.json(); }).catch(function () { return null; });
    Promise.all([wx, aq]).then(function (res) {
      var cur = res[0] && res[0].current;
      // رد فاضي أو خطأ من خدمة الطقس: نخلي آخر حالة معروفة ونعيد المحاولة بعد دقيقتين
      if (!cur || typeof cur.weather_code !== 'number' || !isFinite(cur.temperature_2m)) throw new Error('bad weather');
      var w = codeToWeather(cur.weather_code);
      var dust = res[1] && res[1].current ? res[1].current.dust : 0;
      if (dust > 180 && (w === 'clear' || w === 'partly')) w = 'dust';
      st.real = { weather: w, temp: Math.round(cur.temperature_2m), at: Date.now(), cityId: c.id };
      try { localStorage.setItem('sastv_weather', JSON.stringify(st.real)); } catch (e) { }
      apply();
    }).catch(function () { lastFetch = Date.now() - 13 * 60000; }); // إعادة المحاولة بعد دقيقتين
  }

  var lastNow = new Date(), lastTimes = null, lastOpts = {};
  function apply() {
    var w = st.preview || (st.real && st.real.cityId === lastOpts.weatherCity ? st.real.weather : 'clear');
    var phase = st.previewPhase || phaseFor(lastNow, lastTimes);
    var changed = w !== st.weather || phase !== st.phase;
    st.weather = w; st.phase = phase;
    if (changed) { paint(); drawnStatic = false; }
    placeSun(lastNow, lastTimes);
    if (chip) {
      var Wt = WEATHER[w], icon = Wt.icon[phase === 'night' ? 'night' : 'day'];
      var temp = st.real && st.real.cityId === lastOpts.weatherCity && st.real.temp != null && !st.preview ? ' ' + st.real.temp + '°' : '';
      chip.textContent = icon + temp + ' ' + Wt.ar;
    }
    try {
      var W2 = WEATHER[w], realT = st.real && st.real.cityId === lastOpts.weatherCity && !st.preview ? st.real.temp : null;
      window.dispatchEvent(new CustomEvent('sas-weather', { detail: { w: w, ar: W2.ar, icon: W2.icon[phase === 'night' ? 'night' : 'day'], temp: realT, phase: phase } }));
    } catch (e) { }
  }

  window.Scene = {
    WEATHER: WEATHER, PHASE: PHASE,
    setUserPhotos: function (list) {
      var changed = JSON.stringify(list || []) !== JSON.stringify(userPhotos);
      userPhotos = (list || []).slice(); if (!changed) return;
      userIdx = userPhotos.length - 2; st.photoKey = '';
      if (st.phase) loadPhoto(true);
      else if (!userPhotos.length) useDrawing();
    },
    init: function (chipEl) {
      build(); chip = chipEl;
      try { st.real = JSON.parse(localStorage.getItem('sastv_weather') || 'null'); } catch (e) { }
      raf = requestAnimationFrame(frame);
    },
    /** opts: { now, times, bgCity:'riyadh'|'jeddah', weatherCity:{id,lat,lng}, animate } */
    update: function (opts) {
      lastNow = opts.now; lastTimes = opts.times; lastOpts = { weatherCity: opts.weatherCity.id };
      setCity(opts.bgCity);
      if (onlinePhotos !== (opts.photos !== false)) { onlinePhotos = opts.photos !== false; st.photoKey = ''; }
      if ((opts.scene || 'city') !== bgScene) { bgScene = opts.scene || 'city'; st.photoKey = ''; }
      if (st.animate !== opts.animate) { st.animate = opts.animate; drawnStatic = false; }
      var stale = !st.real || st.real.cityId !== opts.weatherCity.id || Date.now() - st.real.at > 15 * 60000;
      if (stale && Date.now() - lastFetch > 15 * 60000) fetchWeather(opts.weatherCity);
      if (opts.forceFetch) { st.real = null; lastFetch = 0; st.phase = ''; }
      apply();
      if (st.phase) loadPhoto(false);
    },
    nextPhoto: function () { loadPhoto(true); },
    FIXED_NAMES: FIXED_NAMES,
    preview: function (weather, phase) { st.preview = weather || null; st.previewPhase = phase || null; st.phase = ''; apply(); },
    previewing: function () { return !!(st.preview || st.previewPhase); },
    pause: function (p) { paused = !!p; drawnStatic = false; },
    resetCache: function () { st.real = null; lastFetch = 0; }
  };
})();
