package com.eventhub.eventapp.event.controller;

import com.eventhub.eventapp.comment.dto.CommentResponseDTO;
import com.eventhub.eventapp.comment.repository.CommentRepository;
import com.eventhub.eventapp.event.dto.CreateEventRequestDTO;
import com.eventhub.eventapp.event.dto.EventResponseDTO;
import com.eventhub.eventapp.event.dto.ModifyEventRequestDTO;
import com.eventhub.eventapp.event.dto.OwnershipTransferRequestDTO;
import com.eventhub.eventapp.event.service.EventService;
import com.eventhub.eventapp.event.service.OwnershipTransferService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

import static com.eventhub.eventapp.config.OpenApiConfig.BEARER_AUTH;

@RestController
@RequestMapping("/events")
@Tag(name = "Events")
@SecurityRequirement(name = BEARER_AUTH)
public class EventController {
    private final EventService events;
    private final OwnershipTransferService transfers;
    private final CommentRepository comments;

    public EventController(EventService events, OwnershipTransferService transfers, CommentRepository comments) {
        this.events = events;
        this.transfers = transfers;
        this.comments = comments;
    }

    @PostMapping
    @Operation(summary = "Create an event")
    @ApiResponse(responseCode = "201", description = "Event created", useReturnTypeSchema = true)
    public ResponseEntity<EventResponseDTO> create(@AuthenticationPrincipal Jwt jwt,
                                                  @RequestBody CreateEventRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(EventResponseDTO.from(events.createEvent(userId(jwt), request)));
    }

    @GetMapping("/owned")
    @Operation(summary = "List events you own",
            description = "Transfer or delete these events before deleting your account.")
    public List<EventResponseDTO> owned(@AuthenticationPrincipal Jwt jwt) {
        return events.getOwnedEvents(userId(jwt)).stream().map(EventResponseDTO::from).toList();
    }

    @GetMapping("/my")
    @Operation(summary = "List events you own or participate in",
            description = "Uses the authenticated user. Includes owned events and ACCEPTED memberships, without duplicates. "
                    + "Excludes invitations and declined memberships. Sorted by name, then ID. Returns an empty array when none exist.")
    public List<EventResponseDTO> my(@AuthenticationPrincipal Jwt jwt) {
        return events.getMyEvents(userId(jwt)).stream().map(EventResponseDTO::from).toList();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get an event as its owner or an accepted participant")
    public EventResponseDTO get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return EventResponseDTO.from(events.getEvent(id, userId(jwt)));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Update an event you own")
    public EventResponseDTO modify(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                   @RequestBody ModifyEventRequestDTO request) {
        return EventResponseDTO.from(events.modifyEvent(id, userId(jwt), request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete an event you own",
            description = "Permanently deletes the event and its participants, comments, tasks and voting data.")
    @ApiResponse(responseCode = "204", description = "Event deleted")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        events.deleteEvent(id, userId(jwt));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/comments")
    @Operation(summary = "Read comments as an owner or accepted participant",
            description = "Comments survive account deletion. authorDeleted identifies a deleted author.")
    public List<CommentResponseDTO> comments(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        events.getEvent(id, userId(jwt));
        return comments.findByEventId(id);
    }

    @PatchMapping("/{id}/owner")
    @Operation(summary = "Immediately transfer event ownership to an accepted participant",
            description = "Only the current owner can transfer ownership. No confirmation is required. "
                    + "The previous owner remains a participant and immediately loses management permissions.")
    public EventResponseDTO transferOwnership(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @Valid @RequestBody OwnershipTransferRequestDTO request) {
        return EventResponseDTO.from(transfers.transfer(id, userId(jwt), request.ownerUserId()));
    }

    private UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
