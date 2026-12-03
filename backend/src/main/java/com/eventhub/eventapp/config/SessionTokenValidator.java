package com.eventhub.eventapp.config;

import com.eventhub.eventapp.auth.repository.SessionRepository;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.UUID;

@Component
public class SessionTokenValidator implements OAuth2TokenValidator<Jwt> {
    private final SessionRepository sessions;

    public SessionTokenValidator(SessionRepository sessions) {
        this.sessions = sessions;
    }

    @Override
    public OAuth2TokenValidatorResult validate(Jwt token) {
        Instant now = Instant.now();
        if (!"access".equals(token.getClaimAsString("type"))
                || token.getExpiresAt() == null || !token.getExpiresAt().isAfter(now)) {
            return invalid();
        }
        UUID userId;
        UUID sessionId;
        try {
            userId = UUID.fromString(token.getSubject());
            sessionId = UUID.fromString(token.getClaimAsString("sid"));
        } catch (IllegalArgumentException | NullPointerException ex) {
            return invalid();
        }
        if (!sessions.existsByIdAndUserIdAndRevokedAtIsNullAndExpiresAtAfter(sessionId, userId, now)) {
            return invalid();
        }
        sessions.recordUse(sessionId, userId, now, now.minusSeconds(60));
        return OAuth2TokenValidatorResult.success();
    }

    private OAuth2TokenValidatorResult invalid() {
        return OAuth2TokenValidatorResult.failure(
                new OAuth2Error("invalid_token", "The token has no active session.", null));
    }
}
