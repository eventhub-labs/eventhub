package com.eventhub.eventapp.event.exception;

public class OwnershipTransferNotFoundException extends RuntimeException {
    public OwnershipTransferNotFoundException() {
        super("Ownership transfer does not exist");
    }
}
