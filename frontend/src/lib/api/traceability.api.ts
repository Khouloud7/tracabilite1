import { http } from "../api/http"; // ✅ adapte selon ton arborescence
import type { TraceabilityLogResponse } from "../types/traceability";

export async function searchTraceability(filters: {
    partNumber?: string;
    batchNumber?: string;
    serialNumber?: string;
}): Promise<TraceabilityLogResponse[]> {
    const params: Record<string, string> = {};

    const pn = filters.partNumber?.trim();
    const bn = filters.batchNumber?.trim();
    const sn = filters.serialNumber?.trim();

    if (pn) params.partNumber = pn;
    if (bn) params.batchNumber = bn;
    if (sn) params.serialNumber = sn;

    if (!pn && !bn && !sn) throw new Error("Please fill at least one field.");

    const res = await http.get<TraceabilityLogResponse[]>("/api/traceability/search", { params });
    return res.data;
}

export async function latestTraceability(): Promise<TraceabilityLogResponse[]> {
    const res = await http.get<TraceabilityLogResponse[]>("/api/traceability/latest");
    return res.data;
}
