package com.eventhub.eventapp.event.exception;

import com.eventhub.eventapp.common.exception.ErrorCode;

public class OwnershipTransferConflictException extends RuntimeException {
    private final ErrorCode code;

    public OwnershipTransferConflictException(ErrorCode code, String message) {
        super(message);
        this.code = code;
    }

    public ErrorCode getCode() {
        return code;
    }
}
