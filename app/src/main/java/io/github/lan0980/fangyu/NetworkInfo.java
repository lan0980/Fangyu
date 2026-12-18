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
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicLong;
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

    interface Observer {
        boolean active();
        void progress(double speed, long elapsedMs, double stable, long bytes);
    }

    // Reserve each payload before connecting so concurrent streams share the same byte cap.
    private static final class Transfer {
        final AtomicLong remaining, received = new AtomicLong();
        final AtomicLong start = new AtomicLong();
        final Set<HttpsURLConnection> connections = ConcurrentHashMap.newKeySet();
        final Network network;
        final Observer observer;
        static final int STREAMS = 6;
        final AtomicLong workers = new AtomicLong(STREAMS);
        volatile boolean stopped;

        Transfer(Network network, Observer observer, int limitMB) {
            this.network = network;
            this.observer = observer;
            remaining = new AtomicLong(limitMB * 1_000_000L);
        }

        boolean active() {
            return !stopped && observer.active();
        }

        void download() {
            try {
                while (active()) {
                    long left = remaining.get();
                    if (left <= 0) return;
                    int size = (int) Math.min(32_000_000, left);
                    if (!remaining.compareAndSet(left, left - size)) continue;
                    // 两次检查之间切网时，新请求也只能走测速开始时的网络。
                    URL url = new URL("https://speed.cloudflare.com/__down?bytes=" + size);
                    HttpsURLConnection conn = (HttpsURLConnection) network.openConnection(url);
                    connections.add(conn);
                    try {
                        if (!active()) return;
                        conn.setConnectTimeout(6000);
                        conn.setReadTimeout(5000);
                        conn.setInstanceFollowRedirects(false);
                        conn.setUseCaches(false);
                        conn.setRequestProperty("Accept-Encoding", "identity");
                        conn.setRequestProperty("Cache-Control", "no-cache");
                        if (conn.getResponseCode() != 200 ||
                            (conn.getContentLengthLong() != -1 && conn.getContentLengthLong() != size) ||
                            !"application/octet-stream".equalsIgnoreCase(conn.getContentType()))
                            throw new IOException("Unexpected speed endpoint response");
                        try (InputStream stream = conn.getInputStream()) {
                            byte[] buffer = new byte[65536];
                            while (size > 0 && active()) {
                                int n = stream.read(buffer, 0, Math.min(size, buffer.length));
                                if (n <= 0) throw new IOException("Incomplete payload");
                                start.compareAndSet(0, SystemClock.elapsedRealtime());
                                received.addAndGet(n);
                                size -= n;
                            }
                        }
                    } finally {
                        connections.remove(conn);
                        conn.disconnect();
                    }
                }
            } catch (IOException | RuntimeException error) {
                // A failed stream retires. Keep its reservation to avoid exceeding the cap.
            } finally {
                workers.decrementAndGet();
            }
        }
    }

    static double sample(Context context, int seconds, int limitMB, boolean allowMetered, Observer observer) {
        if ((seconds != 30 && seconds != 60) ||
            (limitMB != 500 && limitMB != 2000 && limitMB != 8000)) return 0;
        ConnectivityManager cm = context.getSystemService(ConnectivityManager.class);
        Network before = cm.getActiveNetwork();
        if (before == null || (!allowMetered && cm.isActiveNetworkMetered())) return -3;
        Transfer transfer = new Transfer(before, observer, limitMB);
        ExecutorService pool = Executors.newFixedThreadPool(Transfer.STREAMS);
        long connecting = SystemClock.elapsedRealtime(), nextSample = 500;
        SpeedWindow window = new SpeedWindow();
        try {
            // Stagger the connections to avoid a burst of simultaneous TLS handshakes.
            for (int i = 0; i < Transfer.STREAMS; i++) {
                final int delay = i * 80;
                pool.execute(() -> {
                    SystemClock.sleep(delay);
                    transfer.download();
                });
            }
            while (observer.active()) {
                if (!before.equals(cm.getActiveNetwork()) || (!allowMetered && cm.isActiveNetworkMetered())) return -3;
                boolean finished = transfer.workers.get() == 0;
                long start = transfer.start.get(), now = SystemClock.elapsedRealtime();
                if (start == 0 && now - connecting >= 12000) return 0;
                long ms = start == 0 ? 0 : now - start;
                long bytes = transfer.received.get();
                boolean complete = ms >= seconds * 1000L;
                boolean capped = bytes >= limitMB * 1_000_000L;
                if (finished && !capped) return 0;
                if (ms >= nextSample || complete || capped) {
                    window.add(ms, bytes);
                    observer.progress(window.current, ms, window.stable, bytes);
                    if (complete) return window.stable;
                    if (capped) return -2;
                    // Anchor samples to the first byte so polling delays do not accumulate.
                    nextSample = (ms / 500 + 1) * 500;
                }
                Thread.sleep(80);
            }
        } catch (InterruptedException cancelled) {
            Thread.currentThread().interrupt();
        } finally {
            transfer.stopped = true;
            pool.shutdownNow();
            for (HttpsURLConnection conn : transfer.connections) conn.disconnect();
        }
        return 0;
    }
}
