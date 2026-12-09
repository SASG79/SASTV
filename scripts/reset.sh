#!/usr/bin/env bash
# إرجاع واجهة التلفزيون الأصلية. الاستخدام: ./reset.sh 192.168.1.20
IP="$1"; [ -z "$IP" ] && { echo "الاستخدام: ./reset.sh <TV-IP>"; exit 1; }
adb connect "$IP:5555"
for p in com.google.android.apps.tv.launcherx com.google.android.tungsten.setupwraith com.google.android.leanbacklauncher; do
  adb -s "$IP:5555" shell pm enable "$p" || true
done
echo "تم. اضغط زر Home في الريموت."
