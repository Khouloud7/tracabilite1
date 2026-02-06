import { http } from "./http";

export type ConsumeBatchItem = {
    partNumber: string;
    batchSage: string;       // IMPORTANT: c'est ton BN saisi (mais c'est batch_sage en DB)
    serialNumber: string;
    qty: number;
    note?: string;
};

export type ConsumeBatchRequest = {
    items: ConsumeBatchItem[];
    consumptionDate?: string; // "2026-01-24" optionnel
};

export type ConsumeBatchLine = {
    traceId: number;
    stockItemId: number;
    partNumber: string;
    batchSage: string;
    serialNumber: string;
    qtyConsumed: number;
    remainingAfter: number;
    note: string | null;
};

export type ConsumeBatchGroup = {
    stbCode: string;                // STB2401-001
    componentTypePartNumber: string;
    componentTypeCode: "CC" | "SC" | "FF" | string;
    project: string | null;
    printedBy: string | null;
    createdAt: string;
    lines: ConsumeBatchLine[];
};

export type ConsumeBatchResponse = {
    batches: ConsumeBatchGroup[];
};

export async function consumeBatch(payload: ConsumeBatchRequest) {
    const res = await http.post<ConsumeBatchResponse>("/api/stock/consume-batch", payload);
    return res.data;
}
