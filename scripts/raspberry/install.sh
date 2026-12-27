#!/usr/bin/env bash
# ======================================================================
#  SASTV Remote — يحوّل رازبري باي مع شاشة لمس إلى ريموت ثابت للتلفزيون
# ----------------------------------------------------------------------
#  على رازبري باي (Raspberry Pi OS Lite، 64 بت، Bookworm أو أحدث):
#
#    curl -fsSL https://raw.githubusercontent.com/SASG79/SASTV/main/scripts/raspberry/install.sh \
#      | sudo bash -s -- --tv 10.10.50.86 --code 482913 --name majlis
#
#  الخيارات:
#    --tv <عنوان>      عنوان التلفزيون (يطلع في SASTV تحت الشاشة الرئيسية)
#    --code <٦ أرقام>  رمز الربط اللي يطلع في التلفزيون
#    --name <اسم>      اسم الريموت (حروف إنجليزية وأرقام)، الافتراضي: pi-remote
#    --no-lock         بدون قفل النظام (للتجربة). الافتراضي: النظام يصير للقراءة فقط
#    --keep-ssh        يخلي الدخول عن بعد (SSH) شغّال بعد القفل
#
#  وش يسوي:
#    - يشتغل الرازبري على لوحة تحكم SASTV مباشرة بالشاشة كاملة، بدون سطح مكتب
#    - لو التلفزيون طافي ينتظر لين يشتغل، ولو المتصفح علّق يرجع لحاله خلال ثوانٍ
#    - النظام للقراءة فقط: ما أحد يقدر يغيّر فيه، وانقطاع الكهرباء ما يخرّبه
#    - مراقب الجهاز (watchdog): لو النظام كله علّق يعيد التشغيل لحاله
#    - الإعدادات في ملف sastv-remote.txt بقسم الإقلاع، تعدّله من أي كمبيوتر
# ======================================================================
set -euo pipefail

TV=""; CODE=""; NAME="pi-remote"; LOCK=1; KEEP_SSH=0
say()  { printf '\033[1;33m▶ %s\033[0m\n' "$*"; }
ok()   { printf '  \033[32m✓ %s\033[0m\n' "$*"; }
die()  { printf '\033[31m✗ %s\033[0m\n' "$*" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --tv) TV="${2:-}"; shift 2 ;;
    --code) CODE="${2:-}"; shift 2 ;;
    --name) NAME="${2:-}"; shift 2 ;;
    --no-lock) LOCK=0; shift ;;
    --keep-ssh) KEEP_SSH=1; shift ;;
    -h|--help) sed -n 2,26p "$0"; exit 0 ;;
    *) die "خيار غير معروف: $1" ;;
  esac
done

[ "$(id -u)" = 0 ] || die "شغّله بـ sudo"
[[ "$TV" =~ ^[0-9]{1,3}(\.[0-9]{1,3}){3}$ ]] || die "اكتب عنوان التلفزيون: --tv 10.10.50.86"
[[ "$CODE" =~ ^[0-9]{6}$ ]] || die "اكتب رمز الربط (٦ أرقام): --code 482913"
[[ "$NAME" =~ ^[A-Za-z0-9_-]{2,32}$ ]] || die "الاسم حروف إنجليزية وأرقام بس: --name majlis"
grep -qi 'raspbian\|debian' /etc/os-release || die "هذا السكربت لـ Raspberry Pi OS"

BOOT=/boot/firmware; [ -d "$BOOT" ] || BOOT=/boot
CONF="$BOOT/sastv-remote.txt"

say "١/٦ تثبيت المتصفح والخطوط العربية"
apt-get update -qq
BROWSER=chromium-browser; apt-cache show chromium-browser >/dev/null 2>&1 || BROWSER=chromium
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends cage "$BROWSER" fonts-noto-core fonts-noto-color-emoji curl >/dev/null
BIN=$(command -v chromium-browser || command -v chromium) || die "تعذر تثبيت المتصفح"
ok "المتصفح: $BIN"

say "٢/٦ مستخدم خاص للريموت (بدون كلمة مرور ولا صلاحيات)"
id sastv >/dev/null 2>&1 || useradd -m -s /usr/sbin/nologin sastv
usermod -aG video,render,input sastv
passwd -l sastv >/dev/null
ok "المستخدم sastv"

say "٣/٦ ملف الإعدادات: $CONF"
cat > "$CONF" <<EOF
# إعدادات ريموت SASTV — تقدر تعدّلها من أي كمبيوتر (افتح بطاقة الذاكرة، قسم bootfs)
# عنوان التلفزيون (يطلع في SASTV تحت الشاشة الرئيسية)
TV_IP=$TV
# رمز الربط من التلفزيون (الإعدادات ← رمز ربط الجوال). لو فكّيت ربط الجوالات، حط الرمز الجديد هنا
PAIR_CODE=$CODE
# اسم الريموت
NAME=$NAME
EOF
ok "انحفظت"

