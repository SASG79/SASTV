package sa.sastv;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Locale;

/**
 * ربط الجوالات بالتلفزيون: التلفزيون يعرض رمز من ٦ أرقام (وداخل رمز QR)،
 * والجوال يرسله مرة وحدة ويستلم مفتاح خاص فيه يبقى سنة (كوكي).
 * بدون الربط، الجوالات ما توصل لأي شي غير صفحة الربط.
 */
final class Pairing {
    private static final String FILE = "sastv_pair";
    private static final int MAX_DEVICES = 20, MAX_FAILS = 5;
    private static final long BLOCK_MS = 5 * 60 * 1000;
    private static final SecureRandom RNG = new SecureRandom();

    // محاولات الرمز الغلط تنحسب لكل جهاز على الشبكة، عشان جهاز واحد ما يقفل الربط على الكل،
    // ومع حد عام (٣٠ محاولة) يمنع التخمين من أجهزة كثيرة
    private static final int MAX_FAILS_ALL = 30;
    private static final java.util.Map<String, long[]> perIp = new java.util.HashMap<>();
    private static int failsAll = 0;
    private static long blockedAllUntil = 0;

    private Pairing() { }

    private static SharedPreferences sp(Context c) { return c.getSharedPreferences(FILE, Context.MODE_PRIVATE); }

    static synchronized String code(Context c) {
        String code = sp(c).getString("code", null);
        if (code == null) { code = newCode(); sp(c).edit().putString("code", code).apply(); }
        return code;
    }

    private static String newCode() { return String.format(Locale.ROOT, "%06d", RNG.nextInt(1000000)); }

    static synchronized int count(Context c) { return tokens(c).length(); }

    private static JSONArray tokens(Context c) {
        try { return new JSONArray(sp(c).getString("tokens", "[]")); } catch (Exception e) { return new JSONArray(); }
    }

    /** نحفظ بصمة المفتاح بس (SHA-256)، فلو أحد قرأ ملف الإعدادات ما يقدر يستخدمه */
    private static String hash(String s) {
        try {
            byte[] d = MessageDigest.getInstance("SHA-256").digest(s.getBytes("UTF-8"));
            StringBuilder sb = new StringBuilder();
            for (byte b : d) sb.append(String.format(Locale.ROOT, "%02x", b));
            return sb.toString();
        } catch (Exception e) { return ""; }
    }

    static synchronized boolean paired(Context c, String token) {
        if (token == null || token.length() < 32) return false;
        String h = hash(token);
        JSONArray a = tokens(c);
        for (int i = 0; i < a.length(); i++) {
            if (MessageDigest.isEqual(h.getBytes(), entryHash(a, i).getBytes())) return true;
        }
        return false;
    }

    /** يرجع مفتاح جديد إذا الرمز صحيح، أو "!blocked" / null */
    /** كل جهاز مربوط: {"h": بصمة المفتاح, "d": اسم الجهاز} (والنسخ القديمة نص بس) */
    private static String entryHash(JSONArray a, int i) {
        org.json.JSONObject o = a.optJSONObject(i);
        return o != null ? o.optString("h", "") : a.optString(i, "");
    }

    private static String entryDevice(JSONArray a, int i) {
        org.json.JSONObject o = a.optJSONObject(i);
        return o != null ? o.optString("d", "") : "";
    }

    static synchronized String pair(Context c, String code, String device, String ip) {
        long now = System.currentTimeMillis();
        String who = ip == null ? "?" : ip;
        long[] st = perIp.get(who);              // {عدد المحاولات الغلط, مقفول لين}
        if (st == null) { if (perIp.size() > 200) perIp.clear(); st = new long[2]; perIp.put(who, st); }
        if (now < st[1] || now < blockedAllUntil) return "!blocked";
        String real = code(c);
        if (code == null || !MessageDigest.isEqual(code.trim().getBytes(), real.getBytes())) {
            if (++st[0] >= MAX_FAILS) { st[0] = 0; st[1] = now + BLOCK_MS; }
            if (++failsAll >= MAX_FAILS_ALL) { failsAll = 0; blockedAllUntil = now + BLOCK_MS; }
            return null;
        }
        st[0] = 0;
        // الرمز ينستخدم مرة وحدة: بعد كل ربط ناجح نطلع رمز جديد، فاللي شاف الرمز القديم ما يقدر يربط فيه بعدين
        sp(c).edit().putString("code", newCode()).apply();
        byte[] b = new byte[24];
        RNG.nextBytes(b);
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format(Locale.ROOT, "%02x", x));
        String token = sb.toString();
        String dev = device != null && device.matches("[A-Za-z0-9_-]{2,32}") ? device : "";
        JSONArray a = tokens(c), keep = new JSONArray(), out = new JSONArray();
        // نفس الجهاز انربط من جديد (مثلاً رازبري بعد إعادة تشغيل): نشيل ربطه القديم
        for (int i = 0; i < a.length(); i++) if (dev.isEmpty() || !dev.equals(entryDevice(a, i))) keep.put(a.opt(i));
        int start = Math.max(0, keep.length() - (MAX_DEVICES - 1));   // الأقدم يطلع إذا وصلنا الحد
        for (int i = start; i < keep.length(); i++) out.put(keep.opt(i));
        try { out.put(new org.json.JSONObject().put("h", hash(token)).put("d", dev)); } catch (Exception e) { out.put(hash(token)); }
        sp(c).edit().putString("tokens", out.toString()).apply();
        return token;
    }

    /** يفك ربط كل الجوالات ويطلع رمز جديد */
    static synchronized void reset(Context c) {
        sp(c).edit().putString("tokens", "[]").putString("code", newCode()).apply();
        perIp.clear(); failsAll = 0; blockedAllUntil = 0;
    }
}
