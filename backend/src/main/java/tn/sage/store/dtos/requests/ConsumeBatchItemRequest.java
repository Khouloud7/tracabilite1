package tn.sage.store.dtos.requests;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

public record ConsumeBatchItemRequest(
        @NotBlank String partNumber,
        @NotBlank String batchSage,
        @NotBlank String serialNumber,
        @Positive double qty,
        String note
) {}
