package com.eventhub.eventapp.comment.repository;

import com.eventhub.eventapp.comment.dto.CommentResponseDTO;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public class CommentRepository {
    private final JdbcTemplate jdbc;

    public CommentRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<CommentResponseDTO> findByEventId(UUID eventId) {
        return jdbc.query("""
                SELECT c.id, c.user_id, u.username,
                       CASE WHEN c.user_id IS NULL THEN 'Deleted user'
                            ELSE COALESCE(NULLIF(TRIM(CONCAT_WS(' ', u.name, u.surname)), ''), u.username)
                       END AS author_name,
                       c.created_at, c.text
                FROM comments c LEFT JOIN users u ON u.id = c.user_id
                WHERE c.event_id = ?
                ORDER BY c.created_at, c.id
                """, (rs, row) -> new CommentResponseDTO(
                rs.getObject("id", UUID.class), rs.getObject("user_id", UUID.class),
                rs.getString("username"), rs.getString("author_name"), rs.getObject("user_id") == null,
                rs.getTimestamp("created_at").toInstant(), rs.getString("text")), eventId);
    }
}
