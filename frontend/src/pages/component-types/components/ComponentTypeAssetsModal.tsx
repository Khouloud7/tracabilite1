import { useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import type { ComponentTypeAssetResponse } from "../../../lib/types/componentTypes";
import {
    deleteComponentTypeAsset,
    listComponentTypeAssets,
    uploadComponentTypeAsset,
    fetchComponentTypeAssetBlob,
    downloadComponentTypeAsset,
} from "../../../lib/api/componentTypeAssets.api";
import "../component-types.css";

type Props = {
    open: boolean;
    partNumber: string | null;
    onClose: () => void;
};

function fmtBytes(n?: number | null) {
    if (!n || n <= 0) return "-";
    const units = ["B", "KB", "MB", "GB"];
    let i = 0;
    let v = n;
    while (v >= 1024 && i < units.length - 1) {
        v /= 1024;
        i++;
    }
    return `${v.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
}

function fmtDate(iso: string) {
    try {
        return new Date(iso).toLocaleString();
    } catch {
        return iso;
    }
}

function isPreviewable(contentType?: string | null) {
    const ct = (contentType || "").toLowerCase();
    return ct.startsWith("image/") || ct === "application/pdf" || ct.startsWith("text/");
}

function filenameFromContentDisposition(cd?: string | null) {
    if (!cd) return null;

    // filename*=UTF-8''xxx
    const m1 = cd.match(/filename\*\=UTF-8''([^;]+)/i);
    if (m1?.[1]) {
        try {
            return decodeURIComponent(m1[1].replace(/"/g, "").trim());
        } catch {
            return m1[1].replace(/"/g, "").trim();
        }
    }

    // filename="xxx"
    const m2 = cd.match(/filename\=\"?([^\";]+)\"?/i);
    if (m2?.[1]) return m2[1].trim();

    return null;
}

export default function ComponentTypeAssetsModal({ open, partNumber, onClose }: Props) {
    const [items, setItems] = useState<ComponentTypeAssetResponse[]>([]);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);

    // ✅ preview state
    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [previewName, setPreviewName] = useState<string>("");
    const [previewType, setPreviewType] = useState<string>("");

    const fileRef = useRef<HTMLInputElement | null>(null);

    const pn = partNumber?.trim() || "";

    const title = useMemo(() => {
        if (!pn) return "Assets";
        return `Assets — ${pn}`;
    }, [pn]);

    async function load() {
        if (!pn) return;
        setLoading(true);
        try {
            const data = await listComponentTypeAssets(pn);
            setItems(data ?? []);
        } catch (e: any) {
            setItems([]);
            Swal.fire({
                icon: "error",
                title: "Erreur",
                text: e?.response?.data?.error || e?.message || "Load failed",
            });
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (open && pn) load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, pn]);

    function closePreview() {
        setPreviewOpen(false);
        setPreviewName("");
        setPreviewType("");
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            setPreviewUrl(null);
        }
    }

    function close() {
        closePreview();
        setItems([]);
        setLoading(false);
        setUploading(false);
        onClose();
    }

    async function onPickFile() {
        fileRef.current?.click();
    }

    async function onFileChange() {
        const f = fileRef.current?.files?.[0];
        if (!f || !pn) return;

        try {
            setUploading(true);
            await uploadComponentTypeAsset(pn, f);
            await load();
            Swal.fire({ icon: "success", title: "Upload réussi", timer: 1200, showConfirmButton: false });
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Upload failed",
                text: e?.response?.data?.error || e?.message || "Upload failed",
            });
        } finally {
            setUploading(false);
            if (fileRef.current) fileRef.current.value = "";
        }
    }

    async function onDelete(asset: ComponentTypeAssetResponse) {
        if (!pn) return;

        const ok = await Swal.fire({
            icon: "warning",
            title: "Supprimer cet asset ?",
            text: asset.originalName,
            showCancelButton: true,
            confirmButtonText: "Supprimer",
            cancelButtonText: "Annuler",
            confirmButtonColor: "#ef4444",
        });

        if (!ok.isConfirmed) return;

        try {
            await deleteComponentTypeAsset(pn, asset.id);
            setItems((prev) => prev.filter((x) => x.id !== asset.id));
            Swal.fire({ icon: "success", title: "Supprimé", timer: 1200, showConfirmButton: false });
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Erreur",
                text: e?.response?.data?.error || e?.message || "Delete failed",
            });
        }
    }

    // ✅ OUVRIR: preview dans le navigateur (sans download)
    async function onOpen(asset: ComponentTypeAssetResponse) {
        if (!pn) return;

        if (!isPreviewable(asset.contentType)) {
            Swal.fire({
                icon: "info",
                title: "Prévisualisation indisponible",
                text: "Ce type de fichier ne peut pas être affiché dans le navigateur. Utilise “Télécharger”.",
            });
            return;
        }

        try {
            const blob = await fetchComponentTypeAssetBlob(pn, asset.id);
            const type = (asset.contentType || blob.type || "application/octet-stream").toLowerCase();

            const url = URL.createObjectURL(new Blob([blob], { type }));
            setPreviewUrl(url);
            setPreviewName(asset.originalName);
            setPreviewType(type);
            setPreviewOpen(true);
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Erreur",
                text: e?.response?.data?.error || e?.message || "Open failed",
            });
        }
    }

    // ✅ DOWNLOAD: via Axios (JWT), pas via <a href> (sinon redirect login)
    async function onDownload(asset: ComponentTypeAssetResponse) {
        if (!pn) return;

        try {
            const { blob, contentDisposition } = await downloadComponentTypeAsset(pn, asset.id);

            const ext = asset.ext ? `.${asset.ext}` : "";
            const fallbackName = asset.originalName
                ? asset.originalName
                : `asset_${asset.id}${ext}`;

            const filename =
                filenameFromContentDisposition(contentDisposition) ||
                (fallbackName.toLowerCase().endsWith(ext.toLowerCase()) ? fallbackName : fallbackName + ext);

            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = filename; // ✅ force filename + extension
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Download failed",
                text: e?.response?.data?.error || e?.message || "Download failed",
            });
        }
    }

    if (!open) return null;

    return (
        <div className="ct-modal-backdrop" onMouseDown={close}>
            <div className="ct-modal" onMouseDown={(e) => e.stopPropagation()}>
                <div className="ct-modal-header">
                    <div className="ct-modal-title">{title}</div>

                    <div className="ct-modal-actions">
                        <input ref={fileRef} type="file" style={{ display: "none" }} onChange={onFileChange} />

                        <button
                            type="button"
                            className="ct-btn ct-btn-primary"
                            onClick={onPickFile}
                            disabled={uploading || loading || !pn}
                            title="Upload any file to Cloudinary"
                        >
                            {uploading ? "Upload..." : "Uploader"}
                        </button>

                        <button type="button" className="ct-btn ct-btn-dark" onClick={load} disabled={loading || !pn}>
                            {loading ? "..." : "Rafraîchir"}
                        </button>

                        <button type="button" className="ct-btn ct-btn-ghost" onClick={close}>
                            ✕
                        </button>
                    </div>
                </div>

                <div className="ct-modal-body">
                    {loading ? (
                        <div className="ct-modal-empty">Chargement...</div>
                    ) : items.length === 0 ? (
                        <div className="ct-modal-empty">
                            Aucun asset pour ce component type.
                            <div className="ct-modal-hint">Tu peux uploader PDF, Excel, images, zip, etc.</div>
                        </div>
                    ) : (
                        <div className="ct-assets-list">
                            {items.map((a) => (
                                <div key={a.id} className="ct-asset-row">
                                    <div className="ct-asset-main">
                                        <div className="ct-asset-name" title={a.originalName}>
                                            {a.originalName}
                                        </div>
                                        <div className="ct-asset-meta">
                                            <span>{a.ext ?? "-"}</span>
                                            <span>•</span>
                                            <span>{fmtBytes(a.sizeBytes)}</span>
                                            <span>•</span>
                                            <span>{a.contentType ?? "-"}</span>
                                            <span>•</span>
                                            <span>{fmtDate(a.createdAt)}</span>
                                        </div>
                                    </div>

                                    <div className="ct-asset-actions">
                                        <button className="ct-btn ct-btn-link" type="button" onClick={() => onOpen(a)}>
                                            Ouvrir
                                        </button>

                                        {/* ✅ IMPORTANT: bouton (JWT) */}
                                        <button className="ct-btn ct-btn-primary" type="button" onClick={() => onDownload(a)}>
                                            Télécharger
                                        </button>

                                        <button className="ct-btn ct-btn-danger" type="button" onClick={() => onDelete(a)}>
                                            Supprimer
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="ct-modal-footer">
                    <div className="ct-modal-hint">
                        “Ouvrir” affiche PDF/images/text dans le navigateur. Pour les fichiers non affichables (zip, exe…), utiliser “Télécharger”.
                    </div>
                    <button className="ct-btn ct-btn-dark" type="button" onClick={close}>
                        Fermer
                    </button>
                </div>

                {previewOpen && previewUrl ? (
                    <div className="ct-modal-backdrop" onMouseDown={closePreview} style={{ zIndex: 9999 }}>
                        <div
                            className="ct-modal"
                            onMouseDown={(e) => e.stopPropagation()}
                            style={{ width: "min(1100px, 96vw)", height: "min(85vh, 900px)" }}
                        >
                            <div className="ct-modal-header">
                                <div className="ct-modal-title" title={previewName}>
                                    Preview — {previewName}
                                </div>
                                <div className="ct-modal-actions">
                                    <button type="button" className="ct-btn ct-btn-ghost" onClick={closePreview}>
                                        ✕
                                    </button>
                                </div>
                            </div>

                            <div className="ct-modal-body" style={{ height: "calc(100% - 60px)" }}>
                                {previewType.startsWith("image/") ? (
                                    <img
                                        src={previewUrl}
                                        alt={previewName}
                                        style={{ width: "100%", height: "100%", objectFit: "contain" }}
                                    />
                                ) : (
                                    <iframe
                                        title="preview"
                                        src={previewUrl}
                                        style={{ width: "100%", height: "100%", border: "none", borderRadius: 12 }}
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
