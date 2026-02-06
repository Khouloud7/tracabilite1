package tn.sage.store.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.responses.LastTraceProjectResponse;
import tn.sage.store.dtos.responses.TraceabilityLogResponse;
import tn.sage.store.entities.enums.TraceEventType;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.TraceabilityLogRepository;
import tn.sage.store.services.TraceabilityService;

import java.util.List;
@RestController
@RequestMapping("/api/traceability")
@RequiredArgsConstructor
public class TraceabilityController {
    private final TraceabilityLogRepository traceRepo;

    private final TraceabilityService service;

    @GetMapping("/latest")
    public List<TraceabilityLogResponse> latest() {
        return service.latest();
    }

    @GetMapping("/search")
    public List<TraceabilityLogResponse> search(
            @RequestParam(required = false) String partNumber,
            @RequestParam(required = false) String batchNumber,
            @RequestParam(required = false) String serialNumber
    ) {
        return service.search(partNumber, batchNumber, serialNumber);
    }
    @GetMapping("/last-consume")
    public LastTraceProjectResponse lastConsume(
            @RequestParam String partNumber,
            @RequestParam String batchSage,
            @RequestParam String serialNumber
    ) {
        var log = traceRepo
                .findFirstByPartNumberAndBatchSageAndSerialNumberAndEventTypeOrderByCreatedAtDesc(
                        partNumber.trim(),
                        batchSage.trim(),
                        serialNumber.trim(),
                        TraceEventType.CONSUME_CUTTING
                )
                .orElseThrow(() -> new ApiException("No consume trace found for this item"));

        return new LastTraceProjectResponse(
                log.getProject(),
                log.getEventType(),
                log.getCreatedAt(),
                log.getDeltaQty(),
                log.getRemainingQty()
        );
    }
}
