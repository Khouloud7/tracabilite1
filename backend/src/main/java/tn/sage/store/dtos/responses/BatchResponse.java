package tn.sage.store.dtos.responses;

import java.time.Instant;

public record BatchResponse(
        Long id,
        String partNumber,
        String batchSupplier,
        String batchSage,
        Instant createdAt
) {}
