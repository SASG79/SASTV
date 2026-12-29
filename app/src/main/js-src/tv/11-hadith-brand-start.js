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
