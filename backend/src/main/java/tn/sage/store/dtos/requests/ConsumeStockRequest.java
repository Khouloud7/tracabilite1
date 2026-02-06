package tn.sage.store.dtos.requests;

import jakarta.validation.constraints.NotNull;

public record ConsumeStockRequest(
        @NotNull Long stockItemId,
        double qty,
        String note
) {}
