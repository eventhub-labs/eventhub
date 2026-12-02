package com.eventhub.eventapp.event.service;

import com.eventhub.eventapp.event.domain.Event;
import com.eventhub.eventapp.event.dto.CreateEventRequestDTO;
import com.eventhub.eventapp.event.dto.ModifyEventRequestDTO;
import com.eventhub.eventapp.event.exception.EventAccessDeniedException;
import com.eventhub.eventapp.event.exception.EventNotFoundException;
import com.eventhub.eventapp.event.exception.InvalidEventException;
import com.eventhub.eventapp.event.repository.EventRepository;
import com.eventhub.eventapp.user.exception.UserNotFoundException;
import com.eventhub.eventapp.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Service
public class EventService {

    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    public EventService(EventRepository eventRepository, UserRepository userRepository) {
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Event createEvent(UUID creatorUserId, CreateEventRequestDTO request) {
        Objects.requireNonNull(creatorUserId, "creatorUserId must not be null");

        if (request == null) {
            throw new InvalidEventException("Event request is required");
        }

        if (!userRepository.existsById(creatorUserId)) {
            throw new UserNotFoundException("User does not exist");
        }

        Event event = new Event(
                creatorUserId,
                validateName(request.name()),
                validateDescription(request.description()),
                request.date()
        );

        return eventRepository.save(event);
    }

    @Transactional
    public void deleteEvent(UUID eventId, UUID requesterUserId) {
        Event event = getOwnedEvent(eventId, requesterUserId);
        eventRepository.delete(event);
    }

    @Transactional
    public Event modifyEvent(UUID eventId, UUID requesterUserId, ModifyEventRequestDTO request) {
        if (request == null) {
            throw new InvalidEventException("Event request is required");
        }

        Event event = getOwnedEvent(eventId, requesterUserId);

        if (request.clearDate() && request.date() != null) {
            throw new InvalidEventException("Cannot set and clear event date at the same time");
        }

        Instant date = event.getDate();
        boolean dateApproved = event.isDateApproved();
        if (request.clearDate()) {
            date = null;
            dateApproved = false;
        } else if (request.date() != null) {
            date = request.date();
            dateApproved = false;
        }

        if (request.dateApproved() != null) {
            dateApproved = request.dateApproved();
        }
        if (dateApproved && date == null) {
            throw new InvalidEventException("Approved event must have a date");
        }

        String name = request.name() == null ? event.getName() : validateName(request.name());
        String description = request.description() == null
                ? event.getDescription()
                : validateDescription(request.description());

        event.setName(name);
        event.setDescription(description);
        event.updateDate(date, dateApproved);

        return event;
    }

    private Event getOwnedEvent(UUID eventId, UUID requesterUserId) {
        Objects.requireNonNull(eventId, "eventId must not be null");
        Objects.requireNonNull(requesterUserId, "requesterUserId must not be null");

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new EventNotFoundException("Event does not exist"));

        if (!event.getCreatorUserId().equals(requesterUserId)) {
            throw new EventAccessDeniedException(
                    "Only the event creator can modify or delete it"
            );
        }

        return event;
    }

    private static String validateName(String name) {
        if (name == null || name.isBlank()) {
            throw new InvalidEventException("Event name must not be blank");
        }

        String trimmed = name.strip();

        if (trimmed.codePointCount(0, trimmed.length()) > 100) {
            throw new InvalidEventException("Event name must not exceed 100 characters");
        }

        return trimmed;
    }

    private static String validateDescription(String description) {
        if (description == null || description.isBlank()) {
            return null;
        }

        if (description.codePointCount(0, description.length()) > 600) {
            throw new InvalidEventException("Event description must not exceed 600 characters");
        }

        return description;
    }
}
