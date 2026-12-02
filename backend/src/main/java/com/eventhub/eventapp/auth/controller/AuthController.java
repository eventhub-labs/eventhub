package com.eventhub.eventapp.auth.controller;

import com.eventhub.eventapp.auth.dto.*;
import com.eventhub.eventapp.auth.exception.InvalidRefreshTokenException;
import com.eventhub.eventapp.auth.service.AuthService;
import com.eventhub.eventapp.auth.service.model.LoginResult;
import com.eventhub.eventapp.auth.service.model.RegisterResult;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import static com.eventhub.eventapp.config.OpenApiConfig.REFRESH_COOKIE;

@RestController
@RequestMapping("/auth")
@Tag(name = "Authentication")
public class AuthController {

    @Value("${app.jwt.refresh-ttl}")
    private int refreshTTL;

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @Operation(summary = "Register a user and start a session")
    @ApiResponse(responseCode = "201", description = "User registered", useReturnTypeSchema = true)
    public ResponseEntity<RegisterResponseDTO> register(@Valid @RequestBody RegisterRequestDTO request){
        RegisterResult registerResult = authService.register(request);

        ResponseCookie refreshCookie = ResponseCookie.from(
                        "refreshToken",
                        registerResult.refreshToken()
                )
                .httpOnly(true)
                .secure(false)
                .sameSite("Lax")
                .path("/auth/refresh")
                .maxAge(refreshTTL)
                .build();

        return ResponseEntity.status(HttpStatus.CREATED).header(HttpHeaders.SET_COOKIE, refreshCookie.toString()).body(registerResult.response());
    }

    @PostMapping("/login")
    @Operation(summary = "Log in and obtain an access token")
    public ResponseEntity<LoginResponseDTO> login(@Valid @RequestBody LoginRequestDTO request){

        LoginResult loginResult = authService.login(request);

        ResponseCookie refreshCookie = ResponseCookie.from(
                        "refreshToken",
                        loginResult.refreshToken()
                )
                .httpOnly(true)
                .secure(false)
                .sameSite("Lax")
                .path("/auth/refresh")
                .maxAge(refreshTTL)
                .build();

        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, refreshCookie.toString()).body(loginResult.response());
    }

    @PostMapping("/refresh")
    @Operation(
            summary = "Refresh the access token",
            description = "The browser sends the HttpOnly refresh cookie set by login or registration.",
            security = @SecurityRequirement(name = REFRESH_COOKIE)
    )
    public ResponseEntity<RefreshResponseDTO> refresh(
            @Parameter(hidden = true) @CookieValue(name = "refreshToken", required = false) String refreshToken
    ) {
        if(refreshToken==null){
            throw new InvalidRefreshTokenException("Invalid refresh token");
        }

       return ResponseEntity.ok(this.authService.refresh(refreshToken));


    }
}
