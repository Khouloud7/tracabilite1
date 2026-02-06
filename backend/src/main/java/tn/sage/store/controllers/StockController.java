package tn.sage.store.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.requests.ConsumeBatchRequest;
import tn.sage.store.dtos.requests.ConsumeStockByKeyRequest;
import tn.sage.store.dtos.responses.BatchDetailsResponse;
import tn.sage.store.dtos.responses.ConsumeBatchResponse;
import tn.sage.store.dtos.responses.StockItemResponse;
import tn.sage.store.entities.enums.StockStatus;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.mappers.StockItemMapper;
import tn.sage.store.repositories.StockItemRepository;
import tn.sage.store.security.UserDetailsImpl;
import tn.sage.store.services.BatchConsumptionQueryService;
import tn.sage.store.services.ConsumeBatchService;
import tn.sage.store.services.CuttingService;

import java.util.List;

@RestController
@RequestMapping("/api/stock")
@RequiredArgsConstructor
public class StockController {

    private final StockItemRepository repo;
    private final CuttingService cuttingService;
    private final ConsumeBatchService consumeBatchService;
    private final BatchConsumptionQueryService batchQueryService;

    @GetMapping
    public List<StockItemResponse> list(@RequestParam(required=false) String partNumber,
                                        @RequestParam(required=false) StockStatus status) {

        if (partNumber != null && status != null) {
            return repo.findByPartNumberAndStatus(partNumber, status)
                    .stream().map(StockItemMapper::toResponse).toList();
        }
        return repo.findAll().stream().map(StockItemMapper::toResponse).toList();
    }

    @GetMapping("/lookup")
    public StockItemResponse lookup(@RequestParam String partNumber,
                                    @RequestParam String batchNumber,
                                    @RequestParam String serialNumber) {

        var item = repo.findByPartNumberAndSerialNumberAndBatch_BatchSageAndStatus(
                        partNumber.trim(),
                        serialNumber.trim(),
                        batchNumber.trim(),
                        StockStatus.AVAILABLE
                )
                .orElseThrow(() -> new ApiException("Item not found / already consumed"));

        return StockItemMapper.toResponse(item);
    }

@PostMapping("/consume-by-key")
public StockItemResponse consumeByKey(@AuthenticationPrincipal UserDetailsImpl principal,
                                      @Valid @RequestBody ConsumeStockByKeyRequest req) {
    return StockItemMapper.toResponse(
            cuttingService.consumeByKey(req, principal.getUser())
    );
}
    @PostMapping("/consume-batch")
    public ConsumeBatchResponse consumeBatch(
            @AuthenticationPrincipal UserDetailsImpl principal,
            @Valid @RequestBody ConsumeBatchRequest req
    ) {
        return consumeBatchService.consumeBatch(principal.getUser().getMatricule(), req);
    }
    @GetMapping("/batches/{stbCode}")
    @PreAuthorize("hasAnyRole('CUTTING','ADMIN')")
    public BatchDetailsResponse getBatchByStb(@PathVariable String stbCode) {
        return batchQueryService.getByStb(stbCode);
    }
}
