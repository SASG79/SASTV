package sa.sastv;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;

import java.util.Calendar;

/**
 * سطر «صلّ على النبي ﷺ» كل فترة فوق أي تطبيق، ويوم الجمعة قبل المغرب تذكير بسورة الكهف قبله.
 * الفكرة من مشروع نور تي في (رخصة MIT).
 */
public class Reminder extends BroadcastReceiver {
    static final String SHOW = "sa.sastv.REMINDER";

    static void schedule(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent show = new Intent(c, Reminder.class).setAction(SHOW);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent pi = PendingIntent.getBroadcast(c, 77, show, flags);
        am.cancel(pi);
        int min = Prefs.salawatMinutes(c);
        if (min <= 0 && !Prefs.kahf(c)) return;
        long every = Math.max(15, min > 0 ? min : 60) * 60000L;
        am.setInexactRepeating(AlarmManager.ELAPSED_REALTIME, SystemClock.elapsedRealtime() + every, every, pi);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (!SHOW.equals(i.getAction()) || !Overlay.available(c)) return;
        final Context app = c.getApplicationContext();
        Calendar now = Calendar.getInstance();
        boolean friday = now.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY && now.get(Calendar.HOUR_OF_DAY) < 17 && Prefs.kahf(app);
        final boolean salawat = Prefs.salawatMinutes(app) > 0;
        if (!friday) {
            if (salawat) Overlay.showLine(app, "صلّ على النبي ﷺ");
            return;
        }
        Overlay.showLine(app, "اليوم الجمعة... لا تنسى سورة الكهف");
        if (salawat) {
            new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
                @Override public void run() { Overlay.showLine(app, "وأكثروا من الصلاة على النبي ﷺ"); }
            }, Overlay.LINE_MS + 500);
        }
    }
}
