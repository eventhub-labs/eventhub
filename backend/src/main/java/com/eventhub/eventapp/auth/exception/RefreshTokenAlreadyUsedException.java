package com.eventhub.eventapp.auth.exception;

public class RefreshTokenAlreadyUsedException extends RuntimeException {
    public RefreshTokenAlreadyUsedException(String message) {
        super(message);
    }
}
