package com.eventhub.eventapp.event.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public class EventParticipantRepository {
    private final JdbcTemplate jdbc;

    public EventParticipantRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void addCreator(UUID eventId, UUID userId) {
        jdbc.update("INSERT INTO user_events(user_id, event_id, status) VALUES (?, ?, 'ACCEPTED')", userId, eventId);
    }

    public boolean isAccepted(UUID eventId, UUID userId) {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS(SELECT 1 FROM user_events
                WHERE event_id = ? AND user_id = ? AND status = 'ACCEPTED')
                """, Boolean.class, eventId, userId));
    }

    public boolean lockAccepted(UUID eventId, UUID userId) {
        return jdbc.query("""
                SELECT status FROM user_events WHERE event_id = ? AND user_id = ? FOR UPDATE
                """, (rs, row) -> rs.getString("status"), eventId, userId).stream()
                .anyMatch("ACCEPTED"::equals);
    }
}
