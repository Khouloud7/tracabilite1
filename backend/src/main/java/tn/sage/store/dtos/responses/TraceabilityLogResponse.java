package tn.sage.store.dtos.responses;

import tn.sage.store.entities.enums.TraceEventType;

import java.time.Instant;
public record TraceabilityLogResponse(
        Long id,
        String partNumber,
        String batchSage,
        String serialNumber,
        TraceEventType eventType,
        double deltaQty,
        double remainingQty,
        String project,
        String note,
        Instant createdAt,

        Long actorId,
        String actorMatricule,
        String actorFullName,
        String actorRole
) {}
