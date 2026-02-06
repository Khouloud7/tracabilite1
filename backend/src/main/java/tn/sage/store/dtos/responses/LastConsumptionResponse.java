package tn.sage.store.dtos.responses;

import java.time.Instant;

public record LastConsumptionResponse(
        Long traceLogId,
        String partNumber,
        String batchSage,
        String serialNumber,
        double attemptedQty,
        double remainingQtyAfter,
        String project,
        String note,
        Instant createdAt
) {
}
