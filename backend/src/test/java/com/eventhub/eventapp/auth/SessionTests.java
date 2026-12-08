package com.eventhub.eventapp.auth;

import com.eventhub.eventapp.auth.exception.InvalidRefreshTokenException;
import com.eventhub.eventapp.auth.exception.RefreshTokenAlreadyUsedException;
import com.eventhub.eventapp.auth.repository.SessionRepository;
import com.eventhub.eventapp.auth.service.SessionService;
import com.eventhub.eventapp.auth.service.model.SessionTokens;
import com.eventhub.eventapp.user.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class SessionTests {
    @Autowired
    private MockMvc mvc;
    @Autowired
    private ObjectMapper mapper;
    @Autowired
    private SessionRepository sessions;
    @Autowired
    private SessionService sessionService;
    @Autowired
    private UserRepository users;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    @Qualifier("accessJwtDecoder")
    private JwtDecoder decoder;
    @Autowired
    @Qualifier("accessJwtEncoder")
    private JwtEncoder accessEncoder;
    @Autowired
    @Qualifier("refreshJwtEncoder")
    private JwtEncoder refreshEncoder;

    private final Set<UUID> createdUsers = new HashSet<>();

    @AfterEach
    void cleanUp() {
        createdUsers.forEach(users::deleteById);
    }

    @Test
    void registrationAndLoginCreateSeparateSessionsAndOnlyHashesAreStored() throws Exception {
        Device first = register("Browser one");
        Device second = login(first, "Browser two");
        var result = mvc.perform(get("/auth/sessions").header(HttpHeaders.AUTHORIZATION, bearer(first)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].refreshTokenHash").doesNotExist())
                .andExpect(jsonPath("$[0].refreshToken").doesNotExist()).andReturn();
        int currentSessions = 0;
        for (var session : mapper.readTree(result.getResponse().getContentAsString())) {
            if (session.get("current").asBoolean()) {
                currentSessions++;
                assertEquals(first.sessionId().toString(), session.get("id").asText());
                assertEquals("Browser one", session.get("userAgent").asText());
            } else {
                assertEquals(second.sessionId().toString(), session.get("id").asText());
                assertEquals("Browser two", session.get("userAgent").asText());
            }
        }
        assertEquals(1, currentSessions);
        var stored = sessions.findById(first.sessionId()).orElseThrow();
        assertEquals(64, stored.getRefreshTokenHash().length());
        assertNotEquals(first.refresh(), stored.getRefreshTokenHash());
        assertNotEquals(first.refresh(), second.refresh());
    }

    @Test
    void refreshRotatesCookieWithoutCreatingAnotherSessionOrExtendingItsLifetime() throws Exception {
        Device first = register("Browser");
        Instant expires = sessions.findById(first.sessionId()).orElseThrow().getExpiresAt();
        var result = mvc.perform(post("/auth/refresh").cookie(refreshCookieFor(first.refresh())))
                .andExpect(status().isOk())
                .andExpect(cookie().httpOnly("refreshToken", true))
                .andExpect(cookie().path("refreshToken", "/auth/refresh"))
                .andReturn();
        String replacement = refreshCookie(result);
        assertNotEquals(first.refresh(), replacement);
        assertEquals(1, sessions.findById(first.sessionId()).orElseThrow().getRefreshGeneration());
        assertEquals(expires, sessions.findById(first.sessionId()).orElseThrow().getExpiresAt());
        mvc.perform(get("/users/me").header(HttpHeaders.AUTHORIZATION,
                        "Bearer " + mapper.readTree(result.getResponse().getContentAsString()).get("accessToken").asText()))
                .andExpect(status().isOk());
        mvc.perform(get("/users/me").header(HttpHeaders.AUTHORIZATION, bearer(first)))
                .andExpect(status().isOk());
        mvc.perform(post("/auth/refresh").cookie(refreshCookieFor(replacement))).andExpect(status().isOk());
        assertEquals(1, sessionService.listSessions(first.userId(), first.sessionId()).size());
    }

    @Test
    void logoutRevokesOnlyTheCurrentDeviceAndClearsTheOriginalCookiePath() throws Exception {
        Device first = register("First");
        Device second = login(first, "Second");
        mvc.perform(post("/auth/logout").header(HttpHeaders.AUTHORIZATION, bearer(first)))
                .andExpect(status().isNoContent())
                .andExpect(cookie().maxAge("refreshToken", 0))
                .andExpect(cookie().path("refreshToken", "/auth/refresh"));
        assertRejected(first);
        mvc.perform(get("/users/me").header(HttpHeaders.AUTHORIZATION, bearer(second)))
                .andExpect(status().isOk());
        mvc.perform(post("/auth/refresh").cookie(refreshCookieFor(second.refresh())))
                .andExpect(status().isOk());
    }

    @Test
    void anotherDeviceCanBeRevokedAndAnotherUsersSessionIsHidden() throws Exception {
        Device first = register("First");
        Device second = login(first, "Second");
        Device stranger = register("Stranger");
        mvc.perform(delete("/auth/sessions/" + stranger.sessionId())
                        .header(HttpHeaders.AUTHORIZATION, bearer(first)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("SESSION_NOT_FOUND"));
        mvc.perform(delete("/auth/sessions/" + second.sessionId())
                        .header(HttpHeaders.AUTHORIZATION, bearer(first)))
                .andExpect(status().isNoContent())
                .andExpect(header().doesNotExist(HttpHeaders.SET_COOKIE));
        assertRejected(second);
        mvc.perform(get("/users/me").header(HttpHeaders.AUTHORIZATION, bearer(first)))
                .andExpect(status().isOk());
        mvc.perform(get("/users/me").header(HttpHeaders.AUTHORIZATION, bearer(stranger)))
                .andExpect(status().isOk());
    }

    @Test
    void deletingCurrentSessionClearsCookieAndLogoutAllRevokesEveryDevice() throws Exception {
        Device first = register("First");
        Device second = login(first, "Second");
        Device third = login(first, "Third");
        mvc.perform(delete("/auth/sessions/" + first.sessionId())
                        .header(HttpHeaders.AUTHORIZATION, bearer(first)))
                .andExpect(status().isNoContent()).andExpect(cookie().maxAge("refreshToken", 0));
        assertRejected(first);
        mvc.perform(post("/auth/logout-all").header(HttpHeaders.AUTHORIZATION, bearer(second)))
                .andExpect(status().isNoContent()).andExpect(cookie().maxAge("refreshToken", 0));
        assertRejected(second);
        assertRejected(third);
        Device newLogin = login(first, "After logout-all");
        mvc.perform(get("/users/me").header(HttpHeaders.AUTHORIZATION, bearer(newLogin)))
                .andExpect(status().isOk());
    }

    @Test
    void replayAfterGracePeriodCommitsRevocationAndLeavesOtherDevicesActive() throws Exception {
        Device first = register("First");
        Device second = login(first, "Second");
        var rotation = sessionService.refresh(first.refresh());
        jdbc.update("update auth_sessions set refreshed_at = ? where id = ?",
                java.sql.Timestamp.from(Instant.now().minusSeconds(10)), first.sessionId());
        assertThrows(InvalidRefreshTokenException.class, () -> sessionService.refresh(first.refresh()));
        assertNotNull(sessions.findById(first.sessionId()).orElseThrow().getRevokedAt());
        assertRejected(first);
        assertThrows(InvalidRefreshTokenException.class, () -> sessionService.refresh(rotation.refreshToken()));
        mvc.perform(get("/users/me").header(HttpHeaders.AUTHORIZATION, bearer(second)))
                .andExpect(status().isOk());
    }

    @Test
    void concurrentRefreshHasOneWinnerAndDoesNotRevokeTheSession() throws Exception {
        Device device = register("Two tabs");
        CyclicBarrier barrier = new CyclicBarrier(2);
        Callable<Object> request = () -> {
            barrier.await(10, TimeUnit.SECONDS);
            try {
                return sessionService.refresh(device.refresh());
            } catch (RefreshTokenAlreadyUsedException ex) {
                return ex;
            }
        };
        List<Object> results = new ArrayList<>();
        try (var executor = Executors.newFixedThreadPool(2)) {
            var one = executor.submit(request);
            var two = executor.submit(request);
            results.add(one.get(15, TimeUnit.SECONDS));
            results.add(two.get(15, TimeUnit.SECONDS));
        }
        assertEquals(1, results.stream().filter(SessionTokens.class::isInstance).count());
        assertEquals(1, results.stream().filter(RefreshTokenAlreadyUsedException.class::isInstance).count());
        assertNull(sessions.findById(device.sessionId()).orElseThrow().getRevokedAt());
        SessionTokens winner = (SessionTokens) results.stream().filter(SessionTokens.class::isInstance).findFirst().orElseThrow();
        assertNotNull(sessionService.refresh(winner.refreshToken()));
    }

    @Test
    void immediateDuplicateRefreshReturnsConflictWithoutReplacingTheCookie() throws Exception {
        Device device = register("Browser");
        sessionService.refresh(device.refresh());
        mvc.perform(post("/auth/refresh").cookie(refreshCookieFor(device.refresh())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REFRESH_TOKEN_ALREADY_USED"))
                .andExpect(header().doesNotExist(HttpHeaders.SET_COOKIE));
        assertNull(sessions.findById(device.sessionId()).orElseThrow().getRevokedAt());
    }

    @Test
    void logoutAllRacingWithRefreshAlwaysLeavesTheSessionRevoked() throws Exception {
        Device device = register("Refresh and logout-all");
        CyclicBarrier barrier = new CyclicBarrier(2);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var rotation = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                try {
                    sessionService.refresh(device.refresh());
                } catch (InvalidRefreshTokenException expected) {
                    // Logout-all acquired the user lock first.
                }
                return null;
            });
            var logout = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                sessionService.revokeAll(device.userId());
                return null;
            });
            rotation.get(15, TimeUnit.SECONDS);
            logout.get(15, TimeUnit.SECONDS);
        }
        assertNotNull(sessions.findById(device.sessionId()).orElseThrow().getRevokedAt());
        assertRejected(device);
    }

    @Test
    void preMigrationTokensWithoutASessionRequireLoginAgain() throws Exception {
        Device device = register("Current device");
        Instant now = Instant.now();
        var oldAccess = JwtClaimsSet.builder().subject(device.userId().toString())
                .issuedAt(now).expiresAt(now.plusSeconds(900)).claim("role", "USER").build();
        var oldRefresh = JwtClaimsSet.builder().subject(device.userId().toString())
                .issuedAt(now).expiresAt(now.plusSeconds(1209600)).claim("type", "refresh").build();
        String access = accessEncoder.encode(JwtEncoderParameters.from(oldAccess)).getTokenValue();
        String refresh = refreshEncoder.encode(JwtEncoderParameters.from(oldRefresh)).getTokenValue();
        mvc.perform(get("/users/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + access))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_ACCESS_TOKEN"));
        mvc.perform(post("/auth/refresh").cookie(refreshCookieFor(refresh)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_REFRESH_TOKEN"));
        assertNull(sessions.findById(device.sessionId()).orElseThrow().getRevokedAt());
    }

    @Test
    void expiredSessionAndDeletedUserInvalidateBothTokenTypes() throws Exception {
        Device expired = register("Expired");
        Instant now = Instant.now();
        jdbc.update("update auth_sessions set expires_at = ?, created_at = ? where id = ?",
                java.sql.Timestamp.from(now.minusSeconds(60)),
                java.sql.Timestamp.from(now.minusSeconds(172800)), expired.sessionId());
        assertRejected(expired);
        Device deleted = register("Deleted");
        users.deleteById(deleted.userId());
        createdUsers.remove(deleted.userId());
        assertFalse(sessions.existsById(deleted.sessionId()));
        assertRejected(deleted);
    }

    @Test
    void activityIsRecordedAndSessionEndpointsAreDocumented() throws Exception {
        Device device = register("Activity");
        jdbc.update("update auth_sessions set last_used_at = current_timestamp - interval '2 hours' where id = ?",
                device.sessionId());
        mvc.perform(get("/users/me").header(HttpHeaders.AUTHORIZATION, bearer(device)))
                .andExpect(status().isOk());
        assertTrue(sessions.findById(device.sessionId()).orElseThrow().getLastUsedAt().isAfter(Instant.now().minusSeconds(10)));
        var result = mvc.perform(get("/v3/api-docs")).andExpect(status().isOk()).andReturn();
        var spec = mapper.readTree(result.getResponse().getContentAsString());
        assertTrue(spec.at("/paths/~1auth~1logout/post/responses/204").isObject());
        assertTrue(spec.at("/paths/~1auth~1logout-all/post/responses/204").isObject());
        assertTrue(spec.at("/paths/~1auth~1sessions/get/security/0/bearerAuth").isArray());
        assertTrue(spec.at("/paths/~1auth~1sessions~1{id}/delete/responses/404/content/application~1json/examples/SESSION_NOT_FOUND").isObject());
        assertTrue(spec.at("/paths/~1auth~1refresh/post/responses/409/content/application~1json/examples/REFRESH_TOKEN_ALREADY_USED").isObject());
    }

    private void assertRejected(Device device) throws Exception {
        mvc.perform(get("/users/me").header(HttpHeaders.AUTHORIZATION, bearer(device)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_ACCESS_TOKEN"));
        mvc.perform(post("/auth/refresh").cookie(refreshCookieFor(device.refresh())))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_REFRESH_TOKEN"));
    }

    private Device register(String userAgent) throws Exception {
        String name = UUID.randomUUID().toString();
        String password = UUID.randomUUID().toString();
        var result = mvc.perform(post("/auth/register").header("User-Agent", userAgent)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", name + "@example.test",
                                "username", name, "password", password))))
                .andExpect(status().isCreated()).andReturn();
        Device device = device(result, name + "@example.test", password);
        createdUsers.add(device.userId());
        return device;
    }

    private Device login(Device account, String userAgent) throws Exception {
        var result = mvc.perform(post("/auth/login").header("User-Agent", userAgent)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", account.email(), "password", account.password()))))
                .andExpect(status().isOk()).andReturn();
        return device(result, account.email(), account.password());
    }

    private Device device(MvcResult result, String email, String password) throws Exception {
        String access = mapper.readTree(result.getResponse().getContentAsString()).get("accessToken").asText();
        var token = decoder.decode(access);
        return new Device(email, password, UUID.fromString(token.getSubject()),
                UUID.fromString(token.getClaimAsString("sid")), access, refreshCookie(result));
    }

    private String refreshCookie(MvcResult result) {
        String header = result.getResponse().getHeader(HttpHeaders.SET_COOKIE);
        assertNotNull(header);
        return header.substring("refreshToken=".length(), header.indexOf(';'));
    }

    private Cookie refreshCookieFor(String value) {
        return new Cookie("refreshToken", value);
    }

    private String bearer(Device device) {
        return "Bearer " + device.access();
    }

    private record Device(String email, String password, UUID userId, UUID sessionId, String access, String refresh) {
    }
}
