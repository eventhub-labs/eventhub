package com.eventhub.eventapp.common.exception;

import com.eventhub.eventapp.auth.exception.InvalidRefreshTokenException;
import com.eventhub.eventapp.auth.exception.UserAlreadyExistsException;
import com.eventhub.eventapp.auth.exception.InvalidCredentialsException;
import com.eventhub.eventapp.auth.exception.RefreshTokenAlreadyUsedException;
import com.eventhub.eventapp.auth.exception.SessionNotFoundException;
import com.eventhub.eventapp.common.exception.dto.ErrorResponseDTO;
import com.eventhub.eventapp.common.exception.dto.ValidationErrorResponseDTO;
import com.eventhub.eventapp.user.exception.UserNotFoundException;
import com.eventhub.eventapp.user.exception.AvatarNotFoundException;
import com.eventhub.eventapp.event.exception.EventNotFoundException;
import com.eventhub.eventapp.event.exception.EventAccessDeniedException;
import com.eventhub.eventapp.event.exception.InvalidEventException;
import com.eventhub.eventapp.event.exception.OwnershipTransferConflictException;
import com.eventhub.eventapp.event.exception.OwnershipTransferNotFoundException;
import com.eventhub.eventapp.user.exception.UserOwnsEventsException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(UserAlreadyExistsException.class)
    public ResponseEntity<ErrorResponseDTO> handleUserAlreadyExists(UserAlreadyExistsException ex){
        return error(ErrorCode.USER_ALREADY_EXISTS, ex.getMessage());
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        Map<String, String> errors = new HashMap<>();

        for( FieldError fieldError : ex.getBindingResult().getFieldErrors() )
           errors.put(fieldError.getField(), fieldError.getDefaultMessage());

        return new ResponseEntity<>(new ValidationErrorResponseDTO(ErrorCode.VALIDATION_ERROR, errors),
                headers, status);
    }

    @ExceptionHandler(InvalidCredentialsException.class)
    public ResponseEntity<ErrorResponseDTO> handleInvalidCredentials(InvalidCredentialsException ex){
        return error(ErrorCode.INVALID_CREDENTIALS, ex.getMessage());
    }

    @ExceptionHandler(InvalidRefreshTokenException.class)
    public ResponseEntity<ErrorResponseDTO> handleInvalidRefreshToken(InvalidRefreshTokenException ex){
        return error(ErrorCode.INVALID_REFRESH_TOKEN, ex.getMessage());
    }

    @ExceptionHandler(UserNotFoundException.class)
    public ResponseEntity<ErrorResponseDTO> handleUserNotFound(UserNotFoundException ex){
        return error(ErrorCode.USER_NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(AvatarNotFoundException.class)
    public ResponseEntity<ErrorResponseDTO> handleAvatarNotFound(AvatarNotFoundException ex) {
        return error(ErrorCode.AVATAR_NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(SessionNotFoundException.class)
    public ResponseEntity<ErrorResponseDTO> handleSessionNotFound(SessionNotFoundException ex) {
        return error(ErrorCode.SESSION_NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(RefreshTokenAlreadyUsedException.class)
    public ResponseEntity<ErrorResponseDTO> handleRefreshTokenAlreadyUsed(RefreshTokenAlreadyUsedException ex) {
        return error(ErrorCode.REFRESH_TOKEN_ALREADY_USED, ex.getMessage());
    }

    @ExceptionHandler(EventNotFoundException.class)
    public ResponseEntity<ErrorResponseDTO> handleEventNotFound(EventNotFoundException ex) {
        return error(ErrorCode.EVENT_NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(EventAccessDeniedException.class)
    public ResponseEntity<ErrorResponseDTO> handleEventAccessDenied(EventAccessDeniedException ex) {
        return error(ErrorCode.EVENT_ACCESS_DENIED, ex.getMessage());
    }

    @ExceptionHandler(InvalidEventException.class)
    public ResponseEntity<ErrorResponseDTO> handleInvalidEvent(InvalidEventException ex) {
        return error(ErrorCode.INVALID_EVENT, ex.getMessage());
    }

    @ExceptionHandler(UserOwnsEventsException.class)
    public ResponseEntity<ErrorResponseDTO> handleUserOwnsEvents(UserOwnsEventsException ex) {
        return error(ErrorCode.USER_OWNS_EVENTS, ex.getMessage());
    }

    @ExceptionHandler(OwnershipTransferConflictException.class)
    public ResponseEntity<ErrorResponseDTO> handleTransferConflict(OwnershipTransferConflictException ex) {
        return error(ex.getCode(), ex.getMessage());
    }

    @ExceptionHandler(OwnershipTransferNotFoundException.class)
    public ResponseEntity<ErrorResponseDTO> handleTransferNotFound(OwnershipTransferNotFoundException ex) {
        return error(ErrorCode.OWNERSHIP_TRANSFER_NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponseDTO> handleAccessDenied(AccessDeniedException ex) {
        return error(ErrorCode.ACCESS_DENIED, ErrorCode.ACCESS_DENIED.getDescription());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponseDTO> handleUnexpected(Exception ex) {
        log.error("Unhandled API exception", ex);
        return error(ErrorCode.INTERNAL_ERROR, ErrorCode.INTERNAL_ERROR.getDescription());
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception ex, Object body, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        ErrorCode code = switch (status.value()) {
            case 404 -> ErrorCode.RESOURCE_NOT_FOUND;
            case 405 -> ErrorCode.METHOD_NOT_ALLOWED;
            case 406 -> ErrorCode.NOT_ACCEPTABLE;
            case 413 -> ErrorCode.PAYLOAD_TOO_LARGE;
            case 415 -> ErrorCode.UNSUPPORTED_MEDIA_TYPE;
            default -> status.is5xxServerError() ? ErrorCode.INTERNAL_ERROR : ErrorCode.INVALID_REQUEST;
        };
        if (status.is5xxServerError()) {
            log.error("Framework API exception", ex);
        }
        return super.handleExceptionInternal(ex,
                new ErrorResponseDTO(code, code.getDescription()), headers, status, request);
    }

    private ResponseEntity<ErrorResponseDTO> error(ErrorCode code, String message) {
        return new ResponseEntity<>(new ErrorResponseDTO(code, message), code.getStatus());
    }
}
