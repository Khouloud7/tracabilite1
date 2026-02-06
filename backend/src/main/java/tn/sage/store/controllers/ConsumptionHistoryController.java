package tn.sage.store.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.responses.ConsumptionHistoryItemResponse;
import tn.sage.store.services.ConsumptionHistoryService;

import java.util.List;

@RestController
@RequestMapping("/api/consumption-history")
@RequiredArgsConstructor
public class ConsumptionHistoryController {

    private final ConsumptionHistoryService historyService;

    @GetMapping("/me/recent")
    @PreAuthorize("hasAnyRole('CUTTING','ADMIN')")
    public List<ConsumptionHistoryItemResponse> myRecent(
            @RequestParam(defaultValue = "10") int limit,
            Authentication auth
    ) {
        return historyService.myRecentConsumptions(auth.getName(), limit);
    }
}
