package tn.sage.store.dtos.requests;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ReportConsumptionIssueRequest(
        @NotBlank String partNumber,
        @NotBlank String batchSage,
        @NotBlank String serialNumber,
        @NotNull Double attemptedQty,
        Long traceLogId,
        String message
) {}
