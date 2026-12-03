package com.eventhub.eventapp.common.exception;

import com.eventhub.eventapp.auth.service.SessionService;
import com.eventhub.eventapp.config.ApiSecurityErrorHandler;
import com.eventhub.eventapp.event.exception.EventAccessDeniedException;
import com.eventhub.eventapp.event.exception.EventNotFoundException;
import com.eventhub.eventapp.event.exception.InvalidEventException;
import com.eventhub.eventapp.user.domain.Role;
import com.eventhub.eventapp.user.domain.User;
import com.eventhub.eventapp.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.util.UUID;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ApiErrorTests {
    @Autowired
    private MockMvc mvc;
    @Autowired
    private UserRepository users;
    @Autowired
    private SessionService sessionService;
    @Autowired
    private ObjectMapper mapper;
    @Autowired
    private GlobalExceptionHandler handler;
    @Autowired
    private ApiSecurityErrorHandler securityErrors;
    @Autowired
    @Qualifier("accessJwtEncoder")
    private JwtEncoder accessEncoder;

    @Test
    void loginAndRefreshHaveDistinctUnauthorizedCodes() throws Exception {
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"missing@example.test\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.message").value("Invalid email or password"));
        mvc.perform(post("/auth/refresh"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_REFRESH_TOKEN"));
    }

    @Test
    void securityErrorsReturnJsonAndKeepBearerHeaders() throws Exception {
        mvc.perform(get("/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", org.hamcrest.Matchers.startsWith("Bearer")))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));
        mvc.perform(get("/users/me").header("Authorization", "Bearer invalid"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().exists("WWW-Authenticate"))
                .andExpect(jsonPath("$.code").value("INVALID_ACCESS_TOKEN"));
    }

    @Test
    void expiredAccessTokenAndForbiddenRequestsHaveStableCodes() throws Exception {
        Instant now = Instant.now();
        String expired = accessEncoder.encode(JwtEncoderParameters.from(JwtClaimsSet.builder()
                .subject(UUID.randomUUID().toString())
                .issuedAt(now.minusSeconds(600))
                .expiresAt(now.minusSeconds(120))
                .build())).getTokenValue();
        mvc.perform(get("/users/me").header("Authorization", "Bearer " + expired))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_ACCESS_TOKEN"));

        MockHttpServletResponse response = new MockHttpServletResponse();
        securityErrors.handle(new MockHttpServletRequest(), response, new AccessDeniedException("Denied"));
        assertEquals(403, response.getStatus());
        assertEquals("ACCESS_DENIED", mapper.readTree(response.getContentAsString()).get("code").asText());
    }

    @Test
    void validationKeepsFieldErrorsAndMalformedJsonHasACode() throws Exception {
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"invalid\",\"password\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.password").exists());
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content("{"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
    }

    @Test
    void conflictAndMissingUserKeepTheirHttpStatuses() throws Exception {
        User user = createUser();
        mvc.perform(post("/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(java.util.Map.of(
                                "email", user.getEmail(), "username", user.getUsername(), "password", "password123"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("USER_ALREADY_EXISTS"));
        mvc.perform(get("/users/" + UUID.randomUUID() + "/profile")
                        .header("Authorization", "Bearer " + sessionService.openSession(user.getId(), "Test").accessToken()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("USER_NOT_FOUND"));
    }

    @Test
    void frameworkErrorsKeepHeadersAndUseTheApiFormat() throws Exception {
        String token = sessionService.openSession(createUser().getId(), "Test").accessToken();
        mvc.perform(get("/users/not-a-uuid/profile").header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        mvc.perform(post("/users/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(header().exists("Allow"))
                .andExpect(jsonPath("$.code").value("METHOD_NOT_ALLOWED"));
        mvc.perform(get("/missing-route").header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));
    }

    @Test
    void eventExceptionsAreMappedBeforeEventControllersAreAdded() {
        assertEquals(ErrorCode.EVENT_NOT_FOUND,
                handler.handleEventNotFound(new EventNotFoundException("Missing")).getBody().code());
        assertEquals(403,
                handler.handleEventAccessDenied(new EventAccessDeniedException("Denied")).getStatusCode().value());
        assertEquals(ErrorCode.INVALID_EVENT,
                handler.handleInvalidEvent(new InvalidEventException("Invalid")).getBody().code());
    }

    @Test
    void swaggerContainsTheCatalogueAndOperationSpecificExamples() throws Exception {
        var result = mvc.perform(get("/v3/api-docs")).andExpect(status().isOk()).andReturn();
        var spec = mapper.readTree(result.getResponse().getContentAsString());
        assertTrue(spec.at("/info/description").asText().contains("EVENT_ACCESS_DENIED"));
        assertTrue(spec.at("/components/schemas/ErrorResponseDTO/properties/code").isObject());
        assertTrue(spec.at("/components/schemas/ErrorCode/enum").toString().contains("INVALID_REFRESH_TOKEN"));
        assertTrue(spec.at("/components/schemas/ErrorCode/enum").toString().contains("EVENT_NOT_FOUND"));
        assertTrue(spec.at("/paths/~1auth~1login/post/responses/401/content/application~1json/examples/INVALID_CREDENTIALS").isObject());
        assertTrue(spec.at("/paths/~1auth~1refresh/post/responses/401/content/application~1json/examples/INVALID_REFRESH_TOKEN").isObject());
        assertTrue(spec.at("/paths/~1auth~1login/post/responses/400/content/application~1json/examples/VALIDATION_ERROR").isObject());
        assertTrue(spec.at("/paths/~1auth~1register/post/responses/201/content").isObject());
        for (var reference : spec.findValues("$ref")) {
            String ref = reference.asText();
            if (ref.startsWith("#/")) {
                assertTrue(!spec.at(ref.substring(1)).isMissingNode(), "Unresolved OpenAPI reference: " + ref);
            }
        }
    }

    private User createUser() {
        String name = UUID.randomUUID().toString();
        User user = new User(name + "@example.test", name, null, null, null);
        user.setRole(Role.USER);
        user.setPassword("unused");
        return users.saveAndFlush(user);
    }
}
