package com.eventhub.eventapp.event.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "event_ownership_transfers")
@Getter
public class OwnershipTransfer {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(name = "event_id", nullable = false, unique = true)
    private UUID eventId;
    @Column(name = "from_user_id", nullable = false)
    private UUID fromUserId;
    @Column(name = "to_user_id", nullable = false)
    private UUID toUserId;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected OwnershipTransfer() {
    }

    public OwnershipTransfer(UUID eventId, UUID fromUserId, UUID toUserId) {
        this.eventId = eventId;
        this.fromUserId = fromUserId;
        this.toUserId = toUserId;
        this.createdAt = Instant.now();
    }
}
