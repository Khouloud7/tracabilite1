package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.dtos.responses.BatchDetailsLineResponse;
import tn.sage.store.dtos.responses.BatchDetailsResponse;
import tn.sage.store.entities.BatchConsumption;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.BatchConsumptionRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BatchConsumptionQueryService {

    private final BatchConsumptionRepository repo;

    @Transactional(readOnly = true)
    public BatchDetailsResponse getByStb(String stbCode) {
        if (stbCode == null || stbCode.isBlank()) {
            throw new ApiException("stbCode is required");
        }

        BatchConsumption bc = repo.findOneWithLinesByStb(stbCode.trim())
                .orElseThrow(() -> new ApiException("Unknown STB: " + stbCode));

        String printedBy = bc.getCreatedBy() != null
                ? bc.getCreatedBy().getFullName() + " (" + bc.getCreatedBy().getMatricule() + ")"
                : null;

        List<BatchDetailsLineResponse> lines = bc.getLines().stream().map(l ->
                new BatchDetailsLineResponse(
                        l.getTraceLog() != null ? l.getTraceLog().getId() : null,
                        l.getStockItem() != null ? l.getStockItem().getId() : null,
                        l.getPartNumber(),
                        l.getBatchSage(),
                        l.getSerialNumber(),
                        l.getQtyConsumed(),
                        l.getRemainingAfter()
                )
        ).toList();

        return new BatchDetailsResponse(
                bc.getStbCode(),
                bc.getComponentTypeCode(),
                bc.getProject(),
                printedBy,
                bc.getCreatedAt(),
                lines
        );
    }
}
