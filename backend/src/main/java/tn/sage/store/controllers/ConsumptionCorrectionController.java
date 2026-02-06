package tn.sage.store.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.requests.CreateConsumptionIssueRequest;
import tn.sage.store.dtos.requests.ResolveConsumptionIssueRequest;
import tn.sage.store.dtos.responses.ConsumptionIssueResponse;
import tn.sage.store.entities.enums.IssueStatus;
import tn.sage.store.services.ConsumptionCorrectionService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/consumption-issues")
@RequiredArgsConstructor
public class ConsumptionCorrectionController {

    private final ConsumptionCorrectionService service;

    @PostMapping
    public ResponseEntity<ConsumptionIssueResponse> report(
            @Valid @RequestBody CreateConsumptionIssueRequest req,
            Authentication auth
    ) {
        return ResponseEntity.ok(service.reportIssue(auth.getName(), req));
    }

    @GetMapping
    public ResponseEntity<List<ConsumptionIssueResponse>> list(@RequestParam IssueStatus status) {
        return ResponseEntity.ok(service.listByStatus(status));
    }

    @PostMapping("/{id}/resolve")
    public ResponseEntity<ConsumptionIssueResponse> resolve(
            @PathVariable Long id,
            @Valid @RequestBody ResolveConsumptionIssueRequest req,
            Authentication auth
    ) {
        return ResponseEntity.ok(service.resolve(id, auth.getName(), req));
    }
}
