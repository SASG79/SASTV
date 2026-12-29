package sa.sastv;

import android.app.ActivityManager;
import android.app.AlarmManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.os.Build;
import android.os.SystemClock;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;

/**
 * «فحص الجهاز» في الإعدادات: معلومات للقراءة فقط عن الذاكرة والتخزين والشبكة والصلاحيات
 * وجدول الأذان والأعطال. ما فيه أي بيانات شخصية، وما يطلع من التلفزيون إلا لواجهة SASTV نفسها.
 */
final class Diag {
    private Diag() { }

    private static final long MB = 1024L * 1024L;

    @SuppressWarnings("deprecation")
    static String json(Context ctx, int serverActive, int serverPool) {
        JSONObject o = new JSONObject();
        try {
            // الذاكرة
            ActivityManager am = (ActivityManager) ctx.getSystemService(Context.ACTIVITY_SERVICE);
            ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
            if (am != null) am.getMemoryInfo(mi);
            o.put("memTotal", Build.VERSION.SDK_INT >= 16 ? mi.totalMem / MB : -1);
            o.put("memAvail", mi.availMem / MB);
            o.put("memLow", mi.lowMemory);
            o.put("memThreshold", mi.threshold / MB);
            o.put("memClass", am != null ? am.getMemoryClass() : -1);
            o.put("lowRamDevice", Build.VERSION.SDK_INT >= 19 && am != null && am.isLowRamDevice());
            Runtime rt = Runtime.getRuntime();
            o.put("heapUsed", (rt.totalMemory() - rt.freeMemory()) / MB);
            o.put("heapMax", rt.maxMemory() / MB);
            try {
                android.os.Debug.MemoryInfo[] pm = am == null ? null : am.getProcessMemoryInfo(new int[]{ android.os.Process.myPid() });
                o.put("appPss", pm != null && pm.length > 0 ? pm[0].getTotalPss() / 1024 : -1);
            } catch (Exception e) { o.put("appPss", -1); }

            // الجهاز
            o.put("cores", Runtime.getRuntime().availableProcessors());
            o.put("sdk", Build.VERSION.SDK_INT);
            o.put("android", Build.VERSION.RELEASE.replaceAll("[^0-9.]", ""));
            o.put("device", (Build.MANUFACTURER + " " + Build.MODEL).replaceAll("[^A-Za-z0-9 ._()-]", "").trim());
            o.put("abi", Build.VERSION.SDK_INT >= 21 && Build.SUPPORTED_ABIS.length > 0 ? Build.SUPPORTED_ABIS[0] : Build.CPU_ABI);
            o.put("uptimeH", SystemClock.elapsedRealtime() / 3600000L);
            o.put("appUpMin", Build.VERSION.SDK_INT >= 24 ? (SystemClock.elapsedRealtime() - android.os.Process.getStartElapsedRealtime()) / 60000L : -1);

            // التخزين
            File files = ctx.getFilesDir();
            o.put("storageFree", files.getUsableSpace() / MB);
            o.put("storageTotal", files.getTotalSpace() / MB);
            o.put("mediaMb", size(new File(files, "media")) / MB);
            o.put("cacheMb", size(ctx.getCacheDir()) / MB);

            // الشبكة
            ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
            NetworkInfo ni = cm == null ? null : cm.getActiveNetworkInfo();
            o.put("netUp", ni != null && ni.isConnected());
            o.put("netType", ni == null ? "" : ni.getTypeName().replaceAll("[^A-Za-z_]", ""));

            // متصفح النظام (WebView)
            String wv = "";
            try {
                PackageInfo wp = Build.VERSION.SDK_INT >= 26 ? android.webkit.WebView.getCurrentWebViewPackage() : null;
                if (wp == null) wp = ctx.getPackageManager().getPackageInfo("com.google.android.webview", 0);
                if (wp != null) wv = wp.versionName;
            } catch (Exception ignored) { }
            o.put("webview", wv == null ? "" : wv.replaceAll("[^0-9.]", ""));

            // الصلاحيات
            o.put("overlay", AdhanService.canOverlay(ctx));
            o.put("homeKeeper", HomeKeeper.enabled(ctx));
            boolean exact = true;
            if (Build.VERSION.SDK_INT >= 31) {
                AlarmManager alarm = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                exact = alarm != null && alarm.canScheduleExactAlarms();
            }
            o.put("exactAlarms", exact);

            // جدول الأذان المحفوظ عند النظام
            long now = System.currentTimeMillis(), next = 0, last = 0;
            int count = 0;
            try {
                String raw = AdhanScheduler.raw(ctx);
                if (!"null".equals(raw)) {
                    JSONArray items = new JSONObject(raw).optJSONArray("items");
                    if (items != null) for (int i = 0; i < items.length(); i++) {
                        long at = items.getJSONObject(i).optLong("at", 0);
                        if (at > now) { count++; if (next == 0 || at < next) next = at; }
                        if (at > last) last = at;
                    }
                }
            } catch (Exception ignored) { }
            o.put("schedNext", next);
            o.put("schedLast", last);
            o.put("schedCount", count);

            // الاستقرار
            SharedPreferences cp = ctx.getSharedPreferences("sastv_crash", Context.MODE_PRIVATE);
            o.put("crashes", cp.getInt("count", 0));
            o.put("lastCrash", cp.getString("last", ""));
            o.put("lastCrashAt", cp.getLong("lastAt", 0));
            o.put("safeMode", MainActivity.isSafeMode());
            o.put("serverActive", serverActive);
            o.put("serverPool", serverPool);
            o.put("paired", Pairing.count(ctx));
        } catch (Exception e) {
            try { o.put("error", String.valueOf(e.getClass().getSimpleName())); } catch (Exception ignored) { }
        }
        return o.toString();
    }

    /** يمسح الملفات المؤقتة (cache) بس، الإعدادات والملفات المرفوعة ما تنلمس */
    static long clearCache(Context ctx) {
        long before = size(ctx.getCacheDir());
        File[] list = ctx.getCacheDir().listFiles();
        if (list != null) for (File f : list) delete(f, 0);
        return (before - size(ctx.getCacheDir())) / MB;
    }

    private static void delete(File f, int depth) {
        if (depth > 8) return;
        if (f.isDirectory()) { File[] l = f.listFiles(); if (l != null) for (File c : l) delete(c, depth + 1); }
        //noinspection ResultOfMethodCallIgnored
        f.delete();
    }

    private static long size(File f) { return size(f, 0); }

    private static long size(File f, int depth) {
        if (f == null || !f.exists() || depth > 8) return 0;
        if (f.isFile()) return f.length();
        long s = 0;
        File[] l = f.listFiles();
        if (l != null) for (File c : l) s += size(c, depth + 1);
        return s;
    }
}
