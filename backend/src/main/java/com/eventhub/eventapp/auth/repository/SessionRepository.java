package com.eventhub.eventapp.auth.repository;

import com.eventhub.eventapp.auth.domain.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SessionRepository extends JpaRepository<UserSession, UUID> {
    Optional<UserSession> findByIdAndUserId(UUID id, UUID userId);

    List<UserSession> findByUserIdAndRevokedAtIsNullAndExpiresAtAfterOrderByCreatedAtDesc(
            UUID userId, Instant now);

    boolean existsByIdAndUserIdAndRevokedAtIsNullAndExpiresAtAfter(UUID id, UUID userId, Instant now);

    @Modifying
    @Query("""
            update UserSession s set s.revokedAt = :now
            where s.userId = :userId and s.revokedAt is null
            """)
    void revokeAll(UUID userId, Instant now);

    @Modifying
    @Transactional
    @Query("""
            update UserSession s set s.lastUsedAt = :now
            where s.id = :id and s.userId = :userId and s.revokedAt is null
              and s.expiresAt > :now and s.lastUsedAt < :before
            """)
    void recordUse(UUID id, UUID userId, Instant now, Instant before);
}
