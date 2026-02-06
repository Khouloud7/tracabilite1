import { http } from "./http";

export type StockItemResponse = {
    id: number;
    partNumber: string;
    batchSage: string;      // batchNumber
    serialNumber: string;
    receivedQty: number;
    remainingQty: number;
    status: "AVAILABLE" | "CONSUMED";
    createdAt: string;
};

export type ConsumeByKeyPayload = {
    partNumber: string;
    batchNumber: string;
    serialNumber: string;
    qty: number;
    rest: number;
    project: string;
    note?: string;
};

export async function lookupStockItem(params: {
    partNumber: string;
    batchNumber: string;
    serialNumber: string;
}) {
    const res = await http.get<StockItemResponse>("/api/stock/lookup", { params });
    return res.data;
}

export async function getStock() {
    const res = await http.get("/api/stock");
    return res.data;
}

export async function consumeByKey(payload: ConsumeByKeyPayload) {
    const res = await http.post<StockItemResponse>("/api/stock/consume-by-key", payload);
    return res.data;
}
