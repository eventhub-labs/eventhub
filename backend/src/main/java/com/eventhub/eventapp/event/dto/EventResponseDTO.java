package com.eventhub.eventapp.event.dto;

import com.eventhub.eventapp.event.domain.Event;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.Instant;
import java.util.UUID;

public record EventResponseDTO(
        UUID id,
        @Schema(description = "Original creator. Null after that account is deleted.")
        UUID creatorUserId,
        UUID ownerUserId,
        String name,
        String description,
        boolean dateApproved,
        Instant date
) {
    public static EventResponseDTO from(Event event) {
        return new EventResponseDTO(event.getId(), event.getCreatorUserId(), event.getOwnerUserId(),
                event.getName(), event.getDescription(), event.isDateApproved(), event.getDate());
    }
}
