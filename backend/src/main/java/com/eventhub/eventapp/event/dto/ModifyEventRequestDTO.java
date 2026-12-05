package com.eventhub.eventapp.event.dto;

import java.time.Instant;

public record ModifyEventRequestDTO(
        String name,
        String description,
        Instant date,
        Boolean dateApproved,
        Boolean clearDate
) {
}
