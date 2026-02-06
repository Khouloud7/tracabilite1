package tn.sage.store.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.requests.ResolveConsumptionIssueRequest;
import tn.sage.store.dtos.responses.ConsumptionIssueResponse;
import tn.sage.store.entities.enums.IssueStatus;
import tn.sage.store.services.ConsumptionCorrectionService;

import java.util.List;

@RestController
@RequestMapping("/api/admin/consumption-issues")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminConsumptionIssueController {

    private final ConsumptionCorrectionService correctionService;

    @GetMapping
    public List<ConsumptionIssueResponse> list(@RequestParam(defaultValue = "OPEN") IssueStatus status) {
        return correctionService.listByStatus(status);
    }

    @PostMapping("/{id}/resolve")
    public ConsumptionIssueResponse resolve(
            @PathVariable Long id,
            @RequestBody ResolveConsumptionIssueRequest req,
            Authentication auth
    ) {
        return correctionService.resolve(id, auth.getName(), req);
    }
}
