package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.dtos.responses.ConsumptionHistoryItemResponse;
import tn.sage.store.entities.TraceabilityLog;
import tn.sage.store.entities.enums.TraceEventType;
import tn.sage.store.repositories.TraceabilityLogRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ConsumptionHistoryService {

    private final TraceabilityLogRepository logRepo;

    @Transactional(readOnly = true)
    public List<ConsumptionHistoryItemResponse> myRecentConsumptions(String matricule, int limit) {

        int safeLimit = Math.max(1, Math.min(limit, 50));

        List<TraceabilityLog> logs = logRepo.findByActor_MatriculeAndEventTypeOrderByCreatedAtDesc(
                matricule,
                TraceEventType.CONSUME_CUTTING,
                PageRequest.of(0, safeLimit)
        );

        return logs.stream().map(x -> new ConsumptionHistoryItemResponse(
                x.getId(),
                x.getCreatedAt(),
                x.getPartNumber(),
                x.getBatchSage(),
                x.getSerialNumber(),
                Math.abs(x.getDeltaQty()),     // si deltaQty est négatif en consommation
                x.getRemainingQty(),
                x.getProject(),
                x.getNote()
        )).toList();
    }
}
