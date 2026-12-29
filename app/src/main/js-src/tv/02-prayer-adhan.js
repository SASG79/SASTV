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
      if (hp.day >= 13 && hp.day <= 15) tag = '  •  الأيام البيض 🤍';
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

