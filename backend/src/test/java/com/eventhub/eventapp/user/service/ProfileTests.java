package com.eventhub.eventapp.user.service;

import com.eventhub.eventapp.auth.service.SessionService;
import com.eventhub.eventapp.user.domain.Role;
import com.eventhub.eventapp.user.domain.User;
import com.eventhub.eventapp.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.util.Map;
import java.util.UUID;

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
