package io.github.lan0980.fangyu;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.wifi.ScanResult;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.SystemClock;
import android.telephony.SubscriptionManager;
import android.telephony.TelephonyManager;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONException;
import org.json.JSONObject;

final class NetworkInfo {
    private NetworkInfo() {}

    static void read(Context context, JSONObject data) throws JSONException {
        ConnectivityManager cm = context.getSystemService(ConnectivityManager.class);
        NetworkCapabilities net = cm.getNetworkCapabilities(cm.getActiveNetwork());
        if (net == null) {
            data.put("kind", "未连接");
            return;
        }
        boolean wifi = net.hasTransport(NetworkCapabilities.TRANSPORT_WIFI);
        boolean mobile = net.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR);
        boolean vpn = net.hasTransport(NetworkCapabilities.TRANSPORT_VPN);
        data.put("kind", wifi ? "Wi-Fi" : mobile ? "移动网络" :
            net.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) ? "以太网" : vpn ? "VPN" : "其他网络");
        data.put("vpn", vpn);
        data.put("validated", net.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED));
        data.put("metered", !net.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED));
        try {
            if (wifi) {
                boolean granted = context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED;
                data.put("namePermission", granted);
                WifiManager manager = context.getApplicationContext().getSystemService(WifiManager.class);
                if (manager == null) return;
                // Synchronous snapshot. NetworkCapabilities alone may redact the SSID.
                WifiInfo info = manager.getConnectionInfo();
                if (info == null) return;
                if (Build.VERSION.SDK_INT >= 30) {
                    String standard = switch (info.getWifiStandard()) {
                        case ScanResult.WIFI_STANDARD_11N -> "4";
                        case ScanResult.WIFI_STANDARD_11AC -> "5";
                        case ScanResult.WIFI_STANDARD_11AX -> info.getFrequency() >= 5925 ? "6E" : "6";
                        case ScanResult.WIFI_STANDARD_11BE -> "7";
                        case ScanResult.WIFI_STANDARD_UNKNOWN, ScanResult.WIFI_STANDARD_LEGACY,
                            ScanResult.WIFI_STANDARD_11AD -> "";
                        default -> "";
                    };
                    if (!standard.isEmpty()) data.put("standard", standard);
                }
                if (granted) {
                    String name = info.getSSID();
                    if (name != null && !WifiManager.UNKNOWN_SSID.equals(name))
                        data.put("name", name.replaceAll("^\"|\"$", ""));
                }
            } else if (mobile) {
                TelephonyManager phone = context.getSystemService(TelephonyManager.class);
                if (phone == null) return;
                int id = SubscriptionManager.getDefaultDataSubscriptionId();
                if (id >= 0)
                    phone = phone.createForSubscriptionId(id);
                data.put("name", phone.getNetworkOperatorName());
            }
        } catch (RuntimeException unavailable) {
            // Optional metadata may be restricted by device policy.
        }
    }

    // A single fixed HTTPS object. Never follow a portal, bypass the VPN or use a user URL.
    interface Observer {
        boolean active();
        void progress(double speed, long elapsedMs);
    }

    static double sample(Context context, Observer observer) throws IOException {
        ConnectivityManager cm = context.getSystemService(ConnectivityManager.class);
        Network before = cm.getActiveNetwork();
        if (before == null) return 0;
        final int size = 8_000_000;
        HttpsURLConnection conn = (HttpsURLConnection) new URL(
            "https://speed.cloudflare.com/__down?bytes=" + size).openConnection();
        try {
            conn.setConnectTimeout(6000);
            conn.setReadTimeout(4000);
            conn.setInstanceFollowRedirects(false);
            conn.setUseCaches(false);
            conn.setRequestProperty("Accept-Encoding", "identity");
            conn.setRequestProperty("Cache-Control", "no-cache");
            if (conn.getResponseCode() != 200 || (conn.getContentLengthLong() != -1 && conn.getContentLengthLong() != size) ||
                !"application/octet-stream".equalsIgnoreCase(conn.getContentType())) return 0;
            try (InputStream stream = conn.getInputStream()) {
                byte[] buffer = new byte[16384];
                long start = SystemClock.elapsedRealtimeNanos(), previous = start;
                int bytes = 0;
                while (bytes < size && observer.active()) {
                    int n = stream.read(buffer, 0, Math.min(size - bytes, buffer.length));
                    if (n <= 0) return 0;
                    bytes += n;
                    long now = SystemClock.elapsedRealtimeNanos();
                    if (now - previous >= 150_000_000L) {
                        if (!before.equals(cm.getActiveNetwork())) return 0;
                        observer.progress(bytes * 8000.0 / (now - start), (now - start) / 1_000_000L);
                        previous = now;
                    }
                    if (now - start >= 4_000_000_000L) break;
                }
                long elapsed = SystemClock.elapsedRealtimeNanos() - start;
                if (!observer.active() || bytes < 16384 || elapsed <= 0 || !before.equals(cm.getActiveNetwork())) return 0;
                return bytes * 8000.0 / elapsed;
            }
        } finally {
            conn.disconnect();
        }
    }
}
