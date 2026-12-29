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
        cache = null;
        Reminder.schedule(c);
        MainActivity.syncKiosk();
    }

    // نسخة محفوظة في الذاكرة: كل طلب من الجوال يسأل عن الإعدادات، فما نقرأ ونفك JSON كل مرة
    private static volatile JSONObject cache;

    private static JSONObject get(Context c) {
        JSONObject o = cache;
        if (o != null) return o;
        try { o = new JSONObject(c.getSharedPreferences(FILE, Context.MODE_PRIVATE).getString(KEY, "{}")); }
        catch (Exception e) { o = new JSONObject(); }
        cache = o;
        return o;
    }

    /** صفحة الجوال (الريموت والرسائل والرفع) مسموحة؟ */
    static boolean phone(Context c) { return get(c).optBoolean("phone", true); }

    /** وقت الأذان وفيه فيديو شغّال: true = تنبيه بدون صوت */
    static boolean quietOverVideo(Context c) { return "banner".equals(get(c).optString("video", "full")); }

    /** كل كم دقيقة يطلع «صلّ على النبي ﷺ»، و٠ = مقفل */
    static int salawatMinutes(Context c) { return Math.max(0, get(c).optInt("salawat", 45)); }

    /** المؤذن المختار: madinah / classic / azeez / chime */
    static String adhanVoice(Context c) {
        String v = get(c).optString("adhanVoice", "madinah");
        return v.matches("madinah|classic|azeez|chime") ? v : "madinah";
    }

    /** SASTV واجهة رئيسية (يرجع بعد زر Home) */
    static boolean homeKeep(Context c) { return get(c).optBoolean("homeKeep", true); }

    /** تحديثات تجريبية: ياخذ الإصدارات المعلّمة «تجريبي» في GitHub قبل ما تنشر للكل */
    static boolean betaUpdates(Context c) { return get(c).optBoolean("beta", false); }

    static boolean adhanShort(Context c) { return "short".equals(get(c).optString("adhanLen", "full")); }

    /** نسبة رفع الصوت وقت الأذان (٠ = بدون) */
    static int adhanVolume(Context c) { int v = get(c).optInt("adhanVol", 0); return v < 0 ? 0 : Math.min(v, 100); }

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
            o = new JSONObject(o.toString());
            o.put("kiosk", on);
            c.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit().putString(KEY, o.toString()).apply();
            cache = o;
        } catch (Exception ignored) { }
    }

    /** يفتح SASTV تلقائياً بعد تشغيل التلفزيون */
    static boolean autostart(Context c) { return get(c).optBoolean("autostart", true); }
}
