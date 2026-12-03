# EventHub

> 🚧 **Work in Progress**
>
> EventHub is currently under active development. Features, API routes, and project structure may change.

EventHub is a full-stack application for organizing events, inviting participants, coordinating dates, managing tasks, and communicating within events.

## Tech Stack

### Backend
- Java 26
- Spring Boot 4.1
- Spring Security
- OAuth2 Resource Server
- JWT authentication
- Spring Data JPA
- Hibernate
- PostgreSQL
- Flyway
- Maven

### Frontend
- Next.js
- React
- TypeScript
- Zustand
- TanStack Form
- Zod

### Infrastructure
- Docker
- Docker Compose
- Adminer

## Features

### Implemented
- User registration
- User login
- Access JWT authentication
- Refresh token authentication using HttpOnly cookies
- Protected API routes
- Public user profiles
- Current user profile
- Profile editing
- Password changing
- Account deletion

### Planned / In Progress
- Event creation and management
- Event invitations
- Event participants
- Date voting
- Event tasks
- Comments

## API Documentation

With the existing `backend/.env` configured, run this from the repository root:

```sh
docker compose up -d
```

Open [Swagger UI](http://localhost:8082). The OpenAPI specification is available as [JSON](http://localhost:8082/v3/api-docs) and [YAML](http://localhost:8082/v3/api-docs.yaml).

The `swagger` container proxies Swagger UI and API requests to the existing backend. The backend runs on port 8080, PostgreSQL on 5432, and Adminer on 8081.

To try a protected route, run `POST /auth/login` in Swagger UI, copy the `accessToken` from the response, and enter it under **Authorize → bearerAuth**. Swagger UI adds the `Bearer` prefix. For `POST /auth/refresh`, the browser sends the HttpOnly cookie from login on the same origin.

### Sessions and logout

Each registration or login creates a separate session. Access JWTs contain its `sid`, and protected API requests check that the session is active. PostgreSQL stores the refresh token's SHA-256 hash. Sessions expire according to `app.jwt.refresh-ttl`, currently 14 days from login.

| Endpoint | Behavior |
| --- | --- |
| `GET /auth/sessions` | List your active sessions, including the current session and browser metadata. |
| `POST /auth/logout` | Revoke the current session and clear its refresh cookie. |
| `DELETE /auth/sessions/{id}` | Revoke one of your sessions. Another user's session returns `404 SESSION_NOT_FOUND`. |
| `POST /auth/logout-all` | Revoke all your sessions and clear the current browser's refresh cookie. |

These endpoints require an active access token. Refresh an expired access token before using them. The frontend clears its stored access token after logout.

Every successful refresh sends a replacement HttpOnly cookie at `/auth/refresh`. The client must retain this cookie and send refresh requests without an expired Authorization header. If parallel refresh requests reuse a token within five seconds of rotation, the duplicate receives `409 REFRESH_TOKEN_ALREADY_USED` without changing the cookie. Wait for the successful request and retry with its updated cookie. Older refresh tokens reused outside that window revoke their session. Session expiry is fixed at login and does not extend on refresh.

After upgrading to session-backed tokens, users must log in again. Tokens issued before this upgrade have no session association.

When frontend sources are present, start the frontend with `docker compose --profile frontend up -d`.
