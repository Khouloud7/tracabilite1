package tn.sage.store.dtos.requests;

public record CreateConsumptionIssueRequest(
        String partNumber,
        String batchSage,
        String serialNumber,
        double attemptedQty,
        Long traceLogId,      // ✅ NEW
        String message
) {}
