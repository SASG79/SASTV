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

    private static int fails = 0;
    private static long blockedUntil = 0;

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
            if (MessageDigest.isEqual(h.getBytes(), a.optString(i, "").getBytes())) return true;
        }
        return false;
    }

    /** يرجع مفتاح جديد إذا الرمز صحيح، أو "!blocked" / null */
    static synchronized String pair(Context c, String code) {
        long now = System.currentTimeMillis();
        if (now < blockedUntil) return "!blocked";
        String real = code(c);
        if (code == null || !MessageDigest.isEqual(code.trim().getBytes(), real.getBytes())) {
            if (++fails >= MAX_FAILS) { fails = 0; blockedUntil = now + BLOCK_MS; }
            return null;
        }
        fails = 0;
        byte[] b = new byte[24];
        RNG.nextBytes(b);
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format(Locale.ROOT, "%02x", x));
        String token = sb.toString();
        JSONArray a = tokens(c), out = new JSONArray();
        int start = Math.max(0, a.length() - (MAX_DEVICES - 1));   // الأقدم يطلع إذا وصلنا الحد
        for (int i = start; i < a.length(); i++) out.put(a.optString(i));
        out.put(hash(token));
        sp(c).edit().putString("tokens", out.toString()).apply();
        return token;
    }

    /** يفك ربط كل الجوالات ويطلع رمز جديد */
    static synchronized void reset(Context c) {
        sp(c).edit().putString("tokens", "[]").putString("code", newCode()).apply();
        fails = 0; blockedUntil = 0;
    }
}
