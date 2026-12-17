package io.github.lan0980.fangyu;

import java.io.*;
import java.util.Arrays;

public final class UpdateFileTest {
    static final String HASH = "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
    interface Action { void run() throws IOException; }

    static void reject(Action action) {
        try { action.run(); throw new AssertionError("accepted invalid input"); }
        catch (IOException | IllegalArgumentException | SecurityException expected) { }
    }

    public static void main(String[] args) throws IOException {
        UpdateFile file = new UpdateFile("v3.0-preview.4", 3, HASH);
        if (!file.url().toString().equals("https://github.com/lan0980/Fangyu/releases/download/v3.0-preview.4/Fangyu-3.0-preview.4.apk"))
            throw new AssertionError();
        reject(() -> new UpdateFile("v3.0/evil", 3, HASH));
        reject(() -> new UpdateFile("v3.0", 0, HASH));
        reject(() -> new UpdateFile("v3.0", UpdateFile.MAX_SIZE + 1, HASH));
        reject(() -> new UpdateFile("v3.0", 3, "sha256:bad"));
        for (String bad : Arrays.asList(null, "http://release-assets.githubusercontent.com/file",
                "https://objects.githubusercontent.com.bad.invalid/", "https://github.com/other",
                "https://user@release-assets.githubusercontent.com/path",
                "https://release-assets.githubusercontent.com:9000/file", "file:///local"))
            reject(() -> UpdateFile.redirect(bad));
        UpdateFile.redirect("https://release-assets.githubusercontent.com/a?test=1");
        ByteArrayOutputStream result = new ByteArrayOutputStream();
        int[] progress = {0};
        byte[] abc = {97,98,99};
        file.copyVerified(new ByteArrayInputStream(abc), result, n -> progress[0] = n);
        if (progress[0] != 3 || !Arrays.equals(abc, result.toByteArray())) throw new AssertionError();
        for (byte[] input : new byte[][] {{97, 98}, {97, 98, 99, 0}, {97, 98, 100}})
            reject(() -> file.copyVerified(new ByteArrayInputStream(input), result, n -> {}));
        file.cancel();
        reject(() -> file.copyVerified(new ByteArrayInputStream(abc), result, n -> {}));
        System.out.println("PASS asset URL, redirects, size, digest, bytes, progress, cancellation");
        reject(() -> new UpdateFile("v3.0", 3, HASH, "11?redirect"));
        reject(() -> new UpdateFile("v3.0", 3, HASH, "/42"));
        if (!new UpdateFile("v3.0", 3, HASH, "42").apiUrl().toString().equals(
                "https://api.github.com/repos/lan0980/Fangyu/releases/assets/42")) throw new AssertionError();
        if (args.length == 4 || args.length == 5) {
            UpdateFile live = new UpdateFile(args[0], Integer.parseInt(args[1]), args[2], args.length == 5 ? args[4] : "");
            File out = new File(args[3]);
            if (!out.createNewFile()) throw new IOException("Output must be new");
            if (args.length == 5) live.transfer(live.apiUrl(), out, n -> {});
            else live.download(out, n -> {});
            System.out.println("PASS live GitHub asset " + live.tag);
        }
    }
}
