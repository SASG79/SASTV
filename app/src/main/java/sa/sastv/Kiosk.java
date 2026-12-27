package sa.sastv;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.admin.DevicePolicyManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;
import android.os.UserManager;

import java.util.ArrayList;
import java.util.List;

/**
 * وضع القفل.
 * - إذا كان SASTV «مالك الجهاز» (من سكربت التجهيز): قفل كامل بنظام أندرويد (Lock Task)،
 *   ما ينفتح إلا SASTV والتطبيقات المسموحة، وزر Home يرجع له دائماً، وما يقدرون يعيدون ضبط المصنع.
 * - بدونها: قفل داخل الواجهة فقط (الإعدادات برمز، وقائمة التطبيقات المسموحة بس).
 */
final class Kiosk {
    private static final String[] RESTRICTIONS = {
            UserManager.DISALLOW_FACTORY_RESET,
            UserManager.DISALLOW_SAFE_BOOT,
            UserManager.DISALLOW_ADD_USER,
            UserManager.DISALLOW_UNINSTALL_APPS
    };
    // مثبّت الحزم لازم يكون مسموح عشان التحديث التلقائي يكمل وهو مقفل
    private static final String[] INSTALLERS = {"com.android.packageinstaller", "com.google.android.packageinstaller"};

    private Kiosk() { }

    static ComponentName admin(Context c) { return new ComponentName(c, AdminReceiver.class); }

    static boolean isOwner(Context c) {
        DevicePolicyManager dpm = (DevicePolicyManager) c.getSystemService(Context.DEVICE_POLICY_SERVICE);
        return dpm != null && dpm.isDeviceOwnerApp(c.getPackageName());
    }

    static boolean inLockTask(Context c) {
        ActivityManager am = (ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE);
        if (am == null) return false;
        if (Build.VERSION.SDK_INT >= 23) return am.getLockTaskModeState() != ActivityManager.LOCK_TASK_MODE_NONE;
        return am.isInLockTaskMode();
    }

    /** يطبّق حالة القفل المحفوظة. يُستدعى من الشاشة الرئيسية على خيط الواجهة. */
    static void sync(Activity a) {
        if (!isOwner(a)) return;
        DevicePolicyManager dpm = (DevicePolicyManager) a.getSystemService(Context.DEVICE_POLICY_SERVICE);
        ComponentName admin = admin(a);
        boolean on = Prefs.kiosk(a);
        try {
            if (on) {
                List<String> pkgs = new ArrayList<>();
                pkgs.add(a.getPackageName());
                for (String p : INSTALLERS) pkgs.add(p);
                pkgs.addAll(Prefs.kioskApps(a));
                dpm.setLockTaskPackages(admin, pkgs.toArray(new String[0]));
                if (Build.VERSION.SDK_INT >= 28) {
                    // نخلي الإشعارات وزر Home يشتغلون، وزر Home يرجع لـ SASTV
                    dpm.setLockTaskFeatures(admin, DevicePolicyManager.LOCK_TASK_FEATURE_HOME
                            | DevicePolicyManager.LOCK_TASK_FEATURE_NOTIFICATIONS
                            | DevicePolicyManager.LOCK_TASK_FEATURE_SYSTEM_INFO);
                }
                for (String r : RESTRICTIONS) dpm.addUserRestriction(admin, r);
                IntentFilter home = new IntentFilter(Intent.ACTION_MAIN);
                home.addCategory(Intent.CATEGORY_HOME);
                home.addCategory(Intent.CATEGORY_DEFAULT);
                dpm.addPersistentPreferredActivity(admin, home, new ComponentName(a, MainActivity.class));
                if (!inLockTask(a)) a.startLockTask();
            } else {
                if (inLockTask(a)) a.stopLockTask();
                for (String r : RESTRICTIONS) dpm.clearUserRestriction(admin, r);
                dpm.clearPackagePersistentPreferredActivities(admin, a.getPackageName());
                dpm.setLockTaskPackages(admin, new String[0]);
            }
        } catch (Exception ignored) { }
    }

    /** هل يُسمح بفتح هذا التطبيق الحين؟ */
    static boolean allowed(Context c, String pkg) {
        if (!Prefs.kiosk(c)) return true;
        return pkg != null && Prefs.kioskApps(c).contains(pkg);
    }

    /** يلغي «مالك الجهاز» نهائياً (عشان ترجع تقدر تحذف التطبيق أو تعيد ضبط الجهاز) */
    static boolean release(Activity a) {
        if (!isOwner(a)) return false;
        try {
            Prefs.setKiosk(a, false);
            sync(a);
            DevicePolicyManager dpm = (DevicePolicyManager) a.getSystemService(Context.DEVICE_POLICY_SERVICE);
            dpm.clearDeviceOwnerApp(a.getPackageName());
            return true;
        } catch (Exception e) { return false; }
    }

    static String statusJson(Context c) {
        return "{\"owner\":" + isOwner(c) + ",\"on\":" + Prefs.kiosk(c) + ",\"locked\":" + inLockTask(c) + "}";
    }
}
