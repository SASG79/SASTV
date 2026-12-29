package sa.sastv;

import android.app.AlarmManager;
import android.app.Application;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Looper;

/**
 * حماية من الانهيار:
 * - خطأ في خيط جانبي (الخادم، التحديث، الوسيط): نسجّله ونكمّل بدل ما يطيح التطبيق كله.
 * - خطأ في الواجهة نفسها: نسجّله ونرجّع التطبيق بعد ثانيتين، إلا إذا تكرر بسرعة (عشان ما ندخل في دوامة).
 *   ووضع الأمان في MainActivity يتكفّل لو تكرر الانهيار عند التشغيل.
 */
public class App extends Application {
    @Override public void onCreate() {
        super.onCreate();
        final Thread.UncaughtExceptionHandler def = Thread.getDefaultUncaughtExceptionHandler();
        final Context app = getApplicationContext();
        Thread.setDefaultUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() {
            @Override public void uncaughtException(Thread t, Throwable e) {
                SharedPreferences cp = app.getSharedPreferences("sastv_crash", MODE_PRIVATE);
                long now = System.currentTimeMillis();
                String where = e.getClass().getSimpleName() + ": " + String.valueOf(e.getMessage());
                StackTraceElement[] st = e.getStackTrace();
                if (st.length > 0) where += " @ " + st[0];
                if (where.length() > 400) where = where.substring(0, 400);
                long prev = cp.getLong("lastAt", 0);
                cp.edit().putString("last", where).putLong("lastAt", now).putInt("count", cp.getInt("count", 0) + 1).commit();
                if (Looper.getMainLooper().getThread() != t) return;   // خيط جانبي: نتركه يموت لحاله والتطبيق يكمّل
                if (now - prev > 60000) {
                    try {
                        Intent i = new Intent(app, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        PendingIntent pi = PendingIntent.getActivity(app, 77, i, PendingIntent.FLAG_CANCEL_CURRENT | (android.os.Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
                        AlarmManager am = (AlarmManager) app.getSystemService(ALARM_SERVICE);
                        if (am != null) am.set(AlarmManager.RTC, now + 2000, pi);
                    } catch (Throwable ignored) { }
                }
                if (def != null) def.uncaughtException(t, e); else System.exit(2);
            }
        });
    }
}
