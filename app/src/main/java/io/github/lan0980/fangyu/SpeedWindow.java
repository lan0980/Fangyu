package io.github.lan0980.fangyu;

// Cumulative counters avoid overweighting short intervals after scheduling delays.
final class SpeedWindow {
    private long previousMs, previousBytes, warmMs, warmBytes;
    double current, stable;
    boolean ready;

    void add(long elapsedMs, long bytes) {
        if (elapsedMs <= previousMs || bytes < previousBytes) return;
        current = (bytes - previousBytes) * .008 / (elapsedMs - previousMs);
        previousMs = elapsedMs;
        previousBytes = bytes;
        if (!ready) {
            warmMs = elapsedMs;
            warmBytes = bytes;
            ready = elapsedMs >= 3000;
        } else {
            stable = (bytes - warmBytes) * .008 / (elapsedMs - warmMs);
        }
    }
}
