package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.dtos.requests.ReportConsumptionIssueRequest;
import tn.sage.store.dtos.requests.ResolveConsumptionIssueRequest;
import tn.sage.store.dtos.responses.ConsumptionIssueResponse;
import tn.sage.store.entities.ConsumptionIssue;
import tn.sage.store.entities.StockItem;
import tn.sage.store.entities.User;
import tn.sage.store.entities.enums.IssueStatus;
import tn.sage.store.entities.enums.StockStatus;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.ConsumptionIssueRepository;
import tn.sage.store.repositories.StockItemRepository;
import tn.sage.store.repositories.UserRepository;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ConsumptionIssueService {

    private final ConsumptionIssueRepository issueRepo;
    private final StockItemRepository stockRepo;
    private final UserRepository userRepo;

    @Transactional(readOnly = true)
    public List<ConsumptionIssueResponse> list(IssueStatus status) {
        return issueRepo.findByStatusOrderByCreatedAtDesc(status)
                .stream().map(this::toResponse).toList();
    }

    private ConsumptionIssueResponse toResponse(ConsumptionIssue x) {
        var it = x.getStockItem();
        var rep = x.getReportedBy();
        var res = x.getResolvedBy();

        return new ConsumptionIssueResponse(
                x.getId(),
                x.getStatus(),
                x.getCreatedAt(),

                it.getId(),
                it.getPartNumber(),
                it.getBatch().getBatchSage(),
                it.getSerialNumber(),

                it.getRemainingQty(),
                x.getAttemptedQty(),
                x.getRemainingAtReport(),
                x.getMessage(),

                rep.getId(),
                rep.getMatricule(),
                rep.getFullName(),

                res != null ? res.getId() : null,
                res != null ? res.getMatricule() : null,
                res != null ? res.getFullName() : null,
                x.getResolvedAt(),

                x.getCorrectedRemainingQty(),
                x.getCorrectionNote(),
                x.getQtyBeforeConsume(),
                x.getQtyAfterConsume()
        );
    }


}
