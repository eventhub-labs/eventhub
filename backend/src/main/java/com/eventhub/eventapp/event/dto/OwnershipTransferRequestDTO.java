package com.eventhub.eventapp.event.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record OwnershipTransferRequestDTO(@NotNull UUID recipientUserId) {
}
