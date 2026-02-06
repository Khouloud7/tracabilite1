package tn.sage.store.dtos.requests;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

public record ReceptionLineRequest(
        @NotBlank String batchNumber,
        @NotBlank String serialNumber,
        @Positive Double qty
) {}
