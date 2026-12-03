package com.eventhub.eventapp.auth.service.model;

import com.eventhub.eventapp.auth.dto.RegisterResponseDTO;
import java.time.Instant;

public record RegisterResult(
        RegisterResponseDTO response,
        String refreshToken,
        Instant expiresAt
) {}
