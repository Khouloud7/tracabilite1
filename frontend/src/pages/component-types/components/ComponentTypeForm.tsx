import { useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";

import type {
    CreateComponentTypeRequest,
    ComponentClass,
    ProjectResponse,
    FamilyResponse,
} from "../../../lib/types/componentTypes";

import { uploadComponentTypeImage } from "../../../lib/api/uploads.api";
import { uploadComponentTypeAsset } from "../../../lib/api/componentTypeAssets.api";
import { listProjects } from "../../../lib/api/projects.api";
import { listFamilies } from "../../../lib/api/families.api";

import ImagePicker from "./ImagePicker";
import "../component-types.css";

const TYPES: ComponentClass[] = ["CC", "SC", "FF"];

export default function ComponentTypeForm({ onSubmit }: { onSubmit: (p: CreateComponentTypeRequest) => void }) {
    const [partNumber, setPartNumber] = useState("");
    const [supplier, setSupplier] = useState("");
    const [description, setDescription] = useState("");

    // projects
    const [projects, setProjects] = useState<ProjectResponse[]>([]);
    const [projectId, setProjectId] = useState<number | "">("");

    // families
    const [families, setFamilies] = useState<FamilyResponse[]>([]);
    const [familyId, setFamilyId] = useState<number | "">("");

    const [type, setType] = useState<ComponentClass | "">("");
    const [imageUrl, setImageUrl] = useState("");

    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);

    // Assets
    const [assets, setAssets] = useState<File[]>([]);
    const [assetsUploading, setAssetsUploading] = useState(false);

    const [batchPrefix, setBatchPrefix] = useState("");
    const [batchDigits, setBatchDigits] = useState<string>("");

    const [serialPrefix, setSerialPrefix] = useState("");
    const [serialDigits, setSerialDigits] = useState<string>("");

    const [rotation, setRotation] = useState<string>("");
    const [plisMax, setPlisMax] = useState<string>("");
    const [largeur, setLargeur] = useState<string>("");

    const assetsInputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        (async () => {
            try {
                const data = await listProjects();
                setProjects(data ?? []);
            } catch {
                setProjects([]);
            }
        })();
    }, []);

    useEffect(() => {
        (async () => {
            try {
                const data = await listFamilies();
                setFamilies(data ?? []);
            } catch {
                setFamilies([]);
            }
        })();
    }, []);

    const canSubmit = useMemo(() => {
        return (
            partNumber.trim().length > 0 &&
            supplier.trim().length > 0 &&
            projectId !== "" &&
            familyId !== "" &&
            type !== "" &&
            !uploading &&
            !assetsUploading
        );
    }, [partNumber, supplier, projectId, familyId, type, uploading, assetsUploading]);

    const statusLabel = useMemo(() => {
        if (assetsUploading) return "Upload assets en cours…";
        if (uploading) return "Upload image en cours…";
        if (!partNumber.trim() || !supplier.trim() || projectId === "" || familyId === "" || type === "")
            return "Champs requis manquants";
        return "Prêt à créer";
    }, [assetsUploading, uploading, partNumber, supplier, projectId, familyId, type]);

    function toNumOrNullStr(v: string): number | null {
        const s = (v ?? "").trim();
        if (!s) return null;
        const n = Number(s);
        return Number.isFinite(n) ? n : null;
    }

    function formatBytes(n?: number) {
        if (!n || n <= 0) return "-";
        const units = ["B", "KB", "MB", "GB"];
        let v = n;
        let i = 0;
        while (v >= 1024 && i < units.length - 1) {
            v /= 1024;
            i++;
        }
        return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
    }

    async function uploadImage(file: File | null) {
        if (!file) return;

        const pn = partNumber.trim();
        if (!pn) {
            await Swal.fire({
                icon: "warning",
                title: "Part Number requis",
                text: "Saisis d'abord le Part Number avant d'uploader l'image.",
                confirmButtonColor: "#6b7a12",
            });
            return;
        }

        try {
            setUploading(true);
            setProgress(10);
            const url = await uploadComponentTypeImage(pn, file);
            setImageUrl(url);
            setProgress(100);
        } catch (e: any) {
            await Swal.fire({
                icon: "error",
                title: "Upload failed",
                text: e?.response?.data?.error || e?.message || "Impossible d'uploader l'image.",
                confirmButtonColor: "#6b7a12",
            });
            setProgress(0);
        } finally {
            setUploading(false);
            setTimeout(() => setProgress(0), 500);
        }
    }

    function onAssetsSelected(files: FileList | null) {
        if (!files || files.length === 0) return;
        const arr = Array.from(files);

        setAssets((prev) => {
            const key = (f: File) => `${f.name}__${f.size}`;
            const map = new Set(prev.map(key));
            const next = [...prev];
            for (const f of arr) {
                if (!map.has(key(f))) {
                    next.push(f);
                    map.add(key(f));
                }
            }
            return next;
        });
    }

    function removeAsset(index: number) {
        setAssets((prev) => prev.filter((_, i) => i !== index));
    }

    function clearAssets() {
        setAssets([]);
        if (assetsInputRef.current) assetsInputRef.current.value = "";
    }

    async function submit() {
        if (!partNumber.trim() || !supplier.trim()) {
            await Swal.fire({
                icon: "error",
                title: "Champs obligatoires",
                text: "La référence (Part Number) et le fournisseur sont obligatoires.",
                confirmButtonColor: "#6b7a12",
            });
            return;
        }

        if (projectId === "") {
            await Swal.fire({
                icon: "error",
                title: "Projet obligatoire",
                text: "Veuillez sélectionner un projet.",
                confirmButtonColor: "#6b7a12",
            });
            return;
        }

        if (familyId === "") {
            await Swal.fire({
                icon: "error",
                title: "Famille obligatoire",
                text: "Veuillez sélectionner une famille.",
                confirmButtonColor: "#6b7a12",
            });
            return;
        }

        if (!type) {
            await Swal.fire({
                icon: "error",
                title: "Type obligatoire",
                text: "Veuillez sélectionner le type (CC/SC/FF).",
                confirmButtonColor: "#6b7a12",
            });
            return;
        }

        const bd = toNumOrNullStr(batchDigits);
        const sd = toNumOrNullStr(serialDigits);

        if (batchPrefix.trim() && (!bd || bd <= 0)) {
            await Swal.fire({
                icon: "error",
                title: "Règle du lot invalide",
                text: "Batch Digits doit être > 0 si un Batch Prefix est renseigné.",
                confirmButtonColor: "#6b7a12",
            });
            return;
        }

        if (serialPrefix.trim() && (!sd || sd <= 0)) {
            await Swal.fire({
                icon: "error",
                title: "Règle du numéro de série invalide",
                text: "Serial Digits doit être > 0 si un Serial Prefix est renseigné.",
                confirmButtonColor: "#6b7a12",
            });
            return;
        }

        const payload: CreateComponentTypeRequest = {
            partNumber: partNumber.trim(),
            supplier: supplier.trim(),

        

            description: description.trim(),


            projectId: Number(projectId),
            familyId: Number(familyId),

            type: type as ComponentClass,
            imageUrl: imageUrl.trim() ? imageUrl.trim() : null,

            batchPrefix: batchPrefix.trim() ? batchPrefix.trim() : null,
            batchDigits: bd,

            serialPrefix: serialPrefix.trim() ? serialPrefix.trim() : null,
            serialDigits: sd,

            rotation: rotation.trim() ? Number(rotation) : null,
            plisMax: plisMax.trim() ? Number(plisMax) : null,
            largeur: largeur.trim() ? Number(largeur) : null,
        };

        try {
            // 1) create
            await Promise.resolve(onSubmit(payload));

            // 2) upload assets after create
            if (assets.length > 0) {
                try {
                    setAssetsUploading(true);
                    for (const f of assets) {
                        await uploadComponentTypeAsset(payload.partNumber, f);
                    }
                } catch (e: any) {
                    await Swal.fire({
                        icon: "warning",
                        title: "Créé mais assets non uploadés",
                        text: e?.response?.data?.error || e?.message || "Erreur lors de l'upload des assets.",
                        confirmButtonColor: "#6b7a12",
                    });
                } finally {
                    setAssetsUploading(false);
                }
            }

            await Swal.fire({ icon: "success", title: "Créé", confirmButtonColor: "#6b7a12" });

            // reset
            setPartNumber("");
            setSupplier("");
            setDescription("");
            setProjectId("");
            setFamilyId("");
            setType("");
            setImageUrl("");
            setProgress(0);

            setBatchPrefix("");
            setBatchDigits("");
            setSerialPrefix("");
            setSerialDigits("");
            setRotation("");
            setPlisMax("");
            setLargeur("");

            clearAssets();
        } catch (e: any) {
            await Swal.fire({
                icon: "error",
                title: "Erreur",
                text: e?.response?.data?.error || e?.message || "Impossible de créer le type de composant.",
                confirmButtonColor: "#6b7a12",
            });
        }
    }

    const assetsSummary = useMemo(() => {
        if (assets.length === 0) return "Aucun fichier sélectionné";
        const total = assets.reduce((acc, f) => acc + (f.size || 0), 0);
        return `${assets.length} fichier(s) · ${formatBytes(total)}`;
    }, [assets]);

    return (
        <div className="ctf-shell">
            <div className="ctf-head">
                <div>
                    <div className="ctf-title">Créer un type de composant</div>
                    <div className="ctf-subtitle">
                        <span className="ctf-pill">Catalog</span>
                        <span className="ctf-pill">BATCH / SERIAL</span>
                        <span className={`ctf-status ${canSubmit ? "ok" : ""}`}>{statusLabel}</span>
                    </div>
                </div>

                <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                    <button className="ct-btn ct-btn-dark" type="button" onClick={submit} disabled={!canSubmit}>
                        Créer
                    </button>
                    <button className="ct-btn ct-btn-primary" type="button" onClick={submit} disabled={!canSubmit}>
                        Créer & Sauvegarder
                    </button>
                </div>
            </div>

            <div className="ctf-body">
                {/* Basics */}
                <div className="ctf-section">
                    <div className="ctf-section-title">Informations principales</div>

                    <div className="ctf-grid">
                        <Field label="Référence (clé primaire) *" value={partNumber} onChange={setPartNumber} />
                        <Field label="Fournisseur *" value={supplier} onChange={setSupplier} />
                        <TextAreaField label="Description" value={description} onChange={setDescription} rows={4} />

                        <div className="ct-field ctf-span-2">
                            <div className="ct-label">Projet *</div>
                            <select
                                className="ct-input"
                                value={projectId}
                                onChange={(e) => setProjectId(e.target.value ? Number(e.target.value) : "")}
                            >
                                <option value="">-- sélectionner --</option>
                                {projects.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.code} — {p.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* ✅ Family select */}
                        <div className="ct-field">
                            <div className="ct-label">Famille *</div>
                            <select
                                className="ct-input"
                                value={familyId}
                                onChange={(e) => setFamilyId(e.target.value ? Number(e.target.value) : "")}
                            >
                                <option value="">-- sélectionner --</option>
                                {families.map((f) => (
                                    <option key={f.id} value={f.id}>
                                        {f.name}
                                    </option>
                                ))}
                            </select>
                            {families.length === 0 ? (
                                <div className="ctf-hint" style={{ color: "#b45309" }}>
                                    ⚠️ Liste familles vide (vérifie /api/families)
                                </div>
                            ) : null}
                        </div>

                        <div className="ct-field">
                            <div className="ct-label">Type (CC / SC / FF) *</div>
                            <select className="ct-input" value={type} onChange={(e) => setType(e.target.value as any)}>
                                <option value="">--</option>
                                {TYPES.map((t) => (
                                    <option key={t} value={t}>
                                        {t}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {/* Media */}
                <div className="ctf-section">
                    <div className="ctf-section-title">Médias</div>

                    <div className="ctf-grid">
                        <div className="ctf-card ctf-span-2">
                            <div className="ctf-card-head">
                                <div>
                                    <div className="ctf-card-title">Image (Optionnel)</div>
                                    <div className="ctf-card-subtitle">Upload Cloudinary après Part Number</div>
                                </div>
                                <span className={`ctf-tag ${partNumber.trim() ? "" : "ghost"}`}>
                  {partNumber.trim() ? "ready" : "Part Number required"}
                </span>
                            </div>

                            <ImagePicker
                                value={imageUrl}
                                uploading={uploading}
                                progress={progress}
                                onFileSelected={(f) => uploadImage(f)}
                                onRemove={() => setImageUrl("")}
                            />

                            <div className="ctf-note">Astuce: renseigne d’abord le Part Number, ensuite tu peux uploader l’image.</div>
                        </div>

                        <div className="ctf-card">
                            <div className="ctf-card-head">
                                <div>
                                    <div className="ctf-card-title">Assets (Optionnel)</div>
                                    <div className="ctf-card-subtitle">PDF, DOCX, XLSX, ZIP, images…</div>
                                </div>
                                <span className="ctf-tag">{assetsSummary}</span>
                            </div>

                            <label className="ctf-filebox">
                                <input ref={assetsInputRef} type="file" multiple onChange={(e) => onAssetsSelected(e.target.files)} />
                                <div className="ctf-filebox-inner">
                                    <div className="ctf-filebox-icon">📎</div>
                                    <div className="ctf-filebox-text">
                                        <div className="ctf-filebox-title">Choisir des fichiers</div>
                                        <div className="ctf-filebox-sub">Upload automatique après création du component type</div>
                                    </div>
                                    <div className="ctf-filebox-btn">Parcourir</div>
                                </div>
                            </label>

                            {assets.length > 0 ? (
                                <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
                                    {assets.slice(0, 4).map((f, idx) => (
                                        <div
                                            key={`${f.name}-${idx}`}
                                            style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                gap: 10,
                                                alignItems: "center",
                                                border: "1px solid rgba(15,23,42,0.10)",
                                                borderRadius: 14,
                                                padding: "10px 12px",
                                                background: "#fff",
                                            }}
                                        >
                                            <div style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
                        <span
                            style={{
                                fontWeight: 950,
                                fontSize: 13,
                                color: "#0f172a",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                maxWidth: 320,
                            }}
                            title={f.name}
                        >
                          {f.name}
                        </span>
                                                <span style={{ fontSize: 12, fontWeight: 800, color: "#64748b" }}>
                          {f.type || "unknown"} · {formatBytes(f.size)}
                        </span>
                                            </div>

                                            <button className="ct-btn ct-btn-dark" type="button" onClick={() => removeAsset(idx)}>
                                                Retirer
                                            </button>
                                        </div>
                                    ))}

                                    {assets.length > 4 ? <div className="ctf-hint">+ {assets.length - 4} autre(s) fichier(s)…</div> : null}

                                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
                                        <button className="ct-btn ct-btn-dark" type="button" onClick={clearAssets}>
                                            Vider
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="ctf-hint">Aucun fichier sélectionné.</div>
                            )}

                            {assetsUploading ? (
                                <div className="ctf-note" style={{ marginTop: 10, borderStyle: "solid" }}>
                                    Upload assets en cours…
                                </div>
                            ) : null}
                        </div>
                    </div>
                </div>

                {/* Rules */}
                <div className="ctf-section">
                    <div className="ctf-section-title">Règles & paramètres (Optionnel)</div>

                    <div className="ctf-grid">
                        <div className="ctf-card">
                            <div className="ctf-card-head">
                                <div>
                                    <div className="ctf-card-title">Règle du lot</div>
                                    <div className="ctf-card-subtitle">Prefix + nombre de chiffres</div>
                                </div>
                                <span className="ctf-tag ghost">Optionnel</span>
                            </div>
                            <Field label="Batch Prefix" value={batchPrefix} onChange={setBatchPrefix} />
                            <Field label="Batch Digits" value={batchDigits} onChange={setBatchDigits} type="number" />
                        </div>

                        <div className="ctf-card">
                            <div className="ctf-card-head">
                                <div>
                                    <div className="ctf-card-title">Règle du numéro de série</div>
                                    <div className="ctf-card-subtitle">Prefix + nombre de chiffres</div>
                                </div>
                                <span className="ctf-tag ghost">Optionnel</span>
                            </div>
                            <Field label="Serial Prefix" value={serialPrefix} onChange={setSerialPrefix} />
                            <Field label="Serial Digits" value={serialDigits} onChange={setSerialDigits} type="number" />
                        </div>

                        <div className="ctf-card">
                            <div className="ctf-card-head">
                                <div>
                                    <div className="ctf-card-title">Dimensions</div>
                                    <div className="ctf-card-subtitle">Valeurs numériques</div>
                                </div>
                                <span className="ctf-tag ghost">Optionnel</span>
                            </div>

                            <Field label="Rotation" value={rotation} onChange={setRotation} type="number" />
                            <Field label="Plis max" value={plisMax} onChange={setPlisMax} type="number" />
                            <Field label="Largeur" value={largeur} onChange={setLargeur} type="number" />
                        </div>
                    </div>
                </div>
            </div>

            {/* footer */}
            <div className="ctf-footer">
                <div className={`ctf-footer-hint ${canSubmit ? "ok" : ""}`}>
                    {canSubmit ? "✅ Tout est bon — tu peux créer." : "ℹ️ Remplis Part Number, Fournisseur, Projet, Famille et Type."}
                </div>

                <div className="ctf-footer-right">
                    <button className="ct-btn ct-btn-dark" type="button" onClick={submit} disabled={!canSubmit}>
                        Créer
                    </button>
                    <button className="ct-btn ct-btn-primary" type="button" onClick={submit} disabled={!canSubmit}>
                        Créer & Sauvegarder
                    </button>
                </div>
            </div>
        </div>
    );
}

function TextAreaField(props: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
    return (
        <div className="ct-field ctf-span-2">
            <div className="ct-label">{props.label}</div>
            <textarea
                className="ct-input"
                value={props.value}
                rows={props.rows ?? 4}
                style={{ height: "auto", minHeight: 110, resize: "vertical", paddingTop: 10, lineHeight: 1.35 }}
                onChange={(e) => props.onChange(e.target.value)}
            />
        </div>
    );
}

function Field(props: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
    return (
        <div className="ct-field">
            <div className="ct-label">{props.label}</div>
            <input className="ct-input" value={props.value} type={props.type || "text"} onChange={(e) => props.onChange(e.target.value)} />
        </div>
    );
}
