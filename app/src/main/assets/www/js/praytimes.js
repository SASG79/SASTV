/* حساب أوقات الصلاة محلياً بدون إنترنت (خوارزمية فلكية قياسية) */
(function () {
  var DR = Math.PI / 180;
  function sin(d) { return Math.sin(d * DR); }
  function cos(d) { return Math.cos(d * DR); }
  function tan(d) { return Math.tan(d * DR); }
  function asin(x) { return Math.asin(x) / DR; }
  function acos(x) { return Math.acos(Math.max(-1, Math.min(1, x))) / DR; }
  function acot(x) { return Math.atan(1 / x) / DR; }
  function atan2(y, x) { return Math.atan2(y, x) / DR; }
  function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function sunPos(jd) {
    var D = jd - 2451545.0;
    var g = fix(357.529 + 0.98560028 * D, 360);
    var q = fix(280.459 + 0.98564736 * D, 360);
    var L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360);
    var e = 23.439 - 0.00000036 * D;
    var RA = atan2(cos(e) * sin(L), cos(L)) / 15;
    var eqt = q / 15 - fix(RA, 24);
    var decl = asin(sin(e) * sin(L));
    return { decl: decl, eqt: eqt };
  }

  /**
   * opts: { lat, lng, tz, method:{fajr, isha|ishaMin}, asrFactor:1|2, ramadan:boolean }
   * يرجع أوقات اليوم كساعات عشرية بالتوقيت المحلي للمدينة
   */
  function compute(date, opts) {
    var jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - opts.lng / (15 * 24);
    function midDay(t) { var e = sunPos(jd + t).eqt; return fix(12 - e, 24); }
    function angleTime(angle, t, ccw) {
      var dec = sunPos(jd + t).decl;
      var noon = midDay(t);
      var x = (-sin(angle) - sin(dec) * sin(opts.lat)) / (cos(dec) * cos(opts.lat));
      var h = acos(x) / 15;
      return noon + (ccw ? -h : h);
    }
    function asrTime(factor, t) {
      var dec = sunPos(jd + t).decl;
      var angle = -acot(factor + tan(Math.abs(opts.lat - dec)));
      return angleTime(angle, t);
    }
    // تقريب أولي ثم تحسين
    var t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 18 };
    for (var i = 0; i < 2; i++) {
      var p = {};
      for (var k in t) p[k] = t[k] / 24;
      t = {
        fajr: angleTime(opts.method.fajr, p.fajr, true),
        sunrise: angleTime(0.833, p.sunrise, true),
        dhuhr: midDay(p.dhuhr),
        asr: asrTime(opts.asrFactor || 1, p.asr),
        maghrib: angleTime(0.833, p.maghrib),
        isha: opts.method.isha ? angleTime(opts.method.isha, p.isha) : 0
      };
    }
    var adj = opts.tz - opts.lng / 15;
    for (var k2 in t) t[k2] += adj;
    if (!opts.method.isha) t.isha = t.maghrib + (opts.method.ishaMin + (opts.ramadan ? 30 : 0)) / 60;
    // دقائق احتياطية للظهر والمغرب كما تعمل التقاويم المعتمدة
    t.dhuhr += 1 / 60;
    var tune = opts.tune || {};
    for (var k3 in t) t[k3] += (tune[k3] || 0) / 60;
    return t;
  }

  /** يحوّل الوقت العشري إلى كائن Date في نفس اليوم (بفرض أن جهازك على نفس توقيت المدينة) */
  function toDate(base, hours, cityTz) {
    var deviceTz = -base.getTimezoneOffset() / 60;
    var h = hours + (deviceTz - cityTz);
    var d = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, 0, 0, 0);
    return new Date(d.getTime() + Math.round(h * 3600) * 1000);
  }

  window.PrayTimes = { compute: compute, toDate: toDate };
})();
