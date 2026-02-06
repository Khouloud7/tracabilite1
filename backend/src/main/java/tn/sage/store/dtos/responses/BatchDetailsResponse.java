package tn.sage.store.dtos.responses;

import java.time.Instant;
import java.util.List;

public record BatchDetailsResponse(
        String stbCode,
        String componentTypeCode,
        String project,
        String printedBy,
        Instant createdAt,
        List<BatchDetailsLineResponse> lines
) {}
