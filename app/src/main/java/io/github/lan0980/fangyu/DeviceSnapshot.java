package io.github.lan0980.fangyu;

import android.app.ActivityManager;
import android.app.usage.StorageStatsManager;
import android.os.storage.StorageManager;
import java.io.IOException;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Environment;
import android.os.StatFs;
import android.os.SystemClock;
import org.json.JSONException;
import org.json.JSONObject;

/** On-device readings only. Do not collect serial numbers, SSIDs, addresses or file names. */
final class DeviceSnapshot {
    private DeviceSnapshot() {}

    static JSONObject read(Context context, String modules) {
        JSONObject result = new JSONObject();
        if (modules == null || modules.length() > 128) return result;
        for (String key : modules.split(",")) {
            try {
                JSONObject data = new JSONObject();
                switch (key) {
                    case "battery":
                        Intent b = context.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                        if (b == null) continue;
                        int level = b.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                        int scale = b.getIntExtra(BatteryManager.EXTRA_SCALE, 0);
                        if (level < 0 || scale <= 0 || level > scale) continue;
                        data.put("percent", Math.round(100f * level / scale));
                        int status = b.getIntExtra(BatteryManager.EXTRA_STATUS, 0);
                        data.put("charging", status == BatteryManager.BATTERY_STATUS_CHARGING);
                        data.put("full", status == BatteryManager.BATTERY_STATUS_FULL);
                        if (b.hasExtra(BatteryManager.EXTRA_TEMPERATURE))
                            data.put("temperature", b.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) / 10.0);
                        break;
                    case "storage":
                        try {
                            StorageStatsManager stats = context.getSystemService(StorageStatsManager.class);
                            if (stats != null) {
                                long total = stats.getTotalBytes(StorageManager.UUID_DEFAULT);
                                long free = stats.getFreeBytes(StorageManager.UUID_DEFAULT);
                                if (total > 0 && free >= 0 && free <= total) {
                                    data.put("available", free).put("total", total).put("device", true);
                                    break;
                                }
                            }
                        } catch (IOException | RuntimeException ignored) {
                            // Some vendor builds only expose the data partition.
                        }
                        StatFs disk = new StatFs(Environment.getDataDirectory().getPath());
                        data.put("available", disk.getAvailableBytes()).put("total", disk.getTotalBytes());
                        break;
                    case "memory":
                        ActivityManager.MemoryInfo info = new ActivityManager.MemoryInfo();
                        context.getSystemService(ActivityManager.class).getMemoryInfo(info);
                        data.put("available", info.availMem).put("total", info.totalMem);
                        break;
                    case "network":
                        ConnectivityManager cm = context.getSystemService(ConnectivityManager.class);
                        NetworkCapabilities net = cm.getNetworkCapabilities(cm.getActiveNetwork());
                        data.put("kind", net == null ? "未连接" :
                            net.hasTransport(NetworkCapabilities.TRANSPORT_VPN) ? "VPN" :
                            net.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ? "Wi-Fi" :
                            net.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) ? "移动网络" :
                            net.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) ? "以太网" : "其他网络");
                        data.put("validated", net != null && net.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED));
                        data.put("metered", net != null && !net.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED));
                        break;
                    case "uptime":
                        data.put("seconds", SystemClock.elapsedRealtime() / 1000);
                        break;
                    case "phone":
                        data.put("model", Build.MODEL).put("brand", Build.BRAND)
                            .put("release", Build.VERSION.RELEASE).put("sdk", Build.VERSION.SDK_INT);
                        break;
                    default:
                        continue;
                }
                result.put(key, data);
            } catch (RuntimeException | JSONException ignored) {
                // One unavailable measurement should not discard the other cards.
            }
        }
        return result;
    }
}
