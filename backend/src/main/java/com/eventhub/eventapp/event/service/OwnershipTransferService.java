package com.eventhub.eventapp.event.service;

import com.eventhub.eventapp.common.exception.ErrorCode;
import com.eventhub.eventapp.event.domain.Event;
import com.eventhub.eventapp.event.domain.OwnershipTransfer;
import com.eventhub.eventapp.event.dto.OwnershipTransferResponseDTO;
import com.eventhub.eventapp.event.exception.EventAccessDeniedException;
import com.eventhub.eventapp.event.exception.EventNotFoundException;
import com.eventhub.eventapp.event.exception.InvalidEventException;
import com.eventhub.eventapp.event.exception.OwnershipTransferConflictException;
import com.eventhub.eventapp.event.exception.OwnershipTransferNotFoundException;
import com.eventhub.eventapp.event.repository.EventParticipantRepository;
import com.eventhub.eventapp.event.repository.EventRepository;
import com.eventhub.eventapp.event.repository.OwnershipTransferRepository;
import com.eventhub.eventapp.user.exception.UserNotFoundException;
import com.eventhub.eventapp.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;

@Service
public class OwnershipTransferService {
    private final OwnershipTransferRepository transfers;
    private final EventRepository events;
    private final EventParticipantRepository participants;
    private final UserRepository users;

    public OwnershipTransferService(OwnershipTransferRepository transfers, EventRepository events,
                                    EventParticipantRepository participants, UserRepository users) {
        this.transfers = transfers;
        this.events = events;
        this.participants = participants;
        this.users = users;
    }

    @Transactional
    public OwnershipTransferResponseDTO propose(UUID eventId, UUID ownerId, UUID recipientId) {
        if (recipientId == null || ownerId.equals(recipientId)) {
            throw new InvalidEventException("Choose another accepted participant as the new owner");
        }
        lockUsers(ownerId, recipientId);
        Event event = lockEvent(eventId);
        requireOwner(event, ownerId);
        requireAccepted(eventId, recipientId);
        if (transfers.existsByEventId(eventId)) {
            throw new OwnershipTransferConflictException(ErrorCode.OWNERSHIP_TRANSFER_PENDING,
                    "Cancel the pending transfer before proposing another");
        }
        OwnershipTransfer transfer = transfers.saveAndFlush(new OwnershipTransfer(eventId, ownerId, recipientId));
        return OwnershipTransferResponseDTO.from(transfer, event);
    }

    @Transactional(readOnly = true)
    public Optional<OwnershipTransferResponseDTO> current(UUID eventId, UUID requesterId) {
        Event event = events.findById(eventId)
                .orElseThrow(() -> new EventNotFoundException("Event does not exist"));
        Optional<OwnershipTransfer> transfer = transfers.findByEventId(eventId);
        if (!event.getOwnerUserId().equals(requesterId)
                && transfer.filter(t -> t.getToUserId().equals(requesterId)).isEmpty()) {
            throw new EventAccessDeniedException("Only the owner or transfer recipient can view the transfer");
        }
        return transfer.map(t -> OwnershipTransferResponseDTO.from(t, event));
    }

    @Transactional(readOnly = true)
    public List<OwnershipTransferResponseDTO> incoming(UUID userId) {
        return transfers.findIncoming(userId);
    }

    @Transactional
    public Event accept(UUID eventId, UUID transferId, UUID recipientId) {
        OwnershipTransfer original = getTransfer(eventId, transferId);
        requireRecipient(original, recipientId);
        lockUsers(original.getFromUserId(), recipientId);
        Event event = lockEvent(eventId);
        OwnershipTransfer transfer = getTransfer(eventId, transferId);
        requireOwner(event, transfer.getFromUserId());
        requireAccepted(eventId, recipientId);
        event.transferOwnership(recipientId);
        transfers.delete(transfer);
        events.flush();
        return event;
    }

    @Transactional
    public void decline(UUID eventId, UUID transferId, UUID recipientId) {
        OwnershipTransfer original = getTransfer(eventId, transferId);
        requireRecipient(original, recipientId);
        lockUsers(original.getFromUserId(), recipientId);
        lockEvent(eventId);
        transfers.delete(getTransfer(eventId, transferId));
    }

    @Transactional
    public void cancel(UUID eventId, UUID transferId, UUID ownerId) {
        OwnershipTransfer original = getTransfer(eventId, transferId);
        if (!original.getFromUserId().equals(ownerId)) {
            throw new EventAccessDeniedException("Only the owner can cancel this transfer");
        }
        lockUsers(ownerId, original.getToUserId());
        Event event = lockEvent(eventId);
        requireOwner(event, ownerId);
        transfers.delete(getTransfer(eventId, transferId));
    }

    private void lockUsers(UUID first, UUID second) {
        // A stable order prevents two transfers involving the same users from deadlocking.
        // Account deletion and event creation use these same user-row locks.
        Stream.of(first, second).distinct().sorted().forEach(id -> users.lockById(id)
                .orElseThrow(() -> new UserNotFoundException("User does not exist")));
    }

    private Event lockEvent(UUID eventId) {
        return events.lockById(eventId).orElseThrow(() -> new EventNotFoundException("Event does not exist"));
    }

    private OwnershipTransfer getTransfer(UUID eventId, UUID transferId) {
        return transfers.findByIdAndEventId(transferId, eventId)
                .orElseThrow(OwnershipTransferNotFoundException::new);
    }

    private void requireOwner(Event event, UUID ownerId) {
        if (!event.getOwnerUserId().equals(ownerId)) {
            throw new EventAccessDeniedException("Only the event owner can manage its ownership");
        }
    }

    private void requireRecipient(OwnershipTransfer transfer, UUID recipientId) {
        if (!transfer.getToUserId().equals(recipientId)) {
            throw new EventAccessDeniedException("Only the selected recipient can accept or decline this transfer");
        }
    }

    private void requireAccepted(UUID eventId, UUID recipientId) {
        if (!participants.lockAccepted(eventId, recipientId)) {
            throw new OwnershipTransferConflictException(ErrorCode.TRANSFER_RECIPIENT_NOT_ACCEPTED,
                    "The recipient must be an accepted participant of this event");
        }
    }
}
