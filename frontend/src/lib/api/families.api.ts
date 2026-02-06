import { http } from "./http";
import type { FamilyResponse } from "../types/componentTypes";

export async function listFamilies(): Promise<FamilyResponse[]> {
    const res = await http.get("/api/families");
    return res.data;
}

export async function createFamily(name: string): Promise<FamilyResponse> {
    const res = await http.post("/api/families", { name });
    return res.data;
}

export async function updateFamily(id: number, name: string): Promise<FamilyResponse> {
    const res = await http.put(`/api/families/${id}`, { name });
    return res.data;
}

export async function deleteFamily(id: number): Promise<void> {
    await http.delete(`/api/families/${id}`);
}
