package tn.sage.store.dtos.requests;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record CreateReceptionRequest(
        @NotBlank String partNumber,
        String batchSupplier,
        @NotEmpty @Valid List<ReceptionLineRequest> lines
) {}
