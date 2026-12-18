package io.github.lan0980.fangyu;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.util.ArrayDeque;
import java.util.concurrent.atomic.AtomicBoolean;

/** Only monitor the current process's opt-in targets. Never persist URLs in a job. */
public final class MonitorJob extends JobService {
    private static final int ID = 32801;
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static final AtomicBoolean BUSY = new AtomicBoolean();
    private static final ArrayDeque<String> readings = new ArrayDeque<>();
    private static int chars;
    private static volatile int epoch;
    private static volatile JSONArray targets = new JSONArray();
    private static boolean background;
    private static JobScheduler jobs;
    private JobParameters active;

    static void plan(String json) {
        try {
            JSONArray list = new JSONArray(json);
            MAIN.post(() -> {
                boolean wasEmpty = targets.length() == 0;
                epoch++;
                targets = list;
                if (background && wasEmpty != (list.length() == 0)) schedule();
            });
        } catch (JSONException ignored) { }
    }

    static synchronized String take() {
        if (readings.isEmpty()) return "[]";
        String json = "[" + String.join(",", readings) + "]";
        readings.clear();
        chars = 0;
        return json;
    }

    private static synchronized void enqueue(String row) {
        // A large status feed should never evict every other server's history.
        if (row.length() > 524288) return;
        while (!readings.isEmpty() && (readings.size() >= 48 || chars + row.length() > 524288))
            chars -= readings.removeFirst().length();
        readings.addLast(row);
        chars += row.length();
    }

    static void resume(Context context) {
        background = false;
        epoch++;
        MAIN.removeCallbacks(PULSE);
        context.getSystemService(JobScheduler.class).cancel(ID);
        jobs = null;
    }

    static void pause(Context context) {
        jobs = context.getApplicationContext().getSystemService(JobScheduler.class);
        background = true;
        schedule();
    }

    private static final Runnable PULSE = new Runnable() {
        @Override public void run() {
            if (!background || targets.length() == 0) return;
            startBatch(null);
            MAIN.postDelayed(this, 60000);
        }
    };

    private static void schedule() {
        MAIN.removeCallbacks(PULSE);
        if (targets.length() == 0) {
            jobs.cancel(ID);
            return;
        }
        MAIN.post(PULSE);
        try {
            jobs.schedule(new JobInfo.Builder(ID, new ComponentName(BuildConfig.APPLICATION_ID, MonitorJob.class.getName()))
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setPeriodic(900000L).build());
        } catch (IllegalStateException ignored) { /* System quota. Keep the process timer. */ }
    }

    @Override public boolean onStartJob(JobParameters params) {
        if (!background || targets.length() == 0) {
            getSystemService(JobScheduler.class).cancel(ID);
            return false;
        }
        active = params;
        if (startBatch(() -> {
            if (active == params) {
                active = null;
                jobFinished(params, false);
            }
        })) return true;
        active = null;
        return false;
    }

    @Override public boolean onStopJob(JobParameters params) {
        if (active == params) {
            active = null;
            epoch++;
        }
        return false;
    }

    private static JSONObject probe(String url, boolean cloud) throws JSONException {
        if (url.isEmpty()) return null;
        ServiceProbe r = ServiceProbe.run(url, cloud);
        return new JSONObject().put("code", r.code).put("ms", r.ms).put("expires", r.expires)
                .put("error", r.error).put("body", r.body);
    }

    private static boolean startBatch(Runnable finish) {
        if (!BUSY.compareAndSet(false, true)) return false;
        int token = epoch;
        JSONArray batch = targets;
        long started = System.currentTimeMillis();
        new Thread(() -> {
            try {
                for (int i = 0; i < batch.length() && token == epoch; i++) {
                    JSONObject target = batch.getJSONObject(i);
                    long elapsed = started - target.optLong("at");
                    if (elapsed >= 0 && elapsed < 59900) continue;
                    JSONObject local = probe(target.optString("url"), target.optBoolean("metrics"));
                    if (epoch != token) return;
                    JSONObject cloud = probe(target.optString("statusUrl"), true);
                    if (epoch != token) return;
                    long now = System.currentTimeMillis();
                    String row = new JSONObject().put("key", target.getString("key")).put("at", now)
                            .put("local", local).put("cloud", cloud).toString();
                    target.put("at", started);
                    enqueue(row);
                }
            } catch (JSONException ignored) {
                // Ignore a malformed plan without exposing server URLs in logs.
            } finally {
                BUSY.set(false);
                if (finish != null) MAIN.post(finish);
            }
        }, "Fangyu-monitor").start();
        return true;
    }
}
