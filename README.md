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

### Profile biography and avatar

`PATCH /users/me` accepts an optional `aboutMe` string of up to 1000 characters.
It is returned by both private and public profile endpoints. Omit it or send `null`
to keep the current text; send `""` to clear it. Existing accounts start with no biography.
Requests over the limit return `400 VALIDATION_ERROR` with `errors.aboutMe`.

Both profile responses include a read-only `createdAt` timestamp in ISO 8601 UTC.
New accounts record it automatically. Accounts that predate migration V7 return
`null`, since their original registration time was not recorded.

`DELETE /users/me/img` removes the current user's avatar and returns `204`, including
when it is already absent. `GET /users/me/img` returns `404 AVATAR_NOT_FOUND` when no
avatar is set or its file is missing. Unused uploaded files are cleaned up after commit.

Profile updates trim email, username, name, surname and phone before validation.
Email is lowercased and must not be empty; usernames must contain 3–100 characters.
Omitted or `null` values leave fields unchanged. Empty name, surname or phone strings
clear those fields to SQL `NULL`. An email conflict returns `409 EMAIL_ALREADY_TAKEN`;
a username conflict returns `409 USERNAME_ALREADY_TAKEN` (also during concurrent updates).
Registration keeps its existing `USER_ALREADY_EXISTS` response.

Profile photo uploads accept decoded JPEG and PNG images up to 5 MiB (5242880 bytes)
and 25 million pixels. The server checks the bytes, not the filename or supplied MIME
type, and chooses the stored extension from the detected image format. Invalid images
return `400 INVALID_IMAGE`, unsupported formats return `415 UNSUPPORTED_IMAGE_TYPE`,
and files over the size limit return `413 PAYLOAD_TOO_LARGE`. The multipart request
limit is 6 MiB to allow for form headers. A rejected upload leaves the existing avatar intact.

### Event ownership and account deletion

Events have an immutable original `creatorUserId` and a current `ownerUserId`.
Only the current owner can edit or delete an event. Creating an event also adds
its creator as an accepted participant.

- `GET /events/owned` lists the authenticated user's owned events.
- `GET /events/my` lists events owned by the authenticated user or joined with
  status `ACCEPTED`, without duplicates. Invitations (`INVITED`), declined memberships
  and unrelated events are excluded. Results are ordered by name, then ID; no events
  returns `200` with `[]`. The current user is determined from the access token.
- `PATCH /events/{id}/owner` takes `{ "ownerUserId": "UUID" }` and returns the
  updated event. Only the current owner can call it; the new owner must already
  be another `ACCEPTED` participant.

Ownership changes immediately, without an offer or confirmation. The previous owner
remains a participant and immediately loses management permissions. Invitation
management is still in progress, so this endpoint operates on existing accepted memberships.

`DELETE /users/me` takes `{ "password": "your password" }`. It returns
`409 USER_OWNS_EVENTS` until every owned event has been transferred,
or deleted. Successful deletion invalidates every session, clears the refresh cookie,
removes memberships and votes, and cleans up the unused uploaded avatar after commit.
Events transferred to other users remain, with `creatorUserId: null`.
`GET /events/{id}/comments` preserves comment text and returns `authorDeleted: true`,
null author identifiers and `authorName: "Deleted user"` for deleted accounts.
The frontend can localize that label using `authorDeleted`.

Flyway migration V4 backfills existing event owners from their creators. V5 adds
`about_me`; V6 removes obsolete pending ownership offers without changing event
ownership. Existing migrations are unchanged. Rebuild the backend to apply them;
no database reset is needed.
Event archival and automatic ownership assignment are not implemented.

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
