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

With the backend running on port 8080, open [Swagger UI](http://localhost:8080/swagger-ui.html).
The OpenAPI specification is available as [JSON](http://localhost:8080/v3/api-docs) and [YAML](http://localhost:8080/v3/api-docs.yaml).

To try a protected route, run `POST /auth/login` in Swagger UI, copy the `accessToken` from the response, and enter it under **Authorize → bearerAuth**. Swagger UI adds the `Bearer` prefix. For `POST /auth/refresh`, the browser sends the HttpOnly cookie from login on the same origin.

### Swagger on Docker port 8082

With Docker Compose 2.24.4 or later and `backend/.env` configured, run this from the repository root:

```sh
docker compose -p eventhub-swagger-local -f compose.yaml -f backend/compose.swagger.yaml up -d --build backend
```

Open [Swagger UI](http://127.0.0.1:8082/swagger-ui.html) or the [OpenAPI JSON](http://127.0.0.1:8082/v3/api-docs). This Compose project runs the backend with its own PostgreSQL container and volume. PostgreSQL is available only within the Compose network.
