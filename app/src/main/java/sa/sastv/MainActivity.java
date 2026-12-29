package sa.sastv;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * الشاشة الرئيسية لـ SASTV.
 * الواجهة كلها صفحات ويب داخل التطبيق (assets/www) يقدّمها خادم محلي على المنفذ 8080،
 * ونفس الخادم يخدم صفحة التحكم من الجوال على شبكة البيت.
 */
public class MainActivity extends Activity {

    private WebView web;
    private static LocalServer server;
    private static volatile MainActivity current;
    private static volatile boolean inFront;

    /** هل واجهة SASTV هي اللي على الشاشة الحين؟ (في وضع الأمان نعتبرها لا، عشان الأذان يطلع من النظام نفسه) */
    static boolean isInFront() { return inFront && current != null && !safeMode; }

    // ------------------------------------------------ وضع الأمان
    // كل تشغيل يزيد العدّاد، والواجهة تصفّره لما تشتغل صح (/api/ready).
    // إذا ٣ تشغيلات ورا بعض ما اشتغلت فيها الواجهة، نفتح واجهة بسيطة (safe.html) بدل الرئيسية.
    static final int SAFE_AFTER = 3;
    private static volatile boolean safeMode;

    static boolean isSafeMode() { return safeMode; }

    private void checkSafeMode() {
        android.content.SharedPreferences cp = getSharedPreferences("sastv_crash", MODE_PRIVATE);
        int ver = 0;
        try { ver = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception ignored) { }
        int fails = cp.getInt("fails", 0);
        if (cp.getInt("ver", -1) != ver) fails = 0;   // نسخة جديدة: نعطيها فرصة من جديد
        safeMode = fails >= SAFE_AFTER;
        cp.edit().putInt("ver", ver).putInt("fails", safeMode ? fails : fails + 1).commit();
    }

    /** الواجهة اشتغلت صح */
    static void markReady(android.content.Context c) {
        c.getSharedPreferences("sastv_crash", MODE_PRIVATE).edit().putInt("fails", 0).commit();
    }

    /** زر «جرّب الواجهة الكاملة» في وضع الأمان */
    static void leaveSafeMode(android.content.Context c) {
        markReady(c);
        safeMode = false;
        final MainActivity a = current;
        if (a != null) a.runOnUiThread(new Runnable() { @Override public void run() { a.loadUi(); } });
    }

    private void loadUi() {
        if (web == null) return;
        web.loadUrl("http://127.0.0.1:" + LocalServer.PORT + (safeMode ? "/safe.html" : "/index.html") + "#k=" + LocalServer.KEY);
        web.requestFocus();
    }

    /** ينفّذ أمر JavaScript في الواجهة إذا كانت موجودة */
    static void runJs(final String js) {
        final MainActivity a = current;
        if (a == null || a.web == null) return;
        a.runOnUiThread(new Runnable() { @Override public void run() { try { a.web.evaluateJavascript(js, null); } catch (Exception ignored) { } } });
    }

    /** يطبّق وضع القفل بعد ما تتغير الإعدادات */
    static void syncKiosk() {
        final MainActivity a = current;
        if (a == null) return;
        a.runOnUiThread(new Runnable() { @Override public void run() { Kiosk.sync(a); } });
    }

    /** يلغي «مالك الجهاز» من الواجهة (بعد إدخال رمز القفل) */
    static boolean releaseOwner() {
        final MainActivity a = current;
        if (a == null) return false;
        final boolean[] ok = {false};
        final Object lock = new Object();
        a.runOnUiThread(new Runnable() { @Override public void run() { synchronized (lock) { ok[0] = Kiosk.release(a); lock.notifyAll(); } } });
        synchronized (lock) { try { lock.wait(3000); } catch (InterruptedException ignored) { } }
        return ok[0];
    }

