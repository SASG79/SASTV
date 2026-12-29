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
    api('/api/diag/clean', {}).then(function (r) { toast('🧹 تنظّفت الذاكرة المؤقتة' + (r && r.freedMb ? ' (' + r.freedMb + ' ميقا)' : '')); })
      .catch(function () { toast('🧹 تنظّفت ذاكرة الواجهة'); });
    setTimeout(runDiag, 1500);
  }
  function setupDiag() {
    var b1 = $('diagRun'), b2 = $('diagClean'), b3 = $('diagSend');
    if (b1 && !b1._act) {
      b1._act = runDiag; b2._act = diagClean; b3._act = function () { go('contact'); };
    }
  }
  hooks.diag = { enter: function () { setupDiag(); if (!diagLast || Date.now() - diagLast.at > 30000) runDiag(); else renderDiag(); } };
