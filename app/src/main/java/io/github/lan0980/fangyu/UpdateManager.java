package io.github.lan0980.fangyu;

import android.app.Application;
import android.app.PendingIntent;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import java.io.*;
import java.util.Arrays;
import java.util.concurrent.*;
import org.json.*;

/** One transfer per app process. Only the foreground activity may show system prompts. */
public final class UpdateManager extends Application {
    static final int SETTINGS = 12;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final Handler main = new Handler(Looper.getMainLooper());
    private MainActivity foreground;
    private UpdateFile job;
    private String stage = "idle";
    private int bytes, sessionId = -1;
    private Intent confirmation;
    private volatile String snapshot = "null";
    private File apk;
    private boolean waitingForSettings;

    @Override public void onCreate() {
        super.onCreate();
        apk = new File(getCacheDir(), "fangyu-update.apk");
        worker.execute(() -> apk.delete()); // No active session relies on this copy after restart.
    }

    void resume(MainActivity activity) {
        foreground = activity;
        activity.refreshUpdate();
        if (confirmation != null) prompt();
    }

    void pause(MainActivity activity) {
        if (foreground == activity) foreground = null;
    }

    String status() { return snapshot; }

    private boolean canInstall() {
        try { return getPackageManager().canRequestPackageInstalls(); }
        catch (SecurityException restricted) { return false; }
    }

    private void publish(String state, String message) {
        stage = state;
        if (job == null) snapshot = "null";
        else {
            try {
                snapshot = new JSONObject().put("tag", job.tag).put("size", job.size)
                        .put("bytes", bytes).put("stage", state).put("message", message)
                        .put("allowed", state.equals("ready") && canInstall()).toString();
            } catch (JSONException impossible) { throw new AssertionError(impossible); }
        }
        if (foreground != null) foreground.refreshUpdate();
    }

    void start(String tag, int size, String hash, String assetId) {
        if (foreground == null || job != null) return;
        UpdateFile file;
        try { file = new UpdateFile(tag, size, hash, assetId); }
        catch (IllegalArgumentException invalid) { return; }
        job = file;
        bytes = 0;
        publish("downloading", "");
        worker.execute(() -> {
            try {
                file.download(apk, count -> main.post(() -> {
                    if (job != file) return;
                    bytes = count;
                    publish(count == size ? "checking" : "downloading", "");
                }));
                verifyArchive(file);
                main.post(() -> { if (job == file) publish("ready", ""); });
            } catch (SecurityException | PackageManager.NameNotFoundException invalid) {
                fail(file, "安装包校验未通过，已丢弃。请重新检查版本。");
            } catch (IOException | RuntimeException unavailable) {
                fail(file, "下载中断，请检查可用空间及当前网络或 VPN 对 GitHub 下载域名的访问后重试。");
            }
        });
    }

    private void fail(UpdateFile file, String message) {
        apk.delete();
        main.post(() -> { if (job == file) publish("failed", message); });
    }

    void discard() {
        if (job == null || stage.equals("installing") || waitingForSettings) return;
        UpdateFile previous = job;
        job = null;
        publish("idle", "");
        new Thread(previous::cancel, "cancel-update").start();
        worker.execute(() -> apk.delete());
    }

    @SuppressWarnings("deprecation")
    private void verifyArchive(UpdateFile file) throws PackageManager.NameNotFoundException {
        PackageManager pm = getPackageManager();
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES
                : PackageManager.GET_SIGNATURES;
        PackageInfo installed = pm.getPackageInfo(getPackageName(), flags);
        PackageInfo archive = pm.getPackageArchiveInfo(apk.getAbsolutePath(), flags);
        if (archive == null || !getPackageName().equals(archive.packageName)
                || !file.tag.equals("v" + archive.versionName)) throw new SecurityException();
        Signature[] before, after;
        if (Build.VERSION.SDK_INT >= 28) {
            if (archive.getLongVersionCode() <= installed.getLongVersionCode()
                    || archive.signingInfo == null || installed.signingInfo == null)
                throw new SecurityException();
            before = installed.signingInfo.getApkContentsSigners();
            after = archive.signingInfo.getApkContentsSigners();
        } else {
            if (archive.versionCode <= installed.versionCode) throw new SecurityException();
            before = installed.signatures;
            after = archive.signatures;
        }
        if (before == null || before.length == 0 || !Arrays.equals(before, after))
            throw new SecurityException();
    }

