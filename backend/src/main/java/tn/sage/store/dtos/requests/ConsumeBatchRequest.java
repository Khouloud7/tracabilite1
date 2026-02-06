package tn.sage.store.dtos.requests;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.time.LocalDate;
import java.util.List;

public record ConsumeBatchRequest(
        @NotEmpty @Valid List<ConsumeBatchItemRequest> items,
        LocalDate consumptionDate // optionnel (sinon today)
) {}
