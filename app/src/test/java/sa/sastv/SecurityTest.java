package sa.sastv;

import org.junit.Test;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

/** فحوصات تشتغل تلقائياً مع كل بناء في GitHub */
public class SecurityTest {

    @Test public void hostCheckAllowsLocalAddresses() {
        assertTrue(LocalServer.hostOk(null));
        assertTrue(LocalServer.hostOk("10.10.50.86:8080"));
        assertTrue(LocalServer.hostOk("127.0.0.1:8080"));
        assertTrue(LocalServer.hostOk("localhost:8080"));
        assertTrue(LocalServer.hostOk("[::1]:8080"));
        assertTrue(LocalServer.hostOk("sastv.local:8080"));
        assertTrue(LocalServer.hostOk("tcl-tv"));
    }

    @Test public void hostCheckBlocksDnsRebinding() {
        assertFalse(LocalServer.hostOk("evil.com"));
        assertFalse(LocalServer.hostOk("evil.com:8080"));
        assertFalse(LocalServer.hostOk("10.10.50.86.nip.io:8080"));
    }

    @Test public void randomKeyIsLongAndHex() {
        assertEquals(48, LocalServer.KEY.length());
        assertTrue(LocalServer.KEY.matches("[0-9a-f]+"));
    }

    @Test public void cookieParsing() {
        assertEquals("abc", LocalServer.cookieValue("x=1; sas_p=abc; y=2", "sas_p"));
        assertEquals("abc", LocalServer.cookieValue("sas_p=abc", "sas_p"));
        assertNull(LocalServer.cookieValue("xsas_p=abc", "sas_p"));
        assertNull(LocalServer.cookieValue(null, "sas_p"));
    }

    @Test public void versionCompare() {
        assertTrue(Updater.newer("2.1.2", "2.1.1"));
        assertTrue(Updater.newer("2.10.0", "2.9.9"));
        assertTrue(Updater.newer("3", "2.9"));
        assertFalse(Updater.newer("2.1.1", "2.1.1"));
        assertFalse(Updater.newer("2.0.9", "2.1.0"));
    }
}
