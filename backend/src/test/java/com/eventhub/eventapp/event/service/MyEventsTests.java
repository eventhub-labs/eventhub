package com.eventhub.eventapp.event.service;

import com.eventhub.eventapp.auth.service.SessionService;
import com.eventhub.eventapp.event.dto.CreateEventRequestDTO;
import com.eventhub.eventapp.event.domain.Event;
import com.eventhub.eventapp.user.domain.Role;
import com.eventhub.eventapp.user.domain.User;
import com.eventhub.eventapp.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class MyEventsTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired EventService events;
    @Autowired OwnershipTransferService transfers;
    @Autowired SessionService sessions;
    @Autowired UserRepository users;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    @Test
    void listsOwnedAndAcceptedEventsOnceAndExcludesOtherMembershipStatuses() throws Exception {
        User user = user(), other = user(), outsider = user();
        Event own = event(user, "Beta"), ownWithoutMembership = event(user, "Zeta");
        Event accepted = event(other, "Alpha"), sameFirst = event(other, "Same"), sameSecond = event(other, "Same");
        Event invited = event(other, "Invited"), declined = event(other, "Declined");
        event(other, "Unrelated");
        member(own, other, "ACCEPTED");
        member(own, outsider, "ACCEPTED");
        jdbc.update("delete from user_events where event_id = ? and user_id = ?", ownWithoutMembership.getId(), user.getId());
        member(accepted, user, "ACCEPTED");
        member(sameFirst, user, "ACCEPTED");
        member(sameSecond, user, "ACCEPTED");
        member(invited, user, "INVITED");
        member(declined, user, "DECLINED");
        String auth = authorization(user);
        List<String> expected = new ArrayList<>(List.of(accepted.getId().toString(), own.getId().toString()));
        expected.addAll(Stream.of(sameFirst.getId(), sameSecond.getId()).map(UUID::toString).sorted().toList());
        expected.add(ownWithoutMembership.getId().toString());
        assertEquals(expected, ids(auth, null));
        entityManager.clear();
        assertEquals(expected, ids(auth, other.getId()));
        var owned = mvc.perform(get("/events/owned").header("Authorization", auth)).andExpect(status().isOk()).andReturn();
        assertEquals(List.of(own.getId().toString(), ownWithoutMembership.getId().toString()),
                extractIds(owned.getResponse().getContentAsString()));
    }

    @Test
    void returnsEmptyArrayForUserWithoutEventsAndRequiresAuthentication() throws Exception {
        User user = user(), other = user();
        event(other, "Someone else's event");
        assertEquals(List.of(), ids(authorization(user), null));
        mvc.perform(get("/events/my")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));
        mvc.perform(get("/events/my").header("Authorization", "Bearer invalid"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("INVALID_ACCESS_TOKEN"));
    }

    @Test
    void formerOwnerStillSeesTransferredEventUntilParticipationEnds() throws Exception {
        User owner = user(), nextOwner = user();
        Event event = event(owner, "Transferred event");
        member(event, nextOwner, "ACCEPTED");
        String ownerAuth = authorization(owner), nextAuth = authorization(nextOwner);
        transfers.transfer(event.getId(), owner.getId(), nextOwner.getId());
        users.flush();
        assertEquals(List.of(event.getId().toString()), ids(ownerAuth, null));
        assertEquals(List.of(event.getId().toString()), ids(nextAuth, null));
        mvc.perform(get("/events/owned").header("Authorization", ownerAuth)).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        member(event, owner, "DECLINED");
        assertEquals(List.of(), ids(ownerAuth, null));
        assertEquals(List.of(event.getId().toString()), ids(nextAuth, null));
    }

    @Test
    void swaggerDescribesAuthenticatedEventList() throws Exception {
        var result = mvc.perform(get("/v3/api-docs")).andExpect(status().isOk()).andReturn();
        var operation = mapper.readTree(result.getResponse().getContentAsString()).at("/paths/~1events~1my/get");
        assertTrue(operation.at("/security/0/bearerAuth").isArray());
        var content = operation.at("/responses/200/content");
        assertFalse(content.isEmpty());
        for (var media : content) {
            assertEquals("array", media.at("/schema/type").asText());
            assertEquals("#/components/schemas/EventResponseDTO", media.at("/schema/items/$ref").asText());
        }
        assertTrue(operation.get("description").asText().contains("ACCEPTED"));
    }

    private List<String> ids(String auth, UUID queryUserId) throws Exception {
        var request = get("/events/my").header("Authorization", auth);
        if (queryUserId != null) request.param("userId", queryUserId.toString());
        var result = mvc.perform(request).andExpect(status().isOk()).andReturn();
        return extractIds(result.getResponse().getContentAsString());
    }

    private List<String> extractIds(String json) {
        List<String> ids = new ArrayList<>();
        for (var event : mapper.readTree(json)) ids.add(event.get("id").asText());
        return ids;
    }

    private User user() {
        String name = UUID.randomUUID().toString();
        User user = new User(name + "@example.test", name, null, null, null);
        user.setRole(Role.USER);
        user.setPassword("unused");
        return users.saveAndFlush(user);
    }

    private String authorization(User user) {
        String token = sessions.openSession(user.getId(), "My events test").accessToken();
        users.flush();
        return "Bearer " + token;
    }

    private Event event(User owner, String name) {
        return events.createEvent(owner.getId(), new CreateEventRequestDTO(name, "Description", Instant.parse("2027-01-15T17:30:00Z")));
    }

    private void member(Event event, User user, String status) {
        jdbc.update("insert into user_events(user_id,event_id,status) values (?,?,?) on conflict(user_id,event_id) do update set status=excluded.status",
                user.getId(), event.getId(), status);
    }
}
