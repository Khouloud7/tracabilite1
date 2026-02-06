package tn.sage.store.dtos.responses;

import java.time.Instant;
import java.util.List;

public record ConsumeBatchGroupResponse(
        String stbCode,
        String componentTypePartNumber,   // partNumber du CT
        String componentTypeCode,         // CC/SC/FF...
        String project,
        String printedBy,                 // matricule / username
        Instant createdAt,
        List<ConsumeBatchLineResponse> lines
) {}
