import { http } from "./http";
export async function uploadComponentTypeImage(partNumber: string, file: File): Promise<string> {
    const fd = new FormData();
    fd.append("file", file);

    const res = await http.post(
        `/api/uploads/component-type-image/${encodeURIComponent(partNumber)}`,
        fd,
        { headers: { "Content-Type": "multipart/form-data" } }
    );

    const data = res.data;

    // ✅ cas 1: backend renvoie "https://..."
    if (typeof data === "string") return data;

    // ✅ cas 2: { imageUrl: "https://..." }
    if (data?.imageUrl) return data.imageUrl;

    // ✅ cas 3: { url: "https://..." }
    if (data?.url) return data.url;

    // ✅ cas 4: Cloudinary direct style { secure_url: "..." }
    if (data?.secure_url) return data.secure_url;

    // ✅ cas 5: nested { data: { imageUrl/url/secure_url } }
    const nested = data?.data;
    if (nested?.imageUrl) return nested.imageUrl;
    if (nested?.url) return nested.url;
    if (nested?.secure_url) return nested.secure_url;

    console.error("Upload response:", data); // 🔥 pour voir la vraie structure
    throw new Error("Upload response invalid (missing imageUrl/url/secure_url)");
}
