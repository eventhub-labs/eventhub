package com.eventhub.eventapp.auth.service;

import com.eventhub.eventapp.auth.exception.InvalidRefreshTokenException;
import com.eventhub.eventapp.user.domain.User;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;

@Service
public class JwtService {

    private final JwtEncoder accessJwtEncoder;
    private final JwtEncoder refreshJwtEncoder;
    private final JwtDecoder refreshJwtDecoder;

    @Value("${app.jwt.access-ttl}")
    private int accessTTL;

    @Value("${app.jwt.refresh-ttl}")
    private int refreshTTL;

    public JwtService(@Qualifier("refreshJwtEncoder") JwtEncoder refJwtEnc, @Qualifier("accessJwtEncoder") JwtEncoder accJwtEnc, @Qualifier("refreshJwtDecoder") JwtDecoder refJwtDec)
    {
        this.accessJwtEncoder = accJwtEnc;
        this.refreshJwtEncoder = refJwtEnc;
        this.refreshJwtDecoder = refJwtDec;
    }

    public String generateAccessToken(User user, UUID sessionId){

        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(user.getId().toString()).issuedAt(now).expiresAt(now.plusSeconds(accessTTL))
                .claim("role", user.getRole().name()).claim("type", "access")
                .claim("sid", sessionId.toString()).build();

        return accessJwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }

    public String generateRefreshToken(User user, UUID sessionId, long generation, Instant expiresAt){
        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiresAt(expiresAt)
                .id(UUID.randomUUID().toString())
                .claim("type", "refresh")
                .claim("sid", sessionId.toString())
                .claim("generation", generation)
                .build();

        return  refreshJwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }

    public Instant sessionExpiresAt(Instant now) {
        return now.plusSeconds(refreshTTL);
    }

    public Jwt decodeRefreshToken(String refreshToken){
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new InvalidRefreshTokenException("Invalid refresh token");
        }
        try {
            Jwt jwt = refreshJwtDecoder.decode(refreshToken);

            if (!"refresh".equals(jwt.getClaimAsString("type"))) {
                throw new InvalidRefreshTokenException("Invalid refresh token");
            }

            return jwt;

        } catch (JwtException e) {
            throw new InvalidRefreshTokenException("Invalid refresh token");
        }
    }

}
