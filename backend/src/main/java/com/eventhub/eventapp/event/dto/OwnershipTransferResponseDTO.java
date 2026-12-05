package com.eventhub.eventapp.event.dto;

import com.eventhub.eventapp.event.domain.Event;
import com.eventhub.eventapp.event.domain.OwnershipTransfer;

import java.time.Instant;
import java.util.UUID;

public record OwnershipTransferResponseDTO(
        UUID id, UUID eventId, String eventName, UUID fromUserId, UUID toUserId, Instant createdAt
) {
    public static OwnershipTransferResponseDTO from(OwnershipTransfer transfer, Event event) {
        return new OwnershipTransferResponseDTO(transfer.getId(), event.getId(), event.getName(),
                transfer.getFromUserId(), transfer.getToUserId(), transfer.getCreatedAt());
    }
}
