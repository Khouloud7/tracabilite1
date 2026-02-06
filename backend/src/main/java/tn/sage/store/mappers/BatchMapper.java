package tn.sage.store.mappers;

import tn.sage.store.dtos.responses.BatchResponse;
import tn.sage.store.entities.Batch;

public class BatchMapper {

    public static BatchResponse toResponse(Batch b) {
        return new BatchResponse(
                b.getId(),
                b.getComponentType().getPartNumber(),
                b.getBatchSupplier(),
                b.getBatchSage(),
                b.getCreatedAt()
        );
    }
}
