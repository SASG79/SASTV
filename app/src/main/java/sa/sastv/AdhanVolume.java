package sa.sastv;

import android.content.Context;
import android.content.SharedPreferences;
import android.media.AudioManager;

/**
 * رفع الصوت وقت الأذان: لو صوت التلفزيون أقل من النسبة المختارة نرفعه لها،
 * وبعد ما يخلص الأذان نرجّعه مثل ما كان (إلا إذا المستخدم غيّره بنفسه أثناء الأذان).
 */
final class AdhanVolume {
    private AdhanVolume() { }
    private static final String P = "sastv_vol";

    static synchronized void raise(Context c) {
        int pct = Prefs.adhanVolume(c);
        if (pct <= 0) return;
        try {
            AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
            int cur = am.getStreamVolume(AudioManager.STREAM_MUSIC);
            int target = Math.max(1, Math.round(max * pct / 100f));
            SharedPreferences sp = c.getSharedPreferences(P, Context.MODE_PRIVATE);
            boolean muted = false;
            try { if (android.os.Build.VERSION.SDK_INT >= 23) muted = am.isStreamMute(AudioManager.STREAM_MUSIC); } catch (Throwable ignored) { }
            if (cur >= target && !muted) return;
            // نحفظ الصوت الأصلي مرة وحدة (لو أذان ورا إقامة ما نخرب القيمة الأصلية)
            if (!sp.contains("prev")) sp.edit().putInt("prev", cur).putInt("set", target).putBoolean("muted", muted).apply();
            if (muted && android.os.Build.VERSION.SDK_INT >= 23) am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_UNMUTE, 0);
            am.setStreamVolume(AudioManager.STREAM_MUSIC, target, 0);
        } catch (Exception ignored) { }
    }

    static synchronized void restore(Context c) {
        try {
            SharedPreferences sp = c.getSharedPreferences(P, Context.MODE_PRIVATE);
            if (!sp.contains("prev")) return;
            int prev = sp.getInt("prev", -1), set = sp.getInt("set", -1);
            boolean muted = sp.getBoolean("muted", false);
            sp.edit().clear().apply();
            AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
            if (am == null || prev < 0) return;
            if (am.getStreamVolume(AudioManager.STREAM_MUSIC) != set) return;   // المستخدم غيّر الصوت بنفسه: نتركه
            am.setStreamVolume(AudioManager.STREAM_MUSIC, prev, 0);
            if (muted && android.os.Build.VERSION.SDK_INT >= 23) am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_MUTE, 0);
        } catch (Exception ignored) { }
    }
}
