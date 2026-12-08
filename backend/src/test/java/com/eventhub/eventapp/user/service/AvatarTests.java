package com.eventhub.eventapp.user.service;

import com.eventhub.eventapp.auth.service.SessionService;
import com.eventhub.eventapp.user.domain.Role;
import com.eventhub.eventapp.user.domain.User;
import com.eventhub.eventapp.user.dto.ModifyProfileRequestDTO;
import com.eventhub.eventapp.user.dto.DeleteAccountRequestDTO;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.eventhub.eventapp.user.exception.UserNotFoundException;
import com.eventhub.eventapp.user.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.io.IOException;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import jakarta.servlet.MultipartConfigElement;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Import(AvatarTests.StorageConfiguration.class)
class AvatarTests {
    @TempDir
    static Path storage;

    @TestConfiguration
    static class StorageConfiguration {
        @Bean
        @Primary
        UserFileService temporaryStorage() {
            return new UserFileService(storage);
        }
    }

    @Autowired
    private UserService userService;
    @Autowired
    private UserFileService files;
    @Autowired
    private UserRepository users;
    @Autowired
    private PlatformTransactionManager transactionManager;
    @Autowired
    private MockMvc mvc;
    @Autowired
    private SessionService sessionService;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private ObjectMapper mapper;
    @Autowired
    private MultipartConfigElement multipartConfig;

    private final Set<UUID> createdUsers = new HashSet<>();

    @AfterEach
    void cleanUp() throws IOException {
        createdUsers.forEach(users::deleteById);
        try (var paths = Files.list(storage)) {
            for (Path path : paths.toList()) {
                Files.deleteIfExists(path);
            }
        }
    }

    @Test
    void uploadingANewAvatarDeletesTheOldFileAfterCommit() throws IOException {
        UUID userId = createUser();
        userService.modifyUserImg(userId, image("old"));
        String oldFile = avatar(userId);
        userService.modifyUserImg(userId, image("new"));
        String newFile = avatar(userId);
        assertNotEquals(oldFile, newFile);
        assertFalse(Files.exists(storage.resolve(oldFile)));
        assertArrayEquals(image("new").getBytes(), Files.readAllBytes(storage.resolve(newFile)));
        assertEquals(1, fileCount());
    }

