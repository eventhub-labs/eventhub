package com.eventhub.eventapp.user.controller;

import com.eventhub.eventapp.user.dto.*;
import com.eventhub.eventapp.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

import static com.eventhub.eventapp.config.OpenApiConfig.BEARER_AUTH;

@RestController
@RequestMapping("/users")
@Tag(name = "Users")
@SecurityRequirement(name = BEARER_AUTH)
public class UserController {

    private final UserService userService;

    public UserController(UserService userService){
        this.userService = userService;
    }

    @GetMapping("/{id}/profile")
    @Operation(summary = "Get a user's public profile")
    public ResponseEntity<PublicUserProfileResponseDTO> getUserProfileById(@PathVariable UUID id){
        return ResponseEntity.ok().body(this.userService.getPublicProfileInfo(id));
    }

    @GetMapping("/me")
    @Operation(summary = "Get the current user's profile")
    public ResponseEntity<FullProfileInfoResponseDTO> getCurrentUserProfile(@AuthenticationPrincipal Jwt jwt){
        UUID userId = UUID.fromString(jwt.getSubject());
        return ResponseEntity.ok().body(this.userService.getFullProfileInfo(userId));
    }

    @PatchMapping("/me")
    @Operation(summary = "Update the current user's profile")
    public ResponseEntity<FullProfileInfoResponseDTO> modifyCurrentUserProfile(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ModifyProfileRequestDTO modifyProfileRequestDTO){
        UUID userId = UUID.fromString(jwt.getSubject());
        return ResponseEntity.ok().body(this.userService.modifyProfileInfo(userId, modifyProfileRequestDTO));
    }

    @PatchMapping("/me/password")
    @Operation(summary = "Change the current user's password")
    @ApiResponse(responseCode = "204", description = "Password changed")
    public ResponseEntity<Void> modifyCurrentUserPassword(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ModifyPasswordRequestDTO requestDTO){
        UUID userId = UUID.fromString(jwt.getSubject());

        this.userService.modifyPassword(userId, requestDTO);

        return ResponseEntity.noContent().build();
    }

    @PatchMapping(
            value = "/me/img",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @Operation(summary = "Upload a profile image",
            description = "JPEG or PNG, up to 5 MiB (5242880 bytes) and 25 million pixels. "
                    + "The server validates the image contents; filename and Content-Type are not trusted.")
    @ApiResponse(responseCode = "204", description = "Profile image updated")
    public ResponseEntity<Void> modifyUserImg(@AuthenticationPrincipal Jwt jwt, @RequestParam("file") MultipartFile file){
        UUID userId = UUID.fromString(jwt.getSubject());

        this.userService.modifyUserImg(userId, file);

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me/img")
    @Operation(summary = "Get the current user's profile image")
    @ApiResponse(responseCode = "200", description = "Profile image", content = {
            @Content(mediaType = "image/png", schema = @Schema(type = "string", format = "binary")),
            @Content(mediaType = "image/jpeg", schema = @Schema(type = "string", format = "binary"))})
    public ResponseEntity<Resource> getUserImg(
            @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = UUID.fromString(jwt.getSubject());

        Resource resource = userService.getUserImg(userId);

        return ResponseEntity.ok()
                .contentType(MediaTypeFactory.getMediaType(resource).orElse(MediaType.APPLICATION_OCTET_STREAM))
                .body(resource);
    }

    @DeleteMapping("/me/img")
    @Operation(summary = "Remove the current user's profile image",
            description = "Clears the profile image. Repeating the request when no image is set also returns 204.")
    @ApiResponse(responseCode = "204", description = "Profile image removed or already absent")
    public ResponseEntity<Void> deleteUserImg(@AuthenticationPrincipal Jwt jwt) {
        userService.deleteUserImg(UUID.fromString(jwt.getSubject()));
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/me")
    @Operation(summary = "Permanently delete your account",
            description = "Requires your password and no owned events. Transfer ownership to an accepted participant "
                    + "or delete all owned events first. Comments remain with a deleted author; memberships, votes, "
                    + "sessions and the profile image are removed. All access and refresh tokens become invalid.")
    @ApiResponse(responseCode = "204", description = "Account deleted and refresh cookie cleared")
    public ResponseEntity<Void> deleteProfile(@AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody DeleteAccountRequestDTO requestDTO) {
        userService.deleteProfile(UUID.fromString(jwt.getSubject()), requestDTO);
        ResponseCookie cookie = ResponseCookie.from("refreshToken", "").httpOnly(true).secure(false)
                .sameSite("Lax").path("/auth/refresh").maxAge(0).build();
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie.toString()).build();
    }
}
