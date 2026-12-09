package sa.sastv;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** يرنّ وقت الأذان أو التنبيه: يشغّل خدمة الأذان، ثم يضبط الموعد الذي بعده. */
public class AdhanAlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String json = intent.getStringExtra(AdhanScheduler.EXTRA_JSON);
        if (json != null) {
            Intent s = new Intent(context, AdhanService.class);
            s.setAction(AdhanService.ACTION_SHOW);
            s.putExtra(AdhanScheduler.EXTRA_JSON, json);
            try {
                if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(s);
                else context.startService(s);
            } catch (Exception e) {
                // إذا منع النظام تشغيل الخدمة، نكتفي بإشعار عادي
                AdhanService.postPlainNotification(context, json);
            }
        }
        AdhanScheduler.scheduleNext(context);
    }
}
