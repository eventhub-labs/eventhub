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
    void confirmationTransfersPermissionsAndDeletionPreservesCommentsButRemovesVotesAndSessions() throws Exception {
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
        UUID transfer = offer(event, owner, recipient);
        error(auth(delete("/users/me"), owner), Map.of("password", owner.password()), 409, "USER_OWNS_EVENTS");
        mvc.perform(auth(patch("/events/" + event), owner).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Still owned\"}"))
                .andExpect(status().isOk());
        mvc.perform(auth(post(transferPath(event, transfer) + "/accept"), recipient)).andExpect(status().isOk())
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
    void onlyOwnerMayOfferAndOnlySelectedAcceptedParticipantMayConfirm() throws Exception {
        Account owner = register(), target = register(), stranger = register();
        UUID event = create(owner);
        error(auth(post("/events/" + event + "/ownership-transfers"), owner), Map.of("recipientUserId", owner.id()), 400, "INVALID_EVENT");
        for (String membership : List.of("INVITED", "DECLINED")) {
            participate(event, target, membership);
            error(auth(post("/events/" + event + "/ownership-transfers"), owner), Map.of("recipientUserId", target.id()), 409, "TRANSFER_RECIPIENT_NOT_ACCEPTED");
        }
        participate(event, target, "ACCEPTED");
        error(auth(post("/events/" + event + "/ownership-transfers"), stranger), Map.of("recipientUserId", target.id()), 403, "EVENT_ACCESS_DENIED");
        UUID transfer = offer(event, owner, target);
        error(auth(post("/events/" + event + "/ownership-transfers"), owner), Map.of("recipientUserId", target.id()), 409, "OWNERSHIP_TRANSFER_PENDING");
        mvc.perform(auth(post(transferPath(event, transfer) + "/accept"), stranger)).andExpect(status().isForbidden());
        mvc.perform(auth(delete(transferPath(event, transfer)), target)).andExpect(status().isForbidden());
        mvc.perform(auth(get("/events/ownership-transfers/incoming"), target)).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(transfer.toString()));
        participate(event, target, "DECLINED");
        mvc.perform(auth(post(transferPath(event, transfer) + "/accept"), target)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("TRANSFER_RECIPIENT_NOT_ACCEPTED"));
        assertEquals(owner.id(), events.findById(event).orElseThrow().getOwnerUserId());
    }

    @Test
    void cancellationDeclineAndStaleConfirmationDoNotAffectReplacementOffer() throws Exception {
        Account owner = register(), target = register();
        UUID event = create(owner);
        participate(event, target, "ACCEPTED");
        UUID first = offer(event, owner, target);
        mvc.perform(auth(delete(transferPath(event, first)), owner)).andExpect(status().isNoContent());
        UUID second = offer(event, owner, target);
        mvc.perform(auth(post(transferPath(event, first) + "/accept"), target)).andExpect(status().isNotFound());
        mvc.perform(auth(post(transferPath(event, second) + "/decline"), target)).andExpect(status().isNoContent());
        mvc.perform(auth(get("/events/" + event + "/ownership-transfers/current"), owner)).andExpect(status().isNoContent());
        UUID third = offer(event, owner, target);
        mvc.perform(auth(post(transferPath(event, third) + "/accept"), target)).andExpect(status().isOk());
        mvc.perform(auth(post(transferPath(event, third) + "/accept"), target)).andExpect(status().isNotFound());
    }

    @Test
    void deletingRecipientCancelsOfferWithoutDeletingOrTransferringEvent() throws Exception {
        Account owner = register(), target = register();
        UUID event = create(owner);
        participate(event, target, "ACCEPTED");
        offer(event, owner, target);
        mvc.perform(body(auth(delete("/users/me"), target), Map.of("password", target.password()))).andExpect(status().isNoContent());
        assertEquals(owner.id(), events.findById(event).orElseThrow().getOwnerUserId());
        assertEquals(0, count("select count(*) from event_ownership_transfers where event_id = ?", event));
    }

    @Test
    void existingEventsAreBackfilledAndSwaggerDescribesErrorsAndConfirmation() throws Exception {
        assertEquals(0, jdbc.queryForObject("select count(*) from events where owner_user_id is null", Integer.class));
        assertTrue(jdbc.queryForObject("select count(*) from events where owner_user_id = creator_user_id", Integer.class) > 0);
        assertEquals(0, jdbc.queryForObject("select count(*) from events e left join user_events ue on ue.event_id=e.id and ue.user_id=e.owner_user_id and ue.status='ACCEPTED' where ue.user_id is null", Integer.class));
        JsonNode spec = json(mvc.perform(get("/v3/api-docs")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertTrue(spec.at("/paths/~1users~1me/delete/responses/409/content/application~1json/examples/USER_OWNS_EVENTS").isObject());
        assertTrue(spec.at("/paths/~1events~1{id}~1ownership-transfers~1current/get/responses/200/content").isObject());
        assertTrue(spec.at("/paths/~1events~1{id}~1ownership-transfers~1{transferId}~1accept/post/responses/409").isObject());
    }

    @Test
    void concurrentAcceptanceAndRecipientDeletionCannotLeaveAnOwnerlessEvent() throws Exception {
        Account owner = register(), target = register();
        UUID event = create(owner);
        participate(event, target, "ACCEPTED");
        UUID transfer = offer(event, owner, target);
        CyclicBarrier barrier = new CyclicBarrier(2);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var accept = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return mvc.perform(auth(post(transferPath(event, transfer) + "/accept"), target)).andReturn().getResponse().getStatus();
            });
            var remove = executor.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return mvc.perform(body(auth(delete("/users/me"), target), Map.of("password", target.password())))
                        .andReturn().getResponse().getStatus();
            });
            int accepted = accept.get(20, TimeUnit.SECONDS), deleted = remove.get(20, TimeUnit.SECONDS);
            assertTrue((accepted == 200 && deleted == 409)
                    || (deleted == 204 && List.of(401, 404).contains(accepted)), "accept=" + accepted + ", delete=" + deleted);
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
        mvc.perform(auth(get("/events/owned"), owner)).andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(id.toString()));
        return id;
    }

    private void participate(UUID event, Account user, String status) {
        jdbc.update("insert into user_events(user_id,event_id,status) values (?,?,?) on conflict(user_id,event_id) do update set status=excluded.status", user.id(), event, status);
    }

    private UUID offer(UUID event, Account owner, Account recipient) throws Exception {
        var result = mvc.perform(body(auth(post("/events/" + event + "/ownership-transfers"), owner), Map.of("recipientUserId", recipient.id())))
                .andExpect(status().isCreated()).andReturn();
        return UUID.fromString(json(result.getResponse().getContentAsString()).get("id").asText());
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

    private String transferPath(UUID event, UUID transfer) { return "/events/" + event + "/ownership-transfers/" + transfer; }
    private JsonNode json(String value) { return mapper.readTree(value); }
    private int count(String sql, UUID id) { return jdbc.queryForObject(sql, Integer.class, id); }
    private record Account(UUID id, String email, String password, String token, String refresh) {}
}
