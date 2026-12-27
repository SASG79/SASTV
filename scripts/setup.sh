#!/usr/bin/env bash
# =====================================================================
#  SASTV — تجهيز جهاز Android TV / Google TV كجهاز SASTV جاهز
#  من ماك أو لينكس. يحتاج adb (Android platform-tools).
#
#  الاستخدام:
#    ./setup.sh <عنوان-الجهاز> [خيارات]
#
#  أمثلة:
#    ./setup.sh 192.168.1.50
#    ./setup.sh 192.168.1.50 --name "بيت سعيد" --welcome "حيّاكم الله" --city riyadh
#    ./setup.sh 192.168.1.50 --lock --pin 2580 --apps "com.google.android.youtube.tv,net.mbc.shahid.androidtv"
#
#  الخيارات:
#    --name "..."        اسم الواجهة (بدل SASTV)
#    --welcome "..."     رسالة الترحيب
#    --city <id>         المدينة: riyadh, jeddah, makkah, madinah, dammam ... (من قائمة SASTV)
#    --lock              وضع القفل: ما ينفتح إلا SASTV والتطبيقات المسموحة
#    --pin <رقم>         رمز القفل (٤ إلى ٨ أرقام) — لازم مع --lock
#    --apps "a,b,c"      التطبيقات المسموحة في وضع القفل (أسماء الحزم)
#    --keep-google-home  لا تعطّل واجهة قوقل الأصلية
#    --apk <ملف>         استخدم ملف APK عندك بدل التنزيل
# =====================================================================
set -u

say()  { printf '%s\n' "$*"; }
ok()   { printf '  ✓ %s\n' "$*"; }
warn() { printf '  ! %s\n' "$*"; }
die()  { printf '\n✗ %s\n' "$*"; exit 1; }

[ $# -lt 1 ] && { sed -n '2,25p' "$0" | sed 's/^# \{0,1\}//'; exit 1; }

IP="$1"; shift
NAME=""; WELCOME=""; CITY=""; LOCK=0; PIN=""; APPS=""; KEEP_HOME=0; APK=""
while [ $# -gt 0 ]; do
  case "$1" in
    --name) NAME="${2:-}"; shift 2 ;;
    --welcome) WELCOME="${2:-}"; shift 2 ;;
    --city) CITY="${2:-}"; shift 2 ;;
    --lock) LOCK=1; shift ;;
    --pin) PIN="${2:-}"; shift 2 ;;
    --apps) APPS="${2:-}"; shift 2 ;;
    --keep-google-home) KEEP_HOME=1; shift ;;
    --apk) APK="${2:-}"; shift 2 ;;
    *) die "خيار غير معروف: $1" ;;
  esac
done

command -v adb >/dev/null 2>&1 || die "ما لقيت adb. ثبّته: brew install android-platform-tools (ماك) أو sudo apt install adb (لينكس)"
if [ "$LOCK" = 1 ]; then
  printf '%s' "$PIN" | grep -Eq '^[0-9]{4,8}$' || die "وضع القفل يحتاج رمز: --pin من ٤ إلى ٨ أرقام"
fi
[ -n "$CITY" ] && { printf '%s' "$CITY" | grep -Eq '^[a-z_]{2,20}$' || die "اسم المدينة لازم بالإنجليزي، مثل riyadh"; }

case "$IP" in *:*) DEV="$IP" ;; *) DEV="$IP:5555" ;; esac
A() { adb -s "$DEV" "$@"; }

say ""
say "▶ ١/٦ الاتصال بالجهاز $DEV"
say "   (فعّل في الجهاز: خيارات المطوّر ← تصحيح USB وتصحيح الشبكة، ووافق على رسالة السماح في الشاشة)"
adb connect "$DEV" >/dev/null 2>&1
for i in 1 2 3 4 5 6 7 8 9 10; do
  STATE=$(adb -s "$DEV" get-state 2>/dev/null || true)
  [ "$STATE" = "device" ] && break
  sleep 2
done
[ "$STATE" = "device" ] || die "ما قدرت أتصل. تأكد من العنوان، ومن تفعيل تصحيح الشبكة، ومن الموافقة على رسالة السماح في الجهاز"
SDK=$(A shell getprop ro.build.version.sdk | tr -d '\r')
MODEL=$(A shell getprop ro.product.model | tr -d '\r')
ok "متصل: $MODEL (أندرويد API $SDK)"
[ "${SDK:-0}" -ge 21 ] || die "الجهاز قديم: SASTV يحتاج أندرويد ٥ أو أحدث"

say "▶ ٢/٦ تنزيل SASTV وتثبيته"
if [ -z "$APK" ]; then
  APK="$(mktemp -d)/SASTV.apk"
  curl -fL --progress-bar "https://sastv.i-qr.in/download" -o "$APK" || die "تعذر تنزيل التطبيق. نزّله يدوياً من sastv.i-qr.in واستخدم --apk"
