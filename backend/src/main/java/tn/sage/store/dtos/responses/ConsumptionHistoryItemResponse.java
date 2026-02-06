package tn.sage.store.dtos.responses;

import java.time.Instant;

public record ConsumptionHistoryItemResponse(
        Long traceId,
        Instant createdAt,
        String partNumber,
        String batchSage,
        String serialNumber,
        double consumedQty,
        double remainingQtyAfter,
        String project,
        String note
) {}
