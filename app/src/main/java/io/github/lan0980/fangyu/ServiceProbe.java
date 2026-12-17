package io.github.lan0980.fangyu;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.SocketTimeoutException;
import java.net.URI;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.security.cert.X509Certificate;
import java.util.concurrent.TimeUnit;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLException;

/** Reads exactly the configured HTTPS endpoint, without following redirects. */
final class ServiceProbe {
    int code;
    long ms, expires;
    String error = "", body = "";

    static boolean valid(URI uri) {
        return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
                && uri.getRawUserInfo() == null && uri.getRawQuery() == null
                && uri.getRawFragment() == null && uri.getPort() != 0 && uri.getPort() <= 65535
                && uri.toString().length() <= 500;
    }

    private static long elapsed(long start) {
        return TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start);
    }

    static ServiceProbe run(String address, boolean cloud) {
        ServiceProbe result = new ServiceProbe();
        HttpsURLConnection connection = null;
        long start = System.nanoTime();
        try {
            URI uri = URI.create(address);
            if (!valid(uri)) throw new IllegalArgumentException();
            connection = (HttpsURLConnection) uri.toURL().openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setUseCaches(false);
            connection.setConnectTimeout(6000);
            connection.setReadTimeout(6000);
            connection.setRequestProperty("Accept", "application/json, text/plain, */*");
            connection.setRequestProperty("User-Agent", "Fangyu/3.2 ServiceMonitor");
            result.code = connection.getResponseCode();
            result.ms = elapsed(start);
            X509Certificate cert = (X509Certificate) connection.getServerCertificates()[0];
            result.expires = cert.getNotAfter().getTime();
            if (result.code < 200 || result.code >= 300) return result;
            int limit = cloud ? 1024 * 1024 : 64 * 1024;
            try (InputStream stream = connection.getInputStream()) {
                ByteArrayOutputStream data = new ByteArrayOutputStream();
                byte[] chunk = new byte[8192];
                int size;
                while ((size = stream.read(chunk)) != -1) {
                    if (elapsed(start) > 12000) throw new SocketTimeoutException();
                    if (data.size() + size > limit) {
                        result.error = "limit";
                        return result;
                    }
                    data.write(chunk, 0, size);
                }
                result.body = new String(data.toByteArray(), StandardCharsets.UTF_8);
            }
        } catch (IllegalArgumentException e) {
            result.error = "address";
        } catch (UnknownHostException e) {
            result.error = "dns";
        } catch (SocketTimeoutException e) {
            result.error = "timeout";
        } catch (SSLException e) {
            result.error = "tls";
        } catch (IOException | RuntimeException e) {
            result.error = "network";
        } finally {
            if (connection != null) connection.disconnect();
        }
        return result;
    }
}
