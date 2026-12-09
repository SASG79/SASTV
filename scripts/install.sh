#!/usr/bin/env bash
# SASTV — تثبيت من ماك أو لينكس. الاستخدام: ./install.sh 192.168.1.20 [--home]
set -e
IP="$1"; [ -z "$IP" ] && { echo "الاستخدام: ./install.sh <TV-IP> [--home]"; exit 1; }
adb connect "$IP:5555"
adb -s "$IP:5555" install -r SASTV.apk
adb -s "$IP:5555" shell am start -n sa.sastv/.MainActivity
if [ "$2" = "--home" ]; then
  for p in com.google.android.apps.tv.launcherx com.google.android.tungsten.setupwraith com.google.android.leanbacklauncher; do
    adb -s "$IP:5555" shell pm disable-user --user 0 "$p" || true
  done
  echo "صار SASTV الواجهة الرئيسية. للإرجاع: ./reset.sh $IP"
fi
