package tn.sage.store.dtos.requests;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import tn.sage.store.entities.enums.ComponentClass;

public record CreateComponentTypeRequest(
        @NotBlank String partNumber,
        @NotBlank String supplier,
        @NotBlank String description,

        String batchPrefix,
        Integer batchDigits,
        String serialPrefix,
        Integer serialDigits,

        Integer rotation,
        Integer plisMax,
        Double largeur,

        @NotNull Long projectId,     // ✅ CHANGÉ
        @NotNull Long familyId,
        @NotNull ComponentClass type,
        String imageUrl
) {}
