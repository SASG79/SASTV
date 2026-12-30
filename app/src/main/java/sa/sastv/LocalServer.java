package sa.sastv;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.Drawable;
import android.provider.Settings;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.Charset;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * خادم HTTP صغير بدون مكتبات خارجية.
 *  - يقدّم ملفات الواجهة من assets/www
 *  - /api/state و /api/input : تواصل التلفزيون مع الجوالات (الألعاب والريموت)
 *  - /api/apps و /api/icon و /api/launch : قائمة التطبيقات وتشغيلها (للتلفزيون نفسه فقط)
 */
public class LocalServer {

    public static final int PORT = 8080;
    /** مفتاح عشوائي يعرفه متصفح SASTV داخل التلفزيون بس: أي تطبيق ثاني على نفس الجهاز ما يعرفه */
    public static final String KEY = newKey();
    /** رمز سري يُضاف لروابط الملفات المرفوعة، عشان أي تطبيق ثاني على التلفزيون ما يقدر يقرأ صور المستخدم وأصواته */
    static final String MEDIA_TOKEN = newKey().substring(0, 24);
    private static String etag = null;
    private static final Charset UTF8 = Charset.forName("UTF-8");

    private final Context ctx;
    private final int port;
    private ServerSocket socket;
    // خيوط الطلبات: ٨ دائمة وتزيد لين ٣٢ وقت الضغط (مثل الإذاعة مع الصور)، والزايد يرتاح بعد ٣٠ ثانية.
    // لو امتلت كلها نسكّر الطلب بدل ما يتعلّق الخادم كله
    private final java.util.concurrent.ThreadPoolExecutor pool = new java.util.concurrent.ThreadPoolExecutor(
            8, 32, 30, java.util.concurrent.TimeUnit.SECONDS, new java.util.concurrent.SynchronousQueue<Runnable>());

    private volatile String state = "{\"screen\":\"home\"}";
    private final LinkedList<String> events = new LinkedList<>();
    private volatile String backup = "null";
    static volatile LocalServer instance;
    /** الذاكرة قليلة: نفضّي ذاكرة الأيقونات المؤقتة */
    static void trim() { LocalServer s = instance; if (s != null) s.iconCache.clear(); }
    private final Map<String, byte[]> iconCache = Collections.synchronizedMap(new HashMap<String, byte[]>());

    public LocalServer(Context ctx, int port) {
        this.ctx = ctx;
        this.port = port;
        instance = this;
    }

    public void start() {
        Thread t = new Thread(new Runnable() {
            @Override public void run() {
                // الخادم لازم يشتغل دائماً: لو المنفذ مشغول (مثلاً بعد إعادة تشغيل سريعة) نعيد المحاولة،
                // ولو انقطع لأي سبب نرجع نفتحه من جديد
                long wait = 500;
                while (true) {
                    try {
                        ServerSocket ss = new ServerSocket();
                        ss.setReuseAddress(true);
                        ss.bind(new java.net.InetSocketAddress(port), 50);
                        socket = ss;
                        wait = 500;
                        while (!ss.isClosed()) {
                            final Socket client;
                            try { client = ss.accept(); } catch (IOException e) { if (ss.isClosed()) break; continue; }
                            try {
                                pool.execute(new Runnable() {
                                    @Override public void run() { handle(client); }
                                });
                            } catch (java.util.concurrent.RejectedExecutionException full) {
                                try { client.close(); } catch (IOException ignored) { }
                            }
                        }
                    } catch (Throwable ignored) { }
                    try { Thread.sleep(wait); } catch (InterruptedException e) { return; }
                    wait = Math.min(wait * 2, 10000);
                }
            }
        }, "sastv-server");
        t.setDaemon(true);
        t.start();
    }

    // ------------------------------------------------------------------ HTTP

