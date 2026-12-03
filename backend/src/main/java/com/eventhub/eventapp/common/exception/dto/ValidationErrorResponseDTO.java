package com.eventhub.eventapp.common.exception.dto;

import java.util.Map;
import com.eventhub.eventapp.common.exception.ErrorCode;
import io.swagger.v3.oas.annotations.media.Schema;

public record ValidationErrorResponseDTO(
        @Schema(description = "Always VALIDATION_ERROR.", requiredMode = Schema.RequiredMode.REQUIRED)
        ErrorCode code,
        @Schema(description = "Field names mapped to validation messages.", requiredMode = Schema.RequiredMode.REQUIRED)
        Map<String, String> errors
) {
}
