package com.eventhub.eventapp.event.service;

import com.eventhub.eventapp.common.exception.ErrorCode;
import com.eventhub.eventapp.event.domain.Event;
import com.eventhub.eventapp.event.exception.EventAccessDeniedException;
import com.eventhub.eventapp.event.exception.EventNotFoundException;
import com.eventhub.eventapp.event.exception.InvalidEventException;
import com.eventhub.eventapp.event.exception.OwnershipTransferConflictException;
import com.eventhub.eventapp.event.repository.EventParticipantRepository;
import com.eventhub.eventapp.event.repository.EventRepository;
import com.eventhub.eventapp.user.exception.UserNotFoundException;
import com.eventhub.eventapp.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;
import java.util.stream.Stream;

@Service
public class OwnershipTransferService {
    private final EventRepository events;
    private final EventParticipantRepository participants;
    private final UserRepository users;

    public OwnershipTransferService(EventRepository events, EventParticipantRepository participants,
                                    UserRepository users) {
        this.events = events;
        this.participants = participants;
        this.users = users;
    }

    @Transactional
    public Event transfer(UUID eventId, UUID ownerId, UUID newOwnerId) {
        if (newOwnerId == null || ownerId.equals(newOwnerId)) {
            throw new InvalidEventException("Choose another accepted participant as the new owner");
        }
        // Share user locks with account deletion; use a stable order across transfers.
        Stream.of(ownerId, newOwnerId).sorted().forEach(id -> users.lockById(id)
                .orElseThrow(() -> new UserNotFoundException("User does not exist")));
        Event event = events.lockById(eventId)
                .orElseThrow(() -> new EventNotFoundException("Event does not exist"));
        if (!event.getOwnerUserId().equals(ownerId)) {
            throw new EventAccessDeniedException("Only the event owner can transfer ownership");
        }
        if (!participants.lockAccepted(eventId, newOwnerId)) {
            throw new OwnershipTransferConflictException(ErrorCode.TRANSFER_RECIPIENT_NOT_ACCEPTED,
                    "The new owner must be an accepted participant of this event");
        }
        event.transferOwnership(newOwnerId);
        return event;
    }
}
