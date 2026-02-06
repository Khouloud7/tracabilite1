// tn/sage/store/mappers/FamilyMapper.java
package tn.sage.store.mappers;

import tn.sage.store.dtos.responses.FamilyResponse;
import tn.sage.store.entities.Family;

public class FamilyMapper {
    public static FamilyResponse toResponse(Family f) {
        return new FamilyResponse(f.getId(), f.getName());
    }
}
