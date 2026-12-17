package io.github.lan0980.fangyu;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.zip.*;

/** A portable module contains exactly one UTF-8 JSON document. Never extract user paths. */
public final class ModuleFile {
    static final int LIMIT = 256 * 1024;

    private static byte[] read(InputStream in, int limit) throws IOException {
        if (in == null) throw new IOException();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int n;
        while ((n = in.read(buf)) != -1) {
            if (out.size() + n > limit) throw new IOException("Size limit");
            out.write(buf, 0, n);
        }
        return out.toByteArray();
    }

    public static String decode(InputStream input) throws IOException {
        byte[] bytes = read(input, LIMIT + 4096);
        if (bytes.length >= 2 && bytes[0] == 'P' && bytes[1] == 'K') {
            try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(bytes))) {
                ZipEntry entry = zip.getNextEntry();
                if (entry == null || !"module.json".equals(entry.getName())) throw new IOException("Expected module.json");
                bytes = read(zip, LIMIT);
                if (zip.getNextEntry() != null) throw new IOException("Extra entries");
            }
        }
        if (bytes.length > LIMIT) throw new IOException("Size limit");
        return StandardCharsets.UTF_8.newDecoder().decode(java.nio.ByteBuffer.wrap(bytes))
            .toString().replaceFirst("^\uFEFF", "");
    }

    public static void encode(OutputStream out, String json, boolean archive) throws IOException {
        byte[] data = json.getBytes(StandardCharsets.UTF_8);
        if (data.length > LIMIT) throw new IOException("Size limit");
        if (!archive) { out.write(data); return; }
        try (ZipOutputStream zip = new ZipOutputStream(out)) {
            zip.putNextEntry(new ZipEntry("module.json"));
            zip.write(data);
            zip.closeEntry();
        }
    }
}
