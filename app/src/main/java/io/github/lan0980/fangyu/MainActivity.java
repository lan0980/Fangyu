package io.github.lan0980.fangyu;

import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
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
    private static final int OPEN = 10, SAVE = 11, WIFI_NAME = 43;
    private final java.util.concurrent.atomic.AtomicInteger testing = new java.util.concurrent.atomic.AtomicInteger();
    private final ExecutorService workers = Executors.newFixedThreadPool(3);
    private WebView web;
    private boolean exportArchive;
    private String exportBody;
    private WeatherLocation location;
    private int topInset, bottomInset;

    private boolean systemNight() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
    }

    private void applyBars(boolean dark) {
        Window win = getWindow();
        int bg = android.graphics.Color.parseColor(dark ? "#171819" : "#EDF2F7");
        web.setBackgroundColor(bg);
        win.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(bg));
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController ic = win.getInsetsController();
            int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (ic != null) ic.setSystemBarsAppearance(dark ? 0 : light, light);
        } else {
            View decor = win.getDecorView();
            int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (android.os.Build.VERSION.SDK_INT >= 27) light |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            int old = decor.getSystemUiVisibility();
            decor.setSystemUiVisibility(dark ? old & ~light : old | light);
        }
    }

    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        web.evaluateJavascript("window.syncTheme && window.syncTheme()", null);
    }

    private void pushInsets() {
        float scale = getResources().getDisplayMetrics().density;
        web.evaluateJavascript("if(document.documentElement){document.documentElement.style.setProperty('--safe-top','"
            + Math.round(topInset / scale) + "px');document.documentElement.style.setProperty('--safe-bottom','"
            + Math.round(bottomInset / scale) + "px')}", null);
    }

    private void configureInsets(FrameLayout frame) {
        Window win = getWindow();
        win.setStatusBarColor(android.graphics.Color.TRANSPARENT);
        if (android.os.Build.VERSION.SDK_INT >= 27) win.setNavigationBarColor(android.graphics.Color.TRANSPARENT);
        if (android.os.Build.VERSION.SDK_INT >= 29) {
            win.setStatusBarContrastEnforced(false);
            win.setNavigationBarContrastEnforced(false);
        }
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            win.setDecorFitsSystemWindows(false);
        } else {
            View decor = win.getDecorView();
            decor.setSystemUiVisibility(decor.getSystemUiVisibility() | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
        frame.setOnApplyWindowInsetsListener((v, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                var bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                topInset = bars.top;
                bottomInset = bars.bottom;
                int keyboard = insets.getInsets(WindowInsets.Type.ime()).bottom;
                v.setPadding(bars.left, 0, bars.right, Math.max(0, keyboard - bottomInset));
                pushInsets();
                return WindowInsets.CONSUMED;
            }
            topInset = insets.getSystemWindowInsetTop();
            bottomInset = Math.min(insets.getStableInsetBottom(), insets.getSystemWindowInsetBottom());
            v.setPadding(insets.getSystemWindowInsetLeft(), 0, insets.getSystemWindowInsetRight(),
                Math.max(0, insets.getSystemWindowInsetBottom() - bottomInset));
            pushInsets();
            return insets.consumeSystemWindowInsets();
        });
        frame.requestApplyInsets();
    }
    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request == WeatherLocation.REQUEST) location.afterPermission();
        if (request == WIFI_NAME && !isDestroyed())
            web.evaluateJavascript("window.refreshNetwork && window.refreshNetwork(true)", null);
    }

    private UpdateManager updates() { return (UpdateManager) getApplication(); }

    void refreshUpdate() {
        if (!isDestroyed()) web.evaluateJavascript("window.refreshUpdate && window.refreshUpdate()", null);
    }

    @Override protected void onResume() {
        super.onResume();
        MonitorJob.resume(this);
        updates().resume(this);
    }

    @Override protected void onPause() {
        updates().pause(this);
        super.onPause();
    }

    @Override protected void onStop() {
        location.cancel();
        testing.set(0);
        MonitorJob.pause(this);
        super.onStop();
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        web = new WebView(this);
        frame.addView(web);
        setContentView(frame);
        configureInsets(frame);
        applyBars(systemNight());
        location = new WeatherLocation(this, web);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) { pushInsets(); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (url.startsWith(ORIGIN)) {
                    String file = url.substring(ORIGIN.length());
                    if ("lunar.jpg".equals(file)) {
                        try { return new WebResourceResponse("image/jpeg", null, getAssets().open(file)); }
                        catch (IOException ignored) { }
                    }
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
        @JavascriptInterface public void openProject() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://github.com/lan0980/Fangyu")));
                } catch (android.content.ActivityNotFoundException | SecurityException e) {
                    Toast.makeText(MainActivity.this, "请用浏览器访问 github.com/lan0980/Fangyu", Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface public boolean canLocate() { return location.granted(); }
        @JavascriptInterface public void locate(int id, boolean prompt) {
            runOnUiThread(() -> location.start(id, prompt));
        }
        @JavascriptInterface public void liftFeedback() {
            runOnUiThread(() -> web.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS));
        }
        @JavascriptInterface public void requestWifiName() {
            runOnUiThread(() -> {
                if (!isDestroyed() && !isFinishing())
                    requestPermissions(new String[]{android.Manifest.permission.ACCESS_COARSE_LOCATION,
                        android.Manifest.permission.ACCESS_FINE_LOCATION}, WIFI_NAME);
            });
        }

        @JavascriptInterface public void cancelSpeed(int id) {
            testing.compareAndSet(id, 0);
        }

        @JavascriptInterface public void testSpeed(int id, int seconds, int limitMB, boolean allowMetered) {
            if (id <= 0 || !testing.compareAndSet(0, id)) {
                runOnUiThread(() -> { if (!isDestroyed()) web.evaluateJavascript("window.speedResult(" + id + ",-1)", null); });
                return;
            }
            workers.execute(() -> {
                double speed;
                try {
                    speed = NetworkInfo.sample(getApplicationContext(), seconds, limitMB, allowMetered, new NetworkInfo.Observer() {
                        public boolean active() { return testing.get() == id; }
                        public void progress(double mbps, long ms, double stable, long bytes) {
                            String js = "window.speedProgress(" + id + "," + mbps + "," + ms + "," + stable + "," + bytes + ")";
                            runOnUiThread(() -> { if (!isDestroyed()) web.evaluateJavascript(js, null); });
                        }
                    });
                } catch (RuntimeException error) {
                    speed = 0;
                } finally {
                    testing.compareAndSet(id, 0);
                }
                String js = "window.speedResult(" + id + "," + speed + ")";
                runOnUiThread(() -> { if (!isDestroyed()) web.evaluateJavascript(js, null); });
            });
        }

        @JavascriptInterface public void readDevice(int id, String modules) {
            workers.execute(() -> {
                JSONObject snapshot = DeviceSnapshot.read(getApplicationContext(), modules);
                String js = "window.receiveDevice(" + id + "," + JSONObject.quote(snapshot.toString()) + ")";
                runOnUiThread(() -> { if (!isDestroyed()) web.evaluateJavascript(js, null); });
            });
        }

        private final android.util.AtomicFile state = new android.util.AtomicFile(
            new File(getFilesDir(), "workspace.json"));

        @JavascriptInterface public synchronized String loadWorkspace() {
            try { return new String(state.readFully(), StandardCharsets.UTF_8); }
            catch (FileNotFoundException e) { return state.getBaseFile().exists() ? "!" : null; }
            catch (IOException e) { return "!"; }
        }

        @JavascriptInterface public synchronized boolean saveWorkspace(String json) {
            if (json == null || json.length() > 4000000) return false;
            FileOutputStream out = null;
            try {
                out = state.startWrite();
                out.write(json.getBytes(StandardCharsets.UTF_8));
                state.finishWrite(out);
                return true;
            } catch (IOException e) {
                if (out != null) state.failWrite(out);
                return false;
            }
        }

        @JavascriptInterface public void openModule() {
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(intent, OPEN); }
                catch (RuntimeException e) { note("无法打开文件选择器"); }
            });
        }

        @JavascriptInterface public boolean isNight() { return systemNight(); }

        @JavascriptInterface public void setDarkBars(boolean dark) {
            runOnUiThread(() -> { if (!isDestroyed()) applyBars(dark); });
        }

        @JavascriptInterface public String appVersion() { return BuildConfig.VERSION_NAME; }

        @JavascriptInterface public String updateState() { return updates().status(); }

        @JavascriptInterface public void downloadUpdate(String tag, int size, String digest, String assetId) {
            runOnUiThread(() -> updates().start(tag, size, digest, assetId));
        }

        @JavascriptInterface public void cancelUpdate() {
            runOnUiThread(() -> updates().discard());
        }

        @JavascriptInterface public void installUpdate() {
            runOnUiThread(() -> updates().install());
        }

        @JavascriptInterface public void saveModule(String json, boolean archive) {
            if (json == null || json.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > ModuleFile.LIMIT) return;
            runOnUiThread(() -> {
                exportBody = json;
                exportArchive = archive;
                Intent doc = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(archive ? "application/zip" : "application/json")
                    .putExtra(Intent.EXTRA_TITLE, archive ? "fangyu-module.zip" : "fangyu-module.json");
                try { startActivityForResult(doc, SAVE); }
                catch (RuntimeException e) { note("无法打开文件选择器"); }
            });
        }

        // Read-only HTTPS. Generic requests reject embedded credentials and redirects.
        @JavascriptInterface public void planMonitors(String plan) { MonitorJob.plan(plan); }
        @JavascriptInterface public String takeReadings() { return MonitorJob.take(); }
        @JavascriptInterface public void probeService(int request, String endpoint, boolean cloud) {
            workers.execute(() -> {
                ServiceProbe result = ServiceProbe.run(endpoint, cloud);
                String js = "window.onProbe(" + request + ","
                        + result.code + "," + result.ms + "," + result.expires + ","
                        + JSONObject.quote(result.error) + "," + JSONObject.quote(result.body) + ")";
                runOnUiThread(() -> {
                    if (!isDestroyed()) web.evaluateJavascript(js, null);
                });
            });
        }

        @JavascriptInterface public void readMetrics(int request, String endpoint) {
            getJson(request, endpoint, null);
        }

        // The temporary key can only be sent to the provider's own balance endpoint.
        @JavascriptInterface public void readBalance(int request, String key) {
            if (key == null || !key.matches("[a-zA-Z0-9_.-]{8,256}")) {
                runOnUiThread(() -> web.evaluateJavascript("window.onMetrics(" + request + ",null)", null));
                return;
            }
            getJson(request, "https://api.deepseek.com/user/balance", key);
        }

        private void getJson(int request, String endpoint, String key) {
            workers.execute(() -> {
                String result = "null";
                HttpsURLConnection conn = null;
                try {
                    URL u = new URL(endpoint);
                    if (!"https".equals(u.getProtocol()) || u.getUserInfo() != null) throw new IOException();
                    conn = (HttpsURLConnection) u.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setUseCaches(false);
                    if (key != null) conn.setRequestProperty("Authorization", "Bearer " + key);
                    conn.setRequestProperty("User-Agent", "Fangyu-Android/" + BuildConfig.VERSION_NAME);
                    conn.setConnectTimeout(7000);
                    conn.setReadTimeout(9000);
                    conn.setRequestProperty("Accept", "application/json");
                    int status = conn.getResponseCode();
                    if (status != 200) {
                        if ("api.github.com".equals(u.getHost()) && (status == 403 || status == 429))
                            result = JSONObject.quote("{\"githubLimited\":true}");
                        throw new IOException();
                    }
                    try (InputStream in = conn.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                        int limit = "https://api.github.com/repos/lan0980/Fangyu/releases?per_page=10"
                                .equals(endpoint) ? 512 * 1024 : 65536;
                        byte[] buf = new byte[4096];
                        int n;
                        while ((n = in.read(buf)) != -1) {
                            if (out.size() + n > limit) throw new IOException();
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
        if (code == UpdateManager.SETTINGS) {
            updates().afterSettings();
            return;
        }
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (code == OPEN && uri != null) {
            final Uri source = uri;
            workers.execute(() -> {
                String json = "null";
                try (InputStream in = getContentResolver().openInputStream(source)) {
                    json = JSONObject.quote(ModuleFile.decode(in));
                } catch (IOException | RuntimeException ignored) { }
                String script = "window.receiveModule(" + json + ")";
                runOnUiThread(() -> { if (!isDestroyed()) web.evaluateJavascript(script, null); });
            });
        } else if (code == SAVE && uri != null && exportBody != null) {
            final Uri destination = uri;
            final String json = exportBody;
            final boolean archive = exportArchive;
            exportBody = null;
            workers.execute(() -> {
                try (OutputStream out = getContentResolver().openOutputStream(destination, "wt")) {
                    if (out == null) throw new IOException();
                    ModuleFile.encode(out, json, archive);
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
