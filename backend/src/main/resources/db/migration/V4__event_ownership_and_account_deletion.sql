ALTER TABLE events ADD COLUMN owner_user_id UUID;
UPDATE events SET owner_user_id = creator_user_id;
ALTER TABLE events ALTER COLUMN owner_user_id SET NOT NULL;
ALTER TABLE events ADD CONSTRAINT fk_events_owner
    FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE RESTRICT;
CREATE INDEX idx_events_owner_user_id ON events(owner_user_id);

-- Older event creation did not always create the owner's membership.
-- Keep the previous owner an accepted participant after a future transfer.
INSERT INTO user_events(user_id, event_id, status)
SELECT owner_user_id, id, 'ACCEPTED' FROM events
ON CONFLICT (user_id, event_id) DO UPDATE SET status = 'ACCEPTED';

ALTER TABLE events DROP CONSTRAINT fk_events_creator;
ALTER TABLE events ALTER COLUMN creator_user_id DROP NOT NULL;
ALTER TABLE events ADD CONSTRAINT fk_events_creator
    FOREIGN KEY (creator_user_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE comments DROP CONSTRAINT fk_comments_user;
ALTER TABLE comments ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE comments ADD CONSTRAINT fk_comments_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;

CREATE TABLE event_ownership_transfers (
    id              UUID PRIMARY KEY,
    event_id        UUID NOT NULL UNIQUE REFERENCES events(id) ON DELETE CASCADE,
    from_user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL,
    CHECK (from_user_id <> to_user_id),
    FOREIGN KEY (to_user_id, event_id)
        REFERENCES user_events(user_id, event_id) ON DELETE CASCADE
);
CREATE INDEX idx_event_ownership_transfers_recipient ON event_ownership_transfers(to_user_id);
