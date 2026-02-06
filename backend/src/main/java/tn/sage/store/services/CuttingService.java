package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.dtos.requests.ConsumeStockByKeyRequest;
import tn.sage.store.entities.StockItem;
import tn.sage.store.entities.User;
import tn.sage.store.entities.enums.StockStatus;
import tn.sage.store.entities.enums.TraceEventType;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.StockItemRepository;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class CuttingService {

    private final StockItemRepository stockRepo;
    private final TraceabilityService trace;

    @Transactional
    public StockItem consumeByKey(ConsumeStockByKeyRequest req, User actor) {

        if (actor == null || actor.getId() == null) {
            throw new ApiException("Authenticated user is required");
        }

        String pn = req.partNumber().trim();
        String bn = req.batchNumber().trim();
        String sn = req.serialNumber().trim();

        double qty = req.qty();

        StockItem item = stockRepo
                .findByPartNumberAndSerialNumberAndBatch_BatchSageAndStatus(pn, sn, bn, StockStatus.AVAILABLE)
                .orElseThrow(() -> new ApiException(
                        "Item not found or already consumed for (PN,BN,SN)=(" + pn + "," + bn + "," + sn + ")"
                ));

        double current = item.getRemainingQty();

        if (!Double.isFinite(qty) || qty <= 0) throw new ApiException("qty must be > 0");
        if (qty > current) throw new ApiException("qty cannot be greater than remainingQty (" + current + ")");

        double newRest = current - qty;

        item.setRemainingQty(newRest);
        item.setStatus(newRest == 0 ? StockStatus.CONSUMED : StockStatus.AVAILABLE);
        item.setUpdatedBy(actor);
        item.setUpdatedAt(Instant.now());

        StockItem saved = stockRepo.save(item);

        trace.log(
                TraceEventType.CONSUME_CUTTING,
                saved.getPartNumber(),
                saved.getBatch().getBatchSage(),
                saved.getSerialNumber(),
                -qty,
                saved.getRemainingQty(),
                actor,
                req.project() == null ? null : req.project().trim(),
                req.note()
        );

        return saved;
    }
}