    private void handle(Socket client) {
        try {
            // جهاز على الشبكة يرسل الطلب حرف حرف ببطء يحجز خيط: نعطي الترويسات ١٥ ثانية بالكثير
            client.setSoTimeout(5000);
            final long headDeadline = System.currentTimeMillis() + 15000;
            InputStream in = new BufferedInputStream(client.getInputStream());
            String requestLine = readLine(in, headDeadline);
            if (requestLine == null || requestLine.isEmpty()) { client.close(); return; }
            String[] parts = requestLine.split(" ");
            if (parts.length < 2) { client.close(); return; }
            String method = parts[0];
            String target = parts[1];

            int contentLength = 0, headers = 0;
            String line, host = null, key = null, xsas = null, inm = null, cookie = null, range = null;
            while ((line = readLine(in, headDeadline)) != null && !line.isEmpty()) {
                if (++headers > 100 || System.currentTimeMillis() > headDeadline) { client.close(); return; }
                int c = line.indexOf(':');
                if (c <= 0) continue;
                String hn = line.substring(0, c).trim().toLowerCase(Locale.ROOT), hv = line.substring(c + 1).trim();
                if (hn.equals("content-length")) { try { contentLength = Integer.parseInt(hv); } catch (Exception ignored) { } }
                else if (hn.equals("host")) host = hv;
                else if (hn.equals("x-sas-key")) key = hv;
                else if (hn.equals("x-sastv")) xsas = hv;
                else if (hn.equals("if-none-match")) inm = hv;
                else if (hn.equals("cookie")) cookie = hv;
                else if (hn.equals("range")) range = hv;
            }
            if (line == null || System.currentTimeMillis() > headDeadline) { client.close(); return; }
            client.setSoTimeout(10000);
            boolean loop = client.getInetAddress().isLoopbackAddress();
            // DNS rebinding: موقع خارجي يوجّه اسمه لعنوان التلفزيون. نقبل العنوان الرقمي والأسماء المحلية بس
            if (!hostOk(host)) { OutputStream o = client.getOutputStream(); forbidden(o); o.flush(); client.close(); return; }
            // الطلبات اللي تغيّر شي لازم تجي من صفحاتنا (ترويسة X-SASTV)، عشان أي موقع مفتوح بجوال على الشبكة ما يقدر يرسلها
            if (!method.equals("GET") && !method.equals("HEAD") && !method.equals("OPTIONS") && !"1".equals(xsas)) {
                OutputStream o = client.getOutputStream(); forbidden(o); o.flush(); client.close(); return;
            }
            // «محلي» = متصفح SASTV نفسه بالمفتاح، مو أي تطبيق على التلفزيون
            boolean local = loop && key != null && same(key, KEY);
            // جوال مربوط بالتلفزيون (أخذ المفتاح برمز الربط)
            boolean paired = local || Pairing.paired(ctx, cookieValue(cookie, "sas_p"));
            // الرفع من الجوال: يُكتب على القرص مباشرة بدل الذاكرة
            if (method.equals("POST") && target.startsWith("/api/upload?")) {
                if (!local && !Prefs.phone(ctx)) {
                    OutputStream o = client.getOutputStream(); phoneOff(o); o.flush(); client.close(); return;
                }
                if (!paired) { OutputStream o = client.getOutputStream(); needPair(o); o.flush(); client.close(); return; }
                client.setSoTimeout(60000);
                Map<String, String> uq = new HashMap<>();
                for (String kv : target.substring(target.indexOf('?') + 1).split("&")) {
                    int e = kv.indexOf('=');
                    if (e > 0) uq.put(dec(kv.substring(0, e)), dec(kv.substring(e + 1)));
                }
                OutputStream out = client.getOutputStream();
                String r;
                try { r = Media.save(ctx, uq.get("kind"), uq.get("name"), contentLength, in); }
                catch (IOException ex) { r = "!انقطع الرفع، جرّب مرة ثانية"; }
                if (r.startsWith("!")) {
                    json(out, "{\"ok\":false,\"error\":\"" + esc(r.substring(1)) + "\"}");
                } else {
                    pushEvent("{\"type\":\"media\",\"kind\":\"" + esc(uq.get("kind")) + "\"}");
                    json(out, "{\"ok\":true,\"name\":\"" + esc(r) + "\"}");
                }
                out.flush();
                client.close();
                return;
            }
            byte[] body = new byte[Math.max(0, Math.min(contentLength, 64 * 1024))];
            int read = 0;
            final long bodyDeadline = System.currentTimeMillis() + 15000;
            while (read < body.length) {
                if (System.currentTimeMillis() > bodyDeadline) { client.close(); return; }
                int r = in.read(body, read, body.length - read);
                if (r < 0) break;
                read += r;
            }

            String path = target;
            Map<String, String> query = new HashMap<>();
            int q = target.indexOf('?');
            if (q >= 0) {
                path = target.substring(0, q);
                for (String kv : target.substring(q + 1).split("&")) {
                    int e = kv.indexOf('=');
                    if (e > 0) query.put(dec(kv.substring(0, e)), dec(kv.substring(e + 1)));
                }
            }

            // الصور والأصوات داخل التلفزيون نفسه (أيقونات التطبيقات، الخلفيات والأذان المرفوعة):
            // المتصفح يطلبها كصور وصوت فما يقدر يرسل المفتاح، وهي للقراءة بس
            if (!paired && loop && (method.equals("GET") || method.equals("HEAD"))
                    && (path.equals("/api/icon") || (path.startsWith("/media/") && query.get("s") != null && same(query.get("s"), MEDIA_TOKEN)))) paired = true;
            OutputStream out = client.getOutputStream();
            // وسيط الصور والطقس والإذاعة للتلفزيونات القديمة (شهادات Let's Encrypt): للتلفزيون نفسه بس
            if (path.equals("/px") && loop && (method.equals("GET") || method.equals("HEAD"))) {
                client.setSoTimeout(0);
                Proxy.serve(ctx, query.get("u"), range, method.equals("HEAD"), out);
                out.flush(); client.close(); return;
            }
            // ملفات الواجهة ما تتغير إلا بالتحديث: نرجّع 304 بدل ما نرسلها كل مرة
            if (method.equals("GET") && !path.startsWith("/api/") && !path.startsWith("/media/") && inm != null && inm.equals(etag(ctx))) {
                send(out, 304, null, new byte[0]); out.flush(); client.close(); return;
            }
            route(method, path, query, new String(body, 0, read, UTF8), local, paired, client.getInetAddress().getHostAddress(), out);
            out.flush();
            client.close();
        } catch (Exception e) {
            try { client.close(); } catch (IOException ignored) { }
        }
    }

