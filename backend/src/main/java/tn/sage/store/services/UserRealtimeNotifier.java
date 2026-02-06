package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import tn.sage.store.dtos.ws.ConsumptionIssueResolvedAlert;
import tn.sage.store.entities.ConsumptionIssue;

@Service
@RequiredArgsConstructor
public class UserRealtimeNotifier {

    private final SimpMessagingTemplate messaging;

    public void issueResolvedForReporter(ConsumptionIssue issue, boolean accepted, String adminNote) {
        var it = issue.getStockItem();
        var rep = issue.getReportedBy();

        ConsumptionIssueResolvedAlert alert = new ConsumptionIssueResolvedAlert(
                issue.getId(),
                issue.getResolvedAt(),
                accepted,
                it.getPartNumber(),
                it.getBatch().getBatchSage(),
                it.getSerialNumber(),
                issue.getAttemptedQty(),
                issue.getCorrectedRemainingQty(),
                adminNote
        );

        // ✅ topic spécifique au matricule du reporter
        messaging.convertAndSend("/topic/users/" + rep.getMatricule() + "/consumption-issues-resolved", alert);
    }
}
