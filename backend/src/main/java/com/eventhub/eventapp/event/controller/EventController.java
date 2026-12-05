package com.eventhub.eventapp.event.controller;

import com.eventhub.eventapp.comment.dto.CommentResponseDTO;
import com.eventhub.eventapp.comment.repository.CommentRepository;
import com.eventhub.eventapp.event.dto.CreateEventRequestDTO;
import com.eventhub.eventapp.event.dto.EventResponseDTO;
import com.eventhub.eventapp.event.dto.ModifyEventRequestDTO;
import com.eventhub.eventapp.event.dto.OwnershipTransferRequestDTO;
import com.eventhub.eventapp.event.dto.OwnershipTransferResponseDTO;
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

    @GetMapping("/ownership-transfers/incoming")
    @Operation(summary = "List ownership transfers awaiting your confirmation")
    public List<OwnershipTransferResponseDTO> incoming(@AuthenticationPrincipal Jwt jwt) {
        return transfers.incoming(userId(jwt));
    }

    @PostMapping("/{id}/ownership-transfers")
    @Operation(summary = "Offer event ownership to an accepted participant",
            description = "The current owner retains all permissions until the selected recipient accepts.")
    @ApiResponse(responseCode = "201", description = "Transfer offered", useReturnTypeSchema = true)
    public ResponseEntity<OwnershipTransferResponseDTO> propose(@AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID id, @Valid @RequestBody OwnershipTransferRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(transfers.propose(id, userId(jwt), request.recipientUserId()));
    }

    @GetMapping("/{id}/ownership-transfers/current")
    @Operation(summary = "Get a pending transfer as its owner or recipient")
    @ApiResponse(responseCode = "200", description = "Pending transfer", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "204", description = "No pending transfer")
    public ResponseEntity<OwnershipTransferResponseDTO> current(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return transfers.current(id, userId(jwt)).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/{id}/ownership-transfers/{transferId}/accept")
    @Operation(summary = "Accept ownership as the selected recipient",
            description = "The recipient must still be an accepted participant.")
    public EventResponseDTO accept(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @PathVariable UUID transferId) {
        return EventResponseDTO.from(transfers.accept(id, transferId, userId(jwt)));
    }

    @PostMapping("/{id}/ownership-transfers/{transferId}/decline")
    @Operation(summary = "Decline an ownership transfer as the selected recipient")
    @ApiResponse(responseCode = "204", description = "Transfer declined")
    public ResponseEntity<Void> decline(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @PathVariable UUID transferId) {
        transfers.decline(id, transferId, userId(jwt));
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}/ownership-transfers/{transferId}")
    @Operation(summary = "Cancel a pending ownership transfer as the current owner")
    @ApiResponse(responseCode = "204", description = "Transfer cancelled")
    public ResponseEntity<Void> cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @PathVariable UUID transferId) {
        transfers.cancel(id, transferId, userId(jwt));
        return ResponseEntity.noContent().build();
    }

    private UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
