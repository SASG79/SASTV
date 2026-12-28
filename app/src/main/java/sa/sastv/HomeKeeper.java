package sa.sastv;

import android.accessibilityservice.AccessibilityService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.provider.Settings;
import android.text.TextUtils;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * يخلي SASTV هو الواجهة الرئيسية حتى على التلفزيونات اللي ما تسمح بتغيير زر Home:
 * لما تطلع واجهة التلفزيون الأصلية (بعد زر Home) يرجع SASTV مباشرة.
 * ما يقرأ أي محتوى من الشاشة، بس اسم الشاشة اللي ظهرت.
 */
public class HomeKeeper extends AccessibilityService {
    private final Set<String> homes = new HashSet<>();
    private long lastJump;

    @Override protected void onServiceConnected() { loadHomes(); }

    private void loadHomes() {
        homes.clear();
        Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
        List<ResolveInfo> l = getPackageManager().queryIntentActivities(i, 0);
        for (ResolveInfo r : l) {
            if (r.activityInfo == null || getPackageName().equals(r.activityInfo.packageName)) continue;
            String n = r.activityInfo.name;
            // شاشة Settings الاحتياطية ما نلمسها عشان ما نخرب الإعدادات
            if (n != null && n.contains("FallbackHome")) continue;
            homes.add(r.activityInfo.packageName + "/" + n);
        }
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e == null || e.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return;
        CharSequence p = e.getPackageName(), c = e.getClassName();
        if (p == null || c == null) return;
        if (!Prefs.homeKeep(this)) return;
        if (!homes.contains(p + "/" + c)) {
            if (homes.isEmpty()) loadHomes();
            return;
        }
        long now = System.currentTimeMillis();
        if (now - lastJump < 800) return;
        lastJump = now;
        Intent go = new Intent(this, MainActivity.class);
        go.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        try { startActivity(go); } catch (Exception ignored) { }
    }

    /**
     * زر Home نفسه: نمسكه قبل النظام ونفتح SASTV مباشرة.
     * (لو تركنا النظام يفتح واجهته الأصلية، أندرويد يأخّر رجوع أي تطبيق ٥ ثواني بعد زر Home)
     */
    @Override protected boolean onKeyEvent(KeyEvent e) {
        if (e.getKeyCode() != KeyEvent.KEYCODE_HOME || !Prefs.homeKeep(this)) return false;
        if (e.getAction() == KeyEvent.ACTION_UP && !e.isCanceled()) {
            lastJump = System.currentTimeMillis();
            Intent go = new Intent(this, MainActivity.class).putExtra("home", true);
            go.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
            try { startActivity(go); } catch (Exception ignored) { }
        }
        return true;
    }

    @Override public void onInterrupt() { }

    /** الخدمة مفعّلة من إعدادات إمكانية الوصول؟ */
    static boolean enabled(Context c) {
        try {
            if (Settings.Secure.getInt(c.getContentResolver(), Settings.Secure.ACCESSIBILITY_ENABLED, 0) != 1) return false;
            String s = Settings.Secure.getString(c.getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            if (TextUtils.isEmpty(s)) return false;
            String me = new ComponentName(c, HomeKeeper.class).flattenToString();
            String shortMe = new ComponentName(c, HomeKeeper.class).flattenToShortString();
            for (String x : s.split(":")) if (x.equalsIgnoreCase(me) || x.equalsIgnoreCase(shortMe)) return true;
        } catch (Exception ignored) { }
        return false;
    }
}
