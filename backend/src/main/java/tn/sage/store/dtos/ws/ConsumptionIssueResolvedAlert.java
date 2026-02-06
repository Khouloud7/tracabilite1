package tn.sage.store.dtos.ws;

import java.time.Instant;

public record ConsumptionIssueResolvedAlert(
        Long id,
        Instant resolvedAt,
        boolean accepted,
        String partNumber,
        String batchSage,
        String serialNumber,
        double attemptedQty,
        Double correctedRemainingQty,
        String adminNote
) {}
