import io.github.lan0980.fangyu.ModuleFile;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.zip.*;

public final class ModuleFileTest {
    static String decode(byte[] bytes) throws IOException {
        return ModuleFile.decode(new ByteArrayInputStream(bytes));
    }
    static void reject(byte[] bytes) throws IOException {
        try { decode(bytes); throw new AssertionError("Unexpectedly accepted input"); }
        catch (IOException expected) { }
    }
    static byte[] archive(int size, String... paths) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(out)) {
            for (String path : paths) {
                zip.putNextEntry(new ZipEntry(path));
                zip.write(new byte[size]);
                zip.closeEntry();
            }
        }
        return out.toByteArray();
    }
    public static void main(String[] args) throws IOException {
        String timer = Files.readString(Path.of("examples/timer.json"), StandardCharsets.UTF_8);
        for (boolean zipped : new boolean[]{false,true}) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            ModuleFile.encode(out, timer, zipped);
            if (!decode(out.toByteArray()).equals(timer)) throw new AssertionError();
        }
        if (!timer.equals(decode(Files.readAllBytes(Path.of("examples/timer.zip"))))) throw new AssertionError();
        reject(new byte[266241]);
        reject(new byte[262145]);
        reject(new byte[]{(byte) 0xff});
        reject(archive(1, "../module.json"));
        reject(archive(1, "module.json", "extra.json"));
        reject(archive(0));
        reject(archive(262145, "module.json"));
        if (decode(archive(262144,"module.json")).length()!=262144) throw new AssertionError();
        System.out.println("PASS Android module file round trips, example ZIP, limits and invalid files");
    }
}
