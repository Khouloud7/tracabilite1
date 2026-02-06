package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.dtos.responses.TraceabilityLogResponse;
import tn.sage.store.entities.TraceabilityLog;
import tn.sage.store.entities.User;
import tn.sage.store.entities.enums.TraceEventType;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.mappers.TraceabilityMapper;
import tn.sage.store.repositories.TraceabilityLogRepository;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TraceabilityService {

    private final TraceabilityLogRepository repo;

    @Transactional
    public void log(
            TraceEventType type,
            String partNumber,
            String batchSage,
            String serialNumber,
            double deltaQty,
            double remainingQty,
            User actor,
            String project,
            String note
    ) {
        if (actor == null || actor.getId() == null) {
            throw new ApiException("Authenticated user is required (actor)");
        }

        TraceabilityLog log = TraceabilityLog.builder()
                .eventType(type)
                .partNumber(partNumber)
                .batchSage(batchSage)
                .serialNumber(serialNumber)
                .deltaQty(deltaQty)
                .remainingQty(remainingQty)
                .actor(actor)
                .project(trimOrNull(project))
                .note(trimOrNull(note))
                .createdAt(Instant.now())
                .build();

        repo.save(log);
    }

    public List<TraceabilityLogResponse> search(String pn, String bn, String sn) {
        pn = (pn == null || pn.isBlank()) ? null : pn.trim();
        bn = (bn == null || bn.isBlank()) ? null : bn.trim();
        sn = (sn == null || sn.isBlank()) ? null : sn.trim();

        var page = PageRequest.of(0, 200); // ou ce que tu veux
        return repo.searchNative(pn, bn, sn)
                .stream()
                .map(TraceabilityMapper::toResponse)
                .toList();
    }

        private String normOptional(String s) {
        if (s == null) return null;
        String v = s.trim();
        return v.isEmpty() ? null : v;
    }

    private String trimOrNull(String s) {
        if (s == null) return null;
        String v = s.trim();
        return v.isEmpty() ? null : v;
    }
    @Transactional(readOnly = true)
    public List<TraceabilityLogResponse> latest() {
        return repo.findTop200ByOrderByCreatedAtDesc()
                .stream()
                .map(TraceabilityMapper::toResponse)
                .toList();
    }
    @Transactional
    public void logConsumptionCorrection(
            String partNumber,
            String batchSage,
            String serialNumber,
            double deltaQty,
            double remainingQty,
            User actor,
            String note
    ) {
        log(
                TraceEventType.CONSUMPTION_CORRECTION,
                partNumber,
                batchSage,
                serialNumber,
                deltaQty,
                remainingQty,
                actor,
                null,      // project = null pour correction admin
                note
        );
    }

}
