package com.eventhub.eventapp.user.exception;

public class AvatarNotFoundException extends RuntimeException {
    public AvatarNotFoundException() {
        super("Profile image is not set or its file no longer exists");
    }
}
