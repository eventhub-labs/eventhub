package com.eventhub.eventapp.auth.service.model;

import com.eventhub.eventapp.user.domain.User;

import java.time.Instant;

public record SessionTokens(User user, String accessToken, String refreshToken, Instant expiresAt) {
}
