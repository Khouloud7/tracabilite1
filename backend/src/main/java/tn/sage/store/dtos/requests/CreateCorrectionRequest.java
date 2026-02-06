package tn.sage.store.dtos.requests;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateCorrectionRequest(
        @NotBlank String partNumber,
        @NotBlank String batchSage,
        @NotBlank String serialNumber,
        @NotNull Double wrongQty,
        String project,
        String reportNote
) {}