    @Test
    void deletingAccountCleansAvatarOnlyAfterSuccessfulCommit() throws IOException {
        UUID userId = createUser();
        User user = users.findById(userId).orElseThrow();
        user.setPassword(passwordEncoder.encode("delete-password"));
        users.saveAndFlush(user);
        userService.modifyUserImg(userId, image("avatar"));
        String oldFile = avatar(userId);
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            userService.deleteProfile(userId, new DeleteAccountRequestDTO("delete-password"));
            assertTrue(Files.exists(storage.resolve(oldFile)));
            status.setRollbackOnly();
        });
        assertTrue(users.existsById(userId));
        assertEquals(oldFile, avatar(userId));
        assertTrue(Files.exists(storage.resolve(oldFile)));
        userService.deleteProfile(userId, new DeleteAccountRequestDTO("delete-password"));
        createdUsers.remove(userId);
        assertFalse(users.existsById(userId));
        assertFalse(Files.exists(storage.resolve(oldFile)));
    }

    @Test
    void uploadEndpointReplacesTheFileAndServesTheNewImage() throws Exception {
        UUID userId = createUser();
        String authorization = "Bearer " + sessionService.openSession(userId, "Avatar test").accessToken();
        mvc.perform(multipart(HttpMethod.PATCH, "/users/me/img").file(image("first"))
                        .header("Authorization", authorization))
                .andExpect(status().isNoContent());
        String previous = avatar(userId);
        mvc.perform(multipart(HttpMethod.PATCH, "/users/me/img").file(image("second"))
                        .header("Authorization", authorization))
                .andExpect(status().isNoContent());
        mvc.perform(get("/users/me/img").header("Authorization", authorization))
                .andExpect(status().isOk())
                .andExpect(content().bytes(image("second").getBytes()));
        assertFalse(Files.exists(storage.resolve(previous)));
        assertEquals(1, fileCount());
    }

    @Test
    void profileLinkReplacementCleansUpAndKeepingTheSameLinkPreservesTheFile() throws IOException {
        UUID userId = createUser();
        userService.modifyUserImg(userId, image("old"));
        String oldFile = avatar(userId);
        userService.modifyProfileInfo(userId, profileImage(oldFile));
        assertTrue(Files.exists(storage.resolve(oldFile)));

        String replacement = files.saveFile(image("replacement"));
        userService.modifyProfileInfo(userId, profileImage(replacement));
        assertFalse(Files.exists(storage.resolve(oldFile)));
        assertArrayEquals(image("replacement").getBytes(), Files.readAllBytes(storage.resolve(replacement)));
        assertEquals(replacement, avatar(userId));
        assertEquals(1, fileCount());
    }

    @Test
    void deleteEndpointClearsOnlyCurrentUsersAvatarAndIsIdempotent() throws Exception {
        UUID userId = createUser(), otherId = createUser();
        userService.modifyUserImg(userId, image("mine"));
        userService.modifyUserImg(otherId, image("other"));
        String oldFile = avatar(userId), otherFile = avatar(otherId);
        String authorization = "Bearer " + sessionService.openSession(userId, "Avatar removal test").accessToken();
        mvc.perform(delete("/users/me/img")).andExpect(status().isUnauthorized());
        assertTrue(Files.exists(storage.resolve(oldFile)));
        mvc.perform(delete("/users/me/img").header("Authorization", authorization))
                .andExpect(status().isNoContent()).andExpect(content().string(""));
        assertNull(avatar(userId));
        assertFalse(Files.exists(storage.resolve(oldFile)));
        assertEquals(otherFile, avatar(otherId));
        assertTrue(Files.exists(storage.resolve(otherFile)));
        mvc.perform(get("/users/me").header("Authorization", authorization))
                .andExpect(status().isOk()).andExpect(jsonPath("$.imgUrl").isEmpty());
        mvc.perform(get("/users/me/img").header("Authorization", authorization))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("AVATAR_NOT_FOUND"));
        mvc.perform(delete("/users/me/img").header("Authorization", authorization)).andExpect(status().isNoContent());
    }

    @Test
    void missingAvatarReturns404AndDeletionStillClearsItsReference() throws Exception {
        UUID userId = createUser();
        String authorization = "Bearer " + sessionService.openSession(userId, "Missing avatar test").accessToken();
        mvc.perform(get("/users/me/img").header("Authorization", authorization))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("AVATAR_NOT_FOUND"));
        userService.modifyProfileInfo(userId, profileImage(UUID.randomUUID() + ".png"));
        mvc.perform(get("/users/me/img").header("Authorization", authorization))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("AVATAR_NOT_FOUND"));
        mvc.perform(delete("/users/me/img").header("Authorization", authorization)).andExpect(status().isNoContent());
        assertNull(avatar(userId));
    }

    @Test
    void avatarRemovalPreservesFileOnRollbackAndWhileAnotherUserReferencesIt() throws IOException {
        UUID first = createUser(), second = createUser();
        userService.modifyUserImg(first, image("shared"));
        String shared = avatar(first);
        userService.modifyProfileInfo(second, profileImage(shared));
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            userService.deleteUserImg(first);
            assertTrue(Files.exists(storage.resolve(shared)));
            status.setRollbackOnly();
        });
        assertEquals(shared, avatar(first));
        assertTrue(Files.exists(storage.resolve(shared)));
        userService.deleteUserImg(first);
        assertNull(avatar(first));
        assertTrue(Files.exists(storage.resolve(shared)));
        userService.deleteUserImg(second);
        assertFalse(Files.exists(storage.resolve(shared)));
    }

    @Test
    void swaggerDocumentsAvatarRemovalAndMissingAvatarError() throws Exception {
        var result = mvc.perform(get("/v3/api-docs")).andExpect(status().isOk()).andReturn();
        var spec = mapper.readTree(result.getResponse().getContentAsString());
        assertTrue(spec.at("/paths/~1users~1me~1img/delete/responses/204").isObject());
        assertTrue(spec.at("/paths/~1users~1me~1img/delete/requestBody").isMissingNode());
        assertTrue(spec.at("/paths/~1users~1me~1img/delete/security/0/bearerAuth").isArray());
        assertTrue(spec.at("/paths/~1users~1me~1img/get/responses/404/content/application~1json/examples/AVATAR_NOT_FOUND").isObject());
        assertTrue(spec.at("/info/description").asText().contains("AVATAR_NOT_FOUND"));
        assertTrue(spec.at("/paths/~1users~1me~1img/patch/responses/415/content/application~1json/examples/UNSUPPORTED_IMAGE_TYPE").isObject());
        assertTrue(spec.at("/paths/~1users~1me~1img/patch/responses/400/content/application~1json/examples/INVALID_IMAGE").isObject());
        assertTrue(spec.at("/paths/~1users~1me~1img/patch/responses/413/content/application~1json/examples/PAYLOAD_TOO_LARGE").isObject());
        assertTrue(spec.at("/paths/~1users~1me~1img/patch/description").asText().contains("5 MiB"));
    }

    @Test
    void rolledBackUploadPreservesTheOldFileAndRemovesTheNewFile() throws IOException {
        UUID userId = createUser();
        userService.modifyUserImg(userId, image("old"));
        String oldFile = avatar(userId);
        AtomicReference<String> newFile = new AtomicReference<>();
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            userService.modifyUserImg(userId, image("rollback"));
            newFile.set(avatar(userId));
            assertTrue(Files.exists(storage.resolve(oldFile)));
            status.setRollbackOnly();
        });
        assertEquals(oldFile, avatar(userId));
        assertTrue(Files.exists(storage.resolve(oldFile)));
        assertFalse(Files.exists(storage.resolve(newFile.get())));
        assertEquals(1, fileCount());
    }

    @Test
    void databaseCommitFailureAlsoRemovesTheUploadedFile() throws IOException {
        UUID userId = createUser();
        UUID duplicateId = createUser();
        String duplicateUsername = users.findById(duplicateId).orElseThrow().getUsername();
        userService.modifyUserImg(userId, image("old"));
        String oldFile = avatar(userId);
        AtomicReference<String> newFile = new AtomicReference<>();
        assertThrows(RuntimeException.class, () ->
                new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
                    userService.modifyUserImg(userId, image("not committed"));
                    User user = users.findById(userId).orElseThrow();
                    newFile.set(user.getUserImg());
                    user.setUsername(duplicateUsername);
                }));
        assertEquals(oldFile, avatar(userId));
        assertTrue(Files.exists(storage.resolve(oldFile)));
        assertFalse(Files.exists(storage.resolve(newFile.get())));
        assertEquals(1, fileCount());
    }

    @Test
    void concurrentUploadsLeaveOnlyTheCommittedCurrentAvatar() throws Exception {
        UUID userId = createUser();
        userService.modifyUserImg(userId, image("original"));
        CyclicBarrier barrier = new CyclicBarrier(2);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var one = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                userService.modifyUserImg(userId, image("one"));
                return null;
            });
            var two = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                userService.modifyUserImg(userId, image("two"));
                return null;
            });
            one.get(15, TimeUnit.SECONDS);
            two.get(15, TimeUnit.SECONDS);
        }
        assertTrue(Files.exists(storage.resolve(avatar(userId))));
        assertEquals(1, fileCount());
    }

    @Test
    void aSharedUploadIsDeletedOnlyAfterItsLastReferenceIsReplaced() throws IOException {
        UUID first = createUser();
        UUID second = createUser();
        userService.modifyUserImg(first, image("shared"));
        String shared = avatar(first);
        userService.modifyProfileInfo(second, profileImage(shared));
        userService.modifyUserImg(first, image("first"));
        assertTrue(Files.exists(storage.resolve(shared)));
        userService.modifyUserImg(second, image("second"));
        assertFalse(Files.exists(storage.resolve(shared)));
        assertEquals(2, fileCount());
    }

    @Test
    void missingOldFilesAndLegacyLinksDoNotPreventReplacement() throws IOException {
        UUID userId = createUser();
        userService.modifyProfileInfo(userId, profileImage(UUID.randomUUID() + ".png"));
        userService.modifyUserImg(userId, image("new"));
        assertTrue(Files.exists(storage.resolve(avatar(userId))));
        userService.modifyProfileInfo(userId, profileImage("https://example.test/avatar.png"));
        assertEquals(0, fileCount());
        userService.modifyUserImg(userId, image("another"));
        assertEquals(1, fileCount());
    }

    @Test
    void defaultAssetsAndPathsOutsideStorageArePreserved() throws IOException {
        Files.writeString(storage.resolve("default.png"), "default");
        files.deleteFile("default.png");
        files.deleteFile("../outside.png");
        files.deleteFile("https://example.test/avatar.png");
        assertEquals("default", Files.readString(storage.resolve("default.png")));
        assertThrows(IllegalArgumentException.class, () -> files.getFile("../outside.png"));
        assertThrows(UserNotFoundException.class, () -> userService.modifyUserImg(UUID.randomUUID(), image("missing")));
        assertEquals(1, fileCount());
    }

    @Test
    void invalidUploadsNeverReplaceTheCurrentAvatar() throws Exception {
        UUID userId = createUser();
        userService.modifyUserImg(userId, image("existing"));
        String oldFile = avatar(userId);
        String auth = "Bearer " + sessionService.openSession(userId, "Invalid image test").accessToken();
        for (byte[] contents : new byte[][] {
                "<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>".getBytes(java.nio.charset.StandardCharsets.UTF_8),
                "not an image".getBytes(java.nio.charset.StandardCharsets.UTF_8)}) {
            mvc.perform(multipart(HttpMethod.PATCH, "/users/me/img").header("Authorization", auth)
                            .file(new MockMultipartFile("file", "fake.png", "image/png", contents)))
                    .andExpect(status().isUnsupportedMediaType()).andExpect(jsonPath("$.code").value("UNSUPPORTED_IMAGE_TYPE"));
        }
        for (byte[] contents : new byte[][] {new byte[0], java.util.Arrays.copyOf(image("truncated").getBytes(), 24)}) {
            mvc.perform(multipart(HttpMethod.PATCH, "/users/me/img").header("Authorization", auth)
                            .file(new MockMultipartFile("file", "broken.png", "image/png", contents)))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_IMAGE"));
        }
        assertEquals(oldFile, avatar(userId));
        assertTrue(Files.exists(storage.resolve(oldFile)));
        assertEquals(1, fileCount());
    }

    @Test
    void imageByteLimitIsExplicitAndChecksActualStreamLength() throws Exception {
        assertEquals(5L * 1024 * 1024, multipartConfig.getMaxFileSize());
        assertEquals(6L * 1024 * 1024, multipartConfig.getMaxRequestSize());
        UUID userId = createUser();
        String auth = "Bearer " + sessionService.openSession(userId, "Image size test").accessToken();
        byte[] oversized = new byte[UserFileService.MAX_IMAGE_BYTES + 1];
        mvc.perform(multipart(HttpMethod.PATCH, "/users/me/img").header("Authorization", auth)
                        .file(new MockMultipartFile("file", "large.png", "image/png", oversized)))
                .andExpect(status().isPayloadTooLarge()).andExpect(jsonPath("$.code").value("PAYLOAD_TOO_LARGE"));
        MockMultipartFile falseSize = new MockMultipartFile("file", "large.png", "image/png", oversized) {
            @Override public long getSize() { return 1; }
        };
        var exception = assertThrows(com.eventhub.eventapp.user.exception.ImageUploadException.class,
                () -> files.saveFile(falseSize));
        assertEquals(com.eventhub.eventapp.common.exception.ErrorCode.PAYLOAD_TOO_LARGE, exception.getCode());
        assertNull(avatar(userId));
        assertEquals(0, fileCount());
        byte[] atLimit = java.util.Arrays.copyOf(image("at limit").getBytes(), UserFileService.MAX_IMAGE_BYTES);
        String saved = files.saveFile(new MockMultipartFile("file", "limit.png", "image/png", atLimit));
        assertEquals(UserFileService.MAX_IMAGE_BYTES, Files.size(storage.resolve(saved)));
    }

    @Test
    void jpegIsAcceptedAndStoredWithExtensionDerivedFromContents() throws Exception {
        BufferedImage jpeg = new BufferedImage(1, 1, BufferedImage.TYPE_INT_RGB);
        var bytes = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(jpeg, "jpeg", bytes));
        jpeg.flush();
        UUID userId = createUser();
        String auth = "Bearer " + sessionService.openSession(userId, "JPEG test").accessToken();
        mvc.perform(multipart(HttpMethod.PATCH, "/users/me/img").header("Authorization", auth)
                        .file(new MockMultipartFile("file", "misleading.html", "text/html", bytes.toByteArray())))
                .andExpect(status().isNoContent());
        assertTrue(avatar(userId).endsWith(".jpg"));
        mvc.perform(get("/users/me/img").header("Authorization", auth)).andExpect(status().isOk())
                .andExpect(content().contentType("image/jpeg")).andExpect(content().bytes(bytes.toByteArray()));
    }

    @Test
    void oversizedImageDimensionsAreRejectedBeforeDecodingPixels() throws Exception {
        byte[] contents = image("large dimensions").getBytes();
        var buffer = java.nio.ByteBuffer.wrap(contents);
        buffer.putInt(16, 5001);
        buffer.putInt(20, 5000);
        var checksum = new java.util.zip.CRC32();
        checksum.update(contents, 12, 17);
        buffer.putInt(29, (int) checksum.getValue());
        var exception = assertThrows(com.eventhub.eventapp.user.exception.ImageUploadException.class,
                () -> files.saveFile(new MockMultipartFile("file", "huge.png", "image/png", contents)));
        assertEquals(com.eventhub.eventapp.common.exception.ErrorCode.INVALID_IMAGE, exception.getCode());
        assertEquals(0, fileCount());
    }

    @Test
    void failedUploadReadClosesItsStreamAndLeavesNoFiles() throws IOException {
        AtomicBoolean closed = new AtomicBoolean();
        MockMultipartFile broken = new MockMultipartFile("file", "broken.png", "image/png", new byte[0]) {
            @Override
            public InputStream getInputStream() {
                return new InputStream() {
                    private int bytes;

                    @Override
                    public int read() throws IOException {
                        if (bytes++ < 10) {
                            return 1;
                        }
                        throw new IOException("Simulated upload read failure");
                    }

                    @Override
                    public void close() {
                        closed.set(true);
                    }
                };
            }
        };
        assertThrows(RuntimeException.class, () -> files.saveFile(broken));
        assertTrue(closed.get());
        assertEquals(0, fileCount());
    }

    private UUID createUser() {
        String name = UUID.randomUUID().toString();
        User user = new User(name + "@example.test", name, null, null, null);
        user.setRole(Role.USER);
        user.setPassword("unused");
        UUID id = users.saveAndFlush(user).getId();
        createdUsers.add(id);
        return id;
    }

    private String avatar(UUID userId) {
        return users.findById(userId).orElseThrow().getUserImg();
    }

    private MockMultipartFile image(String content) {
        BufferedImage image = new BufferedImage(1, 1, BufferedImage.TYPE_INT_RGB);
        image.setRGB(0, 0, content.hashCode());
        var output = new ByteArrayOutputStream();
        try {
            assertTrue(ImageIO.write(image, "png", output));
        } catch (IOException ex) {
            throw new java.io.UncheckedIOException(ex);
        }
        image.flush();
        return new MockMultipartFile("file", "avatar.png", "image/png", output.toByteArray());
    }

    private ModifyProfileRequestDTO profileImage(String file) {
        return new ModifyProfileRequestDTO(null, null, null, null, null, file, null);
    }

    private long fileCount() throws IOException {
        try (var paths = Files.list(storage)) {
            return paths.count();
        }
    }
}
