package tn.sage.store.dtos.responses;

public record ConsumeBatchLineResponse(
        Long traceId,
        Long stockItemId,
        String partNumber,
        String batchSage,
        String serialNumber,
        double qtyConsumed,
        double remainingAfter,
        String note
) {}
