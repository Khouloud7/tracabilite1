package tn.sage.store.dtos.responses;

import java.util.List;

public record ConsumeBatchResponse(
        List<ConsumeBatchGroupResponse> batches
) {}
