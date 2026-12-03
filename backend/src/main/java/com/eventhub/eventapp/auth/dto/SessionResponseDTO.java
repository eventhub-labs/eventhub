package com.eventhub.eventapp.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.Instant;
import java.util.UUID;

public record SessionResponseDTO(
        UUID id,
        @Schema(description = "User-Agent supplied at login; display metadata only.")
        String userAgent,
        Instant createdAt,
        @Schema(description = "Last API activity, updated at most once per minute.")
        Instant lastUsedAt,
        Instant expiresAt,
        boolean current
) {
}
