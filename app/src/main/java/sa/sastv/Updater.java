package sa.sastv;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * التحديث من GitHub Releases:
 * يفحص آخر إصدار منشور، وإذا كان أحدث من المثبّت ينزّل SASTV.apk ويفتح نافذة التثبيت.
 * أندرويد يطلب ضغطة موافقة واحدة من صاحب الجهاز، ولا يسمح بتثبيت صامت.
 */
public class Updater {

    public static final String REPO = "SASG79/SASTV";
    private static final String API = "https://api.github.com/repos/" + REPO + "/releases/latest";
    private static final long CHECK_EVERY = 6L * 3600 * 1000;

    private static Updater instance;
    private final Context ctx;

    private volatile String state = "idle";   // idle | checking | latest | available | downloading | ready | needs_permission | error
    private volatile String latest = "";
    private volatile String notes = "";
    private volatile String apkUrl = "";
    private volatile int progress = 0;
    private volatile String readyFor = "";
    private volatile String error = "";
    private volatile long lastCheck = 0;

    public static synchronized Updater get(Context c) {
        if (instance == null) instance = new Updater(c.getApplicationContext());
        return instance;
    }

    private Updater(Context c) {
        ctx = c;
        Thread t = new Thread(new Runnable() {
            @Override public void run() {
                try { Thread.sleep(20000); } catch (InterruptedException ignored) { }
                while (true) {
                    if (System.currentTimeMillis() - lastCheck > CHECK_EVERY) check();
                    try { Thread.sleep(10 * 60 * 1000); } catch (InterruptedException ignored) { }
                }
            }
        }, "sastv-updater");
        t.setDaemon(true);
        t.start();
    }

    public String current() {
        try {
            PackageInfo pi = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
            return pi.versionName;
        } catch (Exception e) { return "0"; }
    }

    public synchronized String statusJson() {
        try {
            JSONObject o = new JSONObject();
            o.put("state", state);
            o.put("current", current());
            o.put("latest", latest);
            o.put("notes", notes);
            o.put("progress", progress);
            o.put("error", error);
            return o.toString();
        } catch (Exception e) { return "{\"state\":\"error\"}"; }
    }

    /**
     * اتصال بـ GitHub يشتغل حتى في التلفزيونات القديمة: GitHub صار يستخدم شهادات Let's Encrypt،
     * وأندرويد ٦ وأقدم ما يعرف جذورها، فنستخدم الجذور المضمّنة في التطبيق (نفس وسيط الصور).
     * التحويلات نتبعها بأنفسنا عشان كل خطوة تاخذ نفس الشهادات، ولمواقع GitHub بس.
     */
    private HttpURLConnection openGitHub(String url, int connectMs, int readMs) throws java.io.IOException {
        URL u = new URL(url);
        for (int hop = 0; hop < 6; hop++) {
            String h = u.getHost().toLowerCase(java.util.Locale.ROOT);
            boolean ok = "https".equals(u.getProtocol()) && (h.equals("github.com") || h.equals("api.github.com") || h.endsWith(".githubusercontent.com"));
            if (!ok) throw new java.io.IOException("رابط غير متوقع: " + h);
            HttpURLConnection c = (HttpURLConnection) u.openConnection();
            if (c instanceof javax.net.ssl.HttpsURLConnection) {
                try { ((javax.net.ssl.HttpsURLConnection) c).setSSLSocketFactory(Proxy.factory(ctx)); } catch (Exception ignored) { }
            }
            c.setInstanceFollowRedirects(false);
            c.setRequestProperty("User-Agent", "SASTV-Updater");
            c.setConnectTimeout(connectMs);
            c.setReadTimeout(readMs);
            int code = c.getResponseCode();
            if (code >= 300 && code < 400) {
                String loc = c.getHeaderField("Location");
                c.disconnect();
                if (loc == null) throw new java.io.IOException("تحويل بدون رابط");
                u = new URL(u, loc);
                continue;
            }
            return c;
        }
        throw new java.io.IOException("تحويلات كثيرة");
    }

