package sa.sastv;

import android.content.Context;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.Charset;
import java.security.KeyStore;
import java.security.cert.CertificateException;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.util.Locale;

import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSocketFactory;
import javax.net.ssl.TrustManager;
import javax.net.ssl.TrustManagerFactory;
import javax.net.ssl.X509TrustManager;

/**
 * وسيط داخلي للتلفزيونات القديمة: أندرويد ٦ و٧ ما يعرفون شهادات Let's Encrypt الجديدة
 * (ISRG Root X1 و X2)، فالمتصفح يرفض صور ويكيميديا والطقس والإذاعة.
 * هنا نجيبها بجافا مع شهادات الجذر مضمّنة في التطبيق، ونمررها للواجهة.
 * يشتغل للتلفزيون نفسه بس (loopback)، ولمواقع محددة بس، وطلبات GET.
 */
final class Proxy {
    private static final Charset UTF8 = Charset.forName("UTF-8");
    private static final String[] HOSTS = { "wikimedia.org", "open-meteo.com", "radiojar.com", "espn.com", "er-api.com", "sastv.i-qr.in" };
    private static SSLSocketFactory factory;

    private Proxy() { }

    /** أول طلب لازم https. التحويل بعده ممكن يكون http (خوادم الإذاعة تحوّل لبث http) لنفس المواقع المسموحة بس */
    private static volatile String ua;
    private static String browserUa(Context ctx) {
        String v = ua;
        if (v == null) {
            try { v = android.webkit.WebSettings.getDefaultUserAgent(ctx); } catch (Throwable t) { v = null; }
            if (v == null || v.isEmpty()) v = System.getProperty("http.agent", "Mozilla/5.0 (Linux; Android)");
            ua = v;
        }
        return v;
    }

    static boolean allowed(URL u, boolean redirected) {
        if (u == null) return false;
        String pr = u.getProtocol();
        if (!"https".equals(pr) && !(redirected && "http".equals(pr))) return false;
        if (u.getPort() != -1 && u.getPort() != 443 && u.getPort() != 80) return false;
        String h = u.getHost().toLowerCase(Locale.ROOT);
        for (String a : HOSTS) if (h.equals(a) || h.endsWith("." + a)) return true;
        return false;
    }

    static synchronized SSLSocketFactory factory(Context ctx) throws Exception {
        if (factory != null) return factory;
        TrustManagerFactory sysF = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
        sysF.init((KeyStore) null);
        final X509TrustManager sys = first(sysF.getTrustManagers());

        KeyStore ks = KeyStore.getInstance(KeyStore.getDefaultType());
        ks.load(null, null);
        CertificateFactory cf = CertificateFactory.getInstance("X.509");
        int[] raws = { R.raw.isrg_x1, R.raw.isrg_x2 };
        for (int i = 0; i < raws.length; i++) {
            InputStream in = ctx.getResources().openRawResource(raws[i]);
            try { ks.setCertificateEntry("isrg" + i, cf.generateCertificate(in)); } finally { in.close(); }
        }
        TrustManagerFactory ownF = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
        ownF.init(ks);
        final X509TrustManager own = first(ownF.getTrustManagers());

        // شهادات النظام أولاً، وإذا رفضتها نجرب الجذور المضمّنة
        X509TrustManager both = new X509TrustManager() {
            @Override public void checkClientTrusted(X509Certificate[] c, String a) throws CertificateException { sys.checkClientTrusted(c, a); }
            @Override public void checkServerTrusted(X509Certificate[] c, String a) throws CertificateException {
                try { sys.checkServerTrusted(c, a); } catch (CertificateException e) { own.checkServerTrusted(c, a); }
            }
            @Override public X509Certificate[] getAcceptedIssuers() { return sys.getAcceptedIssuers(); }
        };
        SSLContext sc = SSLContext.getInstance("TLS");
        sc.init(null, new TrustManager[] { both }, null);
        factory = sc.getSocketFactory();
        return factory;
    }

    private static X509TrustManager first(TrustManager[] tms) {
        for (TrustManager t : tms) if (t instanceof X509TrustManager) return (X509TrustManager) t;
        throw new IllegalStateException("no trust manager");
    }

    static void serve(Context ctx, String target, String range, boolean head, OutputStream out) throws IOException {
        HttpURLConnection c = null;
        try {
            URL u = new URL(target);
            int hops = 0;
            while (true) {
                if (!allowed(u, hops > 0)) { fail(out, 403); return; }
                c = (HttpURLConnection) u.openConnection();
                if (c instanceof HttpsURLConnection) ((HttpsURLConnection) c).setSSLSocketFactory(factory(ctx));
                c.setInstanceFollowRedirects(false);
                c.setConnectTimeout(10000);
                c.setReadTimeout(30000);
                // ويكيميديا تطلب اسم واضح للتطبيق، وباقي المواقع (مثل ESPN) ترفض الأسماء الغريبة فنرسل اسم المتصفح العادي
                c.setRequestProperty("User-Agent", u.getHost().endsWith("wikimedia.org") ? "SASTV (Android TV; https://sastv.i-qr.in)" : browserUa(ctx));
                if (range != null) c.setRequestProperty("Range", range);
                int code = c.getResponseCode();
                if (code >= 300 && code < 400 && hops++ < 4) {
                    String loc = c.getHeaderField("Location");
                    c.disconnect(); c = null;
                    if (loc == null) { fail(out, 502); return; }
                    u = new URL(u, loc);
                    continue;
                }
                StringBuilder h = new StringBuilder("HTTP/1.1 ").append(code).append(code == 206 ? " Partial Content" : code < 400 ? " OK" : " Error").append("\r\n");
                String type = c.getContentType();
                if (type != null) h.append("Content-Type: ").append(type).append("\r\n");
                String len = c.getHeaderField("Content-Length");
                if (len != null) h.append("Content-Length: ").append(len).append("\r\n");
                String cr = c.getHeaderField("Content-Range");
                if (cr != null) h.append("Content-Range: ").append(cr).append("\r\n");
                if ("bytes".equals(c.getHeaderField("Accept-Ranges"))) h.append("Accept-Ranges: bytes\r\n");
                boolean img = type != null && type.startsWith("image/");
                h.append("Cache-Control: ").append(img ? "max-age=604800" : "no-store").append("\r\n");
                // المحتوى من مواقع ثانية: لو انفتح كصفحة (HTML أو SVG) ما يشغّل سكربت داخل أصل الواجهة
                h.append("Content-Security-Policy: sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:\r\n");
                h.append("X-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nConnection: close\r\n\r\n");
                out.write(h.toString().getBytes(UTF8));
                if (head) return;
                InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
                if (in == null) return;
                byte[] buf = new byte[16384];
                int n;
                try { while ((n = in.read(buf)) > 0) out.write(buf, 0, n); } finally { in.close(); }
                return;
            }
        } catch (IOException e) {
            fail(out, 502);
        } catch (Exception e) {
            fail(out, 502);
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private static void fail(OutputStream out, int code) {
        try { out.write(("HTTP/1.1 " + code + " Error\r\nContent-Length: 0\r\nConnection: close\r\n\r\n").getBytes(UTF8)); } catch (IOException ignored) { }
    }
}
