package com.eventhub.eventapp.user.exception;

public class UserOwnsEventsException extends RuntimeException {
    public UserOwnsEventsException() {
        super("Transfer or delete all events you own before deleting your account");
    }
}
