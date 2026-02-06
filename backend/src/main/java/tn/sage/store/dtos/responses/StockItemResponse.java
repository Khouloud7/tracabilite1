package tn.sage.store.dtos.responses;

import tn.sage.store.entities.enums.StockStatus;

import java.time.Instant;

public record StockItemResponse(
        Long id,
        String partNumber,
        String batchSage,
        String serialNumber,
        double receivedQty,
        double remainingQty,
        StockStatus status,
        Instant createdAt
) {}
