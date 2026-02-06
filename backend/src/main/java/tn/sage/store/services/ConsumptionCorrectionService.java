package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.dtos.requests.CreateConsumptionIssueRequest;
import tn.sage.store.dtos.requests.ResolveConsumptionIssueRequest;
import tn.sage.store.dtos.responses.ConsumptionIssueResponse;
import tn.sage.store.entities.ConsumptionIssue;
import tn.sage.store.entities.StockItem;
import tn.sage.store.entities.User;
import tn.sage.store.entities.enums.IssueStatus;
import tn.sage.store.entities.enums.StockStatus;
import tn.sage.store.entities.enums.TraceEventType;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.ConsumptionIssueRepository;
import tn.sage.store.repositories.StockItemRepository;
import tn.sage.store.repositories.TraceabilityLogRepository;
import tn.sage.store.repositories.UserRepository;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ConsumptionCorrectionService {

    private final UserRealtimeNotifier userNotifier;
    private final AdminIssueEmailService mailService;

    private final ConsumptionIssueRepository issueRepo;
    private final StockItemRepository stockRepo;
    private final UserRepository userRepo;
    private final TraceabilityService trace;
    private final TraceabilityLogRepository logRepo;

    private final AdminRealtimeNotifier notifier;

    @Transactional
    public ConsumptionIssueResponse reportIssue(String reporterMatricule, CreateConsumptionIssueRequest req) {

        if (req.partNumber() == null || req.partNumber().isBlank()) throw new ApiException("partNumber is required");
        if (req.batchSage() == null || req.batchSage().isBlank()) throw new ApiException("batchSage is required");
        if (req.serialNumber() == null || req.serialNumber().isBlank()) throw new ApiException("serialNumber is required");
        if (req.attemptedQty() <= 0) throw new ApiException("attemptedQty must be > 0");
        if (req.traceLogId() == null) throw new ApiException("traceLogId is required");

        String pn = req.partNumber().trim();
        String bn = req.batchSage().trim();
        String sn = req.serialNumber().trim();

        // ✅ blocage: une seule réclamation (même après accept/refus)
        boolean alreadyExists = issueRepo
                .existsByReportedBy_MatriculeAndStockItem_PartNumberAndStockItem_Batch_BatchSageAndStockItem_SerialNumber(
                        reporterMatricule, pn, bn, sn
                );

        if (alreadyExists) {
            throw new ApiException("Une réclamation a déjà été envoyée pour ce produit (en cours, acceptée ou refusée).");
        }

        // ✅ récupérer log pour calculer avant/après conso
        var log = logRepo.findById(req.traceLogId())
                .orElseThrow(() -> new ApiException("Trace log introuvable: " + req.traceLogId()));

        Double afterQty = log.getRemainingQty();
        double consumedQty = Math.abs(log.getDeltaQty());  // delta négatif en consommation
        Double beforeQty = afterQty + consumedQty;

        User reporter = userRepo.findByMatricule(reporterMatricule)
                .orElseThrow(() -> new ApiException("Utilisateur introuvable"));

        StockItem item = stockRepo.findByPartNumberAndBatch_BatchSageAndSerialNumber(pn, bn, sn)
                .orElseThrow(() -> new ApiException("Article introuvable"));

        ConsumptionIssue issue = ConsumptionIssue.builder()
                .stockItem(item)
                .reportedBy(reporter)
                .traceLogId(req.traceLogId())
                .qtyBeforeConsume(beforeQty)     // ✅ NEW
                .qtyAfterConsume(afterQty)       // ✅ NEW
                .createdAt(Instant.now())
                .status(IssueStatus.OPEN)
                .attemptedQty(req.attemptedQty())
                .remainingAtReport(item.getRemainingQty())
                .message(req.message() != null && !req.message().isBlank() ? req.message().trim() : null)
                .build();

        issueRepo.save(issue);

        // ✅ push instantanée vers admin
        notifier.issueReported(issue);
        mailService.sendNewIssueEmail(issue);

        return toResponse(issue);
    }

    @Transactional(readOnly = true)
    public List<ConsumptionIssueResponse> listByStatus(IssueStatus status) {
        return issueRepo.findByStatusOrderByCreatedAtDesc(status)
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ConsumptionIssueResponse> myIssues(String reporterMatricule) {
        return issueRepo.findByReportedBy_MatriculeOrderByCreatedAtDesc(reporterMatricule)
                .stream().map(this::toResponse).toList();
    }

    @Transactional
    public ConsumptionIssueResponse resolve(Long id, String adminMatricule, ResolveConsumptionIssueRequest req) {

        Boolean accepted = req.accepted();
        if (accepted == null) throw new ApiException("accepted is required");

        User admin = userRepo.findByMatricule(adminMatricule)
                .orElseThrow(() -> new ApiException("Admin introuvable"));

        ConsumptionIssue issue = issueRepo.findById(id)
                .orElseThrow(() -> new ApiException("Issue introuvable"));

        if (issue.getStatus() != IssueStatus.OPEN) {
            throw new ApiException("Issue déjà traitée");
        }

        StockItem item = issue.getStockItem();

        // ✅ champs communs
        issue.setResolvedBy(admin);
        issue.setResolvedAt(Instant.now());
        issue.setCorrectionNote(req.correctionNote() != null && !req.correctionNote().isBlank()
                ? req.correctionNote().trim()
                : null);

        // ❌ REFUS
        if (!accepted) {
            issue.setStatus(IssueStatus.REFUSED);
            issue.setCorrectedRemainingQty(null);

            issueRepo.save(issue);

            userNotifier.issueResolvedForReporter(issue, false, issue.getCorrectionNote());
            return toResponse(issue);
        }

        // ✅ ACCEPTATION
        issue.setStatus(IssueStatus.RESOLVED);

        if (req.correctedRemainingQty() == null || req.correctedRemainingQty() < 0) {
            throw new ApiException("correctedRemainingQty doit être >= 0");
        }

        double oldRemaining = item.getRemainingQty();
        double newRemaining = req.correctedRemainingQty();
        double delta = newRemaining - oldRemaining;

        // ✅ correction stock
        item.setRemainingQty(newRemaining);
        item.setStatus(newRemaining > 0 ? StockStatus.AVAILABLE : StockStatus.CONSUMED);
        item.setUpdatedBy(admin);
        item.setUpdatedAt(Instant.now());
        stockRepo.save(item);

        issue.setCorrectedRemainingQty(newRemaining);
        issueRepo.save(issue);

        // ✅ update trace log original => page "Mes consommations"
        Long traceId = issue.getTraceLogId();
        if (traceId != null) {
            var log = logRepo.findById(traceId)
                    .orElseThrow(() -> new ApiException("Trace log introuvable: " + traceId));

            log.setRemainingQty(newRemaining);

            String prev = log.getNote() != null ? log.getNote() + " | " : "";
            log.setNote(prev + "Correction admin issue#" + issue.getId() + " -> remaining=" + newRemaining);

            logRepo.save(log);
        }

        // ✅ trace log correction
        if (Math.abs(delta) > 1e-9) {
            trace.log(
                    TraceEventType.CONSUMPTION_CORRECTION,
                    item.getPartNumber(),
                    item.getBatch().getBatchSage(),
                    item.getSerialNumber(),
                    delta,
                    newRemaining,
                    admin,
                    null,
                    "Issue #" + issue.getId()
            );
        }

        userNotifier.issueResolvedForReporter(issue, true, issue.getCorrectionNote());
        return toResponse(issue);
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

                x.getQtyBeforeConsume(),   // ✅ NEW
                x.getQtyAfterConsume()     // ✅ NEW
        );
    }

    @Transactional(readOnly = true)
    public ConsumptionIssueResponse findMyIssueForProduct(String matricule, String pn, String bn, String sn) {
        return issueRepo
                .findTopByReportedBy_MatriculeAndStockItem_PartNumberAndStockItem_Batch_BatchSageAndStockItem_SerialNumberOrderByCreatedAtDesc(
                        matricule, pn.trim(), bn.trim(), sn.trim()
                )
                .map(this::toResponse)
                .orElse(null);
    }
}
