package io.github.lan0980.fangyu;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

/** Only packaged resources can run inside the WebView. Files are transferred via Android's picker. */
public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private static final int OPEN = 10, SAVE = 11;
    private final ExecutorService workers = Executors.newFixedThreadPool(3);
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private String exportBody;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        web = new WebView(this);
        frame.addView(web);
        setContentView(frame);
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                var bars = insets.getInsets(WindowInsets.Type.systemBars() |
                    WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
            frame.requestApplyInsets();
        }
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (url.startsWith(ORIGIN)) {
                    String file = url.substring(ORIGIN.length());
                    if (file.matches("[a-z]+\\.(html|css|js)")) {
                        String mime = file.endsWith(".js") ? "application/javascript" :
                            file.endsWith(".css") ? "text/css" : "text/html";
                        try { return new WebResourceResponse(mime, "UTF-8", getAssets().open(file)); }
                        catch (IOException ignored) { }
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = cb;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*");
                try { startActivityForResult(pick, OPEN); }
                catch (RuntimeException e) { chooser = null; cb.onReceiveValue(null); }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "Fangyu");
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::navigateBack);
        }
        web.loadUrl(ORIGIN + "index.html");
    }

    private void note(String text) {
        runOnUiThread(() -> Toast.makeText(this, text, Toast.LENGTH_SHORT).show());
    }

    private final class Bridge {
        @JavascriptInterface public void saveModule(String json) {
            if (json == null || json.length() > 16384) return;
            runOnUiThread(() -> {
                exportBody = json;
                Intent doc = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE, "fangyu-module.json");
                try { startActivityForResult(doc, SAVE); }
                catch (RuntimeException e) { note("无法打开文件选择器"); }
            });
        }

        // Only user-initiated, read-only HTTPS requests. Credentials and redirects are not accepted.
        @JavascriptInterface public void readMetrics(int request, String endpoint) {
            workers.execute(() -> {
                String result = "null";
                HttpsURLConnection conn = null;
                try {
                    URL u = new URL(endpoint);
                    if (!"https".equals(u.getProtocol()) || u.getUserInfo() != null) throw new IOException();
                    conn = (HttpsURLConnection) u.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(7000);
                    conn.setReadTimeout(9000);
                    conn.setRequestProperty("Accept", "application/json");
                    if (conn.getResponseCode() != 200) throw new IOException();
                    try (InputStream in = conn.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                        byte[] buf = new byte[4096];
                        int n;
                        while ((n = in.read(buf)) != -1) {
                            if (out.size() + n > 65536) throw new IOException();
                            out.write(buf, 0, n);
                        }
                        result = JSONObject.quote(out.toString("UTF-8"));
                    }
                } catch (Exception ignored) {
                    // The UI retains the last valid reading and shows its timestamp.
                } finally {
                    if (conn != null) conn.disconnect();
                }
                String script = "window.onMetrics(" + request + "," + result + ")";
                runOnUiThread(() -> { if (!isDestroyed()) web.evaluateJavascript(script, null); });
            });
        }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (code == OPEN && chooser != null) {
            chooser.onReceiveValue(uri == null ? null : new Uri[]{uri});
            chooser = null;
        } else if (code == SAVE && uri != null && exportBody != null) {
            final Uri destination = uri;
            final String json = exportBody;
            exportBody = null;
            workers.execute(() -> {
                try (OutputStream out = getContentResolver().openOutputStream(destination, "wt")) {
                    if (out == null) throw new IOException();
                    out.write(json.getBytes(StandardCharsets.UTF_8));
                    out.flush();
                } catch (Exception e) { note("导出失败"); return; }
                note("模块文件已保存");
            });
        }
    }

    // Legacy callback for API 26-32. API 33+ registers OnBackInvokedDispatcher in onCreate.
    @android.annotation.SuppressLint("GestureBackNavigation")
    @Override public void onBackPressed() { navigateBack(); }

    private void navigateBack() {
        web.evaluateJavascript("window.goBack && window.goBack()", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    @Override protected void onDestroy() {
        workers.shutdownNow();
        web.destroy();
        super.onDestroy();
    }
}
