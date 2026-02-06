package tn.sage.store.dtos.requests;


public record ConsumeStockByKeyRequest(
        String partNumber,
        String batchNumber,
        String serialNumber,
        double qty,
        double rest,
        String project,
        String note
) {}
