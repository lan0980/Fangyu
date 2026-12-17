package io.github.lan0980.fangyu;

import java.io.*;
import java.net.*;
import java.security.*;
import javax.net.ssl.HttpsURLConnection;

/** A single GitHub release asset. A release cannot supply arbitrary download URLs. */
final class UpdateFile {
    static final int MAX_SIZE = 64 * 1024 * 1024;
    final String tag;
    final int size;
    private final byte[] digest = new byte[32];
    private volatile boolean cancelled;
    private volatile HttpsURLConnection connection;

    interface Progress { void bytes(int count); }

    private final String assetId;
    UpdateFile(String tag, int size, String hash) {
        this(tag, size, hash, "");
    }
    UpdateFile(String tag, int size, String hash, String assetId) {
        if (assetId == null || !assetId.matches("([1-9][0-9]{0,15})?"))
            throw new IllegalArgumentException();
        this.assetId = assetId;
        if (tag == null || !tag.matches("v[0-9]{1,5}([.][0-9]{1,5}){1,2}(-preview[.][1-9][0-9]{0,5})?")
                || size <= 0 || size > MAX_SIZE || hash == null || !hash.matches("sha256:[a-f0-9]{64}"))
            throw new IllegalArgumentException();
        this.tag = tag;
        this.size = size;
        for (int i = 0; i < digest.length; i++)
            digest[i] = (byte) Integer.parseInt(hash.substring(7 + i * 2, 9 + i * 2), 16);
    }

    URL url() throws IOException {
        return new URL("https://github.com/lan0980/Fangyu/releases/download/" + tag
                + "/Fangyu-" + tag.substring(1) + ".apk");
    }

    static URL redirect(String location) throws IOException {
        if (location == null) throw new IOException();
        URL next = new URL(location);
        if (!"https".equals(next.getProtocol()) || next.getUserInfo() != null
                || (next.getPort() != -1 && next.getPort() != 443)
                || !("release-assets.githubusercontent.com".equals(next.getHost())
                || "objects.githubusercontent.com".equals(next.getHost())))
            throw new IOException("Unexpected release host");
        return next;
    }

    void cancel() {
        cancelled = true;
        HttpsURLConnection c = connection;
        if (c != null) c.disconnect();
    }

    private void active() throws InterruptedIOException {
        if (cancelled || Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
    }

    void download(File target, Progress progress) throws IOException {
        try {
            transfer(url(), target, progress);
        } catch (IOException unavailable) {
            active();
            if (assetId.isEmpty()) throw unavailable;
            progress.bytes(0);
            transfer(apiUrl(), target, progress);
        }
    }

    URL apiUrl() throws IOException {
        if (assetId.isEmpty()) throw new IOException("Missing asset id");
        return new URL("https://api.github.com/repos/lan0980/Fangyu/releases/assets/" + assetId);
    }

    void transfer(URL link, File target, Progress progress) throws IOException {
        for (int hop = 0; hop <= 3; hop++) {
            active();
            HttpsURLConnection c = (HttpsURLConnection) link.openConnection();
            connection = c;
            try {
                active();
                c.setInstanceFollowRedirects(false);
                c.setUseCaches(false);
                c.setRequestProperty("User-Agent", "Fangyu-Android");
                c.setRequestProperty("Accept-Encoding", "identity");
                c.setRequestProperty("Accept", "application/octet-stream");
                c.setConnectTimeout(10000);
                c.setReadTimeout(20000);
                int status = c.getResponseCode();
                if (status == 301 || status == 302 || status == 303 || status == 307 || status == 308) {
                    link = redirect(c.getHeaderField("Location"));
                    continue;
                }
                if (status != 200) throw new IOException("HTTP " + status);
                long length = c.getContentLengthLong();
                if (length >= 0 && length != size) throw new IOException("Unexpected response length");
                try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(target)) {
                    copyVerified(in, out, progress);
                }
                return;
            } finally {
                connection = null;
                c.disconnect();
            }
        }
        throw new IOException("Too many redirects");
    }

    void copyVerified(InputStream in, OutputStream out, Progress progress) throws IOException {
        MessageDigest sha;
        try { sha = MessageDigest.getInstance("SHA-256"); }
        catch (NoSuchAlgorithmException e) { throw new AssertionError(e); }
        byte[] buffer = new byte[32768];
        int total = 0, percent = -1;
        for (;;) {
            active();
            int n = in.read(buffer);
            if (n < 0) break;
            if (total + n > size) throw new SecurityException();
            sha.update(buffer, 0, n);
            out.write(buffer, 0, n);
            total += n;
            int current = (int) (100L * total / size);
            if (current != percent) {
                percent = current;
                progress.bytes(total);
            }
        }
        if (total != size || !MessageDigest.isEqual(digest, sha.digest())) throw new SecurityException();
    }
}