say "٤/٦ تشغيل الريموت تلقائياً"
install -d /opt/sastv-remote
cat > /opt/sastv-remote/start.html <<'EOF'
<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SASTV</title>
<body style="margin:0;height:100vh;display:grid;place-items:center;background:#0b1220;color:#f3efe4;font-family:'Noto Sans Arabic',sans-serif;text-align:center">
<div><div style="font-size:3rem;color:#e8be5e;letter-spacing:.2em;font-weight:700">SASTV</div>
<p id="m" style="font-size:1.3rem">جاري الاتصال بالتلفزيون…</p><p id="s" style="color:#8f9bb3"></p></div>
<script>
// ننتظر لين يرد التلفزيون، بعدين نفتح لوحة التحكم ونربطها بالرمز
var q = new URLSearchParams(location.search), tv = q.get('tv'), n = 0;
var base = 'http://' + tv + ':8080';
document.getElementById('s').textContent = tv;
function tryTv() {
  n++;
  fetch(base + '/icon-192.png?t=' + Date.now(), { mode: 'no-cors', cache: 'no-store' })
    .then(function () { location.replace(base + '/p#c=' + q.get('c') + '&d=' + q.get('d') + '&n=' + encodeURIComponent(q.get('d'))); })
    .catch(function () {
      document.getElementById('m').textContent = n > 3 ? 'التلفزيون مو شغّال أو مو على نفس الشبكة… نحاول من جديد' : 'جاري الاتصال بالتلفزيون…';
      setTimeout(tryTv, 3000);
    });
}
tryTv();
</script></body></html>
EOF
cat > /opt/sastv-remote/launch.sh <<EOF
#!/bin/sh
# يقرأ الإعدادات (المفاتيح المعروفة بس، وكل قيمة تتفحص) ويفتح المتصفح على الشاشة كاملة
CONF="$CONF"
get() { grep -E "^\$1=" "\$CONF" 2>/dev/null | head -1 | cut -d= -f2- | tr -d '\r '; }
TV=\$(get TV_IP); CODE=\$(get PAIR_CODE); NAME=\$(get NAME)
printf '%s' "\$TV"   | grep -Eq '^[0-9]{1,3}(\.[0-9]{1,3}){3}\$' || TV=0.0.0.0
printf '%s' "\$CODE" | grep -Eq '^[0-9]{6}\$' || CODE=000000
printf '%s' "\$NAME" | grep -Eq '^[A-Za-z0-9_-]{2,32}\$' || NAME=pi-remote
rm -rf /tmp/sastv-browser
exec $BIN --kiosk --noerrdialogs --disable-infobars --no-first-run --disable-session-crashed-bubble \\
  --disable-features=Translate,TranslateUI,HardwareMediaKeyHandling --overscroll-history-navigation=0 --disable-pinch \\
  --check-for-update-interval=31536000 --password-store=basic --user-data-dir=/tmp/sastv-browser \\
  --ozone-platform=wayland --lang=ar \\
  "file:///opt/sastv-remote/start.html?tv=\$TV&c=\$CODE&d=\$NAME"
EOF
chmod 755 /opt/sastv-remote/launch.sh; chmod 644 /opt/sastv-remote/start.html

cat > /etc/systemd/system/sastv-remote.service <<'EOF'
[Unit]
Description=SASTV Remote (لوحة التحكم بالشاشة كاملة)
After=systemd-user-sessions.service network-online.target
Wants=network-online.target
Conflicts=getty@tty1.service

[Service]
User=sastv
PAMName=login
TTYPath=/dev/tty1
StandardInput=tty
StandardOutput=journal
UtmpIdentifier=tty1
UtmpMode=user
ExecStart=/usr/bin/cage -- /opt/sastv-remote/launch.sh
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF
systemctl disable getty@tty1.service >/dev/null 2>&1 || true
systemctl enable sastv-remote.service >/dev/null
ok "يشتغل مع كل تشغيل، ويرجع لحاله لو انقفل"

say "٥/٦ مراقب الجهاز (يعيد التشغيل لو النظام علّق)"
grep -q '^dtparam=watchdog=on' "$BOOT/config.txt" || echo 'dtparam=watchdog=on' >> "$BOOT/config.txt"
install -d /etc/systemd/system.conf.d
printf '[Manager]\nRuntimeWatchdogSec=15\nRebootWatchdogSec=2min\n' > /etc/systemd/system.conf.d/sastv-watchdog.conf
ok "مفعّل"

cat > /usr/local/sbin/sastv-unlock <<'EOF'
#!/bin/sh
# يفك قفل النظام عشان تحدّثه، وبعدها شغّل: sudo sastv-lock
raspi-config nonint do_overlayfs 1 && echo "انفك القفل. يعيد التشغيل…" && reboot
EOF
cat > /usr/local/sbin/sastv-lock <<'EOF'
#!/bin/sh
raspi-config nonint do_overlayfs 0 && echo "انقفل النظام. يعيد التشغيل…" && reboot
EOF
chmod 755 /usr/local/sbin/sastv-unlock /usr/local/sbin/sastv-lock

say "٦/٦ قفل النظام"
if [ "$LOCK" = 1 ]; then
  [ "$KEEP_SSH" = 1 ] || { raspi-config nonint do_ssh 1 >/dev/null 2>&1 && ok "الدخول عن بعد (SSH) انقفل"; }
  raspi-config nonint do_overlayfs 0 >/dev/null 2>&1 && ok "النظام صار للقراءة فقط (يتفعّل بعد إعادة التشغيل)" || printf '  ! تعذر تفعيل القراءة فقط، فعّله من: sudo raspi-config ← Performance ← Overlay File System\n'
else
  ok "بدون قفل (--no-lock)"
fi

printf '\n\033[1;32m✓ خلصنا. يعيد التشغيل خلال ٥ ثوانٍ، وبعدها يفتح ريموت SASTV.\033[0m\n'
printf '   لتعديل العنوان أو الرمز: عدّل %s من أي كمبيوتر.\n' "$CONF"
printf '   للتحديث لاحقاً: sudo sastv-unlock  ثم بعد التحديث: sudo sastv-lock\n\n'
sleep 5; reboot
