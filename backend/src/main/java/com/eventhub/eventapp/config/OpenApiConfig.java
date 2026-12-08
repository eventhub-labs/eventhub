package com.eventhub.eventapp.config;

import com.eventhub.eventapp.common.exception.ErrorCode;
import com.eventhub.eventapp.common.exception.dto.ErrorResponseDTO;
import com.eventhub.eventapp.common.exception.dto.ValidationErrorResponseDTO;
import io.swagger.v3.core.converter.ModelConverters;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.PathItem.HttpMethod;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.examples.Example;
import io.swagger.v3.oas.models.responses.ApiResponse;
import org.springdoc.core.customizers.OpenApiCustomizer;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Arrays;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Configuration
public class OpenApiConfig {
    public static final String BEARER_AUTH = "bearerAuth";
    public static final String REFRESH_COOKIE = "refreshCookie";

    @Bean
    public OpenAPI eventHubOpenApi() {
        Components components = new Components();
        return new OpenAPI()
                .info(new Info()
                        .title("EventHub API")
                        .version("0.0.1-SNAPSHOT")
                        .description("Errors include a stable code for frontend logic. Message text may change.\n\n"
                                + "| Code | HTTP status | Meaning |\n| --- | --- | --- |\n"
                                + Arrays.stream(ErrorCode.values())
                                .map(code -> "| " + code.name() + " | " + code.getStatus().value()
                                        + " | " + code.getDescription() + " |")
                                .collect(Collectors.joining("\n"))))
                .components(components
                        .addSecuritySchemes(BEARER_AUTH, new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Access token returned by login, registration, or refresh."))
                        .addSecuritySchemes(REFRESH_COOKIE, new SecurityScheme()
                                .type(SecurityScheme.Type.APIKEY)
                                .in(SecurityScheme.In.COOKIE)
                                .name("refreshToken")
                                .description("HttpOnly cookie set by login or registration.")));
    }

    @Bean
    public OpenApiCustomizer apiErrorResponses() {
        return api -> {
            ModelConverters.getInstance().readAll(ErrorResponseDTO.class).forEach(api.getComponents()::addSchemas);
            ModelConverters.getInstance().readAll(ValidationErrorResponseDTO.class).forEach(api.getComponents()::addSchemas);
            api.getPaths().forEach((path, item) -> item.readOperationsMap().forEach((method, operation) -> {
                var responses = operation.getResponses();
                responses.addApiResponse("500", errorResponse(ErrorCode.INTERNAL_ERROR));
                List<ErrorCode> unauthorized = new ArrayList<>();
                unauthorized.add(ErrorCode.INVALID_ACCESS_TOKEN);
                if (operation.getSecurity() != null && operation.getSecurity().stream()
                        .anyMatch(requirement -> requirement.containsKey(BEARER_AUTH))) {
                    unauthorized.add(ErrorCode.AUTHENTICATION_REQUIRED);
                    responses.addApiResponse("403", errorResponse(ErrorCode.ACCESS_DENIED));
                }
                if (path.startsWith("/users")) {
                    responses.addApiResponse("404", errorResponse(ErrorCode.USER_NOT_FOUND));
                }
                if (path.equals("/users/me/img") && method == HttpMethod.GET) {
                    responses.addApiResponse("404", errorResponse(ErrorCode.USER_NOT_FOUND, ErrorCode.AVATAR_NOT_FOUND));
                }
                if (path.equals("/auth/login") || path.equals("/users/me/password")
                        || (path.equals("/users/me") && method == HttpMethod.DELETE)) {
                    unauthorized.add(ErrorCode.INVALID_CREDENTIALS);
                }
                if (path.equals("/users/me") && method == HttpMethod.DELETE) {
                    responses.addApiResponse("409", errorResponse(ErrorCode.USER_OWNS_EVENTS));
                }
                if (path.startsWith("/events")) {
                    responses.addApiResponse("403", errorResponse(ErrorCode.ACCESS_DENIED, ErrorCode.EVENT_ACCESS_DENIED));
                    responses.addApiResponse("404", path.contains("{transferId}")
                            ? errorResponse(ErrorCode.EVENT_NOT_FOUND, ErrorCode.USER_NOT_FOUND, ErrorCode.OWNERSHIP_TRANSFER_NOT_FOUND)
                            : errorResponse(ErrorCode.EVENT_NOT_FOUND, ErrorCode.USER_NOT_FOUND));
                    if (path.endsWith("/ownership-transfers") && method == HttpMethod.POST) {
                        responses.addApiResponse("409", errorResponse(ErrorCode.OWNERSHIP_TRANSFER_PENDING,
                                ErrorCode.TRANSFER_RECIPIENT_NOT_ACCEPTED));
                    } else if (path.endsWith("/accept")) {
                        responses.addApiResponse("409", errorResponse(ErrorCode.TRANSFER_RECIPIENT_NOT_ACCEPTED));
                    }
                }
                if (path.equals("/auth/refresh")) {
                    unauthorized.add(ErrorCode.INVALID_REFRESH_TOKEN);
                    responses.addApiResponse("409", errorResponse(ErrorCode.REFRESH_TOKEN_ALREADY_USED));
                }
                if (path.equals("/auth/sessions/{id}")) {
                    responses.addApiResponse("404", errorResponse(ErrorCode.SESSION_NOT_FOUND));
                }
                responses.addApiResponse("401", errorResponse(unauthorized.toArray(ErrorCode[]::new)));
                if (path.equals("/auth/register") || (path.equals("/users/me")
                        && method == HttpMethod.PATCH)) {
                    responses.addApiResponse("409", errorResponse(ErrorCode.USER_ALREADY_EXISTS));
                }
                ApiResponse badRequest = path.startsWith("/events") && operation.getRequestBody() != null
                        ? errorResponse(ErrorCode.INVALID_REQUEST, ErrorCode.INVALID_EVENT)
                        : errorResponse(ErrorCode.INVALID_REQUEST);
                if (operation.getRequestBody() != null && !path.equals("/users/me/img")) {
                    MediaType media = badRequest.getContent().get("application/json");
                    media.setSchema(new Schema<>().oneOf(List.of(
                            new Schema<>().$ref("#/components/schemas/ErrorResponseDTO"),
                            new Schema<>().$ref("#/components/schemas/ValidationErrorResponseDTO"))));
                    media.addExamples("VALIDATION_ERROR", new Example().summary(ErrorCode.VALIDATION_ERROR.getDescription())
                            .value(Map.of("code", "VALIDATION_ERROR", "errors", Map.of("email", "must be a well-formed email address"))));
                    badRequest.setDescription(badRequest.getDescription() + ", VALIDATION_ERROR. See examples.");
                }
                responses.addApiResponse("400", badRequest);
                if (operation.getRequestBody() != null) {
                    responses.addApiResponse("415", errorResponse(ErrorCode.UNSUPPORTED_MEDIA_TYPE));
                }
                if (path.equals("/users/me/img") && method == HttpMethod.PATCH) {
                    responses.addApiResponse("413", errorResponse(ErrorCode.PAYLOAD_TOO_LARGE));
                }
            }));
        };
    }

    private ApiResponse errorResponse(ErrorCode... codes) {
        MediaType media = new MediaType().schema(new Schema<>().$ref("#/components/schemas/ErrorResponseDTO"));
        for (ErrorCode code : codes) {
            media.addExamples(code.name(), new Example().summary(code.getDescription())
                    .value(Map.of("code", code.name(), "message", code.getDescription())));
        }
        return new ApiResponse()
                .description(Arrays.stream(codes).map(Enum::name).collect(Collectors.joining(", ")))
                .content(new Content().addMediaType("application/json", media));
    }
}
