  // ================================================================ مباريات اليوم (أهم الدوريات والمنتخبات)
  // المصدر: جدول ESPN المفتوح (بدون حساب). الناقل يطلع بس للبطولات اللي نعرف ناقلها في السعودية والمنطقة
  var MT_BASE = 'https://site.api.espn.com/apis/site/v2/sports/soccer/';
  var MT_LEAGUES = [
    { id: 'ksa.1', n: 'دوري روشن السعودي', tv: 'ثمانية' },
    { id: 'afc.champions', n: 'دوري أبطال آسيا للنخبة' },
    { id: 'afc.cup', n: 'دوري أبطال آسيا ٢' },
    { id: 'fifa.world', n: 'كأس العالم', intl: 1 },
    { id: 'fifa.worldq.afc', n: 'تصفيات كأس العالم - آسيا', intl: 1 },
    { id: 'afc.asian.cup', n: 'كأس آسيا', intl: 1 },
    { id: 'fifa.friendly', n: 'مباريات ودية دولية', intl: 1 },
    { id: 'uefa.champions', n: 'دوري أبطال أوروبا', tv: 'beIN SPORTS' },
    { id: 'eng.1', n: 'الدوري الإنجليزي', tv: 'beIN SPORTS' },
    { id: 'esp.1', n: 'الدوري الإسباني', tv: 'beIN SPORTS' },
    { id: 'ita.1', n: 'الدوري الإيطالي' },
    { id: 'ger.1', n: 'الدوري الألماني' },
    { id: 'fra.1', n: 'الدوري الفرنسي', tv: 'beIN SPORTS' },
    { id: 'uefa.europa', n: 'الدوري الأوروبي', tv: 'beIN SPORTS' },
    { id: 'uefa.europa.conf', n: 'دوري المؤتمر الأوروبي', tv: 'beIN SPORTS' },
    { id: 'eng.fa', n: 'كأس الاتحاد الإنجليزي' },
    { id: 'eng.league_cup', n: 'كأس الرابطة الإنجليزية' },
    { id: 'esp.copa_del_rey', n: 'كأس ملك إسبانيا' },
    { id: 'esp.super_cup', n: 'كأس السوبر الإسباني' },
    { id: 'fifa.cwc', n: 'كأس العالم للأندية', intl: 1 },
    { id: 'uefa.nations', n: 'دوري الأمم الأوروبية', intl: 1 },
    { id: 'caf.nations', n: 'كأس أمم أفريقيا', intl: 1 }
  ];
  // أسماء الفرق والمنتخبات بالعربي (اللي ما لها اسم هنا تطلع بالإنجليزي)
  var MT_AR = {
    // إنجلترا
    'Arsenal': 'آرسنال', 'Aston Villa': 'أستون فيلا', 'AFC Bournemouth': 'بورنموث', 'Brentford': 'برينتفورد', 'Brighton & Hove Albion': 'برايتون', 'Chelsea': 'تشيلسي',
    'Coventry City': 'كوفنتري', 'Crystal Palace': 'كريستال بالاس', 'Everton': 'إيفرتون', 'Fulham': 'فولهام', 'Hull City': 'هال سيتي', 'Ipswich Town': 'إبسويتش',
    'Leeds United': 'ليدز يونايتد', 'Liverpool': 'ليفربول', 'Manchester City': 'مانشستر سيتي', 'Manchester United': 'مانشستر يونايتد', 'Newcastle United': 'نيوكاسل',
    'Nottingham Forest': 'نوتنغهام فورست', 'Sunderland': 'سندرلاند', 'Tottenham Hotspur': 'توتنهام', 'West Ham United': 'وست هام', 'Wolverhampton Wanderers': 'وولفرهامبتون',
    'Burnley': 'بيرنلي', 'Leicester City': 'ليستر سيتي', 'Southampton': 'ساوثهامبتون',
    // إسبانيا
    'Alavés': 'ألافيس', 'Athletic Club': 'أتلتيك بلباو', 'Atlético Madrid': 'أتلتيكو مدريد', 'Barcelona': 'برشلونة', 'Celta Vigo': 'سيلتا فيغو', 'Deportivo': 'ديبورتيفو',
    'Elche': 'إلتشي', 'Espanyol': 'إسبانيول', 'Getafe': 'خيتافي', 'Levante': 'ليفانتي', 'Málaga': 'مالقا', 'Osasuna': 'أوساسونا', 'Racing Santander': 'راسينغ سانتاندير',
    'Rayo Vallecano': 'رايو فاليكانو', 'Real Betis': 'ريال بيتيس', 'Real Madrid': 'ريال مدريد', 'Real Sociedad': 'ريال سوسيداد', 'Sevilla': 'إشبيلية', 'Valencia': 'فالنسيا',
    'Villarreal': 'فياريال', 'Girona': 'جيرونا', 'Mallorca': 'مايوركا', 'Real Oviedo': 'ريال أوفييدو',
    // إيطاليا
    'AC Milan': 'ميلان', 'AS Roma': 'روما', 'Atalanta': 'أتالانتا', 'Bologna': 'بولونيا', 'Cagliari': 'كالياري', 'Como': 'كومو', 'Fiorentina': 'فيورنتينا', 'Frosinone': 'فروزينوني',
    'Genoa': 'جنوى', 'Internazionale': 'إنتر ميلان', 'Juventus': 'يوفنتوس', 'Lazio': 'لاتسيو', 'Lecce': 'ليتشي', 'Monza': 'مونزا', 'Napoli': 'نابولي', 'Parma': 'بارما',
    'Sassuolo': 'ساسولو', 'Torino': 'تورينو', 'Udinese': 'أودينيزي', 'Venezia': 'فينيسيا',
    // ألمانيا
    '1. FC Union Berlin': 'يونيون برلين', 'Bayer Leverkusen': 'باير ليفركوزن', 'Bayern Munich': 'بايرن ميونخ', 'Borussia Dortmund': 'بوروسيا دورتموند',
    'Borussia Mönchengladbach': 'مونشنغلادباخ', 'Eintracht Frankfurt': 'آينتراخت فرانكفورت', 'FC Augsburg': 'أوغسبورغ', 'FC Cologne': 'كولن', 'Hamburg SV': 'هامبورغ',
    'Mainz': 'ماينز', 'RB Leipzig': 'لايبزيغ', 'SC Freiburg': 'فرايبورغ', 'Schalke 04': 'شالكه', 'TSG Hoffenheim': 'هوفنهايم', 'VfB Stuttgart': 'شتوتغارت', 'Werder Bremen': 'فيردر بريمن',
    'VfL Wolfsburg': 'فولفسبورغ',
    // فرنسا
    'AS Monaco': 'موناكو', 'Lens': 'لانس', 'Lille': 'ليل', 'Lyon': 'ليون', 'Marseille': 'مارسيليا', 'Nice': 'نيس', 'Paris Saint-Germain': 'باريس سان جيرمان',
    'Paris FC': 'باريس إف سي', 'Stade Rennais': 'رين', 'Strasbourg': 'ستراسبورغ', 'Toulouse': 'تولوز', 'Brest': 'بريست', 'Nantes': 'نانت',
    // أندية أخرى معروفة
    'Benfica': 'بنفيكا', 'Porto': 'بورتو', 'Sporting CP': 'سبورتينغ لشبونة', 'Ajax': 'أياكس', 'PSV Eindhoven': 'آيندهوفن', 'Feyenoord': 'فينورد', 'Celtic': 'سلتيك',
    'Galatasaray': 'غلطة سراي', 'Fenerbahce': 'فنربخشة', 'Al Ain': 'العين', 'Al Sadd': 'السد', 'Al Duhail': 'الدحيل', 'Al Wasl': 'الوصل', 'Shabab Al Ahli': 'شباب الأهلي',
    'Al Gharafa': 'الغرافة', 'Al Rayyan': 'الريان', 'Al Sharjah': 'الشارقة', 'Persepolis': 'برسبوليس', 'Esteghlal': 'استقلال طهران', 'Al Ahly': 'الأهلي المصري', 'Zamalek': 'الزمالك',
    // المنتخبات
    'Saudi Arabia': 'السعودية', 'Qatar': 'قطر', 'United Arab Emirates': 'الإمارات', 'Kuwait': 'الكويت', 'Bahrain': 'البحرين', 'Oman': 'عُمان', 'Yemen': 'اليمن', 'Iraq': 'العراق',
    'Jordan': 'الأردن', 'Syria': 'سوريا', 'Lebanon': 'لبنان', 'Palestine': 'فلسطين', 'Egypt': 'مصر', 'Morocco': 'المغرب', 'Algeria': 'الجزائر', 'Tunisia': 'تونس', 'Libya': 'ليبيا',
    'Sudan': 'السودان', 'Mauritania': 'موريتانيا', 'Iran': 'إيران', 'Japan': 'اليابان', 'South Korea': 'كوريا الجنوبية', 'North Korea': 'كوريا الشمالية', 'China': 'الصين',
    'Australia': 'أستراليا', 'Uzbekistan': 'أوزبكستان', 'India': 'الهند', 'Indonesia': 'إندونيسيا', 'Thailand': 'تايلاند', 'Vietnam': 'فيتنام', 'Malaysia': 'ماليزيا',
    'Kyrgyz Republic': 'قيرغيزستان', 'Tajikistan': 'طاجيكستان', 'Turkmenistan': 'تركمانستان', 'Afghanistan': 'أفغانستان', 'Pakistan': 'باكستان', 'Bangladesh': 'بنغلاديش',
    'Singapore': 'سنغافورة', 'Philippines': 'الفلبين', 'Hong Kong': 'هونغ كونغ', 'Maldives': 'المالديف', 'Nepal': 'نيبال', 'Myanmar': 'ميانمار',
    'Argentina': 'الأرجنتين', 'Brazil': 'البرازيل', 'Uruguay': 'الأوروغواي', 'Colombia': 'كولومبيا', 'Ecuador': 'الإكوادور', 'Paraguay': 'باراغواي', 'Chile': 'تشيلي', 'Peru': 'بيرو',
    'Mexico': 'المكسيك', 'United States': 'الولايات المتحدة', 'Canada': 'كندا', 'Panama': 'بنما', 'Haiti': 'هايتي', 'Curaçao': 'كوراساو', 'Costa Rica': 'كوستاريكا',
    'England': 'إنجلترا', 'France': 'فرنسا', 'Germany': 'ألمانيا', 'Spain': 'إسبانيا', 'Italy': 'إيطاليا', 'Portugal': 'البرتغال', 'Netherlands': 'هولندا', 'Belgium': 'بلجيكا',
    'Croatia': 'كرواتيا', 'Switzerland': 'سويسرا', 'Austria': 'النمسا', 'Norway': 'النرويج', 'Sweden': 'السويد', 'Denmark': 'الدنمارك', 'Scotland': 'اسكتلندا', 'Wales': 'ويلز',
    'Poland': 'بولندا', 'Czechia': 'التشيك', 'Türkiye': 'تركيا', 'Turkey': 'تركيا', 'Bosnia-Herzegovina': 'البوسنة والهرسك', 'Serbia': 'صربيا', 'Ukraine': 'أوكرانيا', 'Greece': 'اليونان',
    'Senegal': 'السنغال', 'Ghana': 'غانا', 'Ivory Coast': 'ساحل العاج', 'Nigeria': 'نيجيريا', 'Cameroon': 'الكاميرون', 'South Africa': 'جنوب أفريقيا', 'Cape Verde': 'الرأس الأخضر',
    'Congo DR': 'الكونغو الديمقراطية', 'Mali': 'مالي', 'New Zealand': 'نيوزيلندا'
  };
  // البطولات المختارة بترتيبك (من الإعدادات ← البطولات في المباريات)
  function mtLeaguesOn() { return mtOrder().filter(function (id) { return !mtHidden(id); }).map(function (id) { return MT_LEAGUES.filter(function (l) { return l.id === id; })[0]; }).filter(Boolean); }
  function mtName(n) { return (typeof TEAMS !== 'undefined' && TEAMS[n]) || MT_AR[n] || n || '؟'; }
  var mt = { day: 0, cache: {}, busy: false, timer: null };
  function mtDate(off) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + off); return d; }
  function mtYmd(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
  function mtSameDay(t, d) { var x = new Date(t); return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth() && x.getDate() === d.getDate(); }
  function mtParse(ev, lg) {
    var c = ev && ev.competitions && ev.competitions[0]; if (!c || !c.competitors || c.competitors.length < 2) return null;
    var st = (c.status || ev.status || {}), ty = st.type || {};
    var h = c.competitors.filter(function (x) { return x.homeAway === 'home'; })[0] || c.competitors[0];
    var a = c.competitors.filter(function (x) { return x !== h; })[0];
    var at = new Date(ev.date).getTime(); if (!isFinite(at)) return null;
    function sc(x) { var v = x && x.score; v = v && typeof v === 'object' ? v.displayValue : v; return v == null ? '' : String(v).slice(0, 3); }
    return {
      id: String(ev.id), lg: lg, at: at, state: ty.state === 'in' || ty.state === 'post' ? ty.state : 'pre',
      clock: String(st.displayClock || '').slice(0, 8), desc: String(ty.name || ''),
      h: { n: mtName(h.team && h.team.displayName), s: sc(h) }, a: { n: mtName(a.team && a.team.displayName), s: sc(a) }
    };
  }
  // مهلة لكل طلب، وأربعة طلبات بالمرة عشان ما نثقّل التلفزيون
  function mtGet(url) {
    return Promise.race([
      fetch(url).then(function (r) { if (!r.ok) throw 0; return r.json(); }),
      new Promise(function (res, rej) { setTimeout(function () { rej(0); }, 12000); })
    ]);
  }
  function mtPool(jobs, n) {
    var out = [], i = 0;
    return new Promise(function (done) {
      var running = 0;
      function next() {
        if (i >= jobs.length && !running) { done(out); return; }
        while (running < n && i < jobs.length) {
          (function (job) { running++; job().then(function (r) { out = out.concat(r); }, function () { }).then(function () { running--; next(); }); })(jobs[i++]);
        }
      }
      next();
    });
  }
  function mtLoad(off, force) {
    var d = mtDate(off), key = mtYmd(d), c = mt.cache[key], now = Date.now();
    var live = c && c.list.some(function (m) { return m.state === 'in' || (m.state === 'pre' && m.at < now + 5 * 60000 && m.at > now - 3 * 3600000); });
    var maxAge = off < 0 ? 6 * 3600000 : live ? 60000 : 10 * 60000;
    if (c && !force && now - c.at < maxAge) return Promise.resolve(c);
    if (mt.busy) return Promise.resolve(c || null);
    mt.busy = true;
    var prev = mtYmd(mtDate(off - 1)), jobs = [];
    mtLeaguesOn().forEach(function (lg) {
      var days = lg.intl ? [prev, key] : [key];
      days.forEach(function (ds) {
        jobs.push(function () {
          return mtGet(MT_BASE + lg.id + '/scoreboard?dates=' + ds).then(function (j) {
            return (j && j.events || []).map(function (ev) { return mtParse(ev, lg); }).filter(function (m) { return m && mtSameDay(m.at, d); });
          });
        });
      });
    });
    return mtPool(jobs, 4).then(function (list) {
      mt.busy = false;
      var seen = {}; list = list.filter(function (m) { if (seen[m.id]) return false; seen[m.id] = 1; return true; });
      var res = { at: Date.now(), list: list, ok: true };
      // لو كل الطلبات فشلت نخلي النسخة القديمة
      if (!list.length && c && c.list.length) res = c;
      mt.cache[key] = res;
      // نخلي ٤ أيام بس بالذاكرة
      var ks = Object.keys(mt.cache).sort(); while (ks.length > 4) delete mt.cache[ks.shift()];
      return res;
    });
  }
  var MT_DAYS = { '-1': 'أمس', '0': 'اليوم', '1': 'بكرة' };
  function mtDayName(off) {
    if (MT_DAYS[off] !== undefined) return MT_DAYS[off];
    var d = mtDate(off); return ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
  }
  function mtTime(m) {
    if (m.state === 'in') return { t: m.desc === 'STATUS_HALFTIME' ? 'استراحة' : (m.clock || 'مباشر'), cls: 'live' };
    if (m.state === 'post') return { t: /POSTPONED|CANCELED|ABANDONED/.test(m.desc) ? (/POSTPONED/.test(m.desc) ? 'تأجلت' : 'ألغيت') : 'انتهت', cls: 'done' };
    if (/POSTPONED/.test(m.desc)) return { t: 'تأجلت', cls: 'done' };
    var f = fmt(new Date(m.at)); return { t: f.t + (f.suf ? ' ' + f.suf : ''), cls: '' };
  }
  function renderMatches(res) {
    var box = $('mtList'); if (!box) return;
    $('mtDay').textContent = mtDayName(mt.day);
    $('mtPrev').classList.toggle('off', mt.day <= -1);
    $('mtNext').classList.toggle('off', mt.day >= 6);
    box.innerHTML = '';
    if (!res) { box.innerHTML = '<p class="muted mt-msg">جاري تحميل المباريات…</p>'; return; }
    if (!res.list.length) { box.innerHTML = '<p class="muted mt-msg">' + (res.ok ? 'ما فيه مباريات ' + esc(mtDayName(mt.day)) + ' في البطولات المهمة.' : 'تعذر تحميل المباريات، تأكد من الإنترنت.') + '</p>'; return; }
    var fav = S.team ? mtName(S.team) : '';
    mtLeaguesOn().forEach(function (lg) {
      var ms = res.list.filter(function (m) { return m.lg.id === lg.id; });
      if (!ms.length) return;
      // المباشرة أول، بعدها حسب الوقت
      ms.sort(function (x, y) { var o = { 'in': 0, pre: 1, post: 2 }; return (o[x.state] - o[y.state]) || (x.at - y.at); });
      var g = el('div', 'mt-group', '<div class="mt-head"><b>' + esc(lg.n) + '</b>' + (lg.tv ? '<span class="mt-tv">📺 ' + esc(lg.tv) + '</span>' : '') + '</div>');
      ms.forEach(function (m) {
        var tm = mtTime(m), mine = fav && (m.h.n === fav || m.a.n === fav);
        var score = m.state === 'pre' ? '<i class="vs">×</i>' : '<i class="sc"><b>' + esc(m.h.s) + '</b><u>-</u><b>' + esc(m.a.s) + '</b></i>';
        var r = el('div', 'mt-row f' + (mine ? ' mine' : '') + (tm.cls ? ' ' + tm.cls : ''),
          '<span class="tm">' + esc(tm.t) + '</span><span class="tn h">' + esc(m.h.n) + '</span>' + score + '<span class="tn a">' + esc(m.a.n) + '</span>');
        r._act = function () { };
        g.appendChild(r);
      });
      box.appendChild(g);
    });
    box.appendChild(el('p', 'mt-note', 'الأوقات بتوقيت جهازك' + ' • الناقل المذكور هو صاحب حقوق البطولة في المنطقة، وممكن يختلف لبعض المباريات'));
  }
  function mtShow(force) {
    var off = mt.day, key = mtYmd(mtDate(off));
    renderMatches(mt.cache[key] || null);
    mtLoad(off, force).then(function (res) { if (current === 'matches' && mt.day === off && res) renderMatches(res); });
  }
  function mtStep(d) {
    var n = Math.max(-1, Math.min(6, mt.day + d)); if (n === mt.day) return;
    mt.day = n; mtShow(false);
  }
  hooks.matches = {
    enter: function () {
      var p = $('mtPrev'), n = $('mtNext');
      p._act = function () { mtStep(-1); }; n._act = function () { mtStep(1); };
      var pk = $('mtPick'); if (pk) pk._act = function () { go('mtpick'); };
      mtShow(false);
      clearInterval(mt.timer);
      // تحديث النتائج كل دقيقة والشاشة مفتوحة
      mt.timer = setInterval(function () { if (current !== 'matches') { clearInterval(mt.timer); return; } mtShow(false); }, 60000);
    }
  };
