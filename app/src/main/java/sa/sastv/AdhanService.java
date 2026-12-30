package sa.sastv;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONObject;

/**
 * وقت الأذان والتلفزيون على أي تطبيق:
 *  - شريط في أعلى الشاشة فوق التطبيقات (يحتاج صلاحية «العرض فوق التطبيقات»)
 *  - إشعار في لوحة الإشعارات فيه زر «إيقاف»
 *  - صوت الأذان مع إيقاف صوت التطبيق الحالي مؤقتاً
 */
public class AdhanService extends Service {

    static final String ACTION_SHOW = "sa.sastv.ADHAN_SHOW";
    static final String ACTION_STOP = "sa.sastv.ADHAN_STOP";
    static final String CHANNEL = "sastv_adhan";
    static final int NOTIF_ID = 7002;

    private final Handler ui = new Handler(Looper.getMainLooper());
    private View banner;
    private MediaPlayer player;
    private AudioManager audio;
    private Object focusRequest;
    private final Runnable autoStop = new Runnable() { @Override public void run() { finish(); } };

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) { finish(); return START_NOT_STICKY; }
        JSONObject item;
        try { item = new JSONObject(intent.getStringExtra(AdhanScheduler.EXTRA_JSON)); }
        catch (Exception e) { finish(); return START_NOT_STICKY; }

        String kind = item.optString("kind");
        boolean adhan = "adhan".equals(kind), iqama = "iqama".equals(kind);
        String name = item.optString("name"), city = item.optString("city");
        String title = adhan ? "حان الآن موعد أذان " + name : iqama ? "حان الآن موعد إقامة صلاة " + name : "باقي ١٠ دقائق على أذان " + name;
        String sub = adhan ? "حسب توقيت " + city : iqama ? "أقم الصلاة" : "تنبيه من SASTV";
        // تنبيهات خاصة (مثل السحور في رمضان) ترسل نصها جاهز من الواجهة
        if (!adhan && !iqama && item.has("title")) {
            title = item.optString("title", title);
            if (title.length() > 80) title = title.substring(0, 80);
            sub = item.optString("sub", sub);
            if (sub.length() > 80) sub = sub.substring(0, 80);
        }

        Notification n = buildNotification(this, title, sub, true);
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(NOTIF_ID, n);
        } catch (Exception e) {
            postPlainNotification(this, item.toString());
        }

        // الإقامة وواجهة SASTV على الشاشة: عدّاد الإقامة داخل الواجهة يكفي
        if (iqama && MainActivity.isInFront()) {
            MainActivity.runJs("window.SAS && SAS.onNativeIqama && SAS.onNativeIqama(" + JSONObject.quote(item.optString("key")) + ")");
            finish();
            return START_NOT_STICKY;
        }
        if (iqama) {
            showBanner(title, sub, true);
            ui.removeCallbacks(autoStop);
            if (AdhanScheduler.soundOn(this)) { playFile("iqama", new String[]{"www/audio/iqama.mp3", "www/audio/chime.mp3"}); ui.postDelayed(autoStop, 3 * 60 * 1000); }
            else ui.postDelayed(autoStop, 30000);
            return START_NOT_STICKY;
        }
        // إذا كانت واجهة SASTV نفسها على الشاشة، هي تعرض شاشة الأذان الكاملة
        if (MainActivity.isInFront()) {
            MainActivity.runJs("window.SAS && SAS.onNativeAdhan && SAS.onNativeAdhan(" + JSONObject.quote(item.optString("key")) + "," + adhan + ")");
            finish();
            return START_NOT_STICKY;
        }
        MainActivity.runJs("window.SAS && SAS.onNativeAdhan && SAS.onNativeAdhan(" + JSONObject.quote(item.optString("key")) + "," + adhan + ",true)");

        // فيه فيديو أو صوت شغّال والمستخدم اختار «تنبيه فقط»: نطلع الشريط بدون ما نقطع عليه
        boolean quiet = false;
        if (adhan && Prefs.quietOverVideo(this)) {
            AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
            quiet = am != null && am.isMusicActive();
        }
        showBanner(title, quiet ? sub + "  •  بدون صوت عشان ما نقطع اللي تشوفونه" : sub, adhan && !quiet);
        ui.removeCallbacks(autoStop);
        if (adhan && !quiet && AdhanScheduler.soundOn(this)) {
            playAdhan("fajr".equals(item.optString("key")));
            ui.postDelayed(autoStop, 6 * 60 * 1000);
        } else {
            ui.postDelayed(autoStop, adhan ? 60000 : 15000);
        }
        return START_NOT_STICKY;
    }

    // ------------------------------------------------------------ الشريط العلوي

    static boolean canOverlay(Context c) {
        return Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(c);
    }

    private int dp(float v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()); }

    private void showBanner(final String title, final String sub, final boolean adhan) {
        if (!canOverlay(this)) return;
        ui.post(new Runnable() {
            @Override public void run() {
                try {
                    removeBanner();
                    LinearLayout box = new LinearLayout(AdhanService.this);
                    box.setOrientation(LinearLayout.HORIZONTAL);
                    box.setGravity(Gravity.CENTER_VERTICAL);
                    box.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
                    box.setPadding(dp(22), dp(14), dp(22), dp(14));
                    GradientDrawable bg = new GradientDrawable();
                    bg.setColor(Color.argb(240, 10, 18, 32));
                    bg.setCornerRadius(dp(18));
                    bg.setStroke(dp(2), Color.rgb(232, 190, 94));
                    box.setBackground(bg);
                    if (Build.VERSION.SDK_INT >= 21) box.setElevation(dp(12));

                    TextView icon = new TextView(AdhanService.this);
                    icon.setText(adhan ? "🕌" : "🔔");
                    icon.setTextSize(TypedValue.COMPLEX_UNIT_SP, 28);
                    icon.setPadding(0, 0, 0, 0);
                    box.addView(icon);

                    LinearLayout texts = new LinearLayout(AdhanService.this);
                    texts.setOrientation(LinearLayout.VERTICAL);
                    texts.setPadding(dp(14), 0, dp(14), 0);
                    TextView t = new TextView(AdhanService.this);
                    t.setText(title);
                    t.setTextColor(Color.rgb(246, 217, 143));
                    t.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
                    t.setTypeface(Typeface.DEFAULT_BOLD);
                    TextView s = new TextView(AdhanService.this);
                    s.setText(sub + (adhan ? "  •  افتح SASTV أو اضغط زر الإشعار للإيقاف" : ""));
                    s.setTextColor(Color.rgb(200, 208, 224));
                    s.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
                    texts.addView(t);
                    texts.addView(s);
                    box.addView(texts);

                    WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT,
                            Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE,
                            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                                    | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                            PixelFormat.TRANSLUCENT);
                    lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
                    lp.y = dp(28);
                    WindowManager wm = (WindowManager) getSystemService(WINDOW_SERVICE);
                    box.setAlpha(0f);
                    box.setTranslationY(-dp(40));
                    wm.addView(box, lp);
                    box.animate().alpha(1f).translationY(0).setDuration(450).start();
                    banner = box;
                } catch (Exception ignored) { banner = null; }
            }
        });
    }

    private void removeBanner() {
        if (banner == null) return;
        try { ((WindowManager) getSystemService(WINDOW_SERVICE)).removeView(banner); } catch (Exception ignored) { }
        banner = null;
    }

    // ------------------------------------------------------------ الصوت

    private void playAdhan(boolean fajr) {
        String v = Prefs.adhanVoice(this);
        playFile(fajr ? "adhan_fajr" : "adhan", "chime".equals(v)
                ? new String[]{"www/audio/chime.mp3"}
                : new String[]{"www/audio/adhan_" + v + (Prefs.adhanShort(this) ? "_short" : "") + ".mp3", "www/audio/adhan_" + v + ".mp3", "www/audio/chime.mp3"});
    }

    /** يشغّل صوت المستخدم المرفوع أولاً (للفجر: أذان الفجر ثم الأذان العادي)، وإلا ملفات التطبيق */
    private void playFile(String kind, String[] assets) { playFile(kind, assets, true); }

    /** useUser=false: نتجاهل ملف المستخدم (لما يكون تالف) ونشغّل الصوت المدمج */
    private void playFile(String kind, String[] assets, boolean useUser) {
        boolean triedUser = false;
        // تنبيه جديد وصوت قديم شغّال (مثلاً تجربة الأذان مرتين ورا بعض): نوقف القديم بدل ما يتداخلون ويبقى معلّق بالذاكرة
        if (player != null) { try { player.stop(); } catch (Exception ignored) { } try { player.release(); } catch (Exception ignored) { } player = null; }
        try {
            audio = (AudioManager) getSystemService(AUDIO_SERVICE);
            AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
            if (Build.VERSION.SDK_INT >= 26) {
                AudioFocusRequest r = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(attrs).build();
                focusRequest = r;
                audio.requestAudioFocus(r);
            } else {
                audio.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
            }
            java.io.File user = useUser ? Media.sound(this, kind) : null;
            if (useUser && user == null && "adhan_fajr".equals(kind)) user = Media.sound(this, "adhan");
            triedUser = user != null;
            player = new MediaPlayer();
            player.setAudioAttributes(attrs);
            if (user != null) {
                player.setDataSource(user.getAbsolutePath());
            } else {
                AssetFileDescriptor fd = openFirst(assets != null ? assets : new String[]{"www/audio/chime.mp3"});
                if (fd == null) { player.release(); player = null; return; }
                player.setDataSource(fd.getFileDescriptor(), fd.getStartOffset(), fd.getLength());
                fd.close();
            }
            player.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
                @Override public void onCompletion(MediaPlayer mp) { ui.removeCallbacks(autoStop); ui.postDelayed(autoStop, 8000); }
            });
            player.prepare();
            AdhanVolume.raise(this);
            player.start();
            // أذان مختصر بملف رفعه المستخدم: نوقفه بعد ٣٠ ثانية
            if (user != null && kind.startsWith("adhan") && Prefs.adhanShort(this)) { ui.removeCallbacks(autoStop); ui.postDelayed(autoStop, 30000); }
        } catch (Exception e) {
            // ملف المستخدم تالف أو بصيغة ما يدعمها التلفزيون: نشغّل الأذان المدمج بدل ما يطلع صمت
            if (player != null) { try { player.release(); } catch (Exception ignored) { } player = null; }
            if (triedUser) playFile(kind, assets, false);
        }
    }

    private AssetFileDescriptor openFirst(String[] paths) {
        for (String p : paths) {
            try { return getAssets().openFd(p); } catch (Exception ignored) { }
        }
        return null;
    }

    private void finish() {
        ui.removeCallbacks(autoStop);
        AdhanVolume.restore(this);
        try { if (player != null) { player.stop(); player.release(); } } catch (Exception ignored) { }
        player = null;
        try {
            if (audio != null) {
                if (Build.VERSION.SDK_INT >= 26 && focusRequest != null) audio.abandonAudioFocusRequest((AudioFocusRequest) focusRequest);
                else audio.abandonAudioFocus(null);
            }
        } catch (Exception ignored) { }
        ui.post(new Runnable() { @Override public void run() { removeBanner(); } });
        try { stopForeground(true); } catch (Exception ignored) { }
        stopSelf();
    }

    @Override public void onDestroy() { removeBanner(); super.onDestroy(); }

    // ------------------------------------------------------------ الإشعارات

    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
        if (nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "الأذان", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("تنبيهات الأذان من SASTV");
        ch.setSound(null, null);
        nm.createNotificationChannel(ch);
    }

    static Notification buildNotification(Context c, String title, String text, boolean withStop) {
        ensureChannel(c);
        int pf = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CHANNEL) : new Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_launcher)
                .setContentTitle(title)
                .setContentText(text)
                .setContentIntent(PendingIntent.getActivity(c, 1, open, pf))
                .setCategory(Notification.CATEGORY_ALARM)
                .setPriority(Notification.PRIORITY_HIGH)
                .setAutoCancel(true);
        if (withStop) {
            Intent stop = new Intent(c, AdhanService.class).setAction(ACTION_STOP);
            b.addAction(new Notification.Action.Builder(0, "إيقاف", PendingIntent.getService(c, 2, stop, pf)).build());
        }
        return b.build();
    }

    static void postPlainNotification(Context c, String json) {
        try {
            JSONObject it = new JSONObject(json);
            boolean adhan = "adhan".equals(it.optString("kind"));
            String title = adhan ? "حان الآن موعد أذان " + it.optString("name") : "باقي ١٠ دقائق على أذان " + it.optString("name");
            ((NotificationManager) c.getSystemService(NOTIFICATION_SERVICE)).notify(NOTIF_ID + 1, buildNotification(c, title, "SASTV", false));
        } catch (Exception ignored) { }
    }
}
