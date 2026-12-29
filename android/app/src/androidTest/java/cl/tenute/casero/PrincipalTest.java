package cl.tenute.casero;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.content.ClipboardManager;
import android.content.Intent;
import android.os.SystemClock;

import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.uiautomator.UiDevice;

import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

import java.io.File;
import java.util.concurrent.SynchronousQueue;
import java.util.concurrent.TimeUnit;

/** Recorre la app en un teléfono simulado y deja las capturas en la carpeta de archivos de la app. */
@RunWith(AndroidJUnit4.class)
public class PrincipalTest {
    private final UiDevice tel = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation());
    private ActivityScenario<Principal> app;

    @Before public void abrir() throws Exception { red(true); app = ActivityScenario.launch(Principal.class); lista(); vaciar(); }
    @After public void cerrar() throws Exception { app.close(); red(true); }

    private String js(String c) throws Exception {
        String[] r = {null};
        SynchronousQueue<String> q = new SynchronousQueue<>();
        app.onActivity(a -> a.web.evaluateJavascript(c, v -> new Thread(() -> { try { q.put(v); } catch (InterruptedException e) { } }).start()));
        r[0] = q.poll(15, TimeUnit.SECONDS);
        return r[0] == null ? "sin respuesta" : r[0].replaceAll("^\"|\"$", "");
    }
    private void espera(String c, String quiero) throws Exception {
        String v = "";
        for (int i = 0; i < 60; i++) { v = js(c); if (quiero.equals(v)) return; SystemClock.sleep(500); }
        assertEquals(c, quiero, v);
    }
    private void lista() throws Exception { espera("String(document.querySelectorAll('.stall a').length)", "33"); }
    /** La bolsa queda guardada en el teléfono, así que cada prueba parte sin lo que dejó la anterior. */
    private void vaciar() throws Exception { js("localStorage.removeItem('bolsa-v1');location.reload()"); SystemClock.sleep(2500); lista(); }
    private void ir(String h) throws Exception { js("location.hash='" + h + "'"); espera("location.hash", "#" + h); SystemClock.sleep(400); }
    private void toca(String sel) throws Exception { js("document.querySelector('" + sel + "').click()"); SystemClock.sleep(500); }
    private void dedo(String sel) throws Exception {
        js("document.querySelector(\"" + sel + "\").scrollIntoView({block:'center'})"); SystemClock.sleep(700);
        String[] p = js("(r=>[(r.left+r.width/2)*devicePixelRatio,(r.top+r.height/2)*devicePixelRatio].map(Math.round).join())(document.querySelector(\"" + sel + "\").getBoundingClientRect())").split(",");
        int[] o = new int[2]; app.onActivity(a -> a.web.getLocationOnScreen(o));
        assertTrue(tel.click(o[0] + Integer.parseInt(p[0]), o[1] + Integer.parseInt(p[1]))); SystemClock.sleep(700);
    }
    private void foto(String n) throws Exception {
        SystemClock.sleep(900);
        File d = InstrumentationRegistry.getInstrumentation().getTargetContext().getExternalFilesDir("capturas");
        assertTrue(tel.takeScreenshot(new File(d, n + ".png")));
    }
    private void red(boolean si) throws Exception {
        String e = si ? "enable" : "disable";
        tel.executeShellCommand("svc wifi " + e); tel.executeShellCommand("svc data " + e); SystemClock.sleep(si ? 6000 : 2500);
    }

    @Test public void recorrido() throws Exception {
        assertEquals("true", js("String(document.fonts.check('20px \"Lilita One\"'))"));
        espera("String(!!localStorage.getItem('casero-datos-v1'))", "true"); // llegaron los datos del día desde internet
        assertEquals("0", js("String(performance.getEntriesByType('resource').filter(r=>!r.name.startsWith('https://www.tenute.cl/')).length)"));
        foto("1-inicio");
        ir("lechuga");
        toca("#r-o-rm"); toca("#r-a-pozo");
        assertEquals("true", js("String(!!document.querySelector('.res h2'))"));
        js("document.querySelector('.ask fieldset:last-child').scrollIntoView()"); foto("2-preguntas");
        toca("[data-add]");
        ir("betarraga"); js("scrollTo(0,0)"); foto("3-verdura");
        toca("#r-o-fuera"); toca("[data-add]");
        ir("papa"); toca("#r-o-rm"); toca("#r-a-ns"); toca("#r-c-antes"); toca("[data-add]");
        ir("que-dicen"); foto("4-que-dicen");
        ir("que-cambio"); foto("5-que-cambio");
        ir("mi-bolsa"); assertEquals("3", js("String(document.querySelectorAll('.bag li').length)")); foto("6-mi-bolsa");
            }

    /** Con toques de verdad: el visor solo cuenta para “volver” las pantallas a las que la persona llegó tocando. */
    @Test public void volverRetrocedeUnaPantalla() throws Exception {
        dedo("nav a[href='#que-dicen']"); espera("location.hash", "#que-dicen");
        dedo("nav a[href='#mi-bolsa']"); espera("location.hash", "#mi-bolsa");
        dedo("footer a[href$='privacidad.html']"); espera("document.title.slice(0,10)", "Privacidad"); foto("8-privacidad");
        tel.pressBack(); espera("location.hash", "#mi-bolsa");
        tel.pressBack(); espera("location.hash", "#que-dicen");
        tel.pressBack(); espera("location.hash", "");
        assertEquals("cl.tenute.casero", tel.getCurrentPackageName());
        tel.pressBack(); SystemClock.sleep(2500); // en la primera pantalla, volver sale de la app
        assertTrue("la app no se cerró al volver", !"cl.tenute.casero".equals(tel.getCurrentPackageName()));
    }

    @Test public void compartirCopiaYAbreElMenu() throws Exception {
        js("localStorage.setItem('bolsa-v1',JSON.stringify([{p:'papa',r:{o:'fuera'},j:'reg'}]));location.hash='mi-bolsa';location.reload()");
        SystemClock.sleep(2500); espera("String(document.querySelectorAll('.bag li').length)", "1");
        toca("[data-copy]"); SystemClock.sleep(2500); foto("9-compartir");
        String arriba = tel.executeShellCommand("dumpsys activity activities");
        assertTrue("no se abrió el menú de compartir", arriba.toLowerCase().contains("chooseractivity") || arriba.contains("ResolverActivity"));
        tel.pressBack();
    }

    @Test public void enlacesDeFuentesAbrenFuera() throws Exception {
        ir("que-dicen");
        for (String sel : new String[]{".src a", "footer a[href^=\"tel:\"]"}) {
            toca(sel); SystemClock.sleep(3000);
            assertTrue(sel + " no abrió otra app", !"cl.tenute.casero".equals(tel.getCurrentPackageName()));
            InstrumentationRegistry.getInstrumentation().getTargetContext().startActivity(
                    new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setClassName("cl.tenute.casero", "cl.tenute.casero.Principal")
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED));
            SystemClock.sleep(2500);
            assertEquals("la app salió de su página", "/casero", js("location.pathname"));
        }
    }

    @Test public void abreSinSenal() throws Exception {
        app.close(); red(false);
        app = ActivityScenario.launch(Principal.class); lista(); foto("10-sin-senal");
        ir("lechuga"); assertEquals("true", js("String(document.querySelectorAll('.says li').length>1)"));
    }
}
