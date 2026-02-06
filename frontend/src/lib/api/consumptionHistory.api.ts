import { http } from "./http";

export type ConsumptionHistoryItem = {
    traceId: number;
    createdAt: string;
    partNumber: string;
    batchSage: string;
    serialNumber: string;
    consumedQty: number;
    remainingQtyAfter: number;
    project: string | null;
    note: string | null;
};

export async function getMyRecentConsumptions(limit = 10) {
    const res = await http.get<ConsumptionHistoryItem[]>(
        "/api/consumption-history/me/recent",
        { params: { limit } }
    );
    return res.data;
}
