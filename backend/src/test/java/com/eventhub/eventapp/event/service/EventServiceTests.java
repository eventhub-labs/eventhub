package com.eventhub.eventapp.event.service;

import com.eventhub.eventapp.event.domain.Event;
import com.eventhub.eventapp.event.dto.CreateEventRequestDTO;
import com.eventhub.eventapp.event.dto.ModifyEventRequestDTO;
import com.eventhub.eventapp.event.exception.EventAccessDeniedException;
import com.eventhub.eventapp.event.exception.EventNotFoundException;
import com.eventhub.eventapp.event.exception.InvalidEventException;
import com.eventhub.eventapp.event.repository.EventRepository;
import com.eventhub.eventapp.user.domain.Role;
import com.eventhub.eventapp.user.domain.User;
import com.eventhub.eventapp.user.exception.UserNotFoundException;
import com.eventhub.eventapp.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@Transactional
class EventServiceTests {
    private static final Instant DATE = Instant.parse("2027-01-15T17:30:00Z");

    @Autowired
    private EventService eventService;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EntityManager entityManager;

    @Test
    void ownerCanCreateUpdateAndDeleteAnEvent() {
        UUID ownerId = createUser();
        UUID eventId = eventService.createEvent(
                ownerId, new CreateEventRequestDTO("  Team dinner  ", "Original description", DATE)
        ).getId();

        Event created = reload(eventId);
        assertEquals(ownerId, created.getCreatorUserId());
        assertEquals("Team dinner", created.getName());
        assertEquals(DATE, created.getDate());
        assertFalse(created.isDateApproved());

        eventService.modifyEvent(eventId, ownerId,
                new ModifyEventRequestDTO(null, null, null, true, false));
        assertTrue(reload(eventId).isDateApproved());

        Instant newDate = DATE.plusSeconds(3600);
        eventService.modifyEvent(eventId, ownerId,
                new ModifyEventRequestDTO("  New name  ", " ", newDate, null, false));
        Event updated = reload(eventId);
        assertEquals("New name", updated.getName());
        assertNull(updated.getDescription());
        assertEquals(newDate, updated.getDate());
        assertFalse(updated.isDateApproved());

        eventService.modifyEvent(eventId, ownerId,
                new ModifyEventRequestDTO(null, null, null, null, true));
        assertNull(reload(eventId).getDate());

        eventService.deleteEvent(eventId, ownerId);
        entityManager.flush();
        entityManager.clear();
        assertFalse(eventRepository.existsById(eventId));
    }

    @Test
    void anotherUserCannotModifyOrDeleteTheEvent() {
        UUID ownerId = createUser();
        UUID otherUserId = createUser();
        UUID eventId = eventService.createEvent(
                ownerId, new CreateEventRequestDTO("Team dinner", null, DATE)
        ).getId();

        assertThrows(EventAccessDeniedException.class, () -> eventService.modifyEvent(
                eventId, otherUserId, new ModifyEventRequestDTO("Changed", null, null, null, false)
        ));
        assertThrows(EventAccessDeniedException.class, () -> eventService.deleteEvent(eventId, otherUserId));
        assertThrows(EventNotFoundException.class, () -> eventService.deleteEvent(UUID.randomUUID(), ownerId));
        assertEquals("Team dinner", reload(eventId).getName());
    }

    @Test
    void rejectsInvalidDatesWithoutApplyingOtherChanges() {
        UUID ownerId = createUser();
        UUID eventId = eventService.createEvent(
                ownerId, new CreateEventRequestDTO("Team dinner", null, null)
        ).getId();

        assertThrows(InvalidEventException.class, () -> eventService.modifyEvent(
                eventId, ownerId, new ModifyEventRequestDTO("Changed", null, null, true, false)
        ));
        assertThrows(InvalidEventException.class, () -> eventService.modifyEvent(
                eventId, ownerId, new ModifyEventRequestDTO(null, null, DATE, null, true)
        ));

        Event event = reload(eventId);
        assertEquals("Team dinner", event.getName());
        assertNull(event.getDate());
        assertFalse(event.isDateApproved());
    }

    @Test
    void rejectsInvalidEventDataAndUnknownCreators() {
        UUID ownerId = createUser();
        assertThrows(InvalidEventException.class, () -> eventService.createEvent(
                ownerId, new CreateEventRequestDTO(" ", null, null)
        ));
        assertThrows(InvalidEventException.class, () -> eventService.createEvent(
                ownerId, new CreateEventRequestDTO("x".repeat(101), null, null)
        ));
        assertThrows(InvalidEventException.class, () -> eventService.createEvent(
                ownerId, new CreateEventRequestDTO("Team dinner", "x".repeat(601), null)
        ));
        assertThrows(UserNotFoundException.class, () -> eventService.createEvent(
                UUID.randomUUID(), new CreateEventRequestDTO("Team dinner", null, null)
        ));
    }

    private UUID createUser() {
        String username = UUID.randomUUID().toString();
        User user = new User(username + "@example.test", username, null, null, null);
        user.setRole(Role.USER);
        user.setPassword("unused");
        return userRepository.saveAndFlush(user).getId();
    }

    private Event reload(UUID eventId) {
        entityManager.flush();
        entityManager.clear();
        return eventRepository.findById(eventId).orElseThrow();
    }
}
