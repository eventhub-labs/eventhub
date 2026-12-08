package com.eventhub.eventapp.event.service;

import com.eventhub.eventapp.event.repository.EventRepository;
import com.eventhub.eventapp.user.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class OwnershipTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired JdbcTemplate jdbc;
    @Autowired EventRepository events;
    @Autowired UserRepository users;
    @Autowired @Qualifier("accessJwtDecoder") JwtDecoder decoder;
    private final List<UUID> createdUsers = new ArrayList<>();
    private final List<UUID> createdEvents = new ArrayList<>();

    @AfterEach
    void cleanup() {
        createdEvents.forEach(events::deleteById);
        createdUsers.forEach(id -> { if (users.existsById(id)) users.deleteById(id); });
    }

    @Test
    void immediateTransferChangesPermissionsAndDeletionPreservesCommentsButRemovesVotesAndSessions() throws Exception {
        Account owner = register(), recipient = register();
        UUID event = create(owner);
        participate(event, recipient, "ACCEPTED");
        UUID comment = UUID.randomUUID(), variant = UUID.randomUUID();
        jdbc.update("insert into comments(id,user_id,event_id,text) values (?,?,?,?)", comment, owner.id(), event, "Keep this comment");
        jdbc.update("insert into votings(event_id) values (?)", event);
        jdbc.update("insert into date_variants(id,event_id,date) values (?,?,current_timestamp)", variant, event);
        jdbc.update("insert into user_date_votes(user_id,date_variant_id) values (?,?)", owner.id(), variant);
        JsonNode secondLogin = json(mvc.perform(body(post("/auth/login"), Map.of("email", owner.email(), "password", owner.password())))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        error(auth(delete("/users/me"), owner), Map.of("password", owner.password()), 409, "USER_OWNS_EVENTS");
        transfer(event, owner, recipient);
        mvc.perform(auth(get("/events/" + event), recipient)).andExpect(status().isOk())
                .andExpect(jsonPath("$.ownerUserId").value(recipient.id().toString()))
                .andExpect(jsonPath("$.creatorUserId").value(owner.id().toString()));
        mvc.perform(auth(get("/events/owned"), owner)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(auth(get("/events/owned"), recipient)).andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(event.toString()));
        mvc.perform(body(auth(patch("/events/" + event), recipient), Map.of("name", "New owner's event")))
                .andExpect(status().isOk());
        error(auth(patch("/events/" + event), owner), Map.of("name", "Denied"), 403, "EVENT_ACCESS_DENIED");
        error(auth(delete("/users/me"), owner), Map.of("password", "wrong-password"), 401, "INVALID_CREDENTIALS");
        mvc.perform(body(auth(delete("/users/me"), owner), Map.of("password", owner.password())))
                .andExpect(status().isNoContent()).andExpect(cookie().maxAge("refreshToken", 0))
                .andExpect(cookie().path("refreshToken", "/auth/refresh"));
        assertFalse(users.existsById(owner.id()));
        assertEquals(0, count("select count(*) from auth_sessions where user_id = ?", owner.id()));
        assertEquals(0, count("select count(*) from user_events where user_id = ?", owner.id()));
        assertEquals(0, count("select count(*) from user_date_votes where user_id = ?", owner.id()));
        mvc.perform(auth(get("/events/" + event + "/comments"), recipient)).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].text").value("Keep this comment"))
                .andExpect(jsonPath("$[0].authorId").isEmpty()).andExpect(jsonPath("$[0].authorDeleted").value(true))
                .andExpect(jsonPath("$[0].authorName").value("Deleted user"));
        mvc.perform(auth(get("/events/" + event), recipient)).andExpect(status().isOk())
                .andExpect(jsonPath("$.creatorUserId").isEmpty());
        mvc.perform(auth(get("/users/me"), owner)).andExpect(status().isUnauthorized());
        mvc.perform(get("/users/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + secondLogin.get("accessToken").asText()))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/auth/refresh").cookie(new Cookie("refreshToken", owner.refresh())))
                .andExpect(status().isUnauthorized());
        error(auth(delete("/users/me"), recipient), Map.of("password", recipient.password()), 409, "USER_OWNS_EVENTS");
        mvc.perform(auth(delete("/events/" + event), recipient)).andExpect(status().isNoContent());
        assertEquals(0, count("select count(*) from comments where id = ?", comment));
        mvc.perform(body(auth(delete("/users/me"), recipient), Map.of("password", recipient.password())))
                .andExpect(status().isNoContent());
    }

    @Test
    void onlyOwnerMayTransferAndRecipientMustBeAnAcceptedParticipant() throws Exception {
        Account owner = register(), target = register(), stranger = register();
        UUID event = create(owner);
        error(auth(patch(ownerPath(event)), owner), Map.of("ownerUserId", owner.id()), 400, "INVALID_EVENT");
        error(auth(patch(ownerPath(event)), owner), Map.of("ownerUserId", target.id()), 409, "TRANSFER_RECIPIENT_NOT_ACCEPTED");
        for (String membership : List.of("INVITED", "DECLINED")) {
            participate(event, target, membership);
            error(auth(patch(ownerPath(event)), owner), Map.of("ownerUserId", target.id()), 409, "TRANSFER_RECIPIENT_NOT_ACCEPTED");
        }
        participate(event, target, "ACCEPTED");
        error(auth(patch(ownerPath(event)), stranger), Map.of("ownerUserId", target.id()), 403, "EVENT_ACCESS_DENIED");
        error(auth(patch(ownerPath(event)), owner), Map.of("ownerUserId", UUID.randomUUID()), 404, "USER_NOT_FOUND");
        error(auth(patch(ownerPath(UUID.randomUUID())), owner), Map.of("ownerUserId", target.id()), 404, "EVENT_NOT_FOUND");
        error(auth(patch(ownerPath(event)), owner), Map.of(), 400, "VALIDATION_ERROR");
        error(auth(patch(ownerPath(event)), owner), Map.of("ownerUserId", "invalid"), 400, "INVALID_REQUEST");
        mvc.perform(patch(ownerPath(event)).contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(Map.of("ownerUserId", target.id())))).andExpect(status().isUnauthorized());
        assertEquals(owner.id(), events.findById(event).orElseThrow().getOwnerUserId());
    }

    @Test
    void formerOwnerRemainsAParticipantAndOnlyCurrentOwnerCanTransferAgain() throws Exception {
        Account owner = register(), target = register();
        UUID event = create(owner);
        participate(event, target, "ACCEPTED");
        transfer(event, owner, target);
        mvc.perform(auth(get("/events/" + event), owner)).andExpect(status().isOk());
        mvc.perform(auth(delete("/events/" + event), owner)).andExpect(status().isForbidden());
        error(auth(patch(ownerPath(event)), owner), Map.of("ownerUserId", target.id()), 403, "EVENT_ACCESS_DENIED");
        transfer(event, target, owner);
        assertEquals(owner.id(), events.findById(event).orElseThrow().getOwnerUserId());
    }

    @Test
    void deletionRemainsBlockedUntilEveryOwnedEventIsTransferred() throws Exception {
        Account owner = register(), target = register();
        UUID first = create(owner), second = create(owner);
        participate(first, target, "ACCEPTED");
        participate(second, target, "ACCEPTED");
        transfer(first, owner, target);
        error(auth(delete("/users/me"), owner), Map.of("password", owner.password()), 409, "USER_OWNS_EVENTS");
        transfer(second, owner, target);
        mvc.perform(body(auth(delete("/users/me"), owner), Map.of("password", owner.password())))
                .andExpect(status().isNoContent());
        assertEquals(target.id(), events.findById(first).orElseThrow().getOwnerUserId());
        assertEquals(target.id(), events.findById(second).orElseThrow().getOwnerUserId());
    }

    @Test
    void migrationKeepsExistingOwnersAndSwaggerOnlyExposesImmediateTransfer() throws Exception {
        assertEquals(0, jdbc.queryForObject("select count(*) from events where owner_user_id is null", Integer.class));
        assertTrue(jdbc.queryForObject("select count(*) from events where owner_user_id = creator_user_id", Integer.class) > 0);
        assertEquals(0, jdbc.queryForObject("select count(*) from events e left join user_events ue on ue.event_id=e.id and ue.user_id=e.owner_user_id and ue.status='ACCEPTED' where ue.user_id is null", Integer.class));
        assertNull(jdbc.queryForObject("select to_regclass('event_ownership_transfers')::text", String.class));
        JsonNode spec = json(mvc.perform(get("/v3/api-docs")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertTrue(spec.at("/paths/~1users~1me/delete/responses/409/content/application~1json/examples/USER_OWNS_EVENTS").isObject());
        assertTrue(spec.at("/paths/~1events~1{id}~1owner/patch/responses/200").isObject());
        assertTrue(spec.at("/paths/~1events~1{id}~1owner/patch/responses/409/content/application~1json/examples/TRANSFER_RECIPIENT_NOT_ACCEPTED").isObject());
        assertFalse(spec.get("paths").toString().contains("ownership-transfers"));
        assertFalse(spec.at("/info/description").asText().contains("OWNERSHIP_TRANSFER_PENDING"));
    }

    @Test
    void concurrentTransferAndRecipientDeletionCannotLeaveAnOwnerlessEvent() throws Exception {
        Account owner = register(), target = register();
        UUID event = create(owner);
        participate(event, target, "ACCEPTED");
        CyclicBarrier barrier = new CyclicBarrier(2);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var handover = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return mvc.perform(body(auth(patch(ownerPath(event)), owner), Map.of("ownerUserId", target.id())))
                        .andReturn().getResponse().getStatus();
            });
            var remove = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return mvc.perform(body(auth(delete("/users/me"), target), Map.of("password", target.password())))
                        .andReturn().getResponse().getStatus();
            });
            int transferred = handover.get(20, TimeUnit.SECONDS), deleted = remove.get(20, TimeUnit.SECONDS);
            assertTrue((transferred == 200 && deleted == 409) || (deleted == 204 && transferred == 404),
                    "transfer=" + transferred + ", delete=" + deleted);
            UUID finalOwner = events.findById(event).orElseThrow().getOwnerUserId();
            assertTrue(users.existsById(finalOwner));
            assertEquals(deleted == 204 ? owner.id() : target.id(), finalOwner);
        }
    }

    @Test
    void concurrentCreationAndDeletionCannotCreateAnEventForADeletedAccount() throws Exception {
        Account account = register();
        CyclicBarrier barrier = new CyclicBarrier(2);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var create = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return mvc.perform(body(auth(post("/events"), account), Map.of("name", "Concurrent creation")))
                        .andReturn().getResponse();
            });
            var remove = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return mvc.perform(body(auth(delete("/users/me"), account), Map.of("password", account.password())))
                        .andReturn().getResponse().getStatus();
            });
            var created = create.get(20, TimeUnit.SECONDS);
            if (created.getStatus() == 201) {
                createdEvents.add(UUID.fromString(json(created.getContentAsString()).get("id").asText()));
            }
            int deleted = remove.get(20, TimeUnit.SECONDS);
            assertTrue((created.getStatus() == 201 && deleted == 409)
                    || (deleted == 204 && List.of(401, 404).contains(created.getStatus())),
                    "create=" + created.getStatus() + ", delete=" + deleted);
            assertEquals(0, jdbc.queryForObject("select count(*) from events e left join users u on u.id=e.owner_user_id where u.id is null", Integer.class));
        }
    }

    @Test
    void concurrentTransfersByFormerOwnerCanOnlyHaveOneWinner() throws Exception {
        Account owner = register(), first = register(), second = register();
        UUID event = create(owner);
        participate(event, first, "ACCEPTED");
        participate(event, second, "ACCEPTED");
        CyclicBarrier barrier = new CyclicBarrier(2);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var one = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return mvc.perform(body(auth(patch(ownerPath(event)), owner), Map.of("ownerUserId", first.id())))
                        .andReturn().getResponse().getStatus();
            });
            var two = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return mvc.perform(body(auth(patch(ownerPath(event)), owner), Map.of("ownerUserId", second.id())))
                        .andReturn().getResponse().getStatus();
            });
            int firstStatus = one.get(20, TimeUnit.SECONDS), secondStatus = two.get(20, TimeUnit.SECONDS);
            assertTrue((firstStatus == 200 && secondStatus == 403) || (firstStatus == 403 && secondStatus == 200));
            assertEquals(firstStatus == 200 ? first.id() : second.id(), events.findById(event).orElseThrow().getOwnerUserId());
        }
    }

    private Account register() throws Exception {
        String email = UUID.randomUUID() + "@example.test", password = UUID.randomUUID().toString();
        var result = mvc.perform(body(post("/auth/register"), Map.of("email", email, "username", UUID.randomUUID().toString(), "password", password)))
                .andExpect(status().isCreated()).andReturn();
        String token = json(result.getResponse().getContentAsString()).get("accessToken").asText();
        UUID id = UUID.fromString(decoder.decode(token).getSubject());
        createdUsers.add(id);
        String cookie = result.getResponse().getHeader(HttpHeaders.SET_COOKIE);
        return new Account(id, email, password, token, cookie.substring("refreshToken=".length(), cookie.indexOf(';')));
    }

    private UUID create(Account owner) throws Exception {
        var result = mvc.perform(body(auth(post("/events"), owner), Map.of("name", "Ownership test")))
                .andExpect(status().isCreated()).andReturn();
        UUID id = UUID.fromString(json(result.getResponse().getContentAsString()).get("id").asText());
        createdEvents.add(id);
        mvc.perform(auth(get("/events/owned"), owner)).andExpect(status().isOk()).andExpect(jsonPath("$[*].id", org.hamcrest.Matchers.hasItem(id.toString())));
        return id;
    }

    private void participate(UUID event, Account user, String status) {
        jdbc.update("insert into user_events(user_id,event_id,status) values (?,?,?) on conflict(user_id,event_id) do update set status=excluded.status", user.id(), event, status);
    }

    private void transfer(UUID event, Account owner, Account recipient) throws Exception {
        mvc.perform(body(auth(patch(ownerPath(event)), owner), Map.of("ownerUserId", recipient.id())))
                .andExpect(status().isOk()).andExpect(jsonPath("$.ownerUserId").value(recipient.id().toString()));
    }

    private void error(MockHttpServletRequestBuilder request, Object body, int status, String code) throws Exception {
        mvc.perform(body(request, body)).andExpect(status().is(status)).andExpect(jsonPath("$.code").value(code));
    }

    private MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder request, Account account) {
        return request.header(HttpHeaders.AUTHORIZATION, "Bearer " + account.token());
    }

    private MockHttpServletRequestBuilder body(MockHttpServletRequestBuilder request, Object value) {
        return request.contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(value));
    }

    private String ownerPath(UUID event) { return "/events/" + event + "/owner"; }
    private JsonNode json(String value) { return mapper.readTree(value); }
    private int count(String sql, UUID id) { return jdbc.queryForObject(sql, Integer.class, id); }
    private record Account(UUID id, String email, String password, String token, String refresh) {}
}
