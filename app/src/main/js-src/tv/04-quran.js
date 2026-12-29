  // ================================================================ القرآن
  var reciters = D.reciters.slice(), recitersLoaded = false, playing = null;
  var audio = $('audio');
  function loadReciters() {
    if (recitersLoaded) return; recitersLoaded = true;
    fetch('https://mp3quran.net/api/v3/reciters?language=ar&rewaya=1').then(function (r) { return r.json(); }).then(function (j) {
      var seen = {}; reciters.forEach(function (r) { seen[r.server] = 1; });
      (j.reciters || []).forEach(function (r) {
        (r.moshaf || []).some(function (m) {
          if (m.surah_total === 114 && !seen[m.server]) { seen[m.server] = 1; reciters.push({ id: 'm' + r.id + '_' + m.id, name: r.name, server: m.server }); return true; }
          return false;
        });
      });
      if (current === 'quran') renderReciters();
    }).catch(function () { recitersLoaded = false; });
  }
  function renderReciters() {
    var box = $('reciters'); box.innerHTML = '';
    reciters.forEach(function (r) {
      var parts = r.name.replace(/^(الشيخ|محمد)\s+/, '').split(' ');
      var it = el('div', 'it f' + (r.server === S.reciterServer ? ' sel' : ''), '<span class="av">' + esc(parts[0].charAt(0)) + '</span><span class="nm">' + esc(r.name) + '</span>');
      it._act = function () {
        S.reciter = r.id; S.reciterName = r.name; S.reciterServer = r.server; save();
        [].forEach.call(box.children, function (c) { c.classList.remove('sel'); }); it.classList.add('sel');
        $('reciterName').textContent = 'القارئ: ' + r.name;
        toast('القارئ: ' + r.name);
      };
      if (r.server === S.reciterServer) it.setAttribute('data-first', '1');
      box.appendChild(it);
    });
  }
  function renderSurahs() {
    var box = $('surahs'); box.innerHTML = '';
    D.surahs.forEach(function (name, i) {
      var med = D.medinan.indexOf(i + 1) >= 0;
      var s = el('div', 'surah f' + (playing === i + 1 ? ' playing' : ''),
        '<i data-n="' + (i + 1) + '"></i><span class="sn"><b>' + name + '</b><small>' + (med ? 'مدنية' : 'مكية') + ' • ' + D.ayat[i] + ' آية</small></span><span class="eq"><em></em><em></em><em></em></span>');
      s._act = function () { playSurah(i + 1); };
      box.appendChild(s);
    });
  }
  function playSurah(n) {
    playing = n; playingRadio = null;
    audio.src = S.reciterServer + pad(n, 3) + '.mp3';
    var p = audio.play(); if (p && p.catch) p.catch(function () { toast('تعذر التشغيل — تأكد من الاتصال بالإنترنت'); });
    $('player').classList.add('show');
    $('plTitle').textContent = 'سورة ' + D.surahs[n - 1];
    $('plSub').textContent = S.reciterName;
    [].forEach.call($('surahs').children, function (c, i) { c.classList.toggle('playing', i + 1 === n); });
    updatePlayer();
  }
  function playNext(dir) { if (!playing) return; var n = playing + dir; if (n < 1 || n > 114) return; playSurah(n); }
  function togglePlay() { if (!audio.src) return; if (audio.paused) { var p = audio.play(); if (p && p.catch) p.catch(function () { toast('تعذر التشغيل — تأكد من الاتصال بالإنترنت'); }); } else audio.pause(); updatePlayer(); }
  function updatePlayer() {
    document.body.classList.toggle('has-player', $('player').classList.contains('show'));
    if (window.SASDATA && $('subQuran')) setTimeout(updateTileSubs, 0); $('plToggle').textContent = audio.paused ? '▶' : '⏸'; $('skPlay').textContent = (audio.paused ? '▶' : '⏸') + ' تلاوة هادئة'; }
  audio.addEventListener('timeupdate', function () { if (audio.duration && isFinite(audio.duration)) $('plBar').style.width = (audio.currentTime / audio.duration * 100) + '%'; });
  audio.addEventListener('ended', function () { playNext(1); });
  $('adhanAudio').addEventListener('ended', function () { adhanVolume(false); });
  audio.addEventListener('play', updatePlayer); audio.addEventListener('pause', updatePlayer);
  $('plToggle')._act = togglePlay;
  $('plNext')._act = function () { playNext(1); };
  $('plPrev')._act = function () { playNext(-1); };
  $('plStop')._act = function () { audio.pause(); audio.removeAttribute('src'); playing = null; playingRadio = null; if (current === 'quran' && quranTab === 'radios') renderRadios(); $('player').classList.remove('show'); document.body.classList.remove('has-player'); updateTileSubs(); setFocus(focusables()[0]); };

  // الإذاعات المباشرة: القائمة الكاملة من mp3quran.net، وقائمة احتياطية بدون إنترنت للقائمة
  // الإذاعة الرئيسية: إذاعة القرآن الكريم من السعودية (هيئة الإذاعة والتلفزيون)، واحتياطها إذاعة مكة المكرمة
  var MAIN_RADIO = { name: 'إذاعة القرآن الكريم (السعودية)', url: 'https://stream.radiojar.com/0tpy1h0kxtzuv', backup: 'https://stream.radiojar.com/4wqre23fytzuv' };
  var radios = [
    MAIN_RADIO,
    { name: 'إذاعة القرآن الكريم (مكة المكرمة)', url: 'https://stream.radiojar.com/4wqre23fytzuv' },
    { name: 'إذاعة ماهر المعيقلي', url: 'https://qurango.net/radio/maher' },
    { name: 'إذاعة عبدالرحمن السديس', url: 'https://qurango.net/radio/abdulrahman_alsudaes' },
    { name: 'إذاعة سعود الشريم', url: 'https://backup.qurango.net/radio/saud_alshuraim' },
    { name: 'إذاعة مشاري العفاسي', url: 'https://backup.qurango.net/radio/mishary_alafasi' },
    { name: 'إذاعة ياسر الدوسري', url: 'https://backup.qurango.net/radio/yasser_aldosari' },
    { name: 'إذاعة أحمد العجمي', url: 'https://backup.qurango.net/radio/ahmad_alajmy' }
  ], radiosLoaded = false, playingRadio = null, quranTab = 'surahs';
  function loadRadios() {
    if (radiosLoaded) return; radiosLoaded = true;
    fetch('https://mp3quran.net/api/v3/radios?language=ar').then(function (r) { return r.json(); }).then(function (j) {
      var seen = {}; radios.forEach(function (r) { seen[r.url.replace(/^https?:\/\/(backup\.)?/, '')] = 1; });
      (j.radios || []).forEach(function (r) {
        var key = String(r.url || '').replace(/^https?:\/\/(backup\.)?/, '');
        if (r.url && !seen[key]) { seen[key] = 1; radios.push({ name: String(r.name), url: String(r.url) }); }
      });
      if (current === 'quran' && quranTab === 'radios') renderRadios();
    }).catch(function () { radiosLoaded = false; });
  }
  function renderRadios() {
    var box = $('radios'), fi = focused && focused.classList.contains('radio') ? [].indexOf.call(box.children, focused) : -1;
    box.innerHTML = '';
    radios.forEach(function (r) {
      var on = playingRadio && playingRadio.url === r.url;
      var e = el('div', 'radio f' + (on ? ' playing' : ''), '<span class="rv">' + icon(on ? 'speaker' : 'quran') + '</span><span class="rn"><b>' + esc(r.name) + '</b><small>' + (on ? '● على الهواء الحين' : 'بث مباشر على مدار الساعة') + '</small></span>');
      e._act = function () { playRadio(r); };
      box.appendChild(e);
    });
    if (fi >= 0 && box.children[fi]) setFocus(box.children[fi]);
  }
  function playRadio(r, quiet) {
    playing = null; playingRadio = r; radioRetry = 0;
    audio.src = window.px ? px(r.url) : r.url;
    var p = audio.play(); if (p && p.catch) p.catch(function () { if (!r.backup) toast('تعذر تشغيل الإذاعة، تأكد من الاتصال بالإنترنت'); });
    // من زر الواجهة: تشغيل هادئ بدون شريط التشغيل، والزر نفسه يتقلب تشغيل/إيقاف
    if (quiet) $('player').classList.remove('show'); else $('player').classList.add('show');
    $('plTitle').textContent = r.name;
    $('plSub').textContent = '● بث مباشر';
    $('plBar').style.width = '100%';
    [].forEach.call($('surahs').children, function (c) { c.classList.remove('playing'); });
    if (current === 'quran') renderRadios();
    updatePlayer();
  }
  // لو انقطع بث الإذاعة الرئيسية نجرب الرابط الاحتياطي مرة وحدة
  var radioRetry = 0;
  audio.addEventListener('error', function () {
    if (playingRadio && playingRadio.backup && radioRetry === 0) {
      radioRetry = 1; audio.src = window.px ? px(playingRadio.backup) : playingRadio.backup;
      var p = audio.play(); if (p && p.catch) p.catch(function () { toast('تعذر تشغيل الإذاعة، تأكد من الاتصال بالإنترنت'); });
    }
  });
  function updateHeroPlay() {
    var b = $('heroPlay'); if (!b) return;
    var on = playingRadio === MAIN_RADIO && !audio.paused;
    b.textContent = on ? '■ إيقاف الإذاعة' : '▶ إذاعة القرآن الكريم';
    b.classList.toggle('on', on);
    var r = $('brandRadio'); if (r) { r.textContent = on ? '■ إيقاف الإذاعة' : '▶ إذاعة القرآن'; r.classList.toggle('on', on); }
  }
  $('heroPlay')._act = function () {
    if (playingRadio === MAIN_RADIO && !audio.paused) { $('plStop')._act(); }
    else playRadio(MAIN_RADIO, true);
    setTimeout(updateHeroPlay, 300);
  };
  // زر الإذاعة جنب الشعار (شكل أبل)
  $('brandRadio')._act = function () { $('heroPlay')._act(); };
  audio.addEventListener('play', function () { updateHeroPlay(); });
  audio.addEventListener('pause', function () { updateHeroPlay(); });
  function setQuranTab(t) {
    quranTab = t;
    $('tabSurahs').classList.toggle('on', t === 'surahs'); $('tabRadios').classList.toggle('on', t === 'radios');
    $('quranSurahs').hidden = t !== 'surahs'; $('radios').hidden = t !== 'radios';
    if (t === 'radios') { renderRadios(); loadRadios(); }
  }
  $('tabSurahs')._act = function () { setQuranTab('surahs'); };
  $('tabRadios')._act = function () { setQuranTab('radios'); setFocus($('radios').querySelector('.radio')); };
  hooks.quran = {
    enter: function () { $('reciterName').textContent = 'القارئ: ' + S.reciterName; renderReciters(); renderSurahs(); loadReciters(); setQuranTab(quranTab); }
  };

