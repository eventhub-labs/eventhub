package com.eventhub.eventapp.event.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "events")
@Getter
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "creator_user_id", updatable = false)
    private UUID creatorUserId;

    @Column(name = "owner_user_id", nullable = false)
    private UUID ownerUserId;

    @Setter
    @Column(nullable = false, length = 100)
    private String name;

    @Setter
    @Column(length = 600)
    private String description;

    @Column(name = "is_date_approved", nullable = false)
    private boolean dateApproved;

    private Instant date;

    protected Event() {
    }

    public Event(UUID creatorUserId, String name, String description, Instant date) {
        this.creatorUserId = creatorUserId;
        this.ownerUserId = creatorUserId;
        this.name = name;
        this.description = description;
        this.date = date;
    }

    public void updateDate(Instant date, boolean dateApproved) {
        this.date = date;
        this.dateApproved = dateApproved;
    }

    public void transferOwnership(UUID newOwnerUserId) {
        this.ownerUserId = newOwnerUserId;
    }
}
