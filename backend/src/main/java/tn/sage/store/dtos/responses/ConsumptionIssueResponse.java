package tn.sage.store.dtos.responses;

import tn.sage.store.entities.enums.IssueStatus;

import java.time.Instant;

public record ConsumptionIssueResponse(
        Long id,
        IssueStatus status,
        Instant createdAt,

        Long stockItemId,
        String partNumber,
        String batchSage,
        String serialNumber,

        double currentRemainingQty,
        double attemptedQty,
        double remainingAtReport,
        String message,

        Long reporterId,
        String reporterMatricule,
        String reporterFullName,

        Long resolvedById,
        String resolvedByMatricule,
        String resolvedByFullName,
        Instant resolvedAt,

        Double correctedRemainingQty,
        String correctionNote,

        Double qtyBeforeConsume,   // ✅ NEW
        Double qtyAfterConsume
) {
}
