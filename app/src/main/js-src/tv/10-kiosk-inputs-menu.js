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