fi
[ -f "$APK" ] || die "ما لقيت الملف: $APK"
if [ "$SDK" -ge 23 ]; then A install -r -g "$APK" >/dev/null || die "فشل التثبيت"; else A install -r "$APK" >/dev/null || die "فشل التثبيت"; fi
ok "تم التثبيت"

say "▶ ٣/٦ الأذونات (العرض فوق التطبيقات، التحديث، المنبهات)"
A shell appops set sa.sastv SYSTEM_ALERT_WINDOW allow >/dev/null 2>&1 && ok "العرض فوق التطبيقات (للأذان والرسائل)" || warn "ما قدرت أفعّل العرض فوق التطبيقات، فعّله من الإعدادات"
A shell appops set sa.sastv REQUEST_INSTALL_PACKAGES allow >/dev/null 2>&1 && ok "تثبيت التحديثات"
A shell appops set sa.sastv SCHEDULE_EXACT_ALARM allow >/dev/null 2>&1 || true
A shell pm grant sa.sastv android.permission.POST_NOTIFICATIONS >/dev/null 2>&1 || true

OWNER=0
if [ "$LOCK" = 1 ]; then
  say "▶ ٤/٦ القفل الكامل (مالك الجهاز)"
  OUT=$(A shell dpm set-device-owner sa.sastv/.AdminReceiver 2>&1 | tr -d '\r')
  if printf '%s' "$OUT" | grep -qi "success"; then
    OWNER=1; ok "تفعّل القفل الكامل"
  elif printf '%s' "$OUT" | grep -qi "already"; then
    OWNER=1; ok "القفل الكامل مفعّل من قبل"
  else
    warn "ما تفعّل القفل الكامل. السبب غالباً أن فيه حساب قوقل مسجّل في الجهاز."
    warn "الحل: أعد ضبط المصنع، وفي التجهيز الأولي اختر «تلفزيون أساسي» بدون حساب، ثم شغّل السكربت مرة ثانية."
    warn "بنكمل بالقفل داخل الواجهة: الإعدادات برمز، والتطبيقات المسموحة بس."
  fi
else
  say "▶ ٤/٦ بدون قفل (تقدر تفعّله بعدين من إعدادات SASTV)"
fi

say "▶ ٥/٦ SASTV الواجهة الرئيسية"
A shell cmd package set-home-activity sa.sastv/.MainActivity >/dev/null 2>&1 && ok "صار SASTV الواجهة الرئيسية" || warn "اضغط زر Home في الريموت واختر SASTV ثم «دائماً»"
if [ "$KEEP_HOME" = 0 ]; then
  for p in com.google.android.apps.tv.launcherx com.google.android.tungsten.setupwraith com.google.android.leanbacklauncher; do
    A shell pm disable-user --user 0 "$p" >/dev/null 2>&1 && ok "عطّلت $p (يرجع بـ ./reset.sh)"
  done
fi

say "▶ ٦/٦ الإعدادات الأولية"
esc() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'; }
JSON="{\"app\":\"SASTV\",\"settings\":{"
SEP=""
add() { JSON="$JSON$SEP$1"; SEP=","; }
[ -n "$NAME" ] && add "\"brand\":\"$(esc "$NAME")\""
[ -n "$WELCOME" ] && add "\"welcomeMsg\":\"$(esc "$WELCOME")\",\"welcome\":true"
[ -n "$CITY" ] && add "\"city\":\"$CITY\""
add "\"bgAdhan\":true,\"autostart\":true"
if [ "$LOCK" = 1 ]; then
  add "\"pin\":\"$PIN\",\"kiosk\":true"
  LIST=""; S2=""
  IFS=',' read -r -a PK <<< "$APPS"
  for p in "${PK[@]:-}"; do
    p=$(printf '%s' "$p" | tr -d ' ')
    printf '%s' "$p" | grep -Eq '^[A-Za-z0-9_.]{3,120}$' && { LIST="$LIST$S2\"$p\""; S2=","; }
  done
  add "\"kioskApps\":[$LIST]"
fi
JSON="$JSON}}"
B64=$(printf '%s' "$JSON" | base64 | tr -d '\n')
A shell am start -n sa.sastv/.MainActivity --es setup64 "$B64" >/dev/null 2>&1 && ok "أُرسلت الإعدادات وانفتحت الواجهة"

say ""
say "✅ الجهاز جاهز."
[ -n "$NAME" ] && say "   الاسم: $NAME"
[ "$LOCK" = 1 ] && { [ "$OWNER" = 1 ] && say "   القفل: كامل 🔒 (الرمز: $PIN)" || say "   القفل: داخل الواجهة 🔒 (الرمز: $PIN)"; }
say "   لوحة التحكم من الجوال: http://$(printf '%s' "$DEV" | cut -d: -f1):8080/p"
say "   للإرجاع لواجهة قوقل: ./reset.sh $(printf '%s' "$DEV" | cut -d: -f1)"
[ "$OWNER" = 1 ] && say "   لإلغاء القفل الكامل نهائياً: إعدادات SASTV ← وضع القفل ← القفل الكامل (بالرمز)"