    /** يفحص GitHub (يُستدعى من خيط خلفي) */
    public void check() {
        if ("downloading".equals(state)) return;
        String before = state;
        state = "checking";
        lastCheck = System.currentTimeMillis();
        try {
            // التحديثات التجريبية: آخر إصدار حتى لو معلّم «تجريبي»، وإلا آخر إصدار منشور للكل بس
            boolean beta = Prefs.betaUpdates(ctx);
            HttpURLConnection c = openGitHub(beta ? "https://api.github.com/repos/" + REPO + "/releases?per_page=10" : API, 15000, 15000);
            if (c.getResponseCode() != 200) { state = "latest"; error = "no release (" + c.getResponseCode() + ")"; return; }
            String txt = readAll(c.getInputStream());
            JSONObject rel = null;
            if (beta) {
                JSONArray all = new JSONArray(txt);
                for (int i = 0; i < all.length(); i++) {
                    JSONObject r = all.getJSONObject(i);
                    if (r.optBoolean("draft", false)) continue;
                    String t = r.optString("tag_name", "").replaceFirst("^[vV]", "");
                    if (rel == null || newer(t, rel.optString("tag_name", "").replaceFirst("^[vV]", ""))) rel = r;
                }
                if (rel == null) { state = "latest"; error = "no release"; return; }
            } else rel = new JSONObject(txt);
            String tag = rel.optString("tag_name", "").replaceFirst("^[vV]", "");
            String url = "";
            JSONArray assets = rel.optJSONArray("assets");
            if (assets != null) {
                for (int i = 0; i < assets.length(); i++) {
                    JSONObject a = assets.getJSONObject(i);
                    if (a.optString("name", "").toLowerCase().endsWith(".apk")) { url = a.optString("browser_download_url", ""); break; }
                }
            }
            latest = tag;
            notes = rel.optString("body", "");
            // نقبل الرابط من إصدارات مستودعنا في GitHub بس
            if (!url.toLowerCase(java.util.Locale.ROOT).startsWith(("https://github.com/" + REPO + "/releases/download/").toLowerCase(java.util.Locale.ROOT))) url = "";
            apkUrl = url;
            error = "";
            state = (!url.isEmpty() && newer(tag, current())) ? "available" : "latest";
            // الملف نازل ومنتظر الموافقة: نخليه «جاهز» عشان ما ينزل مرة ثانية
            if ("available".equals(state) && "ready".equals(before) && tag.equals(readyFor)) state = "ready";
        } catch (Exception e) {
            state = "error";
            error = String.valueOf(e.getMessage());
        }
    }

    /** ينزّل التحديث ثم يفتح نافذة التثبيت */
    private final java.util.concurrent.atomic.AtomicBoolean busy = new java.util.concurrent.atomic.AtomicBoolean(false);

    public void install() {
        if (apkUrl.isEmpty() || !busy.compareAndSet(false, true)) return;
        try { doInstall(); } finally { busy.set(false); }
    }

