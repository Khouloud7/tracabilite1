package tn.sage.store.dtos.responses;

import java.time.Instant;

public record MyRecentConsumptionResponse(
        Long traceLogId,
        String partNumber,
        String batchSage,
        String serialNumber,
        double consumedQty,          // quantité consommée
        double remainingQtyAfter,    // restant après conso (si tu le stockes dans log)
        String project,
        String note,
        Instant createdAt
) {}
