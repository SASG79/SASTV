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

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        if (server == null) {
            server = new LocalServer(getApplicationContext(), LocalServer.PORT);
            server.start();
        }
        Updater.get(getApplicationContext()); // يبدأ فحص التحديثات في الخلفية

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0b1220"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        setContentView(web);
        hideSystemUi();

        // ننتظر قليلاً حتى يجهز الخادم ثم نحمّل الواجهة
        web.postDelayed(new Runnable() {
            @Override public void run() {
                web.loadUrl("http://127.0.0.1:" + LocalServer.PORT + "/index.html");
                web.requestFocus();
            }
        }, 300);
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
            if (event.getAction() == KeyEvent.ACTION_UP) {
                web.evaluateJavascript("window.SAS && SAS.back && SAS.back()", null);
            }
            return true;
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            web.evaluateJavascript("window.SAS && SAS.onResume && SAS.onResume()", null);
        }
    }

    @Override
    protected void onPause() {
        // ما نوقف الويب فيو حتى يستمر الأذان والقرآن
        super.onPause();
    }
}
