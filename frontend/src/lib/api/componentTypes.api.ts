// src/lib/api/componentTypes.api.ts
import { http } from "./http";
import type {
    ComponentTypeResponse,
    CreateComponentTypeRequest,
    UpdateComponentTypeRequest,
} from "../types/componentTypes";
/*
export async function listComponentTypes(): Promise<ComponentTypeResponse[]> {
    const res = await http.get("/api/component-types");
    return res.data;
}
*/
export async function listComponentTypes(): Promise<ComponentTypeResponse[]> {
    const res = await http.get("/api/component-types");
    const payload = res.data as any;

    // ✅ support: array direct, Spring Page {content:[]}, wrapper {items:[]}
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.content)) return payload.content;
    if (Array.isArray(payload?.items)) return payload.items;

    return [];
}

export async function createComponentType(payload: CreateComponentTypeRequest): Promise<ComponentTypeResponse> {
    const res = await http.post("/api/component-types", payload);
    return res.data;
}

export async function getComponentType(partNumber: string): Promise<ComponentTypeResponse> {
    const res = await http.get(`/api/component-types/${partNumber}`);
    return res.data;
}

export async function updateComponentType(
    partNumber: string,
    payload: UpdateComponentTypeRequest
): Promise<ComponentTypeResponse> {
    const res = await http.put(`/api/component-types/${partNumber}`, payload);
    return res.data;
}

export async function deleteComponentType(partNumber: string): Promise<void> {
    await http.delete(`/api/component-types/${partNumber}`);
}
