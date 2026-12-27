package sa.sastv;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * جدول الأذان: الواجهة تحسب المواعيد (٣٠ يوماً قادمة) وترسلها هنا،
 * ونحن نضبط منبّه النظام للموعد القادم فقط، ثم الذي بعده بعد ما يرنّ.
 * المنبّه يشتغل والتلفزيون على أي تطبيق ثاني، ويُعاد ضبطه بعد إعادة التشغيل.
 */
public class AdhanScheduler {

    private static final String PREFS = "sastv_adhan";
    private static final String KEY = "schedule";
    static final String EXTRA_JSON = "item";

    /** body: {"items":[{"at":ms,"kind":"adhan|remind","key":"fajr","name":"الفجر","city":"الرياض"}], "sound":true} */
    public static void save(Context ctx, String body) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, body).apply();
        scheduleNext(ctx);
    }

    /** الجدول المحفوظ كما هو (لواجهة وضع الأمان) */
    public static String raw(Context ctx) {
        String s = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null);
        return s == null ? "null" : s;
    }

    public static boolean soundOn(Context ctx) {
        try {
            String s = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null);
            return s == null || new JSONObject(s).optBoolean("sound", true);
        } catch (Exception e) { return true; }
    }

    /** يضبط منبّهاً واحداً لأقرب موعد قادم */
    public static void scheduleNext(Context ctx) {
        try {
            SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            String s = p.getString(KEY, null);
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            PendingIntent pi = pending(ctx, null);
            am.cancel(pi);
            if (s == null) return;
            JSONArray items = new JSONObject(s).optJSONArray("items");
            if (items == null) return;
            long now = System.currentTimeMillis();
            JSONObject next = null;
            for (int i = 0; i < items.length(); i++) {
                JSONObject it = items.getJSONObject(i);
                long at = it.optLong("at", 0);
                if (at > now + 1000 && (next == null || at < next.optLong("at"))) next = it;
            }
            if (next == null) return;
            long at = next.getLong("at");
            pi = pending(ctx, next.toString());
            if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) {
                am.setWindow(AlarmManager.RTC_WAKEUP, at, 30000, pi);
            } else if (Build.VERSION.SDK_INT >= 23) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, at, pi);
            }
        } catch (Exception ignored) { }
    }

    static PendingIntent pending(Context ctx, String json) {
        Intent i = new Intent(ctx, AdhanAlarmReceiver.class);
        i.setAction("sa.sastv.ADHAN_ALARM");
        if (json != null) i.putExtra(EXTRA_JSON, json);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getBroadcast(ctx, 7001, i, flags);
    }
}
