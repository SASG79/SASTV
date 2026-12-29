package sa.sastv;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.media.tv.TvContract;
import android.media.tv.TvInputInfo;
import android.media.tv.TvInputManager;
import android.net.Uri;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.List;

/** مداخل التلفزيون (HDMI والقنوات وغيرها): قائمة بأسمائها وحالتها، وفتح أي مدخل منها. */
final class TvInputs {
    private TvInputs() { }

    static String list(Context c) {
        JSONArray arr = new JSONArray();
        try {
            TvInputManager tm = (TvInputManager) c.getSystemService(Context.TV_INPUT_SERVICE);
            if (tm == null) return "[]";
            for (TvInputInfo i : tm.getTvInputList()) {
                try {
                    if (i.isHidden(c)) continue;
                    // مداخل الأجهزة المتصلة عن طريق HDMI-CEC تطلع كمدخل فرعي، نكتفي بالمنفذ نفسه
                    if (Build.VERSION.SDK_INT >= 23 && i.getParentId() != null) continue;
                    String name = null;
                    if (Build.VERSION.SDK_INT >= 24) { CharSequence cl = i.loadCustomLabel(c); if (cl != null) name = cl.toString(); }
                    if (name == null || name.trim().isEmpty()) name = String.valueOf(i.loadLabel(c));
                    int state = TvInputManager.INPUT_STATE_CONNECTED;
                    try { state = tm.getInputState(i.getId()); } catch (Exception ignored) { }
                    JSONObject o = new JSONObject();
                    o.put("id", i.getId());
                    o.put("name", name);
                    o.put("type", typeName(i.getType()));
                    o.put("connected", state != TvInputManager.INPUT_STATE_DISCONNECTED);
                    arr.put(o);
                } catch (Exception ignored) { }
            }
        } catch (Throwable ignored) { }
        return arr.toString();
    }

    static String typeName(int t) {
        switch (t) {
            case TvInputInfo.TYPE_TUNER: return "tuner";
            case TvInputInfo.TYPE_HDMI: return "hdmi";
            case TvInputInfo.TYPE_COMPOSITE: return "av";
            case TvInputInfo.TYPE_SVIDEO: return "av";
            case TvInputInfo.TYPE_SCART: return "av";
            case TvInputInfo.TYPE_COMPONENT: return "component";
            case TvInputInfo.TYPE_VGA: return "pc";
            case TvInputInfo.TYPE_DVI: return "pc";
            case TvInputInfo.TYPE_DISPLAY_PORT: return "pc";
            default: return "other";
        }
    }

    static boolean open(Context c, String id) {
        if (id == null || id.length() > 300) return false;
        try {
            TvInputManager tm = (TvInputManager) c.getSystemService(Context.TV_INPUT_SERVICE);
            TvInputInfo info = tm == null ? null : tm.getTvInputInfo(id);
            if (info == null) return false;
            Uri u = info.isPassthroughInput() ? TvContract.buildChannelUriForPassthroughInput(id) : TvContract.buildChannelsUriForInput(id);
            Intent v = new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (start(c, v)) return true;
            // القنوات: إذا ما فيه شاشة تفتح قائمة القنوات، نفتح تطبيق التلفزيون نفسه
            Intent probe = new Intent(Intent.ACTION_VIEW, TvContract.buildChannelUriForPassthroughInput(id));
            List<ResolveInfo> r = c.getPackageManager().queryIntentActivities(probe, 0);
            if (!r.isEmpty()) {
                Intent l = c.getPackageManager().getLeanbackLaunchIntentForPackage(r.get(0).activityInfo.packageName);
                if (l == null) l = new Intent().setComponent(new ComponentName(r.get(0).activityInfo.packageName, r.get(0).activityInfo.name));
                return start(c, l.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            }
        } catch (Exception ignored) { }
        return false;
    }

    private static boolean start(Context c, Intent i) {
        try {
            if (c.getPackageManager().queryIntentActivities(i, 0).isEmpty()) return false;
            c.startActivity(i);
            return true;
        } catch (Exception e) { return false; }
    }
}
