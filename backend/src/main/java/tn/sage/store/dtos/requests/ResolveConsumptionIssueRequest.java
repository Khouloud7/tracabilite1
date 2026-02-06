package tn.sage.store.dtos.requests;

public record ResolveConsumptionIssueRequest(
        Boolean accepted,
        Double correctedRemainingQty,
        String correctionNote
) {}
