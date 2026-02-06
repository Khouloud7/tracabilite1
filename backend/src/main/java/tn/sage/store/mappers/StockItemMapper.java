package tn.sage.store.mappers;

import tn.sage.store.dtos.responses.StockItemResponse;
import tn.sage.store.entities.StockItem;

public class StockItemMapper {

    public static StockItemResponse toResponse(StockItem s) {
        return new StockItemResponse(
                s.getId(),
                s.getPartNumber(),
                s.getBatch().getBatchSage(),
                s.getSerialNumber(),
                s.getReceivedQty(),
                s.getRemainingQty(),
                s.getStatus(),
                s.getCreatedAt()
        );
    }
}
