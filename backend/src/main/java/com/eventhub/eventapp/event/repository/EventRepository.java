package com.eventhub.eventapp.event.repository;

import com.eventhub.eventapp.event.domain.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import jakarta.persistence.LockModeType;

import java.util.UUID;
import java.util.List;
import java.util.Optional;

public interface EventRepository extends JpaRepository<Event, UUID> {
    boolean existsByOwnerUserId(UUID userId);

    List<Event> findByOwnerUserIdOrderByNameAscIdAsc(UUID userId);

    @Query(value = """
            SELECT e.* FROM events e
            WHERE e.owner_user_id = :userId
               OR EXISTS (
                   SELECT 1 FROM user_events ue
                   WHERE ue.event_id = e.id AND ue.user_id = :userId AND ue.status = 'ACCEPTED'
               )
            ORDER BY e.name, e.id
            """, nativeQuery = true)
    List<Event> findMyEvents(UUID userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Event e where e.id = :id")
    Optional<Event> lockById(UUID id);
}
