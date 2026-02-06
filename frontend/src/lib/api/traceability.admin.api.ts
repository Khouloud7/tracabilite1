// src/lib/api/traceability.admin.api.ts
import { http } from "./http";
import type { TraceabilityLogResponse } from "../types/traceability";

export type ActorLogsQuery = {
    eventType?: string;
    partNumber?: string;
    batchSage?: string;
    serialNumber?: string;
    from?: string; // ISO
    to?: string;   // ISO
    page?: number;
    size?: number;
};

export type PageResp<T> = {
    content: T[];
    totalElements: number;
    totalPages: number;
    number: number; // page index
    size: number;
};

export async function logsByActor(actorId: number, q: ActorLogsQuery) {
    const res = await http.get<PageResp<TraceabilityLogResponse>>(`/api/traceability/by-actor/${actorId}`, {
        params: q,
    });
    return res.data;
}
