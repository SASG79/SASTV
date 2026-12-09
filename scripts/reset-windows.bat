@echo off
chcp 65001 >nul
echo ===== إرجاع واجهة التلفزيون الأصلية =====
set /p TVIP=اكتب عنوان IP للتلفزيون: 
adb connect %TVIP%:5555
adb -s %TVIP%:5555 shell pm enable com.google.android.apps.tv.launcherx
adb -s %TVIP%:5555 shell pm enable com.google.android.tungsten.setupwraith
adb -s %TVIP%:5555 shell pm enable com.google.android.leanbacklauncher
echo تم إرجاع الواجهة الأصلية. اضغط زر Home في الريموت.
pause
