package tn.sage.store.dtos.responses;

public record BatchDetailsLineResponse(
        Long traceId,
        Long stockItemId,
        String partNumber,
        String batchSage,
        String serialNumber,
        double qtyConsumed,
        double remainingAfter
) {}
