package tn.sage.store.dtos.ws;

import java.time.Instant;

public record ConsumptionIssueAlert(
        Long id,
        Instant createdAt,
        String partNumber,
        String batchSage,
        String serialNumber,
        double attemptedQty,
        double currentRemainingQty,
        String reporterMatricule,
        String reporterFullName,
        String message
) {}
