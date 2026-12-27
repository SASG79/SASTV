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
        MainActivity.syncKiosk();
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

    /** وضع القفل مفعّل؟ */
    static boolean kiosk(Context c) { return get(c).optBoolean("kiosk", false); }

    /** التطبيقات المسموحة في وضع القفل */
    static java.util.List<String> kioskApps(Context c) {
        java.util.List<String> out = new java.util.ArrayList<>();
        org.json.JSONArray a = get(c).optJSONArray("kioskApps");
        if (a != null) for (int i = 0; i < a.length() && i < 40; i++) {
            String p = a.optString(i, "");
            if (p.matches("[A-Za-z0-9_.]{3,120}")) out.add(p);
        }
        return out;
    }

    static void setKiosk(Context c, boolean on) {
        try {
            JSONObject o = get(c);
            o.put("kiosk", on);
            c.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit().putString(KEY, o.toString()).apply();
        } catch (Exception ignored) { }
    }

    /** يفتح SASTV تلقائياً بعد تشغيل التلفزيون */
    static boolean autostart(Context c) { return get(c).optBoolean("autostart", true); }
}
