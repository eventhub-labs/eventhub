package com.eventhub.eventapp.user.service;

import com.eventhub.eventapp.user.exception.AvatarNotFoundException;
import com.eventhub.eventapp.user.exception.ImageUploadException;
import com.eventhub.eventapp.common.exception.ErrorCode;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.ByteArrayInputStream;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.util.UUID;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
public class UserFileService {
    public static final int MAX_IMAGE_BYTES = 5 * 1024 * 1024;
    private static final long MAX_IMAGE_PIXELS = 25_000_000;

    private static final Pattern UPLOADED_FILE = Pattern.compile(
            "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}(\\.[^/\\\\]*)?");
    private final Path root;

    public UserFileService() {
        this(Paths.get("storage"));
    }

    UserFileService(Path root) {
        this.root = root.toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.root);
        } catch (IOException e) {
            throw new RuntimeException("Could not create storage directory", e);
        }
    }

    public String saveFile(MultipartFile file) {
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw tooLarge();
        }
        byte[] contents;
        try (InputStream input = file.getInputStream()) {
            contents = input.readNBytes(MAX_IMAGE_BYTES + 1);
        } catch (IOException ex) {
            throw new ImageUploadException(ErrorCode.INVALID_IMAGE, "Could not read the uploaded image");
        }
        if (contents.length > MAX_IMAGE_BYTES) {
            throw tooLarge();
        }
        String extension = validateImage(contents);
        String fileName = UUID.randomUUID() + "." + extension;
        Path target = resolveFile(fileName);
        boolean created = false;
        try (var output = Files.newOutputStream(target, StandardOpenOption.CREATE_NEW)) {
            created = true;
            output.write(contents);
        } catch (IOException e) {
            if (created) {
                try {
                    Files.deleteIfExists(target);
                } catch (IOException cleanupError) {
                    e.addSuppressed(cleanupError);
                }
            }
            throw new RuntimeException("Could not save file", e);
        }
        return fileName;
    }

    private String validateImage(byte[] contents) {
        if (contents.length == 0) {
            throw new ImageUploadException(ErrorCode.INVALID_IMAGE, "The uploaded image is empty");
        }
        try (var input = new MemoryCacheImageInputStream(new ByteArrayInputStream(contents))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw new ImageUploadException(ErrorCode.UNSUPPORTED_IMAGE_TYPE, "Only JPEG and PNG images are supported");
            }
            ImageReader reader = readers.next();
            try {
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                String extension = switch (format) {
                    case "png" -> "png";
                    case "jpeg", "jpg" -> "jpg";
                    default -> throw new ImageUploadException(ErrorCode.UNSUPPORTED_IMAGE_TYPE,
                            "Only JPEG and PNG images are supported");
                };
                reader.setInput(input, true, true);
                long pixels = (long) reader.getWidth(0) * reader.getHeight(0);
                if (pixels <= 0 || pixels > MAX_IMAGE_PIXELS) {
                    throw new ImageUploadException(ErrorCode.INVALID_IMAGE, "The image exceeds 25 million pixels");
                }
                var decoded = reader.read(0);
                if (decoded == null) {
                    throw new ImageUploadException(ErrorCode.INVALID_IMAGE, "The uploaded image is corrupted");
                }
                decoded.flush();
                return extension;
            } finally {
                reader.dispose();
            }
        } catch (IOException | IllegalArgumentException ex) {
            throw new ImageUploadException(ErrorCode.INVALID_IMAGE, "The uploaded image is corrupted");
        }
    }

    private ImageUploadException tooLarge() {
        return new ImageUploadException(ErrorCode.PAYLOAD_TOO_LARGE, "Profile images must not exceed 5 MiB (5242880 bytes)");
    }

    public void deleteFile(String fileName) {
        // Legacy profile URLs and shared/default assets are not owned uploads.
        if (fileName == null || !UPLOADED_FILE.matcher(fileName).matches()) {
            return;
        }
        try {
            Files.deleteIfExists(resolveFile(fileName));
        } catch (IOException e) {
            throw new RuntimeException("Could not delete profile image", e);
        }
    }

    private Path resolveFile(String fileName) {
        Path path = root.resolve(fileName).normalize();
        if (!root.equals(path.getParent())) {
            throw new IllegalArgumentException("Invalid profile image path");
        }
        return path;
    }

    public Resource getFile(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            throw new AvatarNotFoundException();
        }
        try {
            Path filePath = resolveFile(fileName);

            Resource resource = new UrlResource(filePath.toUri());

            if (!Files.isRegularFile(filePath) || !resource.isReadable()) {
                throw new AvatarNotFoundException();
            }

            return resource;
        } catch (MalformedURLException e) {
            throw new RuntimeException("Could not read file", e);
        }
    }
}
