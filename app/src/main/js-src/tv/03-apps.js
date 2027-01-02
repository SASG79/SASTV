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

