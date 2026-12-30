  // ================================================================ الإعدادات
  function cycle(list, cur, dir) { var i = list.indexOf(cur); return list[(i + dir + list.length) % list.length]; }
  var pv = { w: '', p: '' };
  var SETTINGS = [
    { group: 'الصلاة والأذان', icon: 'pin', label: 'المدينة', get: function () { return (S.city === 'auto' ? 'تلقائي: ' + city().name : city().name) + (cityPending ? ' • OK للتأكيد' : ''); }, ok: cityConfirm, change: function (d) { var before = S.city; var ids = D.cities.map(function (c) { return c.id; }); if (S.customCity) ids.unshift('custom'); ids.unshift('auto'); S.city = cycle(ids, S.city, d); cityChanged(before); refreshTimes(); if (S.city === 'auto') detectCity(true); } },
    { icon: 'compass', label: 'البحث عن أي مدينة في العالم', action: function () { go('citysearch'); } },
    { icon: 'sliders', label: 'طريقة الحساب', get: function () { return method().name; }, change: function (d) { S.method = cycle(D.methods.map(function (m) { return m.id; }), S.method, d); refreshTimes(); } },
    { icon: 'sunhalf', label: 'مذهب العصر', get: function () { return S.asr === 2 ? 'الحنفي' : 'الجمهور'; }, change: function () { S.asr = S.asr === 2 ? 1 : 2; refreshTimes(); } },
    { icon: 'speaker', label: 'تشغيل صوت الأذان', on: function () { return S.adhan; }, change: function () { S.adhan = !S.adhan; } },
    { icon: 'speaker', label: 'رفع الصوت وقت الأذان', get: function () { return +S.adhanVol ? 'لين ' + S.adhanVol + '٪ ثم يرجع' : 'بدون'; }, change: function (d) { S.adhanVol = cycle([0, 30, 50, 70], +S.adhanVol || 0, d); } },
    { icon: 'clock', label: 'مدة الأذان', get: function () { return S.adhanLen === 'short' ? 'مختصر (التكبيرات فقط)' : 'كامل'; }, change: function () { S.adhanLen = S.adhanLen === 'short' ? 'full' : 'short'; } },
    { icon: 'mic', label: 'المؤذن', get: function () { return (media.adhan ? 'ملفك المرفوع' : VOICE_NAMES[S.adhanVoice]) || VOICE_NAMES.madinah; }, change: function (d) { S.adhanVoice = cycle(VOICES, S.adhanVoice || 'madinah', d); previewAdhan(); } },
    { icon: 'bell', label: 'تنبيه قبل الأذان بـ١٠ دقائق', on: function () { return S.remind; }, change: function () { S.remind = !S.remind; } },
    { icon: 'hourglass', label: 'عدّاد الإقامة', on: function () { return S.iqama; }, change: function () { S.iqama = !S.iqama; } },
    { icon: 'tv', label: 'الأذان وأنا في تطبيق ثاني', on: function () { return S.bgAdhan; }, change: function () { S.bgAdhan = !S.bgAdhan; toast(S.bgAdhan ? 'بيطلع الأذان فوق يوتيوب ونتفليكس وغيرها' : 'الأذان بيطلع داخل SASTV بس'); } },
    { icon: 'speaker', label: 'الصوت في التطبيقات الثانية', get: function () { return S.bgSound ? 'مع صوت' : 'بدون صوت (إشعار بس)'; }, change: function () { S.bgSound = !S.bgSound; } },
    { icon: 'mail', label: 'تواصل مع المطور', get: function () { return 'مشكلة أو اقتراح'; }, action: function () { go('contact'); } },
    { icon: 'tv', label: 'SASTV واجهة رئيسية (زر Home)', get: function () { return homeOk === null ? '—' : !homeOk ? 'غير مفعّل، اضغط للتفعيل' : S.homeKeep !== false ? 'مفعّل ✓' : 'موقّف'; }, action: homeAction },
    { icon: 'bell', label: 'الشريط فوق التطبيقات (صلاحية)', get: function () { return overlayOk === null ? '—' : overlayOk ? 'مسموح ✓' : 'غير مسموح، اضغط للسماح'; }, action: overlayAction },
    { icon: 'play', label: 'تجربة الأذان فوق تطبيق ثاني', action: function () { if (!S.bgAdhan) { toast('شغّل «الأذان وأنا في تطبيق ثاني» أول'); return; } testBackgroundAdhan(); } },
    { icon: 'play', label: 'تجربة صوت الأذان', action: function () { if ($('adhanAudio').paused) { playAdhanSound(false); toast('تشغيل تجربة الأذان، واضغط مرة ثانية للإيقاف'); } else { $('adhanAudio').pause(); } } },
    { icon: 'phone', label: 'أصوات الأذان والإقامة من جوالك', get: function () { var n = ['adhan', 'adhan_fajr', 'iqama'].filter(function (k) { return media[k]; }).length; return n ? n + ' مرفوع ✓' : 'الأصوات الافتراضية'; }, action: function () { go('upload'); } },
    { icon: 'mosque', label: 'معاينة شاشة الأذان', action: function () { var p = D.prayers[2]; triggerAdhan(p, new Date()); } },

    { group: 'الخلفية', icon: 'image', label: 'شكل الواجهة', get: function () { return UI_NAMES[S.ui] || UI_NAMES.cinema; }, change: function (d) { S.ui = cycle(['cinema', 'apple'], S.ui || 'cinema', d); applyTheme(); } },
    { icon: 'star', label: 'لون الواجهة', get: function () { return ACCENT_NAMES[S.accent] || ACCENT_NAMES.auto; }, change: function (d) { S.accent = cycle(ACCENTS, S.accent || 'auto', d); applyTheme(); } },
    { icon: 'apps', label: 'زوايا البطاقات', get: function () { return CARD_NAMES[S.cards] || CARD_NAMES.glass; }, change: function (d) { S.cards = cycle(CARDS, S.cards || 'glass', d); applyTheme(); } },
    { icon: 'moon', label: 'راحة العين ليلاً', get: function () { return S.eyeCare ? 'تلقائي بعد العشاء' : 'مقفل'; }, change: function () { S.eyeCare = !S.eyeCare; applyEyeCare(new Date()); } },
    { icon: 'sliders', label: 'حجم الخط', get: function () { return S.textSize === 'large' ? 'كبير' : 'عادي'; }, change: function () { S.textSize = S.textSize === 'large' ? 'normal' : 'large'; applyTheme(); } },
    { icon: 'sparkle', label: 'المؤثرات', get: function () { return ({ auto: 'تلقائي حسب الجهاز', on: 'كاملة', off: 'خفيفة (أسرع)' }[S.glass] || 'تلقائي') + (window.WEAK_DEVICE && S.glass === 'on' ? ' ⚠ تثقّل جهازك' : ''); }, change: function (d) { S.glass = cycle(['auto', 'on', 'off'], S.glass, d); applyTheme(); if (S.glass === 'on' && window.WEAK_DEVICE) toast('جهازك محدود، «كاملة» بتخلي التطبيق أثقل. ننصح بـ«تلقائي»', 6000); } },
    { icon: 'moon2', label: 'نوع الخلفية', get: function () { return S.theme === 'black' ? 'أسود بدون صور' : 'صور حية'; }, change: function () { S.theme = S.theme === 'black' ? 'live' : 'black'; applyTheme(); } },
    { icon: 'info', label: 'موقع SASTV (الشرح والتحديثات)', action: function () { go('about'); } },
    { icon: 'apps', label: 'تثبيت تطبيقات في الصفحة الأولى', get: function () { return (S.pinned || []).length + ' مثبّت'; }, action: function () { go('pinpick'); } },
    { icon: 'quote', label: 'أحاديث مختارة في الصفحة الأولى', on: function () { return S.hadith; }, action: function () { S.hadith = !S.hadith; save(); hadithIdx = -1; showHadith(); renderSettings(); } },
    { icon: 'globe', label: 'صور الخلفية', get: function () { return S.bgScene === 'mine' ? 'صوري الخاصة (' + (media.bg || []).length + ' من 10)' : (SCENE_NAMES[S.bgScene] || SCENE_NAMES.city); }, change: function (d) { S.bgScene = cycle(SCENES, S.bgScene || 'city', d); if (S.theme === 'black') { S.theme = 'live'; applyTheme(); } syncUserPhotos(); if (S.bgScene === 'mine' && !(media.bg || []).length) toast('ما رفعت صور للحين — ارفع حتى ١٠ صور من الجوال (صفحة الرفع)', 7000); tick(); } },
    { icon: 'city', label: 'مدينة الخلفية', get: function () { return { auto: 'تلقائي: ' + (bgCity() === 'jeddah' ? 'جدة' : 'الرياض'), riyadh: 'الرياض', jeddah: 'جدة' }[S.bgCity]; }, change: function (d) { S.bgCity = cycle(['auto', 'riyadh', 'jeddah'], S.bgCity, d); tick(); } },
    { icon: 'image', label: 'صور حقيقية من الإنترنت', on: function () { return S.bgPhotos; }, change: function () { S.bgPhotos = !S.bgPhotos; tick(); } },
    { icon: 'shuffle', label: 'الصورة التالية', action: function () { Scene.nextPhoto(); toast('جاري تغيير الصورة…'); } },
    { icon: 'sparkle', label: 'حركة المطر والغبار والنجوم', on: function () { return S.bgAnim; }, change: function () { S.bgAnim = !S.bgAnim; tick(); } },
    { icon: 'cloud', label: 'معاينة الطقس', get: function () { return pv.w ? Scene.WEATHER[pv.w].ar : 'الطقس الحقيقي'; }, change: function (d) { pv.w = cycle(['', 'clear', 'partly', 'cloudy', 'rain', 'storm', 'dust', 'fog'], pv.w, d); Scene.preview(pv.w, pv.p); } },
    { icon: 'sunrise', label: 'معاينة وقت اليوم', get: function () { return pv.p ? Scene.PHASE[pv.p].label : 'حسب الساعة'; }, change: function (d) { pv.p = cycle(['', 'dawn', 'day', 'sunset', 'night'], pv.p, d); Scene.preview(pv.w, pv.p); } },

    { group: 'وضع القفل', icon: 'lock', label: 'وضع القفل', get: function () { return S.kiosk ? (kioskInfo.owner ? '🔒 مفعّل (قفل كامل)' : '🔒 مفعّل (داخل الواجهة)') : 'مقفول'; }, action: toggleKiosk },
    { icon: 'apps', label: 'التطبيقات المسموحة وهو مقفل', get: function () { return (S.kioskApps || []).length + ' تطبيق'; }, action: function () { go('kioskpick'); } },
    { icon: 'lock', label: 'رمز القفل', get: function () { return S.pin ? '•'.repeat(S.pin.length) + ' (تغيير)' : 'غير محدد'; }, action: function () { setPinFlow(); } },
    { icon: 'info', label: 'القفل الكامل', get: function () { return kioskInfo.owner ? 'متاح • إلغاؤه نهائياً' : 'يحتاج سكربت التجهيز'; }, action: function () {
      if (!kioskInfo.owner) { toast('القفل الكامل يتفعّل من سكربت التجهيز على جهاز بدون حسابات. الشرح في موقع SASTV', 8000); return; }
      askPin('أدخل الرمز عشان تلغي القفل الكامل نهائياً', function (p) {
        if (!pinOk(p)) { toast('🔒 الرمز غلط'); return; }
        api('/api/kiosk/release', {}).then(function (r) { S.kiosk = false; save(); loadKiosk(); toast(r.ok ? 'انلغى القفل الكامل. تقدر الحين تحذف التطبيق أو تعيد ضبط الجهاز' : 'تعذر الإلغاء'); }).catch(function () { });
      });
    } },

    { group: 'الاسم والترحيب', icon: 'star', label: 'اسم الواجهة والشعار', get: function () { return S.brand || 'SASTV'; }, action: function () { toast('غيّر الاسم والشعار ورسالة الترحيب من الجوال ← تبويب الإعدادات', 7000); go('upload'); } },
    { icon: 'sunrise', label: 'شاشة الترحيب عند التشغيل', on: function () { return S.welcome; }, change: function () { S.welcome = !S.welcome; } },
    { icon: 'tv', label: 'فتح الواجهة تلقائياً عند تشغيل التلفزيون', on: function () { return S.autostart !== false; }, change: function () { S.autostart = S.autostart === false; } },
    { icon: 'speaker', label: 'نغمة الدخول', get: function () { return INTRO_NAMES[S.introSound] || INTRO_NAMES.cine; }, change: function (d) { S.introSound = cycle(INTROS, S.introSound || 'cine', d); playIntro(S.introSound); } },
    { icon: 'play', label: 'معاينة شاشة الترحيب', action: function () { showWelcome(); playIntro(S.introSound); } },

    { group: 'التذكير والجوال', icon: 'heart', label: 'سطر «صلّ على النبي ﷺ»', get: function () { return S.salawat ? 'كل ' + S.salawat + ' دقيقة' : 'مقفل'; }, change: function (d) { S.salawat = cycle([0, 30, 45, 60, 90], S.salawat, d); } },
    { icon: 'quran', label: 'تذكير سورة الكهف يوم الجمعة', on: function () { return S.kahf; }, change: function () { S.kahf = !S.kahf; } },
    { icon: 'tv', label: 'الأذان وفيه فيديو شغّال', get: function () { return S.video === 'banner' ? 'تنبيه بدون صوت' : 'أذان كامل'; }, change: function () { S.video = S.video === 'banner' ? 'full' : 'banner'; } },
    { icon: 'phone', label: 'التحكم من الجوال (الريموت والرسائل والرفع)', on: function () { return S.phone; }, change: function () { S.phone = !S.phone; toast(S.phone ? 'صفحة الجوال مفتوحة' : '🔒 صفحة الجوال مقفلة لكل الجوالات'); } },

    { group: 'شريط المعلومات', icon: 'star', label: 'فريقك المفضل', get: function () { return S.team ? teamAr(S.team) : 'بدون'; }, change: function (d) { S.team = cycle(FAV_TEAMS, S.team, d); info.last = info.next = null; info.mAt = 0; renderTicker(); infoTick(); } },
    { icon: 'coin', label: 'أسعار الدولار والذهب', on: function () { return S.prices; }, change: function () { S.prices = !S.prices; renderTicker(); infoTick(); } },

    { group: 'عام', icon: 'save', label: 'نسخة احتياطية للإعدادات', get: function () { return 'من تبويب النسخة في لوحة الجوال'; }, action: function () { go('upload'); toast('افتح صفحة الجوال ← تبويب «نسخة» لحفظ إعداداتك أو استرجاعها', 8000); } },
    { icon: 'clock', label: 'نظام الساعة', get: function () { return S.h24 ? '24 ساعة' : '12 ساعة'; }, change: function () { S.h24 = !S.h24; refreshTimes(); } },
    { icon: 'crescent', label: 'السكينة التلقائية بعد', get: function () { return S.screensaver ? S.screensaver + ' دقيقة' : 'إيقاف'; }, change: function (d) { S.screensaver = cycle([0, 5, 10, 20, 30], S.screensaver, d); } },
    { icon: 'download', label: 'تحديث التطبيق', get: updText, action: updAction },
    { icon: 'sparkle', label: 'تثبيت التحديثات تلقائياً', on: function () { return S.autoUpdate; }, change: function () { S.autoUpdate = !S.autoUpdate; } },
    { icon: 'tv', label: 'إعدادات التلفزيون', action: function () { launchApp({ pkg: 'settings', label: 'الإعدادات', demo: location.protocol.indexOf('http') !== 0 }); } },
    { icon: 'phone', label: 'رابط لوحة الجوال', get: function () { return net.url ? net.url.replace('http://', '') : 'غير متاح'; }, info: true },
    { icon: 'lock', label: 'رمز ربط الجوال', get: function () { return net.code || '—'; }, info: true },
    { icon: 'lock', label: 'إظهار رمز الربط في الصفحة الأولى', on: function () { return !!S.showCode; }, change: function () { S.showCode = !S.showCode; showPhoneLink(); } },
    { icon: 'phone', label: 'الجوالات المرتبطة (اضغط لفك الربط)', get: function () { return net.paired != null ? String(net.paired) : '—'; }, action: function () { resetPairing(); } },
    { icon: 'sliders', label: 'فحص الجهاز', get: function () { return 'الذاكرة والشبكة والأذان'; }, action: function () { go('diag'); } },
    { icon: 'crescent', label: 'وضع رمضان', get: function () { return { auto: 'تلقائي في رمضان', on: 'دائماً', off: 'مطفي' }[S.ramadan || 'auto']; }, change: function (d) { S.ramadan = cycle(['auto', 'on', 'off'], S.ramadan || 'auto', d); } },
    { icon: 'bell', label: 'تنبيه السحور', get: function () { return +S.suhoor ? 'قبل الفجر بـ' + S.suhoor + ' دقيقة' : 'بدون'; }, change: function (d) { S.suhoor = cycle([0, 30, 45, 60], +S.suhoor || 0, d); } },
    { icon: 'calc', label: 'الإمساكية', get: function () { return 'أوقات رمضان كاملة'; }, action: function () { go('imsak'); } },
    { icon: 'mosque', label: 'أذكار بعد الصلاة تلقائياً', on: function () { return S.afterAdhkar !== false; }, change: function () { S.afterAdhkar = S.afterAdhkar === false; toast(S.afterAdhkar ? 'بعد الإقامة بـ١٠ دقائق تطلع أذكار بعد الصلاة (لو SASTV على الشاشة)' : 'انطفت أذكار بعد الصلاة التلقائية'); } },
    { icon: 'bell', label: 'تنبيه مباريات فريقك', on: function () { return S.matchAlert !== false; }, change: function () { S.matchAlert = S.matchAlert === false; } },
    { icon: 'star', label: 'البطولات في المباريات', get: function () { var n = MT_LEAGUES.length - (S.mtHide || []).length; return n + ' من ' + MT_LEAGUES.length; }, action: function () { go('mtpick'); } },
    { icon: 'download', label: 'تحديثات تجريبية', on: function () { return !!S.beta; }, change: function () { S.beta = !S.beta; pushPrefsSoon(); toast(S.beta ? '🔬 بياخذ النسخ التجريبية قبل ما تنشر للكل (لتلفزيونك أنت)' : 'رجع للنسخ المنشورة للكل بس'); setTimeout(function () { api('/api/update/check', {}).catch(function () { }); }, 1500); } },
    { icon: 'info', label: 'الإصدار', get: function () { return 'SASTV ' + VERSION; }, info: true }
  ];
  // الإعدادات مقسّمة لأقسام: قائمة على اليمين، والقسم المختار بس يطلع (أسهل بالريموت)
  var SET_CATS = [
    { id: 'prayer', icon: 'pin', name: 'الصلاة والأذان', items: ['المدينة', 'البحث عن أي مدينة في العالم', 'طريقة الحساب', 'مذهب العصر', 'تشغيل صوت الأذان', 'المؤذن', 'مدة الأذان', 'رفع الصوت وقت الأذان', 'أصوات الأذان والإقامة من جوالك', 'تنبيه قبل الأذان بـ١٠ دقائق', 'عدّاد الإقامة', 'سطر «صلّ على النبي ﷺ»', 'تذكير سورة الكهف يوم الجمعة', 'أذكار بعد الصلاة تلقائياً', 'معاينة شاشة الأذان', 'تجربة صوت الأذان'] },
    { id: 'ramadan', icon: 'crescent', name: 'رمضان', items: ['وضع رمضان', 'تنبيه السحور', 'الإمساكية'] },
    { id: 'overlay', icon: 'bell', name: 'الأذان فوق التطبيقات', items: ['الأذان وأنا في تطبيق ثاني', 'الصوت في التطبيقات الثانية', 'الأذان وفيه فيديو شغّال', 'الشريط فوق التطبيقات (صلاحية)', 'تجربة الأذان فوق تطبيق ثاني'] },
    { id: 'look', icon: 'image', name: 'الشكل والألوان', items: ['شكل الواجهة', 'لون الواجهة', 'زوايا البطاقات', 'حجم الخط', 'راحة العين ليلاً', 'المؤثرات'] },
    { id: 'bg', icon: 'globe', name: 'الخلفية والطقس', items: ['نوع الخلفية', 'صور الخلفية', 'مدينة الخلفية', 'صور حقيقية من الإنترنت', 'الصورة التالية', 'حركة المطر والغبار والنجوم', 'معاينة الطقس', 'معاينة وقت اليوم'] },
    { id: 'brand', icon: 'star', name: 'الصفحة الأولى والترحيب', items: ['اسم الواجهة والشعار', 'أحاديث مختارة في الصفحة الأولى', 'تثبيت تطبيقات في الصفحة الأولى', 'فريقك المفضل', 'تنبيه مباريات فريقك', 'البطولات في المباريات', 'أسعار الدولار والذهب', 'نظام الساعة', 'شاشة الترحيب عند التشغيل', 'نغمة الدخول', 'معاينة شاشة الترحيب'] },
    { id: 'phone', icon: 'phone', name: 'الجوال والتحكم', items: ['التحكم من الجوال (الريموت والرسائل والرفع)', 'رابط لوحة الجوال', 'رمز ربط الجوال', 'إظهار رمز الربط في الصفحة الأولى', 'الجوالات المرتبطة (اضغط لفك الربط)'] },
    { id: 'lock', icon: 'lock', name: 'القفل والأمان', items: ['وضع القفل', 'التطبيقات المسموحة وهو مقفل', 'رمز القفل', 'القفل الكامل'] },
    { id: 'general', icon: 'tv', name: 'التلفزيون', items: ['SASTV واجهة رئيسية (زر Home)', 'فتح الواجهة تلقائياً عند تشغيل التلفزيون', 'السكينة التلقائية بعد', 'إعدادات التلفزيون'] },
    { id: 'support', icon: 'sliders', name: 'الجهاز والدعم', items: ['فحص الجهاز', 'تحديث التطبيق', 'تثبيت التحديثات تلقائياً', 'تحديثات تجريبية', 'نسخة احتياطية للإعدادات', 'موقع SASTV (الشرح والتحديثات)', 'تواصل مع المطور', 'الإصدار'] }
  ];
  var setCat = 'prayer';
  function setIndex(label) { for (var i = 0; i < SETTINGS.length; i++) if (SETTINGS[i].label === label) return i; return -1; }
  function renderSettings() {
    var box = $('setList'), fi = focused && focused.dataset ? focused.dataset.i : null, fc = focused && focused.dataset ? focused.dataset.cat : null;
    box.innerHTML = '';
    var nav = el('div', 'set-nav'), panel = el('div', 'set-panel');
    box.appendChild(nav); box.appendChild(panel);
    // أي إعداد ما انحط في قسم يروح لـ «عام» عشان ما يضيع
    var placed = {};
    SET_CATS.forEach(function (c) { c.items.forEach(function (l) { placed[l] = 1; }); });
    SET_CATS.forEach(function (c) {
      var n = el('div', 'set-tab f' + (c.id === setCat ? ' on' : ''), '<span class="si">' + icon(c.icon) + '</span><b>' + c.name + '</b>');
      n.dataset.cat = c.id;
      n._act = function () { openSetCat(c.id, true); };
      nav.appendChild(n);
    });
    var cat = SET_CATS.filter(function (c) { return c.id === setCat; })[0] || SET_CATS[0];
    var labels = cat.items.slice();
    if (cat.id === 'general') SETTINGS.forEach(function (s) { if (!placed[s.label]) labels.push(s.label); });
    panel.appendChild(el('div', 'set-title', '<span>' + cat.name + '</span><small>◀ ▶ تغيير القيمة • OK تشغيل • رجوع للأقسام</small>'));
    labels.forEach(function (l) {
      var i = setIndex(l); if (i < 0) return;
      var s = SETTINGS[i], val;
      if (s.on) val = '<span class="sw' + (s.on() ? ' on' : '') + '"><i></i></span>';
      else if (s.action && s.get) val = '<span class="v info">' + esc(s.get()) + '</span>';
      else if (s.action) val = '<span class="go">' + icon('back') + '</span>';
      else if (s.info) val = '<span class="v info">' + esc(s.get()) + '</span>';
      else val = '<span class="v"><em>‹</em>' + esc(s.get()) + '<em>›</em></span>';
      var row = el('div', 'set f' + (s.info ? ' info' : ''), '<span class="si">' + icon(s.icon) + '</span><span class="sl">' + s.label + '</span>' + val);
      row.dataset.i = i;
      row._act = function () { if (s.ok) s.ok(); else if (s.action) s.action(); else if (s.change) { s.change(1); save(); renderSettings(); } };
      panel.appendChild(row);
    });
    if (current === 'settings') {
      if (fi != null && box.querySelector('[data-i="' + fi + '"]')) setFocus(box.querySelector('[data-i="' + fi + '"]'));
      else if (fc) setFocus(box.querySelector('[data-cat="' + fc + '"]'));
    }
    updateTileSubs();
  }
  function openSetCat(id, enter) {
    setCat = id; renderSettings();
    var first = $('setList').querySelector('.set-panel .set.f:not(.info)') || $('setList').querySelector('.set-panel .set.f');
    setFocus(enter && first ? first : $('setList').querySelector('[data-cat="' + id + '"]'));
  }
  hooks.settings = {
    enter: function () { checkOverlay(); checkHome(); renderSettings(); loadKiosk(); var t = $('setList').querySelector('[data-cat="' + setCat + '"]'); if (t) setFocus(t); },
    back: function () {
      // من داخل القسم: الرجوع يرجّعك لقائمة الأقسام، ومن القائمة يطلع من الإعدادات
      if (focused && focused.dataset && focused.dataset.i != null) { setFocus($('setList').querySelector('[data-cat="' + setCat + '"]')); return true; }
      return false;
    },
    key: function (k) {
      var onTab = focused && focused.dataset && focused.dataset.cat;
      if (onTab) {
        if (k === 'up' || k === 'down') {
          var tabs = [].slice.call($('setList').querySelectorAll('.set-tab')), ix = tabs.indexOf(focused) + (k === 'down' ? 1 : -1);
          if (ix >= 0 && ix < tabs.length) { setCat = tabs[ix].dataset.cat; renderSettings(); setFocus($('setList').querySelector('[data-cat="' + setCat + '"]')); }
          return true;
        }
        if (k === 'left' || k === 'ok') { openSetCat(focused.dataset.cat, true); return true; }
        return true;
      }
      if ((k === 'left' || k === 'right') && focused && focused.dataset.i != null) {
        var s = SETTINGS[focused.dataset.i];
        if (s.change) { s.change(k === 'left' ? 1 : -1); save(); renderSettings(); }
        else if (k === 'right') setFocus($('setList').querySelector('[data-cat="' + setCat + '"]'));
        return true;
      }
      return false;
    }
  };

