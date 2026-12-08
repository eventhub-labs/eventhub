package com.eventhub.eventapp.auth.exception;

import com.eventhub.eventapp.common.exception.ErrorCode;

public class UserAlreadyExistsException extends RuntimeException {
    private final ErrorCode code;

    public UserAlreadyExistsException(String message) {
        this(ErrorCode.USER_ALREADY_EXISTS, message);
    }

    public UserAlreadyExistsException(ErrorCode code, String message) {
        super(message);
        this.code = code;
    }

    public ErrorCode getCode() {
        return code;
    }
}