    void install() {
        if (foreground == null || !stage.equals("ready") || waitingForSettings) return;
        if (!canInstall()) {
            try {
                waitingForSettings = true;
                foreground.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName())), SETTINGS);
            } catch (RuntimeException blocked) {
                waitingForSettings = false;
                publish("ready", "无法打开设置，请在系统设置中允许方屿安装应用。");
            }
            return;
        }
        beginInstall();
    }

    void afterSettings() {
        if (!waitingForSettings) return;
        waitingForSettings = false;
        if (canInstall()) beginInstall();
        else publish("ready", "未获得安装授权，可以稍后重试。");
    }

    private void beginInstall() {
        UpdateFile file = job;
        publish("installing", "");
        worker.execute(() -> {
            PackageInstaller installer = getPackageManager().getPackageInstaller();
            int id = -1;
            try {
                if (!apk.isFile()) throw new FileNotFoundException();
                PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(
                        PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                params.setAppPackageName(getPackageName());
                params.setSize(file.size);
                if (Build.VERSION.SDK_INT >= 31)
                    params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_REQUIRED);
                id = installer.createSession(params);
                try (PackageInstaller.Session session = installer.openSession(id)) {
                    try (InputStream input = new FileInputStream(apk);
                         OutputStream out = session.openWrite("base.apk", 0, file.size)) {
                        file.copyVerified(input, out, count -> {});
                        session.fsync(out);
                    }
                    Intent callback = new Intent(this, Result.class).setAction(getPackageName() + ".INSTALL")
                            .putExtra("fangyu.session", id);
                    int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                    // PackageInstaller fills in the status and user confirmation intent.
                    if (Build.VERSION.SDK_INT >= 31) flags |= PendingIntent.FLAG_MUTABLE;
                    PendingIntent result = PendingIntent.getBroadcast(this, id, callback, flags);
                    int activeId = id;
                    main.post(() -> sessionId = activeId);
                    session.commit(result.getIntentSender());
                    id = -1;
                }
            } catch (FileNotFoundException | SecurityException e) {
                fail(file, "安装包已失效或安装受限，请检查权限并重新下载。");
            } catch (IOException | RuntimeException e) {
                main.post(() -> publish("ready", "无法准备安装，请检查可用空间后重试。"));
            } finally {
                if (id >= 0) {
                    try { installer.abandonSession(id); } catch (RuntimeException ignored) { }
                }
            }
        });
    }

    public static final class Result extends BroadcastReceiver {
        @Override public void onReceive(Context context, Intent intent) {
            UpdateManager app = (UpdateManager) context.getApplicationContext();
            app.result(intent);
        }
    }

    @SuppressWarnings("deprecation")
    private void result(Intent data) {
        if (!stage.equals("installing") || sessionId < 0
                || sessionId != data.getIntExtra("fangyu.session", -1)
                || sessionId != data.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, sessionId)) return;
        int status = data.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            confirmation = data.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirmation != null) {
                if (foreground != null) prompt();
                return;
            }
        }
        sessionId = -1;
        confirmation = null;
        if (status == PackageInstaller.STATUS_SUCCESS) {
            job = null;
            worker.execute(() -> apk.delete());
            publish("idle", "");
        } else if (status == PackageInstaller.STATUS_FAILURE_INVALID
                || status == PackageInstaller.STATUS_FAILURE_CONFLICT
                || status == PackageInstaller.STATUS_FAILURE_INCOMPATIBLE) {
            worker.execute(() -> apk.delete());
            publish("failed", "系统拒绝了此安装包，请检查版本兼容性。原应用仍可使用。");
        } else {
            publish("ready", status == PackageInstaller.STATUS_FAILURE_ABORTED
                    ? "已取消安装，安装包已保留。" : status == PackageInstaller.STATUS_FAILURE_STORAGE
                    ? "存储空间不足，请清理空间后重试。" : "系统未完成安装，请检查安装权限后重试。");
        }
    }

    private void prompt() {
        Intent intent = confirmation;
        confirmation = null;
        try { foreground.startActivity(intent); }
        catch (RuntimeException blocked) {
            int id = sessionId;
            sessionId = -1;
            worker.execute(() -> {
                try { getPackageManager().getPackageInstaller().abandonSession(id); }
                catch (RuntimeException ignored) { }
            });
            publish("ready", "无法打开系统安装界面，请稍后重试。");
        }
    }
}
