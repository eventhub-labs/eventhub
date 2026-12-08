package com.eventhub.eventapp.user.service;

import com.eventhub.eventapp.user.exception.AvatarNotFoundException;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class UserFileService {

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
        String originalName = file.getOriginalFilename();

        String extension = "";
        if (originalName != null && originalName.contains(".")) {
            extension = originalName.substring(originalName.lastIndexOf("."));
        }

        String fileName = UUID.randomUUID() + extension;
        Path target = resolveFile(fileName);
        boolean created = false;
        try (InputStream input = file.getInputStream();
             OutputStream output = Files.newOutputStream(target, StandardOpenOption.CREATE_NEW)) {
            created = true;
            input.transferTo(output);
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
