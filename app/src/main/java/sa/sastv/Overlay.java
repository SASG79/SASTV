package sa.sastv;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.List;

/**
 * طبقات تطلع فوق أي تطبيق: رسالة من الجوال، رسم بالإصبع من الجوال، وسطر التذكير.
 */
final class Overlay {
    static final long MESSAGE_MS = 20000, DRAW_IDLE_MS = 15000, LINE_MS = 10000;
    private static final Handler UI = new Handler(Looper.getMainLooper());
    private static View message, line;
    private static DrawLayer drawing;
    private static final Runnable HIDE_MESSAGE = new Runnable() { @Override public void run() { remove(message); message = null; } };
    private static final Runnable HIDE_LINE = new Runnable() { @Override public void run() { remove(line); line = null; } };
    private static final Runnable HIDE_DRAWING = new Runnable() { @Override public void run() { remove(drawing); drawing = null; } };
    private static Context app;

    private Overlay() { }

    static boolean available(Context c) { return AdhanService.canOverlay(c); }

    private static WindowManager wm() { return (WindowManager) app.getSystemService(Context.WINDOW_SERVICE); }

    private static int dp(float v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, app.getResources().getDisplayMetrics()); }

    private static int type() { return Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE; }

    private static WindowManager.LayoutParams params(int w, int h, int gravity, int y) {
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(w, h, type(),
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                        | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN, PixelFormat.TRANSLUCENT);
        lp.gravity = gravity;
        lp.y = y;
        return lp;
    }

    private static void remove(View v) {
        if (v == null) return;
        try { wm().removeView(v); } catch (Exception ignored) { }
    }

    private static TextView text(String s, float sp, int color, boolean bold) {
        TextView t = new TextView(app);
        t.setText(s);
        t.setTextColor(color);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setGravity(Gravity.CENTER);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    /** رسالة في نص الشاشة لمدة ٢٠ ثانية */
    static void showMessage(Context c, final String from, final String msg) {
        app = c.getApplicationContext();
        UI.post(new Runnable() {
            @Override public void run() {
                try {
                    remove(message);
                    UI.removeCallbacks(HIDE_MESSAGE);
                    LinearLayout box = new LinearLayout(app);
                    box.setOrientation(LinearLayout.VERTICAL);
                    box.setGravity(Gravity.CENTER);
                    box.setPadding(dp(40), dp(26), dp(40), dp(30));
                    GradientDrawable bg = new GradientDrawable();
                    bg.setColor(Color.argb(235, 10, 18, 32));
                    bg.setCornerRadius(dp(26));
                    bg.setStroke(dp(2), Color.rgb(232, 190, 94));
                    box.setBackground(bg);
                    box.addView(text("💌 " + (from == null || from.isEmpty() ? "رسالة من الجوال" : "رسالة من " + from), 15, Color.rgb(246, 217, 143), true));
                    TextView body = text(msg, 34, Color.WHITE, true);
                    body.setPadding(0, dp(10), 0, 0);
                    body.setMaxWidth(dp(560));
                    box.addView(body);
                    message = box;
                    wm().addView(box, params(WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, Gravity.CENTER, 0));
                    UI.postDelayed(HIDE_MESSAGE, MESSAGE_MS);
                } catch (Exception e) { message = null; }
            }
        });
    }

    /** سطر صغير أعلى الشاشة لمدة ١٠ ثوانٍ (تذكير الصلاة على النبي ﷺ وسورة الكهف) */
    static void showLine(Context c, final String s) {
        app = c.getApplicationContext();
        UI.post(new Runnable() {
            @Override public void run() {
                try {
                    remove(line);
                    UI.removeCallbacks(HIDE_LINE);
                    TextView t = text(s, 20, Color.WHITE, true);
                    t.setPadding(dp(26), dp(10), dp(26), dp(10));
                    GradientDrawable bg = new GradientDrawable();
                    bg.setColor(Color.argb(215, 15, 61, 46));
                    bg.setCornerRadius(dp(24));
                    t.setBackground(bg);
                    line = t;
                    // تحت شريط الأذان عشان ما يتداخلون
                    wm().addView(t, params(WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, Gravity.TOP | Gravity.CENTER_HORIZONTAL, dp(110)));
                    UI.postDelayed(HIDE_LINE, LINE_MS);
                } catch (Exception e) { line = null; }
            }
        });
    }

    /** مقطع رسم من الجوال: "#RRGGBB x,y x,y ..." والقيم من ٠ إلى ١، و"+" في البداية يكمّل آخر خط */
    static void draw(Context c, final String body) {
        app = c.getApplicationContext();
        UI.post(new Runnable() {
            @Override public void run() {
                try {
                    if (drawing == null) {
                        drawing = new DrawLayer(app);
                        wm().addView(drawing, params(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT, Gravity.TOP | Gravity.LEFT, 0));
                    }
                    for (String seg : body.split("\n")) drawing.add(seg);
                    UI.removeCallbacks(HIDE_DRAWING);
                    UI.postDelayed(HIDE_DRAWING, DRAW_IDLE_MS);
                } catch (Exception e) { drawing = null; }
            }
        });
    }

    static void clearDrawing() {
        UI.post(new Runnable() { @Override public void run() { if (app != null) { UI.removeCallbacks(HIDE_DRAWING); remove(drawing); drawing = null; } } });
    }

    /** طبقة شفافة بحجم الشاشة ترسم خطوط الجوال */
    static final class DrawLayer extends View {
        private static final class Stroke { final Path path = new Path(); final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG); int points; }
        private final List<Stroke> strokes = new ArrayList<>();
        private final List<String> pending = new ArrayList<>();
        private int total = 0;

        DrawLayer(Context c) { super(c); if (Build.VERSION.SDK_INT >= 11) setLayerType(LAYER_TYPE_SOFTWARE, null); }

        void add(String seg) {
            if (getWidth() == 0) { if (pending.size() < 500) pending.add(seg); return; }
            boolean cont = seg.startsWith("+");
            String[] parts = (cont ? seg.substring(1) : seg).trim().split(" ");
            if (parts.length < 2) return;
            Stroke s;
            // خط واحد ما يكبر بلا حد (يحمي ذاكرة التلفزيون من رسم طويل جداً)
            if (cont && !strokes.isEmpty() && strokes.get(strokes.size() - 1).points < 4000 && total < 20000) {
                s = strokes.get(strokes.size() - 1);
            } else {
                // كل نقطة جديدة تعيد رسم كل الخطوط (مع الظل): نخلي المجموع ٢٠ ألف نقطة بالكثير عشان التلفزيون الضعيف ما يعلّق
                while (strokes.size() > 400 || (total > 20000 && strokes.size() > 1)) total -= strokes.remove(0).points;
                s = new Stroke();
                int color;
                try { color = Color.parseColor(parts[0]); } catch (Exception e) { color = Color.WHITE; }
                s.paint.setColor(color);
                s.paint.setStyle(Paint.Style.STROKE);
                s.paint.setStrokeWidth(getWidth() / 140f);
                s.paint.setStrokeCap(Paint.Cap.ROUND);
                s.paint.setStrokeJoin(Paint.Join.ROUND);
                s.paint.setShadowLayer(8, 0, 0, 0x99000000);
                strokes.add(s);
            }
            float w = getWidth(), h = getHeight();
            boolean first = s.path.isEmpty() || !cont;
            for (int i = 1; i < parts.length; i++) {
                String[] xy = parts[i].split(",");
                if (xy.length != 2) continue;
                float x, y;
                try { x = Float.parseFloat(xy[0]); y = Float.parseFloat(xy[1]); } catch (NumberFormatException e) { continue; }
                if (x < 0 || x > 1 || y < 0 || y > 1) continue;
                if (first) { s.path.moveTo(x * w, y * h); first = false; } else s.path.lineTo(x * w, y * h);
                s.points++; total++;
            }
            invalidate();
        }

        @Override protected void onSizeChanged(int w, int h, int ow, int oh) {
            super.onSizeChanged(w, h, ow, oh);
            if (w > 0 && !pending.isEmpty()) { List<String> p = new ArrayList<>(pending); pending.clear(); for (String s : p) add(s); }
        }

        @Override protected void onDraw(Canvas c) { for (Stroke s : strokes) c.drawPath(s.path, s.paint); }
    }
}
