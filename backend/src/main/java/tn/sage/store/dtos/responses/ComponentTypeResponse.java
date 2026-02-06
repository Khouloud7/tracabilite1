package tn.sage.store.dtos.responses;

import tn.sage.store.entities.enums.ComponentClass;

public record ComponentTypeResponse(
        String partNumber,
        String supplier,
        String description,

        String batchPrefix,
        Integer batchDigits,
        String serialPrefix,
        Integer serialDigits,

        Integer rotation,
        Integer plisMax,
        Double largeur,

        Long projectId,              // ✅ nouveau
        String projectCode,          // ✅ nouveau
        String projectName,          // ✅ nouveau
        Long familyId,
        String familyName,

        ComponentClass type,
        String imageUrl
) {}
