package tn.sage.store.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.requests.CreateConsumptionIssueRequest;
import tn.sage.store.dtos.responses.ConsumptionIssueResponse;
import tn.sage.store.services.ConsumptionCorrectionService;

import java.util.List;

@RestController
@RequestMapping("/api/consumption-issues")
@RequiredArgsConstructor
public class ConsumptionIssueController {

    private final ConsumptionCorrectionService correctionService;

    @PostMapping
    @PreAuthorize("hasAnyRole('CUTTING','ADMIN')")
    public ConsumptionIssueResponse report(@RequestBody CreateConsumptionIssueRequest req, Authentication auth) {
        return correctionService.reportIssue(auth.getName(), req);
    }

    // optionnel: consommateur voit ses propres issues
    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('CUTTING','ADMIN')")
    public List<ConsumptionIssueResponse> myIssues(Authentication auth) {
        return correctionService.myIssues(auth.getName());
    }
    @GetMapping("/lookup")
    @PreAuthorize("hasAnyRole('CUTTING','ADMIN')")
    public ConsumptionIssueResponse lookup(
            @RequestParam String partNumber,
            @RequestParam String batchSage,
            @RequestParam String serialNumber,
            Authentication auth
    ) {
        return correctionService.findMyIssueForProduct(auth.getName(), partNumber, batchSage, serialNumber);
    }

}
