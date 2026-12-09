@echo off
chcp 65001 >nul
echo ===== SASTV - تثبيت على التلفزيون =====
echo 1) فعّل خيارات المطور في التلفزيون وشغّل تصحيح الأخطاء عبر الشبكة (ADB)
echo 2) تأكد أن adb.exe و SASTV.apk في نفس المجلد
set /p TVIP=اكتب عنوان IP للتلفزيون: 
adb connect %TVIP%:5555
adb -s %TVIP%:5555 install -r SASTV.apk
adb -s %TVIP%:5555 shell am start -n sa.sastv/.MainActivity
echo.
set /p MAKEHOME=تبي تخلي SASTV الواجهة الرئيسية (زر Home)؟ (y/n): 
if /i "%MAKEHOME%"=="y" (
  adb -s %TVIP%:5555 shell pm disable-user --user 0 com.google.android.apps.tv.launcherx
  adb -s %TVIP%:5555 shell pm disable-user --user 0 com.google.android.tungsten.setupwraith
  adb -s %TVIP%:5555 shell pm disable-user --user 0 com.google.android.leanbacklauncher
  echo تم. للرجوع للواجهة الأصلية شغّل reset-windows.bat
)
pause
