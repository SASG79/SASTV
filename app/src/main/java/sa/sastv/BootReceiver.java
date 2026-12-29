package sa.sastv;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** يفتح SASTV تلقائياً بعد تشغيل التلفزيون، وبعد تثبيت تحديث (بدل ما تبقى شاشة «تم التثبيت»). */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) {
            AdhanScheduler.scheduleNext(context); // التحديث يلغي منبّهات النسخة القديمة
            Reminder.schedule(context);
            try {
                Intent i = new Intent(context, MainActivity.class);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(i);
            } catch (Exception ignored) { }
            return;
        }
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
            AdhanScheduler.scheduleNext(context); // منبّه الأذان يرجع بعد إعادة التشغيل
            Reminder.schedule(context);
            if (!Prefs.autostart(context)) return;
            try {
                Intent i = new Intent(context, MainActivity.class);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(i);
            } catch (Exception ignored) { }
        }
    }
}
