package tn.sage.store.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.responses.TraceabilityLogResponse;
import tn.sage.store.entities.enums.TraceEventType;
import tn.sage.store.services.TraceabilityAdminService;

import java.time.Instant;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/traceability")
public class TraceabilityAdminController {

    private final TraceabilityAdminService adminService;

    @GetMapping("/by-actor/{actorId}")
    public Page<TraceabilityLogResponse> byActor(
            @PathVariable Long actorId,

            @RequestParam(required = false) TraceEventType eventType,
            @RequestParam(required = false) String partNumber,
            @RequestParam(required = false) String batchSage,
            @RequestParam(required = false) String serialNumber,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,

            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));

        return adminService.findByActor(
                actorId,
                eventType,
                partNumber,
                batchSage,
                serialNumber,
                from,
                to,
                pageable
        );
    }
}
