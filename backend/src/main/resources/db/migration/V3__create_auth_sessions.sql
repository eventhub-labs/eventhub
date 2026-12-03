CREATE TABLE auth_sessions (
    id                  UUID PRIMARY KEY,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash  VARCHAR(64) NOT NULL,
    refresh_generation  BIGINT NOT NULL DEFAULT 0 CHECK (refresh_generation >= 0),
    created_at          TIMESTAMPTZ NOT NULL,
    last_used_at        TIMESTAMPTZ NOT NULL,
    refreshed_at        TIMESTAMPTZ NOT NULL,
    expires_at          TIMESTAMPTZ NOT NULL,
    revoked_at          TIMESTAMPTZ,
    user_agent          VARCHAR(512) NOT NULL,
    CHECK (expires_at > created_at)
);

CREATE INDEX idx_auth_sessions_active_user
    ON auth_sessions(user_id, expires_at) WHERE revoked_at IS NULL;
