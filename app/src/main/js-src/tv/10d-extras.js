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
