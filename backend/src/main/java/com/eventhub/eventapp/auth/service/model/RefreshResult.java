package com.eventhub.eventapp.auth.service.model;

import com.eventhub.eventapp.auth.dto.RefreshResponseDTO;

import java.time.Instant;

public record RefreshResult(RefreshResponseDTO response, String refreshToken, Instant expiresAt) {
}
