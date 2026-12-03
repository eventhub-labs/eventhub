package com.eventhub.eventapp.auth.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "auth_sessions")
@Getter
public class UserSession {
    @Id
    private UUID id;
    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;
    @Column(name = "refresh_token_hash", nullable = false, length = 64)
    private String refreshTokenHash;
    @Column(name = "refresh_generation", nullable = false)
    private long refreshGeneration;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
    @Column(name = "last_used_at", nullable = false)
    private Instant lastUsedAt;
    @Column(name = "refreshed_at", nullable = false)
    private Instant refreshedAt;
    @Column(name = "expires_at", nullable = false, updatable = false)
    private Instant expiresAt;
    @Column(name = "revoked_at")
    private Instant revokedAt;
    @Column(name = "user_agent", nullable = false, length = 512, updatable = false)
    private String userAgent;

    protected UserSession() {
    }

    public UserSession(UUID id, UUID userId, String refreshTokenHash,
                       Instant now, Instant expiresAt, String userAgent) {
        this.id = id;
        this.userId = userId;
        this.refreshTokenHash = refreshTokenHash;
        this.createdAt = now;
        this.lastUsedAt = now;
        this.refreshedAt = now;
        this.expiresAt = expiresAt;
        this.userAgent = userAgent;
    }

    public boolean isActive(Instant now) {
        return revokedAt == null && expiresAt.isAfter(now);
    }

    public void rotate(String hash, Instant now) {
        refreshTokenHash = hash;
        refreshGeneration++;
        refreshedAt = now;
        lastUsedAt = now;
    }

    public void revoke(Instant now) {
        if (revokedAt == null) {
            revokedAt = now;
        }
    }
}
