package com.eventhub.eventapp.user.service;

import com.eventhub.eventapp.auth.service.SessionService;
import com.eventhub.eventapp.user.domain.Role;
import com.eventhub.eventapp.user.domain.User;
import com.eventhub.eventapp.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import tools.jackson.databind.ObjectMapper;

import java.util.Map;
import java.util.List;
import java.util.UUID;
import java.time.Instant;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ProfileTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired UserRepository users;
    @Autowired SessionService sessions;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    @Test
    void creationTimeIsPersistedReturnedInBothProfilesAndUnchangedByEditing() throws Exception {
        Instant before = Instant.now();
        User user = createUser();
        UUID userId = user.getId();
        String auth = authorization(user);
        users.flush();
        Instant createdAt = jdbc.queryForObject("select created_at from users where id = ?",
                (rs, row) -> rs.getTimestamp(1).toInstant(), userId);
        assertNotNull(createdAt);
        assertFalse(createdAt.isBefore(before.minusMillis(1)));
        assertFalse(createdAt.isAfter(Instant.now().plusMillis(1)));
        entityManager.clear();
        var result = mvc.perform(get("/users/me").header("Authorization", auth)).andExpect(status().isOk()).andReturn();
        var profile = mapper.readTree(result.getResponse().getContentAsString());
        assertEquals(createdAt, Instant.parse(profile.get("createdAt").asText()));
        assertFalse(profile.has("created_at"));
        mvc.perform(get("/users/" + userId + "/profile").header("Authorization", auth))
                .andExpect(status().isOk()).andExpect(jsonPath("$.createdAt").value(profile.get("createdAt").asText()));
        mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"aboutMe\":\"Updated biography\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.createdAt").value(profile.get("createdAt").asText()));
        users.flush();
        entityManager.clear();
        assertEquals(createdAt, users.findById(userId).orElseThrow().getCreatedAt());
    }

    @Test
    void historicalAccountsKeepUnknownCreationTimeAfterEditing() throws Exception {
        User user = createUser();
        UUID userId = user.getId();
        String auth = authorization(user);
        users.flush();
        jdbc.update("update users set created_at = null where id = ?", userId);
        entityManager.clear();
        mvc.perform(get("/users/me").header("Authorization", auth)).andExpect(status().isOk())
                .andExpect(jsonPath("$.createdAt").isEmpty());
        mvc.perform(get("/users/" + userId + "/profile").header("Authorization", auth))
                .andExpect(status().isOk()).andExpect(jsonPath("$.createdAt").isEmpty());
        mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Updated name\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.createdAt").isEmpty());
        users.flush();
        assertNull(jdbc.queryForObject("select created_at from users where id = ?", java.sql.Timestamp.class, userId));
    }

    @Test
    void biographySupports1000CharactersAndAppearsInPrivateAndPublicProfiles() throws Exception {
        User user = createUser();
        String auth = authorization(user);
        mvc.perform(get("/users/me").header("Authorization", auth)).andExpect(status().isOk())
                .andExpect(jsonPath("$.aboutMe").isEmpty());
        String biography = "я".repeat(1000);
        mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("aboutMe", biography))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.aboutMe").value(biography));
        users.flush();
        assertEquals(biography, jdbc.queryForObject("select about_me from users where id = ?", String.class, user.getId()));
        mvc.perform(get("/users/me").header("Authorization", auth)).andExpect(status().isOk())
                .andExpect(jsonPath("$.aboutMe").value(biography));
        String otherAuth = authorization(createUser());
        mvc.perform(get("/users/" + user.getId() + "/profile").header("Authorization", otherAuth))
                .andExpect(status().isOk()).andExpect(jsonPath("$.aboutMe").value(biography))
                .andExpect(jsonPath("$.email").doesNotExist()).andExpect(jsonPath("$.password").doesNotExist());
        mvc.perform(get("/users/me").header("Authorization", otherAuth)).andExpect(status().isOk())
                .andExpect(jsonPath("$.aboutMe").isEmpty());
    }

    @Test
    void emptyEmailAndBlankOrShortUsernamesAreRejectedWithoutChangingAccount() throws Exception {
        User user = createUser();
        String auth = authorization(user), originalEmail = user.getEmail(), originalUsername = user.getUsername();
        for (String value : List.of("", "   ", "invalid")) {
            mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                            .content(mapper.writeValueAsString(Map.of("email", value))))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                    .andExpect(jsonPath("$.errors.email").exists());
        }
        for (String value : List.of("", "   ", " ab ")) {
            mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                            .content(mapper.writeValueAsString(Map.of("username", value))))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.username").exists());
        }
        assertEquals(originalEmail, users.findById(user.getId()).orElseThrow().getEmail());
        assertEquals(originalUsername, users.findById(user.getId()).orElseThrow().getUsername());
    }

    @Test
    void profileValuesAreNormalizedAndConflictsHaveDistinctCodes() throws Exception {
        User user = createUser(), other = createUser();
        String auth = authorization(user);
        String email = UUID.randomUUID() + "@example.test", username = UUID.randomUUID().toString();
        mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", "  " + email.toUpperCase(java.util.Locale.ROOT) + "  ",
                                "username", "  " + username + "  ", "name", "  Jane  ", "surname", "  Doe  ", "phone", "  +12345678901  "))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.username").value(username)).andExpect(jsonPath("$.name").value("Jane"))
                .andExpect(jsonPath("$.surname").value("Doe")).andExpect(jsonPath("$.phone").value("+12345678901"));
        mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("username", "  " + username + "  "))))
                .andExpect(status().isOk());
        mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", " " + other.getEmail() + " "))))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("EMAIL_ALREADY_TAKEN"));
        mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("username", " " + other.getUsername() + " "))))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("USERNAME_ALREADY_TAKEN"));
        assertEquals(email, users.findById(user.getId()).orElseThrow().getEmail());
        assertEquals(username, users.findById(user.getId()).orElseThrow().getUsername());
    }

    @Test
    void optionalContactAndNameFieldsCanBeClearedWhileNullOrOmittedFieldsAreUnchanged() throws Exception {
        User user = createUser();
        user.setName("Jane"); user.setSurname("Doe"); user.setPhone("+12345678901");
        users.flush();
        String auth = authorization(user);
        for (String request : new String[]{"{}", "{\"phone\":null,\"name\":null,\"surname\":null}"}) {
            mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON).content(request))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.phone").value("+12345678901"))
                    .andExpect(jsonPath("$.name").value("Jane")).andExpect(jsonPath("$.surname").value("Doe"));
        }
        mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"\",\"name\":\"  \",\"surname\":\"\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.phone").isEmpty())
                .andExpect(jsonPath("$.name").isEmpty()).andExpect(jsonPath("$.surname").isEmpty());
        users.flush();
        entityManager.clear();
        User reloaded = users.findById(user.getId()).orElseThrow();
        assertNull(reloaded.getPhone()); assertNull(reloaded.getName()); assertNull(reloaded.getSurname());
        mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"12345\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.phone").exists());
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void concurrentClaimsReturnTheCorrectConflictCode() throws Exception {
        for (String field : List.of("email", "username")) {
            User first = createUser(), second = createUser();
            try {
                String firstAuth = authorization(first), secondAuth = authorization(second);
                String value = UUID.randomUUID().toString() + (field.equals("email") ? "@example.test" : "");
                String request = mapper.writeValueAsString(Map.of(field, value));
                CyclicBarrier barrier = new CyclicBarrier(2);
                try (var executor = Executors.newFixedThreadPool(2)) {
                    var one = executor.submit(() -> {
                        barrier.await(10, TimeUnit.SECONDS);
                        return mvc.perform(patch("/users/me").header("Authorization", firstAuth)
                                        .contentType(MediaType.APPLICATION_JSON).content(request)).andReturn().getResponse();
                    });
                    var two = executor.submit(() -> {
                        barrier.await(10, TimeUnit.SECONDS);
                        return mvc.perform(patch("/users/me").header("Authorization", secondAuth)
                                        .contentType(MediaType.APPLICATION_JSON).content(request)).andReturn().getResponse();
                    });
                    var firstResponse = one.get(20, TimeUnit.SECONDS);
                    var secondResponse = two.get(20, TimeUnit.SECONDS);
                    assertTrue((firstResponse.getStatus() == 200 && secondResponse.getStatus() == 409)
                            || (firstResponse.getStatus() == 409 && secondResponse.getStatus() == 200));
                    var conflict = firstResponse.getStatus() == 409 ? firstResponse : secondResponse;
                    assertEquals(field.equals("email") ? "EMAIL_ALREADY_TAKEN" : "USERNAME_ALREADY_TAKEN",
                            mapper.readTree(conflict.getContentAsString()).get("code").asText());
                }
            } finally {
                users.deleteById(first.getId());
                users.deleteById(second.getId());
            }
        }
    }

    @Test
    void omittedOrNullBiographyIsUnchangedAndEmptyStringClearsIt() throws Exception {
        User user = createUser();
        user.setAboutMe("Existing biography");
        users.flush();
        String auth = authorization(user);
        for (String request : new String[]{"{\"name\":\"New name\"}", "{\"aboutMe\":null}"}) {
            mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON).content(request))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.aboutMe").value("Existing biography"));
        }
        mvc.perform(patch("/users/me").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"aboutMe\":\"\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.aboutMe").value(""));
        users.flush();
        assertEquals("", jdbc.queryForObject("select about_me from users where id = ?", String.class, user.getId()));
    }

    @Test
    void oversizedBiographyRejectsEntireUpdateWithFieldValidationError() throws Exception {
        User user = createUser();
        user.setAboutMe("Existing biography");
        users.flush();
        mvc.perform(patch("/users/me").header("Authorization", authorization(user)).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("aboutMe", "a".repeat(1001), "name", "Must not change"))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.aboutMe").exists());
        users.flush();
        assertEquals("Existing biography", jdbc.queryForObject("select about_me from users where id = ?", String.class, user.getId()));
        assertNull(users.findById(user.getId()).orElseThrow().getName());
    }

    @Test
    void swaggerIncludesBiographyLimitAndResponseFields() throws Exception {
        var result = mvc.perform(get("/v3/api-docs")).andExpect(status().isOk()).andReturn();
        var spec = mapper.readTree(result.getResponse().getContentAsString());
        assertEquals(1000, spec.at("/components/schemas/ModifyProfileRequestDTO/properties/aboutMe/maxLength").asInt());
        assertTrue(spec.at("/components/schemas/FullProfileInfoResponseDTO/properties/aboutMe").isObject());
        assertTrue(spec.at("/components/schemas/PublicUserProfileResponseDTO/properties/aboutMe").isObject());
        assertEquals("date-time", spec.at("/components/schemas/FullProfileInfoResponseDTO/properties/createdAt/format").asText());
        assertTrue(spec.at("/components/schemas/FullProfileInfoResponseDTO/properties/createdAt/readOnly").asBoolean());
        assertEquals("date-time", spec.at("/components/schemas/PublicUserProfileResponseDTO/properties/createdAt/format").asText());
        assertTrue(spec.at("/components/schemas/ModifyProfileRequestDTO/properties/createdAt").isMissingNode());
        assertTrue(spec.at("/components/schemas/FullProfileInfoResponseDTO/properties/created_at").isMissingNode());
        assertTrue(spec.at("/paths/~1users~1me/patch/responses/409/content/application~1json/examples/EMAIL_ALREADY_TAKEN").isObject());
        assertTrue(spec.at("/paths/~1users~1me/patch/responses/409/content/application~1json/examples/USERNAME_ALREADY_TAKEN").isObject());
    }

    private User createUser() {
        String name = UUID.randomUUID().toString();
        User user = new User(name + "@example.test", name, null, null, null);
        user.setRole(Role.USER);
        user.setPassword("unused");
        return users.saveAndFlush(user);
    }

    private String authorization(User user) {
        return "Bearer " + sessions.openSession(user.getId(), "Profile test").accessToken();
    }
}
