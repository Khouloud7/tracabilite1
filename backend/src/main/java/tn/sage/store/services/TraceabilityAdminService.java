package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import tn.sage.store.dtos.responses.TraceabilityLogResponse;
import tn.sage.store.entities.TraceabilityLog;
import tn.sage.store.entities.User;
import tn.sage.store.entities.enums.TraceEventType;
import tn.sage.store.repositories.TraceabilityLogRepository;
import tn.sage.store.specs.TraceabilityLogSpecs;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class TraceabilityAdminService {

    private final TraceabilityLogRepository logRepo;

    public Page<TraceabilityLogResponse> findByActor(
            Long actorId,
            TraceEventType eventType,
            String partNumber,
            String batchSage,
            String serialNumber,
            Instant from,
            Instant to,
            Pageable pageable
    ) {
        Specification<TraceabilityLog> spec = Specification.where(TraceabilityLogSpecs.actorId(actorId));

        if (eventType != null) spec = spec.and(TraceabilityLogSpecs.eventType(eventType));
        if (partNumber != null && !partNumber.isBlank()) spec = spec.and(TraceabilityLogSpecs.partLike(partNumber));
        if (batchSage != null && !batchSage.isBlank()) spec = spec.and(TraceabilityLogSpecs.batchLike(batchSage));
        if (serialNumber != null && !serialNumber.isBlank()) spec = spec.and(TraceabilityLogSpecs.serialLike(serialNumber));
        if (from != null) spec = spec.and(TraceabilityLogSpecs.createdAfter(from));
        if (to != null) spec = spec.and(TraceabilityLogSpecs.createdBefore(to));

        return logRepo.findAll(spec, pageable).map(this::toResp);
    }

    private TraceabilityLogResponse toResp(TraceabilityLog t) {
        User a = t.getActor();

        return new TraceabilityLogResponse(
                t.getId(),
                t.getPartNumber(),
                t.getBatchSage(),
                t.getSerialNumber(),
                t.getEventType(),
                t.getDeltaQty(),
                t.getRemainingQty(),
                t.getProject(),
                t.getNote(),
                t.getCreatedAt(),

                a != null ? a.getId() : null,
                a != null ? a.getMatricule() : null,
                a != null ? a.getFullName() : null,
                a != null && a.getRole() != null ? a.getRole().name() : null
        );
    }
}
