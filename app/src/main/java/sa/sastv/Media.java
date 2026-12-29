package sa.sastv;

import android.content.Context;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Arrays;
import java.util.Locale;

/**
 * ملفات المستخدم المرفوعة من الجوال: صوت الأذان، أذان الفجر، الإقامة، وصور الخلفية.
 * تُحفظ داخل مساحة التطبيق الخاصة فقط (filesDir/media).
 */
final class Media {

    static final String[] SOUNDS = {"adhan", "adhan_fajr", "iqama"};
    static final long MAX_SOUND = 25L * 1024 * 1024;
    static final long MAX_IMAGE = 12L * 1024 * 1024;
    static final int MAX_BG = 10;

    private Media() { }

    static File root(Context c) {
        File d = new File(c.getFilesDir(), "media");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    static File bgDir(Context c) {
        File d = new File(root(c), "bg");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    static boolean isSound(String kind) { return Arrays.asList(SOUNDS).contains(kind); }

    /** ملف واحد يُستبدل عند الرفع: الأصوات وشعار الواجهة */
    static boolean isSingle(String kind) { return isSound(kind) || "logo".equals(kind); }

    static String ext(String name, String kind) {
        String n = name == null ? "" : name.toLowerCase(Locale.ROOT);
        if (isSound(kind)) {
            for (String e : new String[]{".mp3", ".m4a", ".aac", ".ogg", ".wav"}) if (n.endsWith(e)) return e;
            return null;
        }
        // بدون SVG: ملف SVG يقدر يشغّل سكربت إذا انفتح مباشرة
        for (String e : new String[]{".jpg", ".jpeg", ".png", ".webp"}) if (n.endsWith(e)) return e.equals(".jpeg") ? ".jpg" : e;
        return null;
    }

    /** ملف الصوت المرفوع لنوع معيّن، أو null */
    static File sound(Context c, String kind) {
        File[] fs = root(c).listFiles();
        if (fs == null) return null;
        for (File f : fs) if (f.isFile() && f.getName().startsWith(kind + ".") && !f.getName().endsWith(".part")) return f;
        return null;
    }

    static File[] backgrounds(Context c) {
        File[] fs = bgDir(c).listFiles();
        if (fs == null) return new File[0];
        Arrays.sort(fs);
        return fs;
    }

    /** يحفظ الملف من الطلب مباشرة على القرص (بدون تحميله كله في الذاكرة). يرجع اسم الملف أو رسالة خطأ تبدأ بـ ! */
    static String save(Context c, String kind, String name, long length, InputStream in) throws IOException {
        if (!isSingle(kind) && !"bg".equals(kind)) return "!نوع غير معروف";
        String ext = ext(name, kind);
        if (ext == null) return isSound(kind) ? "!الصوت لازم يكون mp3 أو m4a أو wav" : "!الصورة لازم تكون jpg أو png أو webp";
        long max = isSound(kind) ? MAX_SOUND : "logo".equals(kind) ? 3L * 1024 * 1024 : MAX_IMAGE;
        if (length <= 0) return "!الملف فاضي";
        if (length > max) return "!الملف كبير، الحد " + (max / 1024 / 1024) + " ميقا";
        if ("bg".equals(kind) && backgrounds(c).length >= MAX_BG) return "!وصلت الحد (" + MAX_BG + " صور)، احذف صورة أول";

        File dir = "bg".equals(kind) ? bgDir(c) : root(c);
        String fname = "bg".equals(kind) ? (System.currentTimeMillis() + ext) : (kind + ext);
        File tmp = new File(dir, fname + ".part");
        byte[] buf = new byte[64 * 1024];
        long left = length;
        try (FileOutputStream out = new FileOutputStream(tmp)) {
            while (left > 0) {
                int r = in.read(buf, 0, (int) Math.min(buf.length, left));
                if (r < 0) break;
                out.write(buf, 0, r);
                left -= r;
            }
        }
        if (left > 0) { tmp.delete(); return "!انقطع الرفع، جرّب مرة ثانية"; }
        if (isSingle(kind)) { File old = sound(c, kind); if (old != null) old.delete(); }
        File dest = new File(dir, fname);
        if (!tmp.renameTo(dest)) { tmp.delete(); return "!تعذر الحفظ"; }
        return fname;
    }

    static boolean delete(Context c, String kind, String name) {
        if (isSingle(kind)) { File f = sound(c, kind); return f != null && f.delete(); }
        if ("bg".equals(kind) && name != null && name.matches("[0-9]+\\.(jpg|png|webp)")) return new File(bgDir(c), name).delete();
        return false;
    }

    static File resolve(Context c, String rel) {
        // /media/adhan.mp3 أو /media/bg/123.jpg فقط
        if (rel == null || rel.contains("..")) return null;
        if (rel.matches("(adhan|adhan_fajr|iqama)\\.(mp3|m4a|aac|ogg|wav)")) { File f = new File(root(c), rel); return f.isFile() ? f : null; }
        if (rel.matches("logo\\.(jpg|png|webp)")) { File f = new File(root(c), rel); return f.isFile() ? f : null; }
        if (rel.matches("bg/[0-9]+\\.(jpg|png|webp)")) { File f = new File(root(c), rel); return f.isFile() ? f : null; }
        return null;
    }

    static String listJson(Context c) {
        StringBuilder sb = new StringBuilder("{");
        for (String k : SOUNDS) {
            File f = sound(c, k);
            sb.append('"').append(k).append("\":").append(f == null ? "null" : "{\"url\":\"/media/" + f.getName() + "?v=" + f.lastModified() + "&s=" + LocalServer.MEDIA_TOKEN + "\",\"size\":" + f.length() + "}").append(',');
        }
        File logo = sound(c, "logo");
        sb.append("\"logo\":").append(logo == null ? "null" : "{\"url\":\"/media/" + logo.getName() + "?v=" + logo.lastModified() + "&s=" + LocalServer.MEDIA_TOKEN + "\"}").append(',');
        sb.append("\"bg\":[");
        File[] bg = backgrounds(c);
        for (int i = 0; i < bg.length; i++) {
            if (i > 0) sb.append(',');
            sb.append("{\"name\":\"").append(bg[i].getName()).append("\",\"url\":\"/media/bg/").append(bg[i].getName()).append("?s=").append(LocalServer.MEDIA_TOKEN).append("\",\"size\":").append(bg[i].length()).append('}');
        }
        return sb.append("],\"maxBg\":").append(MAX_BG).append('}').toString();
    }
}
