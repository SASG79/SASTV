# =====================================================================
#  SASTV — تجهيز جهاز Android TV / Google TV من ويندوز
#  يحتاج adb.exe (Android platform-tools) في نفس المجلد أو في PATH.
#
#  مثال:
#    powershell -ExecutionPolicy Bypass -File setup-windows.ps1 -Ip 192.168.1.50 -Name "بيت سعيد" -Welcome "حيّاكم الله" -City riyadh
#    powershell -ExecutionPolicy Bypass -File setup-windows.ps1 -Ip 192.168.1.50 -Lock -Pin 2580 -Apps "com.google.android.youtube.tv,net.mbc.shahid.androidtv"
# =====================================================================
param(
  [Parameter(Mandatory = $true)][string]$Ip,
  [string]$Name = "",
  [string]$Welcome = "",
  [string]$City = "",
  [switch]$Lock,
  [string]$Pin = "",
  [string]$Apps = "",
  [switch]$KeepGoogleHome,
  [string]$Apk = ""
)
$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
function Die($m) { Write-Host "`n✗ $m" -ForegroundColor Red; exit 1 }
function Ok($m) { Write-Host "  ✓ $m" -ForegroundColor Green }
function Warn($m) { Write-Host "  ! $m" -ForegroundColor Yellow }

if (-not (Get-Command adb -ErrorAction SilentlyContinue) -and -not (Test-Path ".\adb.exe")) { Die "ما لقيت adb. نزّل platform-tools من موقع أندرويد وحط هذا الملف داخله" }
$adb = if (Test-Path ".\adb.exe") { ".\adb.exe" } else { "adb" }
if ($Lock -and $Pin -notmatch '^[0-9]{4,8}$') { Die "وضع القفل يحتاج رمز: -Pin من ٤ إلى ٨ أرقام" }
if ($City -and $City -notmatch '^[a-z_]{2,20}$') { Die "اسم المدينة لازم بالإنجليزي، مثل riyadh" }
$dev = if ($Ip -like "*:*") { $Ip } else { "${Ip}:5555" }
function A { & $adb -s $dev @args }

Write-Host "`n▶ ١/٦ الاتصال بالجهاز $dev (وافق على رسالة السماح في شاشة التلفزيون)"
& $adb connect $dev | Out-Null
$state = ""
for ($i = 0; $i -lt 10; $i++) { $state = (& $adb -s $dev get-state 2>$null); if ($state -eq "device") { break }; Start-Sleep 2 }
if ($state -ne "device") { Die "ما قدرت أتصل. تأكد من العنوان وتفعيل تصحيح الشبكة في خيارات المطوّر" }
$sdk = [int]((A shell getprop ro.build.version.sdk) -replace '\s', '')
Ok "متصل (أندرويد API $sdk)"

Write-Host "▶ ٢/٦ تنزيل SASTV وتثبيته"
if (-not $Apk) { $Apk = Join-Path $env:TEMP "SASTV.apk"; Invoke-WebRequest "https://sastv.i-qr.in/download" -OutFile $Apk -UseBasicParsing }
if (-not (Test-Path $Apk)) { Die "ما لقيت ملف التطبيق" }
if ($sdk -ge 23) { A install -r -g $Apk | Out-Null } else { A install -r $Apk | Out-Null }
Ok "تم التثبيت"

Write-Host "▶ ٣/٦ الأذونات"
A shell appops set sa.sastv SYSTEM_ALERT_WINDOW allow | Out-Null; Ok "العرض فوق التطبيقات"
A shell appops set sa.sastv REQUEST_INSTALL_PACKAGES allow | Out-Null; Ok "تثبيت التحديثات"
A shell appops set sa.sastv SCHEDULE_EXACT_ALARM allow 2>$null | Out-Null
A shell pm grant sa.sastv android.permission.POST_NOTIFICATIONS 2>$null | Out-Null

$owner = $false
if ($Lock) {
  Write-Host "▶ ٤/٦ القفل الكامل"
  $out = (A shell dpm set-device-owner sa.sastv/.AdminReceiver 2>&1) -join " "
  if ($out -match "(?i)success|already") { $owner = $true; Ok "تفعّل القفل الكامل" }
  else { Warn "ما تفعّل القفل الكامل (غالباً فيه حساب قوقل). أعد ضبط المصنع واختر «تلفزيون أساسي» بدون حساب. بنكمل بالقفل داخل الواجهة." }
} else { Write-Host "▶ ٤/٦ بدون قفل" }

Write-Host "▶ ٥/٦ SASTV الواجهة الرئيسية"
A shell cmd package set-home-activity sa.sastv/.MainActivity 2>$null | Out-Null; Ok "صار SASTV الواجهة الرئيسية"
if (-not $KeepGoogleHome) {
  foreach ($p in "com.google.android.apps.tv.launcherx", "com.google.android.tungsten.setupwraith", "com.google.android.leanbacklauncher") { A shell pm disable-user --user 0 $p 2>$null | Out-Null }
  Ok "عطّلت واجهة قوقل (ترجع بـ reset-windows.bat)"
}

Write-Host "▶ ٦/٦ الإعدادات الأولية"
$settings = [ordered]@{ bgAdhan = $true; autostart = $true }
if ($Name) { $settings.brand = $Name }
if ($Welcome) { $settings.welcomeMsg = $Welcome; $settings.welcome = $true }
if ($City) { $settings.city = $City }
if ($Lock) {
  $settings.pin = $Pin; $settings.kiosk = $true
  $settings.kioskApps = @($Apps -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ -match '^[A-Za-z0-9_.]{3,120}$' })
}
$json = (@{ app = "SASTV"; settings = $settings } | ConvertTo-Json -Compress -Depth 4)
$b64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($json))
A shell am start -n sa.sastv/.MainActivity --es setup64 $b64 | Out-Null
Ok "أُرسلت الإعدادات"

Write-Host "`n✅ الجهاز جاهز." -ForegroundColor Green
if ($Lock) { if ($owner) { Write-Host "   القفل: كامل (الرمز: $Pin)" } else { Write-Host "   القفل: داخل الواجهة (الرمز: $Pin)" } }
Write-Host "   لوحة التحكم من الجوال: http://$($dev.Split(':')[0]):8080/p"
