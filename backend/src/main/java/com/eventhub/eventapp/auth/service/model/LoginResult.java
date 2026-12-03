package com.eventhub.eventapp.auth.service.model;

import com.eventhub.eventapp.auth.dto.LoginResponseDTO;
import java.time.Instant;

public record LoginResult(
        LoginResponseDTO response,
        String refreshToken,
        Instant expiresAt
) {}
