import { http } from "./http";

export async function downloadRemainderPdf(stockItemId: number): Promise<Blob> {
    const res = await http.get(`/api/labels/remainder/${stockItemId}`, {
        responseType: "blob",
        headers: { Accept: "application/pdf" },
    });
    return res.data as Blob;
}

export function openBlobInNewTab(blob: Blob) {
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
    // Optionnel: revoke plus tard
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
