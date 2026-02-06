package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import tn.sage.store.dtos.ws.ConsumptionIssueAlert;
import tn.sage.store.entities.ConsumptionIssue;

@Service
@RequiredArgsConstructor
public class AdminRealtimeNotifier {

    private final SimpMessagingTemplate messaging;

    public void issueReported(ConsumptionIssue issue) {
        var it = issue.getStockItem();
        var rep = issue.getReportedBy();

        ConsumptionIssueAlert alert = new ConsumptionIssueAlert(
                issue.getId(),
                issue.getCreatedAt(),
                it.getPartNumber(),
                it.getBatch().getBatchSage(),
                it.getSerialNumber(),
                issue.getAttemptedQty(),
                it.getRemainingQty(),
                rep.getMatricule(),
                rep.getFullName(),
                issue.getMessage()
        );

        // ✅ topic admin
        messaging.convertAndSend("/topic/admin/consumption-issues", alert);
    }
}
