package cl.tenute.casero;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

/**
 * La página viaja dentro de la app y abre sin señal. De internet solo se pide /api/casero,
 * los datos del día; si no llegan, quedan los últimos guardados o los que trae la app.
 */
public class Principal extends Activity {
    static final String SITIO = "www.tenute.cl", INICIO = "https://" + SITIO + "/casero";
    /** La página usa colores que el visor web entiende desde esta versión (marzo de 2024). */
    static final int VISOR_MINIMO = 123;
    WebView web;
    private OnBackInvokedCallback atras;

    @Override
    protected void onCreate(Bundle guardado) {
        super.onCreate(guardado);
        if (visor() < VISOR_MINIMO) {
            TextView t = new TextView(this);
            t.setText(R.string.sin_visor);
            t.setTextSize(20);
            t.setGravity(Gravity.CENTER);
            t.setPadding(64, 64, 64, 64);
            t.setOnClickListener(v -> abrirFuera(Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.webview")));
            setContentView(t);
            return;
        }
        // El sitio usa un "service worker" para guardar copias; aquí sobra, porque la página ya viene en la app.
        ServiceWorkerController.getInstance().getServiceWorkerWebSettings().setBlockNetworkLoads(true);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); // solo corre la página incluida: todo lo demás abre fuera
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setBackgroundColor(getColor(R.color.fondo));
        web.addJavascriptInterface(new Puente(), "CaseroApp");
        web.setWebViewClient(new Cliente());

        View arriba = new View(this), abajo = new View(this);
        arriba.setBackgroundResource(R.color.letrero);
        abajo.setBackgroundResource(R.color.fondo);
        LinearLayout todo = new LinearLayout(this);
        todo.setOrientation(LinearLayout.VERTICAL);
        todo.addView(arriba, new LinearLayout.LayoutParams(-1, 0));
        todo.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        todo.addView(abajo, new LinearLayout.LayoutParams(-1, 0));
        setContentView(todo);
        if (Build.VERSION.SDK_INT >= 35) bordes(todo, arriba, abajo);

        if (guardado == null || web.restoreState(guardado) == null) web.loadUrl(INICIO);
    }

    /** Versión del visor web del teléfono, o 0 si no hay. */
    private static int visor() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        try {
            return p == null ? 0 : Integer.parseInt(p.versionName.split("\\.")[0]);
        } catch (NumberFormatException e) {
            return VISOR_MINIMO; // versión con un nombre raro: se intenta igual
        }
    }

    /** Desde Android 15 la app ocupa toda la pantalla: deja libres la barra de estado, la de abajo y el teclado. */
    private void bordes(View todo, View arriba, View abajo) {
        todo.setOnApplyWindowInsetsListener((v, i) -> {
            Insets b = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            alto(arriba, b.top);
            alto(abajo, Math.max(b.bottom, i.getInsets(WindowInsets.Type.ime()).bottom));
            v.setPadding(b.left, 0, b.right, 0);
            return WindowInsets.CONSUMED;
        });
        int claro = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS;
        getWindow().getInsetsController().setSystemBarsAppearance(claro, claro);
    }

    private static void alto(View v, int px) {
        if (v.getLayoutParams().height == px) return;
        v.getLayoutParams().height = px;
        v.requestLayout();
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        if (web != null) web.saveState(b);
    }

    @Override
    protected void onDestroy() {
        if (web != null) web.destroy();
        super.onDestroy();
    }

    /** Android 12 y anteriores. Desde Android 13 se usa el gesto nuevo, ver volver(). */
    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    private void volver() {
        if (Build.VERSION.SDK_INT < 33) return;
        if (web.canGoBack() && atras == null) {
            atras = () -> web.goBack();
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, atras);
        } else if (!web.canGoBack() && atras != null) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(atras);
            atras = null;
        }
    }

    private void abrirFuera(Uri u) {
        String e = u.getScheme();
        if (!"https".equals(e) && !"tel".equals(e)) return;
        try {
            startActivity(new Intent("tel".equals(e) ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException x) {
            Toast.makeText(this, R.string.sin_app, Toast.LENGTH_LONG).show();
        }
    }

    static boolean esPropia(Uri u) {
        String p = u.getPath();
        return "https".equals(u.getScheme()) && SITIO.equals(u.getHost()) && p != null
                && (p.equals("/casero") || p.startsWith("/casero/"));
    }

    private class Cliente extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (esPropia(r.getUrl())) return false;
            abrirFuera(r.getUrl());
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!esPropia(u)) {
                boolean datos = SITIO.equals(u.getHost()) && "/api/casero".equals(u.getPath());
                return datos ? null : nada();
            }
            String p = u.getPath().equals("/casero") || u.getPath().equals("/casero/") ? "/casero/index.html" : u.getPath();
            try {
                String tipo = p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript"
                        : p.endsWith(".css") ? "text/css" : p.endsWith(".woff2") ? "font/woff2" : "image/png";
                return new WebResourceResponse(tipo, tipo.startsWith("text/") ? "utf-8" : null, getAssets().open(p.substring(1)));
            } catch (IOException e) {
                return nada();
            }
        }

        private WebResourceResponse nada() {
            return new WebResourceResponse("text/plain", "utf-8", 404, "No esta", Collections.emptyMap(),
                    new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public void doUpdateVisitedHistory(WebView v, String url, boolean recarga) {
            volver();
        }

        /** El botón “Copiar para WhatsApp” copia y además abre el menú de compartir del teléfono. */
        @Override
        public void onPageFinished(WebView v, String url) {
            v.evaluateJavascript("navigator.clipboard&&(navigator.clipboard.writeText=t=>{CaseroApp.compartir(String(t));return Promise.resolve()})", null);
        }
    }

    private class Puente {
        @JavascriptInterface
        public void compartir(String texto) {
            runOnUiThread(() -> {
                getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText(getString(R.string.nombre), texto));
                startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texto),
                        getString(R.string.compartir)));
            });
        }
    }
}
