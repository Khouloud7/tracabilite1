package tn.sage.store.dtos.requests;

import jakarta.validation.constraints.NotNull;

public record ApplyCorrectionRequest(
        @NotNull Double actualRemainingQty,
        String adminNote
) {}
