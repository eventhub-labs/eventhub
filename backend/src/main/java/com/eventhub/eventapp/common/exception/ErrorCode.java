package com.eventhub.eventapp.common.exception;

import org.springframework.http.HttpStatus;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(enumAsRef = true, description = "Stable API error code. See the catalogue in the API description.")
public enum ErrorCode {
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "The email/password or current password is incorrect."),
    INVALID_REFRESH_TOKEN(HttpStatus.UNAUTHORIZED, "The refresh cookie is missing, invalid, expired, or its user no longer exists."),
    AUTHENTICATION_REQUIRED(HttpStatus.UNAUTHORIZED, "An access token is required."),
    INVALID_ACCESS_TOKEN(HttpStatus.UNAUTHORIZED, "The access token is invalid, expired, or its session is inactive."),
    REFRESH_TOKEN_ALREADY_USED(HttpStatus.CONFLICT, "A concurrent request already rotated this refresh token. Retry with the updated cookie."),
    SESSION_NOT_FOUND(HttpStatus.NOT_FOUND, "The requested session does not belong to this user or does not exist."),
    ACCESS_DENIED(HttpStatus.FORBIDDEN, "The authenticated user lacks permission."),
    USER_ALREADY_EXISTS(HttpStatus.CONFLICT, "The email or username is already taken."),
    EMAIL_ALREADY_TAKEN(HttpStatus.CONFLICT, "The email is already taken."),
    USERNAME_ALREADY_TAKEN(HttpStatus.CONFLICT, "The username is already taken."),
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "The user does not exist."),
    AVATAR_NOT_FOUND(HttpStatus.NOT_FOUND, "The profile image is not set or its file no longer exists."),
    UNSUPPORTED_IMAGE_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Only JPEG and PNG profile images are supported."),
    INVALID_IMAGE(HttpStatus.BAD_REQUEST, "The image is empty, corrupted, or exceeds 25 million pixels."),
    USER_OWNS_EVENTS(HttpStatus.CONFLICT, "Transfer or delete all events you own before deleting your account."),
    TRANSFER_RECIPIENT_NOT_ACCEPTED(HttpStatus.CONFLICT, "The recipient must be an accepted event participant."),
    EVENT_NOT_FOUND(HttpStatus.NOT_FOUND, "The event does not exist."),
    EVENT_ACCESS_DENIED(HttpStatus.FORBIDDEN, "The user lacks the event ownership or participation required for this operation."),
    INVALID_EVENT(HttpStatus.BAD_REQUEST, "Event data violates an event business rule."),
    VALIDATION_ERROR(HttpStatus.BAD_REQUEST, "Request fields failed validation. See errors for field details."),
    INVALID_REQUEST(HttpStatus.BAD_REQUEST, "The request body, parameters, or multipart data are invalid."),
    RESOURCE_NOT_FOUND(HttpStatus.NOT_FOUND, "The requested resource or route does not exist."),
    METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "This HTTP method is not supported for the route."),
    UNSUPPORTED_MEDIA_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "The request Content-Type is not supported."),
    NOT_ACCEPTABLE(HttpStatus.NOT_ACCEPTABLE, "The requested response media type is not supported."),
    PAYLOAD_TOO_LARGE(HttpStatus.PAYLOAD_TOO_LARGE, "The uploaded file or request exceeds the configured limit."),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected server error occurred.");

    private final HttpStatus status;
    private final String description;

    ErrorCode(HttpStatus status, String description) {
        this.status = status;
        this.description = description;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getDescription() {
        return description;
    }
}
