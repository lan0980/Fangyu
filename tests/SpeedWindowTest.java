package io.github.lan0980.fangyu;

public final class SpeedWindowTest {
    private static void check(double actual, double expected) {
        if (Math.abs(expected - actual) > .000001 || !Double.isFinite(actual))
            throw new AssertionError("expected " + expected + " but received " + actual);
    }

    public static void main(String[] args) {
        for (int seconds : new int[] {30, 60}) {
            SpeedWindow sample = new SpeedWindow();
            long total = 0;
            double peak = 0;
            for (int s = 1; s <= seconds; ++s) {
                total += s <= 3 ? 125000 : s == 6 ? 15000000 : s == 7 ? 5000000 : 10000000;
                sample.add(s * 1000L, total);
                peak = Math.max(peak, sample.current);
                if (s <= 3) check(sample.stable, 0);
            }
            check(sample.current, 80);
            check(sample.stable, 80);
            check(peak, 120);
            sample.add(seconds * 1000L, total + 200);
            sample.add(seconds * 1000L + 1, total - 1);
            check(sample.current, 80);
            check(sample.stable, 80);
        }
        SpeedWindow jitter = new SpeedWindow();
        jitter.add(3050, 125000);
        jitter.add(5050, 20125000);
        jitter.add(5550, 20125000);
        check(jitter.current, 0);
        check(jitter.stable, 64);
        System.out.println("SpeedWindowTest passed");
    }
}
