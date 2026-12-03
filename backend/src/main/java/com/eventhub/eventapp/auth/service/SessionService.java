package com.eventhub.eventapp.auth.service;

import com.eventhub.eventapp.auth.domain.UserSession;
import com.eventhub.eventapp.auth.dto.SessionResponseDTO;
import com.eventhub.eventapp.auth.exception.InvalidRefreshTokenException;
import com.eventhub.eventapp.auth.exception.RefreshTokenAlreadyUsedException;
import com.eventhub.eventapp.auth.exception.SessionNotFoundException;
import com.eventhub.eventapp.auth.repository.SessionRepository;
import com.eventhub.eventapp.auth.service.model.SessionTokens;
import com.eventhub.eventapp.user.domain.User;
import com.eventhub.eventapp.user.exception.UserNotFoundException;
import com.eventhub.eventapp.user.repository.UserRepository;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
public class SessionService {
    private static final long CONCURRENT_REFRESH_GRACE_SECONDS = 5;

    private final SessionRepository sessions;
    private final UserRepository users;
    private final JwtService jwtService;

    public SessionService(SessionRepository sessions, UserRepository users, JwtService jwtService) {
        this.sessions = sessions;
        this.users = users;
        this.jwtService = jwtService;
    }

    @Transactional
    public SessionTokens openSession(UUID userId, String userAgent) {
        User user = users.lockById(userId)
                .orElseThrow(() -> new UserNotFoundException("User does not exist"));
        Instant now = Instant.now();
        UUID sessionId = UUID.randomUUID();
        Instant expiresAt = jwtService.sessionExpiresAt(now);
        String refreshToken = jwtService.generateRefreshToken(user, sessionId, 0, expiresAt);
        String device = userAgent == null ? "" : userAgent.substring(0, Math.min(userAgent.length(), 512));
        sessions.save(new UserSession(sessionId, userId, hash(refreshToken), now, expiresAt, device));
        return new SessionTokens(user, jwtService.generateAccessToken(user, sessionId), refreshToken, expiresAt);
    }

    // A replay must commit the revocation even though the request returns an error.
    @Transactional(noRollbackFor = InvalidRefreshTokenException.class)
    public SessionTokens refresh(String refreshToken) {
        Jwt token = jwtService.decodeRefreshToken(refreshToken);
        UUID userId = refreshUuid(token.getSubject());
        UUID sessionId = refreshUuid(token.getClaimAsString("sid"));
        Object generationClaim = token.getClaim("generation");
        if (!(generationClaim instanceof Number generation) || generation.longValue() < 0) {
            throw invalidRefresh();
        }

        // All session mutations lock the user first, including login and logout-all.
        User user = users.lockById(userId).orElseThrow(this::invalidRefresh);
        UserSession session = sessions.findByIdAndUserId(sessionId, userId).orElseThrow(this::invalidRefresh);
        Instant now = Instant.now();
        if (!session.isActive(now)) {
            throw invalidRefresh();
        }

        boolean matches = MessageDigest.isEqual(
                hash(refreshToken).getBytes(StandardCharsets.US_ASCII),
                session.getRefreshTokenHash().getBytes(StandardCharsets.US_ASCII));
        if (!matches || generation.longValue() != session.getRefreshGeneration()) {
            if (generation.longValue() < session.getRefreshGeneration()
                    && now.isBefore(session.getRefreshedAt().plusSeconds(CONCURRENT_REFRESH_GRACE_SECONDS))) {
                throw new RefreshTokenAlreadyUsedException(
                        "Another request already refreshed this session. Retry using the updated cookie.");
            }
            session.revoke(now);
            throw invalidRefresh();
        }

        String replacement = jwtService.generateRefreshToken(
                user, sessionId, session.getRefreshGeneration() + 1, session.getExpiresAt());
        session.rotate(hash(replacement), now);
        return new SessionTokens(user, jwtService.generateAccessToken(user, sessionId),
                replacement, session.getExpiresAt());
    }

    @Transactional(readOnly = true)
    public List<SessionResponseDTO> listSessions(UUID userId, UUID currentSessionId) {
        return sessions.findByUserIdAndRevokedAtIsNullAndExpiresAtAfterOrderByCreatedAtDesc(userId, Instant.now())
                .stream().map(session -> new SessionResponseDTO(
                        session.getId(), session.getUserAgent(), session.getCreatedAt(),
                        session.getLastUsedAt(), session.getExpiresAt(), session.getId().equals(currentSessionId)))
                .toList();
    }

    @Transactional
    public void revokeSession(UUID userId, UUID sessionId) {
        users.lockById(userId).orElseThrow(() -> new UserNotFoundException("User does not exist"));
        UserSession session = sessions.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new SessionNotFoundException("Session does not exist"));
        session.revoke(Instant.now());
    }

    @Transactional
    public void revokeAll(UUID userId) {
        users.lockById(userId).orElseThrow(() -> new UserNotFoundException("User does not exist"));
        sessions.revokeAll(userId, Instant.now());
    }

    private UUID refreshUuid(String value) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException | NullPointerException ex) {
            throw invalidRefresh();
        }
    }

    private InvalidRefreshTokenException invalidRefresh() {
        return new InvalidRefreshTokenException("Invalid refresh token");
    }

    private String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is unavailable", ex);
        }
    }
}
