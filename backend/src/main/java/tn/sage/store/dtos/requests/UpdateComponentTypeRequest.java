package tn.sage.store.dtos.requests;

import tn.sage.store.entities.enums.ComponentClass;

public record UpdateComponentTypeRequest(
        String supplier,
        String description,

        String batchPrefix,
        Integer batchDigits,
        String serialPrefix,
        Integer serialDigits,

        Integer rotation,
        Integer plisMax,
        Double largeur,

        Long projectId,              // ✅ CHANGÉ (optionnel)
        Long familyId,
        ComponentClass type,
        String imageUrl
) {}
