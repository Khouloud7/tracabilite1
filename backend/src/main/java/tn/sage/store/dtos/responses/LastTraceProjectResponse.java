package tn.sage.store.dtos.responses;

import tn.sage.store.entities.enums.TraceEventType;
import java.time.Instant;

public record LastTraceProjectResponse(
        String project,
        TraceEventType eventType,
        Instant createdAt,
        Double deltaQty,
        Double remainingQty
) {}
