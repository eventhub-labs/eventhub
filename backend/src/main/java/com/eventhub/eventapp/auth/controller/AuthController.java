package com.eventhub.eventapp.auth.controller;

import com.eventhub.eventapp.auth.dto.*;
import com.eventhub.eventapp.auth.exception.InvalidRefreshTokenException;
import com.eventhub.eventapp.auth.service.AuthService;
import com.eventhub.eventapp.auth.service.model.LoginResult;
import com.eventhub.eventapp.auth.service.model.RegisterResult;
import com.eventhub.eventapp.auth.service.model.RefreshResult;
import com.eventhub.eventapp.auth.service.SessionService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static com.eventhub.eventapp.config.OpenApiConfig.REFRESH_COOKIE;
import static com.eventhub.eventapp.config.OpenApiConfig.BEARER_AUTH;

@RestController
@RequestMapping("/auth")
@Tag(name = "Authentication")
public class AuthController {

    private final AuthService authService;
    private final SessionService sessionService;

    public AuthController(AuthService authService, SessionService sessionService) {
        this.authService = authService;
        this.sessionService = sessionService;
    }

    @PostMapping("/register")
    @Operation(summary = "Register a user and start a session")
    @ApiResponse(responseCode = "201", description = "User registered", useReturnTypeSchema = true)
    public ResponseEntity<RegisterResponseDTO> register(
            @Valid @RequestBody RegisterRequestDTO request,
            @RequestHeader(value = "User-Agent", required = false) String userAgent) {
        RegisterResult result = authService.register(request, userAgent);
        return ResponseEntity.status(HttpStatus.CREATED)
                .header(HttpHeaders.SET_COOKIE, refreshCookie(result.refreshToken(), result.expiresAt()).toString())
                .body(result.response());
    }

    @PostMapping("/login")
    @Operation(summary = "Log in and obtain an access token")
    public ResponseEntity<LoginResponseDTO> login(
            @Valid @RequestBody LoginRequestDTO request,
            @RequestHeader(value = "User-Agent", required = false) String userAgent) {
        LoginResult result = authService.login(request, userAgent);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie(result.refreshToken(), result.expiresAt()).toString())
                .body(result.response());
    }

    @PostMapping("/refresh")
    @Operation(
            summary = "Refresh the access token",
            description = "Rotates the refresh cookie within the same session. Session expiry stays fixed at login. "
                    + "A concurrent refresh may return 409 REFRESH_TOKEN_ALREADY_USED. "
                    + "Wait for the other refresh response and retry using its updated cookie. "
                    + "Reusing an old refresh token after the five-second concurrency window revokes this session.",
            security = @SecurityRequirement(name = REFRESH_COOKIE)
    )
    public ResponseEntity<RefreshResponseDTO> refresh(
            @Parameter(hidden = true) @CookieValue(name = "refreshToken", required = false) String refreshToken
    ) {
        if(refreshToken==null){
            throw new InvalidRefreshTokenException("Invalid refresh token");
        }

        RefreshResult result = authService.refresh(refreshToken);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie(result.refreshToken(), result.expiresAt()).toString())
                .body(result.response());
    }

    @PostMapping("/logout")
    @Operation(summary = "End the current session",
            description = "Requires a valid access token. Refresh an expired access token before logging out.")
    @SecurityRequirement(name = BEARER_AUTH)
    @ApiResponse(responseCode = "204", description = "Session ended and refresh cookie cleared")
    public ResponseEntity<Void> logout(@AuthenticationPrincipal Jwt jwt) {
        sessionService.revokeSession(userId(jwt), sessionId(jwt));
        return loggedOut();
    }

    @GetMapping("/sessions")
    @Operation(summary = "List your active sessions")
    @SecurityRequirement(name = BEARER_AUTH)
    public List<SessionResponseDTO> sessions(@AuthenticationPrincipal Jwt jwt) {
        return sessionService.listSessions(userId(jwt), sessionId(jwt));
    }

    @DeleteMapping("/sessions/{id}")
    @Operation(summary = "End one of your sessions",
            description = "Another user's session is returned as 404. Ending the current session also clears its cookie.")
    @SecurityRequirement(name = BEARER_AUTH)
    @ApiResponse(responseCode = "204", description = "Session ended")
    public ResponseEntity<Void> revokeSession(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        sessionService.revokeSession(userId(jwt), id);
        if (id.equals(sessionId(jwt))) {
            return loggedOut();
        }
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/logout-all")
    @Operation(summary = "End all your sessions, including the current session")
    @SecurityRequirement(name = BEARER_AUTH)
    @ApiResponse(responseCode = "204", description = "All sessions ended and refresh cookie cleared")
    public ResponseEntity<Void> logoutAll(@AuthenticationPrincipal Jwt jwt) {
        sessionService.revokeAll(userId(jwt));
        return loggedOut();
    }

    private ResponseEntity<Void> loggedOut() {
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, refreshCookie("", Instant.EPOCH).toString())
                .build();
    }

    private ResponseCookie refreshCookie(String value, Instant expiresAt) {
        return ResponseCookie.from("refreshToken", value)
                .httpOnly(true).secure(false).sameSite("Lax").path("/auth/refresh")
                .maxAge(Duration.ofSeconds(Math.max(0, Duration.between(Instant.now(), expiresAt).getSeconds())))
                .build();
    }

    private UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }

    private UUID sessionId(Jwt jwt) {
        return UUID.fromString(jwt.getClaimAsString("sid"));
    }
}
