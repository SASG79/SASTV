  // ================================================================ رسائل قصيرة
  var toastT;
  function toast(msg, ms) { var t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, ms || 3000); }

  // ================================================================ الخادم المحلي (التحكم من الجوال)
  var net = { ok: false, ip: '', url: '' };
  var players = {}; // pid -> {name, score}
  function api(path, body) {
    var opt = body !== undefined ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
    return fetch(path, opt).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  // ربط الجوالات: الرمز داخل رمز QR، فالمسح يربط الجوال مباشرة
  function phoneLink(tab) { return net.url + '#' + (tab ? tab + '&' : '') + (net.code ? 'c=' + net.code : ''); }
  function showPhoneLink() {
    var codeTxt = net.code ? ' • رمز الربط ' + net.code : '';
    // الصفحة الأولى: الرمز مخفي إلا إذا اخترت إظهاره (يطلع دائماً في شاشة الألعاب والإعدادات)
    $('phoneUrl').textContent = net.url + (S.showCode ? codeTxt : '');
    $('urlGames').textContent = net.url + codeTxt;
    renderQR($('qrGames'), phoneLink());
  }
  function loadPairCode() {
    return api('/api/pair/code').then(function (p) { net.code = p.code; net.paired = p.count; showPhoneLink(); if (current === 'settings') renderSettings(); }).catch(function () { });
  }
  var resetAsk = 0;
  function resetPairing() {
    if (Date.now() - resetAsk > 5000) { resetAsk = Date.now(); toast('اضغط مرة ثانية خلال ٥ ثوانٍ لفك ربط كل الجوالات', 5000); return; }
    resetAsk = 0;
    api('/api/pair/reset', {}).then(function () { toast('✓ انفك ربط كل الجوالات، وطلع رمز ربط جديد'); loadPairCode(); }).catch(function () { });
  }
  function initNet() {
    if (location.protocol.indexOf('http') !== 0) { $('phoneUrl').textContent = 'يعمل داخل التلفزيون'; return; }
    api('/api/info').then(function (info) {
      devInfo = info;
      net.ok = true; net.ip = info.ip || location.hostname;
      net.url = 'http://' + net.ip + ':' + (info.port || 8080) + '/p';
      showPhoneLink();
      loadPairCode();
      pollLoop();
      publish();
      loadMedia();
      checkSetup(); loadKiosk();
      pushBackupSoon();
      pushPrefsSoon();
      pushSchedule();
      checkOverlay(); checkHome(); loadInputs();
      setInterval(pushSchedule, 6 * 3600000);
    }).catch(function () { $('phoneUrl').textContent = 'غير متاح'; });
  }
  // تواصل مع المطور: رمز QR يفتح إيميل جاهز فيه الإصدار ونوع الجهاز
  var devInfo = {}, DEV_MAIL = 'info@sasa.sa';
  function renderContact() {
    var dev = devInfo.device || 'غير معروف', andr = devInfo.android || '?';
    // نخلي النص قصير وبالإنجليزي عشان رمز QR يكون أوضح وأسهل في التصوير من بعيد
    var subject = 'SASTV ' + VERSION;
    var body = '\n\n---\nSASTV ' + VERSION + ' | ' + (devInfo.device || '?') + ' | Android ' + andr + ' | ' + S.ui +
      (diagCodes ? '\nDiag: ' + diagCodes : '') + (devInfo.crashes ? '\nCrash x' + devInfo.crashes + ': ' + String(devInfo.lastCrash || '').slice(0, 160) : '');
    renderQR($('contactQr'), 'mailto:' + DEV_MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body));
    $('contactInfo').textContent = 'الإصدار ' + VERSION + ' • ' + dev + ' • أندرويد ' + andr;
  }
  function renderQR(box, text) {
    try { var qr = qrcode(0, 'M'); qr.addData(text); qr.make(); box.innerHTML = qr.createImgTag(6, 2); } catch (e) { box.textContent = ''; }
  }
  var polling = false;
  // سرعة السؤال عن أوامر الجوال تتغير: سريع (ربع ثانية) لما فيه جوال يستخدم الريموت أو لعبة،
  // ومتوسط لما الجوالات هادية، وبطيء لما SASTV بالخلفية. يخفف المعالج والكهرباء على الأجهزة الضعيفة
  var lastPhoneEvent = 0;
  function pollEvents(done) {
    if (polling) { if (done) done(); return; }
    polling = true;
    api('/api/events').then(function (list) {
      polling = false;
      if (list.length) lastPhoneEvent = Date.now();
      list.forEach(function (raw) { try { onEvent(JSON.parse(raw)); } catch (e) { } });
      if (done) done();
    }).catch(function () { polling = false; if (done) done(); });
  }
  function pollLoop() {
    pollEvents(function () {
      var active = Date.now() - lastPhoneEvent < 120000 || GAME_SCREENS.indexOf(current) >= 0;
      setTimeout(pollLoop, inBackground ? 1500 : active ? 250 : 700);
    });
  }
  function onEvent(ev) {
    if (!ev || !ev.type) return;
    // معرّف اللاعب يجي من الجوال: حروف وأرقام بس، وبدون أسماء خاصة بجافاسكربت (__proto__ وغيره)
    var pid = String(ev.pid || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
    if (pid === '__proto__' || pid === 'constructor' || pid === 'prototype') return;
    if (ev.type === 'join') {
      var name = String(ev.name || 'لاعب').slice(0, 16);
      var isNew = !players[pid];
      players[pid] = players[pid] || { name: name, score: 0 };
      players[pid].name = name;
      if (isNew) toast('📱 انضم ' + name);
      if (hooks[current] && hooks[current].players) hooks[current].players();
      publish();
    } else if (ev.type === 'msg' && ev.text) {
      showPhoneMessage(String(ev.from || ''), String(ev.text).slice(0, 200));
    } else if (ev.type === 'draw' && ev.d) {
      drawSegments(ev.d);
    } else if (ev.type === 'drawClear') {
      clearDrawing();
    } else if (ev.type === 'restore' && ev.data && typeof ev.data === 'object') {
      if (!kioskPin(ev.pin)) { if (Date.now() >= pinBlockUntil) toast('🔒 الجهاز مقفل: الاسترجاع يحتاج الرمز'); } else restoreSettings(ev.data, true);
    } else if (ev.type === 'pin' && ev.pkg) {
      var on = togglePin(String(ev.pkg)); toast(on ? '📌 انثبّت في الصفحة الأولى' : 'انشال التثبيت');
    } else if (ev.type === 'paired') {
      toast('📱 انربط جوال جديد بالتلفزيون'); loadPairCode();
    } else if (ev.type === 'media') {
      loadMedia(true);
    } else if (ev.type === 'setCity' && ev.city && !kioskPin(ev.pin)) {
      toast('🔒 الجهاز مقفل: تغيير المدينة يحتاج الرمز');
    } else if (ev.type === 'setCity' && ev.city) {
      setCustomCity(ev.city);
    } else if (ev.type === 'set' && typeof ev.key === 'string') {
      remoteSet(ev.key, ev.value, typeof ev.pin === 'string' ? ev.pin : '');
    } else if (ev.type === 'open' && typeof ev.screen === 'string') {
      if (['home', 'quran', 'adhkar', 'games', 'settings', 'apps', 'sakina', 'about', 'contact', 'diag', 'matches', 'inputs', 'imsak', 'mtpick'].indexOf(ev.screen) >= 0) go(ev.screen);
    } else if (ev.type === 'testAdhan') {
      triggerAdhan(D.prayers[ev.fajr ? 0 : 2], new Date());
    } else if (ev.type === 'stopAudio') {
      try { $('plStop')._act(); } catch (e) { }
      try { var aa = $('adhanAudio'); aa.pause(); } catch (e) { }
      if (current === 'adhan') closeAdhan();
    } else if (ev.type === 'key') {
      handleKey(String(ev.key));
    } else if (ev.type === 'answer' && hooks.quiz.answer) {
      hooks.quiz.answer(pid, ev);
    }
  }
  var pubT = null, extraState = null;
  function publish() {
    if (!net.ok) return;
    clearTimeout(pubT);
    pubT = setTimeout(function () {
      var st = { screen: current, v: Date.now(), players: Object.keys(players).map(function (k) { return { pid: k, name: players[k].name, score: players[k].score }; }) };
      if (current === 'quiz' && extraState) st.quiz = extraState();
      api('/api/state', st).catch(function () { });
    }, 60);
  }

