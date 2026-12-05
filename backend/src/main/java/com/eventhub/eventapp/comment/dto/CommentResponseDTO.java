package com.eventhub.eventapp.comment.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.Instant;
import java.util.UUID;

public record CommentResponseDTO(
        UUID id,
        UUID authorId,
        String authorUsername,
        @Schema(description = "Display name, or Deleted user when the author account has been deleted.")
        String authorName,
        @Schema(description = "The frontend can use this flag to show its localized Deleted user label.")
        boolean authorDeleted,
        Instant createdAt,
        String text
) {
}
