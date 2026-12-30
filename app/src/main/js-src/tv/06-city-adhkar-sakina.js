  // ================================================================ البحث عن مدينة (Open-Meteo)
  var cityResults = [];
  function searchCity(q, cb) {
    q = String(q || '').trim();
    if (q.length < 2) { cb(null, 'اكتب حرفين على الأقل'); return; }
    fetch('https://geocoding-api.open-meteo.com/v1/search?count=10&language=ar&format=json&name=' + encodeURIComponent(q))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var list = (j.results || []).map(function (x) {
          return { name: x.name, country: x.country || '', admin: x.admin1 || '', lat: x.latitude, lng: x.longitude, tzName: x.timezone || '' };
        });
        cb(list, list.length ? '' : 'ما لقينا مدينة بهالاسم، جرّب تكتبها بالإنجليزي');
      })
      .catch(function () { cb(null, 'تعذر البحث، تأكد من الاتصال بالإنترنت'); });
  }
  function runCitySearch() {
    var box = $('cityResults');
    box.innerHTML = '<div class="city-msg">جاري البحث…</div>';
    searchCity($('cityQ').value, function (list, msg) {
      box.innerHTML = '';
      if (msg) box.appendChild(el('div', 'city-msg', esc(msg)));
      cityResults = list || [];
      cityResults.forEach(function (c) {
        var r = el('div', 'city-res f', '<b>' + esc(c.name) + '</b><small>' + esc([c.admin, c.country].filter(Boolean).join('، ')) + '</small>');
        r._act = function () { if (setCustomCity(c)) back(); };
        box.appendChild(r);
      });
      if (cityResults.length) setFocus(box.querySelector('.city-res'));
    });
  }
  $('cityGo')._act = runCitySearch;
  $('cityQ')._act = function (e) { e.focus(); };
  hooks.citysearch = { enter: function () { $('cityResults').innerHTML = '<div class="city-msg">أوقات الصلاة تنضبط تلقائياً حسب موقع المدينة وتوقيتها</div>'; } };

  // ================================================================ الأذكار
  var dk = null;
  hooks.adhkar = {
    enter: function () {
      var box = $('cats'); box.innerHTML = '';
      D.adhkar.forEach(function (c) {
        var ICON = { morning: 'sunrise', evening: 'moon', salah: 'mosque', sleep: 'bed', tasbih: 'beads' };
        var now = adhkarNow();
        var e = el('div', 'cat f' + (c.id === now ? ' now' : ''), (c.id === now ? '<span class="badge">مناسب الآن</span>' : '') + '<span class="ic">' + icon(ICON[c.id]) + '</span><b>' + c.name + '</b><small>' + (c.free ? 'عدّاد حر' : c.items.length + ' ذكر') + '</small>');
        if (c.id === now) e.setAttribute('data-first', '1');
        e._act = function () { dk = { cat: c, i: 0, n: 0 }; go('dhikr'); };
        box.appendChild(e);
      });
    }
  };
  function renderDhikr() {
    var item = dk.cat.items[dk.i];
    $('dhikrTitle').textContent = dk.cat.name;
    $('dhikrPos').textContent = (dk.i + 1) + ' / ' + dk.cat.items.length;
    var t = $('dhikrText');
    t.className = 'dhikr-text f focus' + (item.text.length > 220 ? ' long' : '');
    t.innerHTML = esc(item.text) + (item.note ? '<div class="dhikr-note">' + esc(item.note) + '</div>' : '');
    $('cnum').textContent = dk.n;
    $('cof').textContent = 'من ' + item.count;
    var ratio = Math.min(1, dk.n / item.count);
    $('ring').style.strokeDashoffset = String(295.3 * (1 - ratio));
    $('counter').classList.toggle('done', dk.n >= item.count);
  }
  hooks.dhikr = {
    enter: function () { renderDhikr(); },
    key: function (k) {
      var items = dk.cat.items;
      if (k === 'left' || k === 'right') {
        var ni = dk.i + (k === 'left' ? 1 : -1);  // واجهة عربية: اليسار = التالي
        if (ni >= 0 && ni < items.length) { dk.i = ni; dk.n = 0; renderDhikr(); }
        return true;
      }
      if (k === 'ok') {
        var item = items[dk.i];
        if (dk.n >= item.count && !dk.cat.free) return true;
        dk.n++;
        renderDhikr();
        var c = $('counter'); c.classList.remove('pulse'); void c.offsetWidth; c.classList.add('pulse');
        if (dk.n === item.count && !dk.cat.free) {
          setTimeout(function () {
            if (current !== 'dhikr') return;
            if (dk.i < items.length - 1) { dk.i++; dk.n = 0; renderDhikr(); }
            else { toast('تقبّل الله منا ومنكم ✨', 3000); setTimeout(function () { if (current === 'dhikr') back(); }, 1500); }
          }, 700);
        }
        return true;
      }
      return k === 'up' || k === 'down';
    }
  };

  // ================================================================ السكينة
  var skRaf = null, skPhraseT = null, stars = [];
  hooks.sakina = {
    enter: function () {
      var cv = $('stars');
      if (window.Scene) { cv.style.display = 'none'; $('sakina').classList.add('live'); }
      else (function () { cv.width = innerWidth; cv.height = innerHeight;
      var ctx = cv.getContext('2d');
      stars = []; for (var i = 0; i < 160; i++) stars.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 1.6 + .3, s: Math.random() * .25 + .05, p: Math.random() * 6 });
      var t = 0;
      (function frame() {
        t += .016;
        var g = ctx.createRadialGradient(cv.width * .5, cv.height * 1.1, 50, cv.width * .5, cv.height * .6, cv.width * .8);
        g.addColorStop(0, '#13284a'); g.addColorStop(1, '#050a14');
        ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
        stars.forEach(function (s) {
          s.y -= s.s; if (s.y < 0) { s.y = cv.height; s.x = Math.random() * cv.width; }
          ctx.globalAlpha = .4 + .6 * Math.abs(Math.sin(t + s.p));
          ctx.fillStyle = '#f6e7c1'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
        });
        ctx.globalAlpha = 1;
        skRaf = requestAnimationFrame(frame);
      })();
      })();
      var i2 = Math.floor(Math.random() * D.sakinaPhrases.length);
      var ph = $('skPhrase'); ph.textContent = D.sakinaPhrases[i2]; ph.style.opacity = 1;
      skPhraseT = setInterval(function () {
        ph.style.opacity = 0;
        setTimeout(function () { i2 = (i2 + 1) % D.sakinaPhrases.length; ph.textContent = D.sakinaPhrases[i2]; ph.style.opacity = 1; }, 1300);
      }, 12000);
      updatePlayer();
    },
    leave: function () { cancelAnimationFrame(skRaf); clearInterval(skPhraseT); fromIdle = false; }
  };
  $('skPlay')._act = function () {
    if (audio.src && playing) { togglePlay(); return; }
    var calm = [67, 36, 55, 56, 18, 19];
    playSurah(calm[Math.floor(Math.random() * calm.length)]);
  };