    private void doInstall() {
        if (Build.VERSION.SDK_INT >= 26 && !ctx.getPackageManager().canRequestPackageInstalls()) {
            state = "needs_permission";
            try {
                Intent p = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + ctx.getPackageName()));
                p.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(p);
            } catch (Exception ignored) { }
            return;
        }
        // أندرويد 7+: من مجلد التطبيق الخاص عبر FileProvider
        // أندرويد 5 و6: مثبّت النظام ما يقرأ روابط content://، فنحفظه في التخزين الخارجي الخاص بالتطبيق
        boolean legacy = Build.VERSION.SDK_INT < 24;
        File base = legacy && ctx.getExternalCacheDir() != null ? ctx.getExternalCacheDir() : ctx.getCacheDir();
        File dir = new File(base, "updates");
        File apk = new File(dir, "SASTV.apk");
        // نافذة التثبيت انقفلت (رجوع أو شاشة ثانية غطتها) والملف نازل: نفتحها مرة ثانية بدون تنزيل
        if ("ready".equals(state) && latest.equals(readyFor) && apk.isFile() && verify(apk) == null) {
            try { openInstaller(apk, legacy); } catch (Exception e) { state = "error"; error = String.valueOf(e.getMessage()); }
            return;
        }
        state = "downloading";
        progress = 0;
        try {
            if (!dir.exists()) dir.mkdirs();
            HttpURLConnection c = openGitHub(apkUrl, 20000, 30000);
            if (c.getResponseCode() != 200) { int rc = c.getResponseCode(); c.disconnect(); throw new java.io.IOException("GitHub رد بـ " + rc); }
            int total = c.getContentLength();
            long done = 0;
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(apk)) {
                byte[] buf = new byte[32768];
                int n;
                while ((n = in.read(buf)) > 0) {
                    done += n;
                    if (done > 200L * 1024 * 1024) throw new java.io.IOException("الملف كبير بشكل غير طبيعي");
                    out.write(buf, 0, n);
                    if (total > 0) progress = (int) (done * 100 / total);
                }
            } finally { c.disconnect(); }
            if (total > 0 && done != total) { apk.delete(); throw new java.io.IOException("التنزيل ما كمل"); }
            String bad = verify(apk);
            if (bad != null) { apk.delete(); throw new java.io.IOException(bad); }
            state = "ready";
            readyFor = latest;
            progress = 100;
            openInstaller(apk, legacy);
        } catch (Exception e) {
            state = "error";
            error = String.valueOf(e.getMessage());
        }
    }

    private void openInstaller(File apk, boolean legacy) {
        {
            Uri uri;
            if (legacy) {
                apk.setReadable(true, false);
                uri = Uri.fromFile(apk);
            } else {
                uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".files", apk);
            }
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(i);
        }
    }

    /** يتأكد قبل التثبيت: نفس اسم الحزمة، ونسخة أحدث، ونفس التوقيع. يرجع null إذا كل شي سليم */
    @SuppressWarnings("deprecation")
    private String verify(File apk) {
        try {
            android.content.pm.PackageManager pm = ctx.getPackageManager();
            PackageInfo np = pm.getPackageArchiveInfo(apk.getPath(), android.content.pm.PackageManager.GET_SIGNATURES);
            PackageInfo cp = pm.getPackageInfo(ctx.getPackageName(), android.content.pm.PackageManager.GET_SIGNATURES);
            if (np == null) return "ملف التحديث تالف";
            if (!ctx.getPackageName().equals(np.packageName)) return "ملف التحديث مو لـ SASTV";
            if (np.versionCode <= cp.versionCode) return "ملف التحديث مو أحدث من المثبّت";
            // بعض الأجهزة ما ترجع توقيع ملف APK قبل تثبيته، وقتها مثبّت النظام نفسه يرفض أي توقيع مختلف
            if (np.signatures != null && np.signatures.length > 0 && cp.signatures != null
                    && !java.util.Arrays.equals(np.signatures, cp.signatures)) return "توقيع التحديث مختلف";
            return null;
        } catch (Exception e) { return "تعذر فحص التحديث"; }
    }

    static boolean newer(String a, String b) {
        String[] x = a.split("\\."), y = b.split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int p = i < x.length ? num(x[i]) : 0, q = i < y.length ? num(y[i]) : 0;
            if (p != q) return p > q;
        }
        return false;
    }

    private static int num(String s) {
        try { return Integer.parseInt(s.replaceAll("[^0-9]", "")); } catch (Exception e) { return 0; }
    }

    private static String readAll(InputStream in) throws Exception {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] b = new byte[8192];
        int n;
        while ((n = in.read(b)) > 0) bos.write(b, 0, n);
        in.close();
        return bos.toString("UTF-8");
    }
}