    /** إعدادات أولية يرسلها سكربت التجهيز: am start ... --es setup64 <base64 JSON> */
    private void takeSetup(android.content.Intent i) {
        if (i == null) return;
        String b64 = i.getStringExtra("setup64");
        if (b64 == null || b64.length() > 20000) return;
        // إعدادات التجهيز تنقبل بس خلال ٣٠ دقيقة من تثبيت التطبيق (السكربت يثبّت ثم يرسلها)،
        // عشان أي تطبيق ثاني على التلفزيون ما يقدر يغيّر الإعدادات أو يفعّل القفل
        try {
            long upd = getPackageManager().getPackageInfo(getPackageName(), 0).lastUpdateTime;
            if (System.currentTimeMillis() - upd > 30L * 60 * 1000) return;
        } catch (Exception e) { return; }
        try {
            String json = new String(android.util.Base64.decode(b64, android.util.Base64.DEFAULT), "UTF-8");
            new org.json.JSONObject(json);
            getSharedPreferences("sastv_setup", MODE_PRIVATE).edit().putString("setup", json).apply();
            if (web != null) web.evaluateJavascript("window.SAS && SAS.checkSetup && SAS.checkSetup()", null);
        } catch (Exception ignored) { }
    }

    @Override
    protected void onNewIntent(android.content.Intent intent) {
        super.onNewIntent(intent);
        takeSetup(intent);
        if (intent != null && (intent.getBooleanExtra("home", false) || intent.hasCategory(android.content.Intent.CATEGORY_HOME)))
            runJs("window.SAS && SAS.home && SAS.home()");
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        checkSafeMode();

        if (server == null) {
            server = new LocalServer(getApplicationContext(), LocalServer.PORT);
            server.start();
        }
        Updater.get(getApplicationContext()); // يبدأ فحص التحديثات في الخلفية
        // الأجزاء الإضافية ما توقف التشغيل لو فيها خلل
        try { AdhanScheduler.scheduleNext(getApplicationContext()); } catch (Exception ignored) { } // يعيد ضبط منبّه الأذان القادم
        try { Reminder.schedule(getApplicationContext()); } catch (Exception ignored) { }
        current = this;
        takeSetup(getIntent());
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            try { requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 11); } catch (Exception ignored) { }
        }

        setupWeb();
        hideSystemUi();

        // ننتظر قليلاً حتى يجهز الخادم ثم نحمّل الواجهة
        web.postDelayed(new Runnable() {
            @Override public void run() {
                loadUi();
            }
        }, 300);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void setupWeb() {
        web = new WebView(this);
        // شفاف لين ترسم الصفحة، عشان تبقى شاشة البداية (الأيقونة) ظاهرة بدل شاشة فاضية
        web.setBackgroundColor(Color.TRANSPARENT);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        web.setWebViewClient(new WebViewClient() {
            // المتصفح ما يطلع من واجهة SASTV لأي موقع ثاني
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return url == null || !url.startsWith("http://127.0.0.1:" + LocalServer.PORT + "/");
            }
            // محرك الصفحة انهار (غالباً الذاكرة خلصت في التلفزيونات الضعيفة): بدل ما يطيح التطبيق كله،
            // نسوي ويب فيو جديد ونحمّل الواجهة من جديد
            @android.annotation.TargetApi(26)
            @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
                if (v != web) return true;
                rebuildWeb();
                return true;
            }
            @Override public void onPageFinished(WebView v, String url) {
                v.setBackgroundColor(Color.parseColor("#0b1220"));
                getWindow().setBackgroundDrawable(null); // ما نحتاج خلفية النافذة بعد ما ترسم الواجهة
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        setContentView(web);
    }

    /** نرمي الويب فيو القديم ونسوي واحد جديد بنفس الإعدادات */
    private void rebuildWeb() {
        try {
            WebView old = web;
            web = null;
            if (old != null) { ((android.view.ViewGroup) old.getParent()).removeView(old); old.destroy(); }
        } catch (Exception ignored) { }
        try { setupWeb(); hideSystemUi(); loadUi(); } catch (Exception ignored) { }
    }

    // ------------------------------------------------ حارس الواجهة
    // كل دقيقة نسأل الواجهة سؤال بسيط؛ لو ما ردّت دقيقتين ورا بعض (معلّقة) نعيد تحميلها،
    // ولو تكرر نسوي ويب فيو جديد. يشتغل بس والتطبيق قدام
    private final android.os.Handler watch = new android.os.Handler(android.os.Looper.getMainLooper());
    private long lastPong = System.currentTimeMillis();
    private int stalls = 0;
    private final Runnable pinger = new Runnable() {
        @Override public void run() {
            if (!inFront || web == null) return;
            long now = System.currentTimeMillis();
            if (now - lastPong > 150000) {
                lastPong = now;
                if (++stalls >= 2) { stalls = 0; rebuildWeb(); } else loadUi();
            } else {
                try {
                    web.evaluateJavascript("1", new android.webkit.ValueCallback<String>() {
                        @Override public void onReceiveValue(String v) { lastPong = System.currentTimeMillis(); stalls = 0; }
                    });
                } catch (Exception ignored) { }
            }
            watch.postDelayed(this, 60000);
        }
    };

    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        // الذاكرة قليلة: نفضّي اللي نقدر نجيبه من جديد
        if (level >= TRIM_MEMORY_RUNNING_LOW) LocalServer.trim();
        if (web != null && level >= TRIM_MEMORY_RUNNING_LOW) web.evaluateJavascript("window.SAS && SAS.lowMemory && SAS.lowMemory()", null);
    }

    private void hideSystemUi() {
        if (Build.VERSION.SDK_INT >= 19) {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        // زر الرجوع: نخلي الواجهة تتعامل معه (ترجع للرئيسية) بدل ما يقفل التطبيق
        if (event.getKeyCode() == KeyEvent.KEYCODE_BACK) {
            if (event.getAction() == KeyEvent.ACTION_UP && web != null) {
                web.evaluateJavascript("window.SAS && SAS.back && SAS.back()", null);
            }
            return true;
        }
        // ضغط مطوّل على OK: أول تكرار للزر يعني إنه ماسكه، نبلّغ الواجهة ونبلع التكرارات
        // عشان ما يتكرر الضغط على عناصر القائمة وهو ماسك الزر
        int kc = event.getKeyCode();
        if ((kc == KeyEvent.KEYCODE_DPAD_CENTER || kc == KeyEvent.KEYCODE_ENTER) && event.getAction() == KeyEvent.ACTION_DOWN && event.getRepeatCount() > 0) {
            if (event.getRepeatCount() == 1 && web != null) web.evaluateJavascript("window.SAS && SAS.okLong && SAS.okLong()", null);
            return true;
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    protected void onResume() {
        super.onResume();
        current = this;
        inFront = true;
        Kiosk.sync(this);
        lastPong = System.currentTimeMillis();
        watch.removeCallbacks(pinger);
        watch.postDelayed(pinger, 60000);
        if (web != null) {
            web.onResume();
            web.evaluateJavascript("window.SAS && SAS.onResume && SAS.onResume()", null);
            web.evaluateJavascript("window.SAS && SAS.setBackground && SAS.setBackground(false)", null);
        }
    }

    @Override
    protected void onPause() {
        // ما نوقف الويب فيو حتى تستمر التلاوة، والأذان في الخلفية يتولاه AdhanService
        super.onPause();
        inFront = false;
        watch.removeCallbacks(pinger);
        if (web != null) web.evaluateJavascript("window.SAS && SAS.setBackground && SAS.setBackground(true)", null);
    }

    @Override
    protected void onDestroy() {
        // نفك المرجع الثابت والويب فيو عشان ما تبقى الشاشة القديمة في الذاكرة
        if (current == this) current = null;
        watch.removeCallbacks(pinger);
        if (web != null) {
            web.stopLoading();
            web.setWebChromeClient(null);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
