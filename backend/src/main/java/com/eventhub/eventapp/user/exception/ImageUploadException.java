package com.eventhub.eventapp.user.exception;

import com.eventhub.eventapp.common.exception.ErrorCode;

public class ImageUploadException extends RuntimeException {
    private final ErrorCode code;

    public ImageUploadException(ErrorCode code, String message) {
        super(message);
        this.code = code;
    }

    public ErrorCode getCode() {
        return code;
    }
}
