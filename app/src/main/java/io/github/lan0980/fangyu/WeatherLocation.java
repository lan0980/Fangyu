package io.github.lan0980.fangyu;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.location.*;
import android.os.*;
import android.webkit.WebView;

/** Single foreground network-provider fix. Never persist a location or request GPS. */
final class WeatherLocation implements LocationListener {
    static final int REQUEST = 42;
    private final Activity activity;
    private final WebView web;
    private final LocationManager manager;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable timeout = () -> finish(null, "unavailable");
    private int pending;
    private boolean waitingPermission;

    WeatherLocation(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        manager = activity.getSystemService(LocationManager.class);
    }

    boolean granted() {
        return activity.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
            == PackageManager.PERMISSION_GRANTED;
    }

    void start(int id, boolean prompt) {
        if (activity.isDestroyed() || id <= 0) return;
        if (pending != 0) finish(null, "cancelled");
        pending = id;
        if (!granted() && prompt) {
            waitingPermission = true;
            activity.requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION}, REQUEST);
        } else afterPermission();
    }

    void afterPermission() {
        waitingPermission = false;
        if (pending == 0) return;
        if (!granted()) { finish(null, "denied"); return; }
        try {
            String provider = LocationManager.NETWORK_PROVIDER;
            if (manager == null || !manager.isProviderEnabled(provider)) { finish(null, "unavailable"); return; }
            Location last = manager.getLastKnownLocation(provider);
            if (last != null && SystemClock.elapsedRealtimeNanos() - last.getElapsedRealtimeNanos() < 600_000_000_000L) {
                finish(last, "ok");
                return;
            }
            handler.postDelayed(timeout, 12000);
            manager.requestSingleUpdate(provider, this, Looper.getMainLooper());
        } catch (SecurityException e) { finish(null, "denied"); }
        catch (RuntimeException e) { finish(null, "unavailable"); }
    }

    void cancel() { if (!waitingPermission) finish(null, "cancelled"); }
    @Override public void onLocationChanged(Location loc) { finish(loc, "ok"); }
    @Override public void onProviderDisabled(String provider) { finish(null, "unavailable"); }
    @Override public void onProviderEnabled(String provider) {}
    @Override public void onStatusChanged(String provider, int status, Bundle extras) {}

    private void finish(Location loc, String reason) {
        if (pending == 0) return;
        int id = pending;
        pending = 0;
        handler.removeCallbacks(timeout);
        try { if (manager != null) manager.removeUpdates(this); } catch (RuntimeException ignored) {}
        if (activity.isDestroyed()) return;
        String point = "null";
        if (loc != null) point = "[" + Math.round(loc.getLatitude() * 100) / 100d
            + "," + Math.round(loc.getLongitude() * 100) / 100d + "]";
        web.evaluateJavascript("window.receiveLocation(" + id + "," + point + ",'" + reason + "')", null);
    }
}
