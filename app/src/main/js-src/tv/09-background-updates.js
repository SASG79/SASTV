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

