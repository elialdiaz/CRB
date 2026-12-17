package cl.repartos.control;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.widget.Toast;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Muestra la app incluida en assets. No pide permiso de internet. */
public class MainActivity extends Activity {
    private static final int GUARDAR = 1, ABRIR = 2;
    private String pendiente;
    private ValueCallback<Uri[]> selector;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        WebView web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.addJavascriptInterface(new Puente(), "Android");
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> respuesta, FileChooserParams p) {
                if (selector != null) selector.onReceiveValue(null);
                selector = respuesta;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                startActivityForResult(i, ABRIR);
                return true;
            }
        });
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    /** Permite que la app guarde la planilla y la copia de respaldo. */
    private class Puente {
        @JavascriptInterface
        public void save(final String nombre, final String datos, final String tipo) {
            runOnUiThread(() -> {
                pendiente = datos;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(tipo);
                i.putExtra(Intent.EXTRA_TITLE, nombre);
                startActivityForResult(i, GUARDAR);
            });
        }
    }

    @Override
    protected void onActivityResult(int codigo, int resultado, Intent datos) {
        Uri uri = (resultado == RESULT_OK && datos != null) ? datos.getData() : null;
        if (codigo == ABRIR && selector != null) {
            selector.onReceiveValue(uri == null ? null : new Uri[] { uri });
            selector = null;
        } else if (codigo == GUARDAR && uri != null && pendiente != null) {
            try (OutputStream salida = getContentResolver().openOutputStream(uri)) {
                salida.write(pendiente.getBytes(StandardCharsets.UTF_8));
                Toast.makeText(this, "Archivo guardado", Toast.LENGTH_SHORT).show();
            } catch (Exception e) {
                Toast.makeText(this, "No se pudo guardar el archivo", Toast.LENGTH_LONG).show();
            }
            pendiente = null;
        }
    }
}
