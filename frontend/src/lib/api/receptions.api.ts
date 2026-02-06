import { http } from "./http";
import { ENDPOINTS } from "./endpoints";
import type { BatchResponse, CreateReceptionRequest } from "../types/receptions";

export async function createReception(payload: CreateReceptionRequest, actor?: string): Promise<BatchResponse> {
    const res = await http.post<BatchResponse>(ENDPOINTS.RECEPTIONS, payload, {
        headers: actor ? { "X-Actor": actor } : undefined,
    });
    return res.data;
}

export async function listComponentTypes() {
    const res = await http.get("/api/component-types");
    return res.data;
}

export async function createComponentType(payload: any) {
    const res = await http.post("/api/component-types", payload);
    return res.data;
}