    private void route(String method, String path, Map<String, String> q, String body,
                       boolean local, boolean paired, String clientIp, OutputStream out) throws IOException {

        if (method.equals("OPTIONS")) { send(out, 204, null, new byte[0]); return; }

        // التحكم من الجوال مقفل من الإعدادات: الجوالات ما توصل لشي
        if (!local && !Prefs.phone(ctx)) { phoneOff(out); return; }

        // الربط: الصفحات نفسها مفتوحة، لكن أي بيانات أو أوامر تحتاج جوال مربوط
        if (path.equals("/api/pair")) {
            if (!method.equals("POST")) { forbidden(out); return; }
            String code = "", device = "";
            try { org.json.JSONObject pj = new org.json.JSONObject(body); code = pj.optString("code", ""); device = pj.optString("device", ""); } catch (Exception ignored) { }
            String token = Pairing.pair(ctx, code, device, clientIp);
            if (token == null) { json(out, "{\"ok\":false,\"error\":\"الرمز غلط\"}"); return; }
            if (token.equals("!blocked")) { json(out, "{\"ok\":false,\"error\":\"محاولات كثيرة، جرّب بعد ٥ دقائق\"}"); return; }
            byte[] d = "{\"ok\":true}".getBytes(UTF8);
            writeHead(out, 200, "application/json; charset=utf-8", d.length, "no-store", null,
                    "Set-Cookie: sas_p=" + token + "; Path=/; Max-Age=31536000; HttpOnly; SameSite=Strict\r\n");
            out.write(d);
            pushEvent("{\"type\":\"paired\"}");
            return;
        }
        if (path.equals("/api/paired")) { json(out, "{\"ok\":" + paired + "}"); return; }
        if (!paired && (path.startsWith("/api/") || path.startsWith("/media/"))) { needPair(out); return; }

        if (path.startsWith("/api/")) {
            switch (path) {
                case "/api/info":
                    String dev = (android.os.Build.MANUFACTURER + " " + android.os.Build.MODEL).replaceAll("[^A-Za-z0-9 ._()-]", "").trim();
                    android.content.SharedPreferences cp = ctx.getSharedPreferences("sastv_crash", Context.MODE_PRIVATE);
                    json(out, "{\"ip\":\"" + localIp() + "\",\"port\":" + port + ",\"device\":\"" + dev + "\",\"android\":\"" + android.os.Build.VERSION.RELEASE.replaceAll("[^0-9.]", "")
                            + "\",\"crashes\":" + cp.getInt("count", 0) + ",\"lastCrash\":\"" + esc(cp.getString("last", "")) + "\"}");
                    return;
                case "/api/state":
                    if (method.equals("POST")) {
                        if (!local) { forbidden(out); return; }
                        state = body;
                        json(out, "{\"ok\":true}");
                    } else {
                        json(out, state);
                    }
                    return;
                case "/api/input":
                    if (body.length() > 4096 || !body.startsWith("{")) { json(out, "{\"ok\":false}"); return; }
                    pushEvent(body);
                    json(out, "{\"ok\":true}");
                    return;
                case "/api/backup":
                    if (method.equals("POST")) {
                        if (!local) { forbidden(out); return; }
                        backup = body;
                        json(out, "{\"ok\":true}");
                    } else {
                        json(out, backup);
                    }
                    return;
                case "/api/setup": {
                    // إعدادات سكربت التجهيز، تنقرأ مرة وحدة
                    if (!local) { forbidden(out); return; }
                    android.content.SharedPreferences sp = ctx.getSharedPreferences("sastv_setup", Context.MODE_PRIVATE);
                    String setup = sp.getString("setup", null);
                    sp.edit().remove("setup").apply();
                    json(out, setup == null ? "null" : setup);
                    return;
                }
                case "/api/ready":
                    // الواجهة الرئيسية اشتغلت صح: نصفّر عدّاد وضع الأمان
                    if (!local || !method.equals("POST")) { forbidden(out); return; }
                    MainActivity.markReady(ctx);
                    json(out, "{\"ok\":true}");
                    return;
                case "/api/diag":
                    // «فحص الجهاز»: للقراءة بس ومن واجهة SASTV نفسها
                    if (!local) { forbidden(out); return; }
                    json(out, Diag.json(ctx, pool.getActiveCount(), pool.getPoolSize()));
                    return;
                case "/api/diag/clean": {
                    if (!local || !method.equals("POST")) { forbidden(out); return; }
                    long freed = Diag.clearCache(ctx);
                    System.gc();
                    json(out, "{\"ok\":true,\"freedMb\":" + freed + "}");
                    return;
                }
                case "/api/diag/crash/reset":
                    if (!local || !method.equals("POST")) { forbidden(out); return; }
                    ctx.getSharedPreferences("sastv_crash", Context.MODE_PRIVATE).edit().clear().apply();
                    json(out, "{\"ok\":true}");
                    return;
                case "/api/clock":
                    // نقارن ساعة الجهاز بوقت خادم موثوق (ترويسة Date)، عشان ننبّه لو الساعة غلط
                    if (!local) { forbidden(out); return; }
                    json(out, "{\"skew\":" + clockSkew() + "}");
                    return;
                case "/api/schedule/today":
                    if (!local) { forbidden(out); return; }
                    json(out, AdhanScheduler.raw(ctx));
                    return;
                case "/api/safe":
                    if (!local) { forbidden(out); return; }
                    if (method.equals("POST")) { MainActivity.leaveSafeMode(ctx); json(out, "{\"ok\":true}"); return; }
                    json(out, "{\"safe\":" + MainActivity.isSafeMode() + ",\"version\":\"" + esc(Updater.get(ctx).current()) + "\"}");
                    return;
                case "/api/pair/code":
                    if (!local) { forbidden(out); return; }
                    json(out, "{\"code\":\"" + Pairing.code(ctx) + "\",\"count\":" + Pairing.count(ctx) + "}");
                    return;
                case "/api/pair/reset":
                    if (!local || !method.equals("POST")) { forbidden(out); return; }
                    Pairing.reset(ctx);
                    json(out, "{\"ok\":true,\"code\":\"" + Pairing.code(ctx) + "\"}");
                    return;
                case "/api/kiosk":
                    json(out, Kiosk.statusJson(ctx));
                    return;
                case "/api/kiosk/release":
                    if (!local || !method.equals("POST")) { forbidden(out); return; }
                    json(out, "{\"ok\":" + MainActivity.releaseOwner() + "}");
                    return;
                case "/api/prefs":
                    if (!local || !method.equals("POST")) { forbidden(out); return; }
                    Prefs.save(ctx, body);
                    json(out, "{\"ok\":true}");
                    return;
                case "/api/message": {
                    // رسالة من الجوال تطلع على التلفزيون ٢٠ ثانية، حتى فوق التطبيقات الثانية
                    if (!method.equals("POST")) { forbidden(out); return; }
                    String from = "", text = "";
                    try { org.json.JSONObject m = new org.json.JSONObject(body); from = m.optString("from", ""); text = m.optString("text", ""); }
                    catch (Exception ignored) { }
                    text = text.trim(); from = from.trim();
                    if (text.length() > 200) text = text.substring(0, 200);
                    if (from.length() > 24) from = from.substring(0, 24);
                    if (text.isEmpty()) { json(out, "{\"ok\":false}"); return; }
                    if (Overlay.available(ctx)) Overlay.showMessage(ctx, from, text);
                    else pushEvent("{\"type\":\"msg\",\"from\":\"" + esc(from) + "\",\"text\":\"" + esc(text) + "\"}");
                    json(out, "{\"ok\":true}");
                    return;
                }
                case "/api/draw":
                    if (!method.equals("POST")) { forbidden(out); return; }
                    if (body.length() > 0) {
                        if (Overlay.available(ctx)) Overlay.draw(ctx, body);
                        else pushEvent("{\"type\":\"draw\",\"d\":\"" + esc(body.replace('\n', '|')) + "\"}");
                    }
                    json(out, "{\"ok\":true}");
                    return;
                case "/api/draw/clear":
                    if (!method.equals("POST")) { forbidden(out); return; }
                    Overlay.clearDrawing();
                    pushEvent("{\"type\":\"drawClear\"}");
                    json(out, "{\"ok\":true}");
                    return;
                case "/api/media/list":
                    json(out, Media.listJson(ctx));
                    return;
                case "/api/media/delete":
                    if (!method.equals("POST")) { forbidden(out); return; }
                    boolean del = Media.delete(ctx, q.get("kind"), q.get("name"));
                    if (del) pushEvent("{\"type\":\"media\",\"kind\":\"" + esc(q.get("kind")) + "\"}");
                    json(out, "{\"ok\":" + del + "}");
                    return;
                case "/api/events": {
                    if (!local) { forbidden(out); return; }
                    StringBuilder sb = new StringBuilder("[");
                    synchronized (events) {
                        boolean first = true;
                        for (String ev : events) {
                            if (!first) sb.append(',');
                            // كل حدث يُرسل كنص، والواجهة تفكّه بأمان
                            sb.append('"').append(esc(ev)).append('"');
                            first = false;
                        }
                        events.clear();
                    }
                    json(out, sb.append(']').toString());
                    return;
                }
                case "/api/apps":
                    json(out, appsJson());
                    return;
                case "/api/icon": {
                    byte[] png = icon(q.get("pkg"), "icon".equals(q.get("kind")));
                    if (png == null) { send(out, 404, "text/plain", "no icon".getBytes(UTF8)); return; }
                    send(out, 200, "image/png", png);
                    return;
                }
                case "/api/update":
                    if (!local) { forbidden(out); return; }
                    json(out, Updater.get(ctx).statusJson());
                    return;
                case "/api/update/check":
                case "/api/update/install": {
                    if (!local) { forbidden(out); return; }
                    final boolean inst = path.endsWith("install");
                    new Thread(new Runnable() {
                        @Override public void run() { if (inst) Updater.get(ctx).install(); else Updater.get(ctx).check(); }
                    }).start();
                    json(out, "{\"ok\":true}");
                    return;
                }
                case "/api/schedule":
                    if (!local || !method.equals("POST")) { forbidden(out); return; }
                    AdhanScheduler.save(ctx, body);
                    json(out, "{\"ok\":true}");
                    return;
                case "/api/home": {
                    if (!local) { forbidden(out); return; }
                    json(out, "{\"enabled\":" + HomeKeeper.enabled(ctx) + "}");
                    return;
                }
                case "/api/home/request": {
                    if (!local) { forbidden(out); return; }
                    boolean opened = false;
                    try {
                        Intent ai = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
                        ai.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        ctx.startActivity(ai);
                        opened = true;
                    } catch (Exception ignored) { }
                    json(out, "{\"opened\":" + opened + "}");
                    return;
                }
                case "/api/overlay":
                    if (!local) { forbidden(out); return; }
                    json(out, "{\"granted\":" + AdhanService.canOverlay(ctx) + "}");
                    return;
                case "/api/overlay/request": {
                    if (!local) { forbidden(out); return; }
                    boolean opened = false;
                    if (android.os.Build.VERSION.SDK_INT >= 23) {
                        try {
                            Intent oi = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, android.net.Uri.parse("package:" + ctx.getPackageName()));
                            oi.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            ctx.startActivity(oi);
                            opened = true;
                        } catch (Exception ignored) { }
                    }
                    json(out, "{\"opened\":" + opened + "}");
                    return;
                }
                case "/api/adhan/test": {
                    if (!local) { forbidden(out); return; }
                    // تجربة بعد ١٠ ثوانٍ، عشان تلحق تفتح تطبيق ثاني وتشوف الشريط فوقه
                    String city = q.get("city") == null ? "" : q.get("city");
                    String item = "{\"at\":0,\"kind\":\"adhan\",\"key\":\"dhuhr\",\"name\":\"الظهر (تجربة)\",\"city\":\"" + esc(city) + "\"}";
                    Intent ti = new Intent(ctx, AdhanAlarmReceiver.class).setAction("sa.sastv.ADHAN_ALARM").putExtra(AdhanScheduler.EXTRA_JSON, item);
                    int pf = android.app.PendingIntent.FLAG_UPDATE_CURRENT | (android.os.Build.VERSION.SDK_INT >= 23 ? android.app.PendingIntent.FLAG_IMMUTABLE : 0);
                    android.app.PendingIntent tp = android.app.PendingIntent.getBroadcast(ctx, 7009, ti, pf);
                    android.app.AlarmManager am = (android.app.AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                    long at = System.currentTimeMillis() + 10000;
                    try {
                        if (android.os.Build.VERSION.SDK_INT >= 23) am.setExactAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, at, tp);
                        else am.setExact(android.app.AlarmManager.RTC_WAKEUP, at, tp);
                    } catch (Exception e) { am.set(android.app.AlarmManager.RTC_WAKEUP, at, tp); }
                    json(out, "{\"ok\":true}");
                    return;
                }
                case "/api/inputs":
                    if (!local) { forbidden(out); return; }
                    json(out, TvInputs.list(ctx));
                    return;
                case "/api/inputs/open":
                    if (!local && !method.equals("POST")) { forbidden(out); return; }
                    if (Prefs.kiosk(ctx)) { json(out, "{\"ok\":false}"); return; }
                    json(out, "{\"ok\":" + TvInputs.open(ctx, q.get("id")) + "}");
                    return;
                case "/api/launch":
                    // من التلفزيون نفسه أو من لوحة التحكم في الجوال
                    if (!local && !method.equals("POST")) { forbidden(out); return; }
                    json(out, "{\"ok\":" + launch(q.get("pkg")) + "}");
                    return;
                case "/api/uninstall": {
                    // يفتح نافذة حذف التطبيق على التلفزيون، والحذف ما يتم إلا بموافقة من الريموت
                    if (!method.equals("POST")) { forbidden(out); return; }
                    String pkg = q.get("pkg");
                    boolean ok = false;
                    if (pkg != null && pkg.matches("[A-Za-z0-9_.]+") && !pkg.equals(ctx.getPackageName()) && !Prefs.kiosk(ctx)) {
                        try {
                            Intent rm = new Intent(Intent.ACTION_DELETE, android.net.Uri.parse("package:" + pkg));
                            rm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            ctx.startActivity(rm);
                            ok = true;
                        } catch (Exception ignored) { }
                    }
                    json(out, "{\"ok\":" + ok + "}");
                    return;
                }
                case "/api/adhan/volume":
                    // الواجهة تبلّغ: بدأ الأذان (raise) أو خلص (restore)
                    if (!local) { forbidden(out); return; }
                    if ("raise".equals(q.get("a"))) AdhanVolume.raise(ctx); else AdhanVolume.restore(ctx);
                    json(out, "{\"ok\":true}");
                    return;
                case "/api/volume": {
                    // صوت التلفزيون من الجوال: up / down / mute
                    if (!method.equals("POST")) { forbidden(out); return; }
                    android.media.AudioManager am = (android.media.AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                    String d = q.get("d");
                    int level = -1, max = -1;
                    if (am != null) {
                        int dir = "up".equals(d) ? android.media.AudioManager.ADJUST_RAISE
                                : "down".equals(d) ? android.media.AudioManager.ADJUST_LOWER
                                : android.media.AudioManager.ADJUST_TOGGLE_MUTE;
                        try { am.adjustStreamVolume(android.media.AudioManager.STREAM_MUSIC, dir, android.media.AudioManager.FLAG_SHOW_UI); } catch (Exception ignored) { }
                        level = am.getStreamVolume(android.media.AudioManager.STREAM_MUSIC);
                        max = am.getStreamMaxVolume(android.media.AudioManager.STREAM_MUSIC);
                    }
                    json(out, "{\"ok\":true,\"level\":" + level + ",\"max\":" + max + "}");
                    return;
                }
                case "/api/front": {
                    // يرجّع واجهة SASTV للشاشة (لما يكونون في تطبيق ثاني) ويفتح الشاشة المطلوبة
                    if (!method.equals("POST")) { forbidden(out); return; }
                    String screen = q.get("screen");
                    if (screen != null && screen.matches("[a-z]{2,16}")) pushEvent("{\"type\":\"open\",\"screen\":\"" + screen + "\"}");
                    if (!MainActivity.isInFront()) {
                        try {
                            Intent home = new Intent(ctx, MainActivity.class);
                            home.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
                            ctx.startActivity(home);
                        } catch (Exception ignored) { }
                    }
                    json(out, "{\"ok\":true}");
                    return;
                }
                default:
                    send(out, 404, "text/plain", "not found".getBytes(UTF8));
                    return;
            }
        }

        // الملفات المرفوعة من الجوال
        if (path.startsWith("/media/")) {
            java.io.File f = Media.resolve(ctx, path.substring(7));
            if (f == null) { send(out, 404, "text/plain", "not found".getBytes(UTF8)); return; }
            sendFile(out, f, mime(f.getName()));
            return;
        }

        // ملفات الواجهة
        if (path.equals("/") ) path = "/index.html";
        if (path.equals("/phone") || path.equals("/p")) path = "/phone.html";
        if (path.contains("..")) { forbidden(out); return; }
        try {
            InputStream a = ctx.getAssets().open("www" + path);
            byte[] data = readAll(a);
            sendAsset(out, mime(path), data, etag(ctx));
        } catch (IOException e) {
            send(out, 404, "text/plain", "not found".getBytes(UTF8));
        }
    }

