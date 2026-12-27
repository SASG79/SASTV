package sa.sastv;

import android.content.Context;

import org.json.JSONObject;

/** إعدادات تحتاجها الأجزاء الأصلية في التطبيق، تجي من الواجهة عبر /api/prefs */
final class Prefs {
    private static final String FILE = "sastv_prefs", KEY = "prefs";

    private Prefs() { }

    static void save(Context c, String body) {
        try { new JSONObject(body); } catch (Exception e) { return; }
        c.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit().putString(KEY, body).apply();
        Reminder.schedule(c);
    }

    private static JSONObject get(Context c) {
        try { return new JSONObject(c.getSharedPreferences(FILE, Context.MODE_PRIVATE).getString(KEY, "{}")); }
        catch (Exception e) { return new JSONObject(); }
    }

    /** صفحة الجوال (الريموت والرسائل والرفع) مسموحة؟ */
    static boolean phone(Context c) { return get(c).optBoolean("phone", true); }

    /** وقت الأذان وفيه فيديو شغّال: true = تنبيه بدون صوت */
    static boolean quietOverVideo(Context c) { return "banner".equals(get(c).optString("video", "full")); }

    /** كل كم دقيقة يطلع «صلّ على النبي ﷺ»، و٠ = مقفل */
    static int salawatMinutes(Context c) { return Math.max(0, get(c).optInt("salawat", 45)); }

    static boolean kahf(Context c) { return get(c).optBoolean("kahf", true); }

    /** يفتح SASTV تلقائياً بعد تشغيل التلفزيون */
    static boolean autostart(Context c) { return get(c).optBoolean("autostart", true); }
}
