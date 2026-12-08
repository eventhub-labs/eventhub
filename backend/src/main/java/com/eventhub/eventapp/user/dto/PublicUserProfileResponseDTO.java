package com.eventhub.eventapp.user.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;

public record PublicUserProfileResponseDTO(
        String username,
        String name,
        String surname,
        String imgUrl,
        String aboutMe,
        @Schema(description = "Account creation time in UTC. Null for accounts created before this field was introduced.", accessMode = Schema.AccessMode.READ_ONLY)
        Instant createdAt
) {}
