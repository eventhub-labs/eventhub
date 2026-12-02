package com.eventhub.eventapp.event.dto;

import java.time.Instant;

public record CreateEventRequestDTO(String name, String description, Instant date) {
}
