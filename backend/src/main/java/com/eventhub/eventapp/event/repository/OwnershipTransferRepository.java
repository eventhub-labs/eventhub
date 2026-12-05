package com.eventhub.eventapp.event.repository;

import com.eventhub.eventapp.event.domain.OwnershipTransfer;
import com.eventhub.eventapp.event.dto.OwnershipTransferResponseDTO;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OwnershipTransferRepository extends JpaRepository<OwnershipTransfer, UUID> {
    Optional<OwnershipTransfer> findByEventId(UUID eventId);
    Optional<OwnershipTransfer> findByIdAndEventId(UUID id, UUID eventId);
    boolean existsByEventId(UUID eventId);

    @Query("""
            select new com.eventhub.eventapp.event.dto.OwnershipTransferResponseDTO(
                t.id, e.id, e.name, t.fromUserId, t.toUserId, t.createdAt)
            from OwnershipTransfer t join Event e on e.id = t.eventId
            where t.toUserId = :userId order by t.createdAt, t.id
            """)
    List<OwnershipTransferResponseDTO> findIncoming(UUID userId);
}
