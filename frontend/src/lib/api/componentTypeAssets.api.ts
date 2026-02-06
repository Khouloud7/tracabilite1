import { http } from "./http";
import type { ComponentTypeAssetResponse } from "../types/componentTypes";

export async function listComponentTypeAssets(partNumber: string): Promise<ComponentTypeAssetResponse[]> {
    const res = await http.get(`/api/component-types/${encodeURIComponent(partNumber)}/assets`);
    return res.data;
}

export async function uploadComponentTypeAsset(partNumber: string, file: File): Promise<ComponentTypeAssetResponse> {
    const fd = new FormData();
    fd.append("file", file);

    const res = await http.post(
        `/api/component-types/${encodeURIComponent(partNumber)}/assets`,
        fd,
        { headers: { "Content-Type": "multipart/form-data" } }
    );
    return res.data;
}

export async function deleteComponentTypeAsset(partNumber: string, assetId: number): Promise<void> {
    await http.delete(`/api/component-types/${encodeURIComponent(partNumber)}/assets/${assetId}`);
}

// ✅ pour preview (inline)
export async function fetchComponentTypeAssetBlob(partNumber: string, assetId: number): Promise<Blob> {
    const res = await http.get(
        `/api/component-types/${encodeURIComponent(partNumber)}/assets/${assetId}/content`,
        { responseType: "blob" }
    );
    return res.data as Blob;
}

// ✅ NEW: download (avec JWT + filename)
export async function downloadComponentTypeAsset(partNumber: string, assetId: number): Promise<{
    blob: Blob;
    contentDisposition: string | null;
}> {
    const res = await http.get(
        `/api/component-types/${encodeURIComponent(partNumber)}/assets/${assetId}/download`,
        { responseType: "blob" }
    );

    // Axios met les headers en lowercase
    const cd = (res.headers?.["content-disposition"] as string | undefined) ?? null;

    return { blob: res.data as Blob, contentDisposition: cd };
}