    // ------------------------------------------------------------------ التطبيقات

    private String appsJson() {
        PackageManager pm = ctx.getPackageManager();
        List<ResolveInfo> all = new ArrayList<>();
        Intent tv = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LEANBACK_LAUNCHER);
        Intent phone = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        all.addAll(pm.queryIntentActivities(tv, 0));
        all.addAll(pm.queryIntentActivities(phone, 0));
        Set<String> seen = new HashSet<>();
        StringBuilder sb = new StringBuilder("[");
        boolean first = true;
        for (ResolveInfo ri : all) {
            String pkg = ri.activityInfo.packageName;
            if (pkg.equals(ctx.getPackageName()) || !seen.add(pkg)) continue;
            String label = String.valueOf(ri.loadLabel(pm));
            if (!first) sb.append(',');
            sb.append("{\"pkg\":\"").append(esc(pkg)).append("\",\"label\":\"").append(esc(label)).append("\"}");
            first = false;
        }
        return sb.append(']').toString();
    }

    /** أيقونة التطبيق: بانر التلفزيون العريض، أو الأيقونة المربعة نفسها لما نطلب kind=icon */
    private byte[] icon(String pkg, boolean square) {
        if (pkg == null) return null;
        String key = square ? pkg + "#i" : pkg;
        byte[] cached = iconCache.get(key);
        if (cached != null) return cached;
        try {
            PackageManager pm = ctx.getPackageManager();
            Drawable d = null;
            if (!square) { try { d = pm.getApplicationBanner(pkg); } catch (Exception ignored) { } }
            if (d == null) d = pm.getApplicationIcon(pkg);
            Bitmap bmp;
            if (d instanceof BitmapDrawable && ((BitmapDrawable) d).getBitmap() != null) {
                bmp = ((BitmapDrawable) d).getBitmap();
            } else {
                int w = d.getIntrinsicWidth() > 0 ? d.getIntrinsicWidth() : 192;
                int h = d.getIntrinsicHeight() > 0 ? d.getIntrinsicHeight() : 192;
                bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
                Canvas c = new Canvas(bmp);
                d.setBounds(0, 0, w, h);
                d.draw(c);
            }
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            bmp.compress(Bitmap.CompressFormat.PNG, 100, bos);
            byte[] png = bos.toByteArray();
            iconCache.put(key, png);
            return png;
        } catch (Exception e) {
            return null;
        }
    }

    private boolean launch(String pkg) {
        if (pkg == null) return false;
        // وضع القفل: ما ينفتح إلا المسموح، وإعدادات الجهاز مقفلة
        if (Prefs.kiosk(ctx) && (pkg.equals("settings") || !Kiosk.allowed(ctx, pkg))) return false;
        try {
            Intent i;
            if (pkg.equals("settings")) {
                i = new Intent(Settings.ACTION_SETTINGS);
            } else {
                PackageManager pm = ctx.getPackageManager();
                i = pm.getLeanbackLaunchIntentForPackage(pkg);
                if (i == null) i = pm.getLaunchIntentForPackage(pkg);
            }
            if (i == null) return false;
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(i);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    // ------------------------------------------------------------------ أدوات

    private static String localIp() {
        try {
            Enumeration<NetworkInterface> ifs = NetworkInterface.getNetworkInterfaces();
            while (ifs.hasMoreElements()) {
                NetworkInterface ni = ifs.nextElement();
                if (!ni.isUp() || ni.isLoopback()) continue;
                Enumeration<InetAddress> addrs = ni.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress a = addrs.nextElement();
                    if (a instanceof Inet4Address && !a.isLoopbackAddress()) return a.getHostAddress();
                }
            }
        } catch (Exception ignored) { }
        return "";
    }

    private static String readLine(InputStream in, long deadline) throws IOException {
        StringBuilder sb = new StringBuilder();
        int c;
        while ((c = in.read()) != -1) {
            if (c == '\n') break;
            if (c != '\r') sb.append((char) c);
            if (sb.length() > 8192) break;
            if ((sb.length() & 63) == 0 && System.currentTimeMillis() > deadline) throw new IOException("slow");
        }
        if (c == -1 && sb.length() == 0) return null;
        return sb.toString();
    }

    private static byte[] readAll(InputStream in) throws IOException {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
        in.close();
        return bos.toByteArray();
    }

    private static String dec(String s) {
        try { return URLDecoder.decode(s, "UTF-8"); } catch (Exception e) { return s; }
    }

    private static String esc(String s) {
        StringBuilder sb = new StringBuilder();
        for (char ch : s.toCharArray()) {
            if (ch == '"' || ch == '\\') sb.append('\\').append(ch);
            else if (ch < 0x20) sb.append(' ');
            else sb.append(ch);
        }
        return sb.toString();
    }

    private static String mime(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html")) return "text/html; charset=utf-8";
        if (p.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (p.endsWith(".css")) return "text/css; charset=utf-8";
        if (p.endsWith(".json")) return "application/json; charset=utf-8";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".ogg")) return "audio/ogg";
        if (p.endsWith(".m4a") || p.endsWith(".aac")) return "audio/mp4";
        if (p.endsWith(".wav")) return "audio/wav";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".webmanifest")) return "application/manifest+json";
        if (p.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private static void phoneOff(OutputStream out) throws IOException {
        String html = "<!doctype html><html dir=rtl lang=ar><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'>"
                + "<body style='font-family:sans-serif;background:#0b1220;color:#f3f1ea;display:grid;place-items:center;height:100vh;margin:0;text-align:center'>"
                + "<div><div style='font-size:48px'>🔒</div><h2>التحكم من الجوال مقفل</h2><p style='color:#9aa6bd'>تقدر تفتحه من إعدادات SASTV في التلفزيون</p></div></body></html>";
        send(out, 403, "text/html; charset=utf-8", html.getBytes(UTF8));
    }

    private void pushEvent(String ev) {
        synchronized (events) {
            events.add(ev);
            while (events.size() > 500) events.removeFirst();
        }
    }

    private static void sendFile(OutputStream out, java.io.File f, String type) throws IOException {
        String head = "HTTP/1.1 200 OK\r\n"
                + "Content-Type: " + type + "\r\n"
                + "Content-Length: " + f.length() + "\r\n"
                + SECURITY
                + "Cache-Control: no-cache\r\n"
                + "Connection: close\r\n\r\n";
        out.write(head.getBytes(UTF8));
        byte[] buf = new byte[64 * 1024];
        try (java.io.FileInputStream in = new java.io.FileInputStream(f)) {
            int r;
            while ((r = in.read(buf)) > 0) out.write(buf, 0, r);
        }
    }

    private void json(OutputStream out, String s) throws IOException {
        send(out, 200, "application/json; charset=utf-8", s.getBytes(UTF8));
    }

    private void forbidden(OutputStream out) throws IOException {
        send(out, 403, "text/plain", "forbidden".getBytes(UTF8));
    }

    // بدون Access-Control-Allow-Origin: المواقع الثانية ما تقدر تقرأ ردود التلفزيون
    private static final String SECURITY = "X-Content-Type-Options: nosniff\r\n"
            + "X-Frame-Options: DENY\r\n"
            + "Referrer-Policy: no-referrer\r\n";

    private static void needPair(OutputStream out) throws IOException {
        byte[] d = "{\"ok\":false,\"pair\":true}".getBytes(UTF8);
        writeHead(out, 401, "application/json; charset=utf-8", d.length, "no-store", null, null);
        out.write(d);
    }

    private static long skewAt = 0;
    private static String skewVal = "null";

    /** الفرق بالملّي ثانية: موجب = ساعة الجهاز متأخرة. نحسبه مرة كل ساعة بالكثير */
    private static synchronized String clockSkew() {
        if (System.currentTimeMillis() - skewAt < 3600000 && !"null".equals(skewVal)) return skewVal;
        String[] hosts = { "https://www.google.com/generate_204", "https://api.github.com/" };
        for (String h : hosts) {
            java.net.HttpURLConnection c = null;
            try {
                long t0 = System.currentTimeMillis();
                c = (java.net.HttpURLConnection) new java.net.URL(h).openConnection();
                c.setRequestMethod("HEAD"); c.setConnectTimeout(5000); c.setReadTimeout(5000);
                c.setRequestProperty("User-Agent", "SASTV");
                c.getResponseCode();
                long server = c.getDate(), t1 = System.currentTimeMillis();
                if (server > 0) {
                    // ترويسة Date دقتها ثانية، فنتجاهل الفرق الصغير
                    long skew = server - (t0 + t1) / 2;
                    skewVal = String.valueOf(Math.abs(skew) < 3000 ? 0 : skew);
                    skewAt = t1;
                    return skewVal;
                }
            } catch (Exception ignored) {
            } finally { if (c != null) c.disconnect(); }
        }
        return "null";
    }

    static String cookieValue(String header, String name) {
        if (header == null) return null;
        for (String part : header.split(";")) {
            String p = part.trim();
            if (p.startsWith(name + "=")) return p.substring(name.length() + 1);
        }
        return null;
    }

    private static void send(OutputStream out, int code, String type, byte[] data) throws IOException {
        writeHead(out, code, type, data.length, "no-store", null, null);
        out.write(data);
    }

    /** صفحات الواجهة: السكربتات من التطبيق نفسه بس، فلو انحقن نص من خدمة خارجية ما يقدر يحمّل سكربت من برّا */
    private static final String CSP = "Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
            + "img-src * data: blob:; media-src * data: blob:; connect-src *; font-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'\r\n";

    private static void sendAsset(OutputStream out, String type, byte[] data, String tag) throws IOException {
        writeHead(out, 200, type, data.length, "no-cache", tag, type.startsWith("text/html") ? CSP : null);
        out.write(data);
    }

    private static void writeHead(OutputStream out, int code, String type, int len, String cache, String tag, String extra) throws IOException {
        String status = code == 200 ? "OK" : code == 204 ? "No Content" : code == 304 ? "Not Modified" : code == 401 ? "Unauthorized" : code == 403 ? "Forbidden" : "Not Found";
        StringBuilder h = new StringBuilder("HTTP/1.1 ").append(code).append(' ').append(status).append("\r\n");
        if (type != null) h.append("Content-Type: ").append(type).append("\r\n");
        if (code != 304) h.append("Content-Length: ").append(len).append("\r\n");
        if (tag != null) h.append("ETag: ").append(tag).append("\r\n");
        if (extra != null) h.append(extra);
        h.append(SECURITY).append("Cache-Control: ").append(cache).append("\r\n").append("Connection: close\r\n\r\n");
        out.write(h.toString().getBytes(UTF8));
    }

    private static String newKey() {
        byte[] b = new byte[24];
        new java.security.SecureRandom().nextBytes(b);
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format(Locale.ROOT, "%02x", x));
        return sb.toString();
    }

    /** مقارنة بوقت ثابت عشان ما ينعرف المفتاح من سرعة الرد */
    private static boolean same(String a, String b) {
        return java.security.MessageDigest.isEqual(a.getBytes(UTF8), b.getBytes(UTF8));
    }

    static boolean hostOk(String host) {
        if (host == null || host.isEmpty()) return true;
        String h = host.toLowerCase(Locale.ROOT);
        if (h.startsWith("[")) return true;                       // IPv6
        int c = h.lastIndexOf(':');
        if (c > 0) h = h.substring(0, c);
        if (h.matches("[0-9.]+")) return true;                    // عنوان رقمي
        if (h.equals("localhost") || !h.contains(".")) return true; // اسم الجهاز
        return h.endsWith(".local") || h.endsWith(".lan") || h.endsWith(".home") || h.endsWith(".internal");
    }

    private static synchronized String etag(Context c) {
        if (etag == null) {
            long v = 0;
            try {
                android.content.pm.PackageInfo pi = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
                v = pi.lastUpdateTime;
            } catch (Exception ignored) { }
            etag = "\"" + Long.toHexString(v) + "\"";
        }
        return etag;
    }
}
