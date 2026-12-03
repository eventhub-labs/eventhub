package com.eventhub.eventapp.common.exception.dto;

import com.eventhub.eventapp.common.exception.ErrorCode;
import io.swagger.v3.oas.annotations.media.Schema;

public record ErrorResponseDTO(
        @Schema(description = "Stable code for frontend logic.", requiredMode = Schema.RequiredMode.REQUIRED)
        ErrorCode code,
        @Schema(description = "Human-readable explanation.", requiredMode = Schema.RequiredMode.REQUIRED)
        String message
) {}
