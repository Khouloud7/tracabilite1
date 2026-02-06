import { http } from "./http";

export type BatchDetailsLine = {
    traceId: number | null;
    stockItemId: number | null;
    partNumber: string;
    batchSage: string;
    serialNumber: string;
    qtyConsumed: number;
    remainingAfter: number;
};

export type BatchDetailsResponse = {
    stbCode: string;
    componentTypeCode: "CC" | "SC" | "FF" | string;
    project: string | null;
    printedBy: string | null;
    createdAt: string; // ISO
    lines: BatchDetailsLine[];
};

export async function getBatchByStb(stbCode: string): Promise<BatchDetailsResponse> {
    const code = (stbCode ?? "").trim();
    const res = await http.get<BatchDetailsResponse>(
        `/api/stock/batches/${encodeURIComponent(code)}`
    );
    return res.data;
}
