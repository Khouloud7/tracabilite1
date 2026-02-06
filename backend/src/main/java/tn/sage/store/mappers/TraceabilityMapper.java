package tn.sage.store.mappers;

import tn.sage.store.dtos.responses.TraceabilityLogResponse;
import tn.sage.store.entities.TraceabilityLog;

public class TraceabilityMapper {

    public static TraceabilityLogResponse toResponse(TraceabilityLog x) {
        var u = x.getActor();

        return new TraceabilityLogResponse(
                x.getId(),
                x.getPartNumber(),
                x.getBatchSage(),
                x.getSerialNumber(),
                x.getEventType(),
                x.getDeltaQty(),
                x.getRemainingQty(),
                x.getProject(),
                x.getNote(),
                x.getCreatedAt(),
                u.getId(),
                u.getMatricule(),
                u.getFullName(),
                u.getRole().name()
        );
    }
}
